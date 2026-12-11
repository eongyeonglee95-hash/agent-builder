import { fingerprint } from './archive.mjs';
import { READING_CATEGORIES } from '../dist/reading-catalog.mjs';
import { FEED_SOURCES, PUBLISHERS, SOURCE_REFRESH_MS, fetchSource, parseFeed, usableSummary } from './feeds.mjs';

const DEFAULTS = { categories: [], keywords: [], excluded: [], publishers: [], difficulty: 'easy' };
const TAG_ALIASES = { '인공지능': 'ai', '뇌과학': 'brain', '심리': 'psychology', '음식': 'food', '여행': 'travel', '우주': 'space', '동물': 'animals', '창의성': 'creativity', '역사': 'history', '일': 'work', '자연': 'nature', '관계': 'relationships' };
const terms = list => list.flatMap(term => [term.toLowerCase(), ...(TAG_ALIASES[term] ? [TAG_ALIASES[term]] : [])]);
export const matchesTerm = (text, term) => /^[a-z0-9 ]+$/i.test(term) ? new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text) : text.includes(term);
export function validatePreferences(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('invalid_preferences');
  const result = {};
  for (const key of ['categories', 'keywords', 'excluded', 'publishers']) {
    if (!Array.isArray(raw[key]) || raw[key].length > 15 || raw[key].some(value => typeof value !== 'string' || !value.trim() || value.length > 60)) throw new Error('invalid_preferences');
    result[key] = [...new Set(raw[key].map(value => value.trim()))];
  }
  if (result.categories.some(id => !READING_CATEGORIES.some(c => c.id === id)) || result.publishers.some(id => !PUBLISHERS.some(p => p.id === id)) || !['easy', 'standard'].includes(raw.difficulty)) throw new Error('invalid_preferences');
  return { ...result, difficulty: raw.difficulty };
}
export class Discovery {
  constructor(archive, { sources = FEED_SOURCES, fetcher } = {}) {
    this.db = archive.db;
    this.sources = sources;
    this.fetcher = fetcher;
    this.refreshing = null;
    this.ready = this.initialize();
  }
  async initialize() {
    if (!this.db.remote) await this.db.exec(`CREATE TABLE IF NOT EXISTS feed_state (id TEXT PRIMARY KEY, etag TEXT, modified TEXT, checked_at TEXT, success_at TEXT, error TEXT, item_count INTEGER DEFAULT 0);
      CREATE TABLE IF NOT EXISTS article_candidates (id TEXT PRIMARY KEY, url TEXT NOT NULL UNIQUE, title TEXT NOT NULL, summary TEXT NOT NULL, source_id TEXT NOT NULL, publisher TEXT NOT NULL, category TEXT NOT NULL, tags TEXT NOT NULL, published_at TEXT, first_seen TEXT NOT NULL, last_seen TEXT NOT NULL, body_text TEXT, body_hash TEXT, body_checked_at TEXT, body_status TEXT);
      CREATE TABLE IF NOT EXISTS reader_preferences (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS article_feedback (candidate_id TEXT PRIMARY KEY, interest INTEGER NOT NULL DEFAULT 0, hard INTEGER NOT NULL DEFAULT 0, saved INTEGER NOT NULL DEFAULT 0, read_at TEXT, updated_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS writing_revisions (entry_id TEXT PRIMARY KEY, content TEXT NOT NULL, updated_at TEXT NOT NULL);`);
    const clean = this.db.prepare('UPDATE article_candidates SET summary=? WHERE id=?');
    for (const row of await this.db.prepare("SELECT id,summary FROM article_candidates WHERE summary<>''").all()) {
      const summary = usableSummary(row.summary);
      if (summary !== row.summary) await clean.run(summary, row.id);
    }
  }
  async preferences() { await this.ready; const row = await this.db.prepare('SELECT payload FROM reader_preferences WHERE id=1').get(); return row ? JSON.parse(row.payload) : structuredClone(DEFAULTS); }
  async savePreferences(raw) {
    await this.ready;
    const prefs = validatePreferences(raw);
    await this.db.prepare('INSERT INTO reader_preferences (id,payload,updated_at) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated_at=excluded.updated_at').run(JSON.stringify(prefs), new Date().toISOString());
    return prefs;
  }
  async sourceState() { await this.ready; return Promise.all(this.sources.map(async source => ({ id: source.id, name: source.name, ...(await this.db.prepare('SELECT checked_at,success_at,error,item_count FROM feed_state WHERE id=?').get(source.id) || {}) }))); }
  async stale() { return (await this.sourceState()).some(s => !s.checked_at || Date.now() - Date.parse(s.checked_at) > SOURCE_REFRESH_MS); }
  async refresh() {
    if (this.refreshing) return this.refreshing;
    this.refreshing = this.refreshAll().finally(() => { this.refreshing = null; });
    return this.refreshing;
  }
  async refreshAll() {
    // Three publishers at a time; a failed feed never clears old candidates.
    for (let i = 0; i < this.sources.length; i += 3) await Promise.all(this.sources.slice(i, i + 3).map(source => this.refreshSource(source)));
    return { sources: await this.sourceState(), total: await this.total() };
  }
  async refreshSource(source) {
    await this.ready;
    const prior = await this.db.prepare('SELECT * FROM feed_state WHERE id=?').get(source.id);
    const checkedAt = new Date().toISOString();
    try {
      const headers = {};
      if (prior?.etag) headers['If-None-Match'] = prior.etag;
      if (prior?.modified) headers['If-Modified-Since'] = prior.modified;
      const result = await fetchSource(source.url, source, { headers, fetcher: this.fetcher });
      const articles = result.status === 304 ? [] : parseFeed(result.text, source);
      await this.db.transaction(async () => {
        const insert = this.db.prepare(`INSERT INTO article_candidates (id,url,title,summary,source_id,publisher,category,tags,published_at,first_seen,last_seen) VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(url) DO UPDATE SET title=excluded.title,summary=excluded.summary,last_seen=excluded.last_seen`);
        for (const article of articles) await insert.run(article.id, article.url, article.title, article.summary, article.sourceId, article.publisher, article.category, JSON.stringify(article.tags), article.publishedAt, checkedAt, checkedAt);
        await this.db.prepare(`INSERT INTO feed_state (id,etag,modified,checked_at,success_at,error,item_count) VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET etag=excluded.etag,modified=excluded.modified,checked_at=excluded.checked_at,success_at=excluded.success_at,error=NULL,item_count=excluded.item_count`).run(source.id, result.headers.get('etag') || prior?.etag || null, result.headers.get('last-modified') || prior?.modified || null, checkedAt, checkedAt, null, result.status === 304 ? prior?.item_count || 0 : articles.length);
      });
    } catch {
      await this.db.prepare(`INSERT INTO feed_state (id,checked_at,error) VALUES (?,?,'unavailable') ON CONFLICT(id) DO UPDATE SET checked_at=excluded.checked_at,error=excluded.error`).run(source.id, checkedAt);
    }
  }
  async total() { await this.ready; return Number((await this.db.prepare('SELECT COUNT(*) AS n FROM article_candidates').get()).n); }
  async get(id) {
    await this.ready;
    const row = await this.db.prepare('SELECT c.*,COALESCE(f.interest,0) AS interest,COALESCE(f.hard,0) AS hard,COALESCE(f.saved,0) AS saved,f.read_at FROM article_candidates c LEFT JOIN article_feedback f ON c.id=f.candidate_id WHERE c.id=?').get(id);
    return row ? this.unpack(row) : null;
  }
  unpack(row) { return { id: row.id, url: row.url, title: row.title, summary: row.summary, sourceId: row.source_id, publisher: row.publisher, category: row.category, tags: JSON.parse(row.tags), publishedAt: row.published_at, firstSeen: row.first_seen, interest: row.interest || 0, hard: Boolean(row.hard), saved: Boolean(row.saved), readAt: row.read_at, bodyStatus: row.body_status, hookKo: row.hook_ko || '' }; }
  async feedback(raw) {
    if (!raw || typeof raw.id !== 'string' || !(await this.get(raw.id))) throw new Error('invalid_candidate');
    const prior = await this.get(raw.id);
    if (raw.interest != null && ![-1, 0, 1].includes(raw.interest)) throw new Error('invalid_feedback');
    if (raw.hard != null && typeof raw.hard !== 'boolean' || raw.saved != null && typeof raw.saved !== 'boolean') throw new Error('invalid_feedback');
    const interest = raw.interest ?? prior.interest, hard = raw.hard ?? prior.hard, saved = raw.saved ?? prior.saved;
    await this.db.prepare(`INSERT INTO article_feedback (candidate_id,interest,hard,saved,updated_at) VALUES (?,?,?,?,?) ON CONFLICT(candidate_id) DO UPDATE SET interest=excluded.interest,hard=excluded.hard,saved=excluded.saved,updated_at=excluded.updated_at`).run(raw.id, interest, Number(hard), Number(saved), new Date().toISOString());
    return this.get(raw.id);
  }
  async markRead(id) {
    await this.ready;
    const now = new Date().toISOString();
    await this.db.prepare('INSERT INTO article_feedback (candidate_id,read_at,updated_at) VALUES (?,?,?) ON CONFLICT(candidate_id) DO UPDATE SET read_at=excluded.read_at,updated_at=excluded.updated_at').run(id, now, now);
  }
  async candidates() { await this.ready; return (await this.db.prepare('SELECT c.*,f.interest,f.hard,f.saved,f.read_at FROM article_candidates c LEFT JOIN article_feedback f ON c.id=f.candidate_id ORDER BY COALESCE(c.published_at,c.first_seen) DESC LIMIT 2000').all()).map(row => this.unpack(row)); }
  async listing({ view = 'all', q = '', category = '', page = 0 } = {}) {
    const prefs = await this.preferences();
    const query = String(q).toLowerCase().slice(0, 100);
    const excludes = terms(prefs.excluded);
    const all = (await this.candidates()).filter(article => {
      const haystack = `${article.title} ${article.summary} ${article.tags.join(' ')}`.toLowerCase();
      return (!category || article.category === category) && (!query || haystack.includes(query)) && (view !== 'saved' || article.saved) && (view === 'saved' || !excludes.some(term => matchesTerm(haystack, term)));
    });
    const offset = Math.max(0, Math.min(100, Number(page) || 0)) * 18;
    return { articles: all.slice(offset, offset + 18), total: all.length, more: offset + 18 < all.length };
  }
  async recommendations(date = new Date().toISOString().slice(0, 10)) {
    const prefs = await this.preferences();
    const excludes = terms(prefs.excluded), keywords = terms(prefs.keywords);
    const candidates = await this.candidates();
    const likedTags = new Map();
    for (const article of candidates.filter(a => a.interest !== 0)) for (const tag of article.tags) likedTags.set(tag, (likedTags.get(tag) || 0) + article.interest);
    const ranked = candidates.filter(article => article.interest !== -1 && article.bodyStatus !== 'unavailable' && !excludes.some(term => matchesTerm(`${article.title} ${article.summary} ${article.tags.join(' ')}`.toLowerCase(), term))).map(article => {
      const text = `${article.title} ${article.summary} ${article.tags.join(' ')}`.toLowerCase();
      const match = keywords.some(term => matchesTerm(text, term));
      const categoryMatch = prefs.categories.includes(article.category);
      const publisherMatch = prefs.publishers.includes(article.publisher);
      const affinity = article.tags.reduce((sum, tag) => sum + Math.max(-2, Math.min(3, likedTags.get(tag) || 0)), 0);
      const age = Math.max(0, (Date.now() - Date.parse(article.publishedAt || article.firstSeen)) / 86400000);
      const rotation = parseInt(fingerprint(`${date}:${article.id}`).slice(0, 5), 16) / 0xfffff;
      const score = (categoryMatch ? 6 : 0) + (publisherMatch ? 3 : 0) + (match ? 8 : 0) + affinity + (article.interest === 1 ? 3 : 0) + Math.max(0, 4 - age / 10) + rotation - (article.readAt ? 12 : 0);
      return { ...article, score, reason: match ? '관심 키워드' : categoryMatch ? '관심 분야' : publisherMatch ? '선호 매체' : affinity > 0 ? '좋아한 글과 연결' : '새로 들어온 글' };
    }).sort((a, b) => b.score - a.score);
    const selected = [];
    for (let i = 0; i < 2; i++) {
      const next = ranked.find(a => !selected.some(b => b.id === a.id || b.publisher === a.publisher)) || ranked.find(a => !selected.some(b => b.id === a.id));
      if (next) selected.push(next);
    }
    const explorer = ranked.find(a => !selected.some(b => b.id === a.id || b.category === a.category) && !prefs.categories.includes(a.category)) || ranked.find(a => !selected.some(b => b.id === a.id || b.category === a.category)) || ranked.find(a => !selected.some(b => b.id === a.id));
    if (explorer) selected.push({ ...explorer, reason: selected.every(a => a.category !== explorer.category) ? '다른 분야 발견' : explorer.reason });
    // Keep the first three familiar picks, then offer enough to browse. Give
    // other categories and publishers a turn before repeating a single source.
    while (selected.length < 12) {
      const remaining = ranked.filter(a => !selected.some(b => b.id === a.id));
      const next = remaining.find(a => !selected.some(b => b.category === a.category))
        || remaining.find(a => !selected.some(b => b.publisher === a.publisher))
        || remaining[0];
      if (!next) break;
      selected.push(next);
    }
    return selected.map(({ score, ...article }) => article);
  }
  async calibration() {
    const rows = await this.candidates();
    const selection = [];
    for (const category of READING_CATEGORIES) { const candidate = rows.find(a => a.category === category.id); if (candidate) selection.push(candidate); }
    for (const article of rows) { if (selection.length >= 10) break; if (!selection.some(a => a.id === article.id)) selection.push(article); }
    return selection;
  }
  async bootstrap() { return { preferences: await this.preferences(), publishers: PUBLISHERS, categories: READING_CATEGORIES, recommendations: await this.recommendations(), calibration: await this.calibration(), sources: await this.sourceState(), total: await this.total(), stale: await this.stale() }; }
  async saveRevision(raw) {
    await this.ready;
    if (!raw || typeof raw.entryId !== 'string' || typeof raw.content !== 'string' || raw.content.length > 18000) throw new Error('invalid_revision');
    if (!(await this.db.prepare('SELECT id FROM writing WHERE id=? AND review IS NOT NULL').get(raw.entryId))) throw new Error('invalid_revision');
    const now = new Date().toISOString();
    await this.db.prepare('INSERT INTO writing_revisions (entry_id,content,updated_at) VALUES (?,?,?) ON CONFLICT(entry_id) DO UPDATE SET content=excluded.content,updated_at=excluded.updated_at').run(raw.entryId, raw.content, now);
    return { entryId: raw.entryId, updatedAt: now };
  }
}
