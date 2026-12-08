import { DatabaseSync } from 'node:sqlite';
import { LocalDatabase } from './database.mjs';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';

export const RUBRIC_VERSION = 'daily-writing-v1';
export const METRICS = ['grammar', 'vocabulary', 'sentence_variety', 'coherence'];
export const MIN_FEEDBACK_WORDS = 5;
export const SCORED_WRITING_WORDS = 30;
export const countWords = text => (text.match(/[A-Za-z]+(?:['’\-][A-Za-z]+)*/g) || []).length;
export const fingerprint = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export function validateSubmission(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('invalid_submission');
  if (typeof raw.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.date) || Number.isNaN(Date.parse(`${raw.date}T12:00:00Z`)) || new Date(`${raw.date}T12:00:00Z`).toISOString().slice(0, 10) !== raw.date) throw new Error('invalid_date');
  if (typeof raw.topicId !== 'string' || !/^[a-z0-9-]{1,80}$/.test(raw.topicId)) throw new Error('invalid_topic');
  if (typeof raw.title !== 'string' || raw.title.length > 200) throw new Error('invalid_title');
  if (!Array.isArray(raw.answers) || raw.answers.length !== 4 || !raw.answers.every(a => typeof a === 'string' && a.length <= 10000)) throw new Error('invalid_answers');
  const content = raw.answers.map(a => a.trim()).filter(Boolean).join('\n\n');
  if (content.length > 18000) throw new Error('writing_too_long');
  if (countWords(content) < MIN_FEEDBACK_WORDS) throw new Error('writing_too_short');
  const hintsUsed = Array.isArray(raw.hintsUsed) ? [...new Set(raw.hintsUsed.filter(i => Number.isInteger(i) && i >= 0 && i < 4))].sort() : [];
  const data = { date: raw.date, topicId: raw.topicId, title: raw.title, answers: raw.answers.map(a => a.trim()), hintsUsed };
  if (raw.articleId != null || raw.topicId.startsWith('article-')) {
    if (typeof raw.articleId !== 'string' || raw.articleId !== raw.topicId || !/^article-[a-z0-9-]+$/.test(raw.articleId) || !Number.isSafeInteger(raw.articleVersion) || raw.articleVersion < 1) throw new Error('invalid_article');
    data.articleId = raw.articleId;
    data.articleVersion = raw.articleVersion;
  }
  return { ...data, content, words: countWords(content), id: `${raw.date}:${raw.topicId}`, hash: fingerprint(data) };
}

export function cosine(left, right) {
  if (!Array.isArray(left) || !Array.isArray(right) || !left.length || left.length !== right.length) return 0;
  let dot = 0, a = 0, b = 0;
  for (let i = 0; i < left.length; i++) {
    if (!Number.isFinite(left[i]) || !Number.isFinite(right[i])) return 0;
    dot += left[i] * right[i]; a += left[i] ** 2; b += right[i] ** 2;
  }
  return a && b ? dot / Math.sqrt(a * b) : 0;
}

export class WritingArchive {
  constructor(filename, database = null) {
    if (database) { this.db = database; return; }
    if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true, mode: 0o700 });
    this.db = new DatabaseSync(filename);
    this.db.exec(`PRAGMA journal_mode=WAL;
      CREATE TABLE IF NOT EXISTS writing (
        id TEXT PRIMARY KEY, date TEXT NOT NULL, topic_id TEXT NOT NULL, title TEXT NOT NULL,
        hash TEXT NOT NULL, content TEXT NOT NULL, answers TEXT NOT NULL, hints_used TEXT NOT NULL,
        words INTEGER NOT NULL, embedding TEXT, review TEXT, rubric_version TEXT,
        session_id TEXT, created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS runs (
        request_id TEXT PRIMARY KEY, entry_id TEXT NOT NULL, session_id TEXT,
        status TEXT NOT NULL, created_at TEXT NOT NULL
      );`);
    const columns = new Set(this.db.prepare('PRAGMA table_info(writing)').all().map(column => column.name));
    if (!columns.has('article_id')) this.db.exec('ALTER TABLE writing ADD COLUMN article_id TEXT');
    if (!columns.has('article_version')) this.db.exec('ALTER TABLE writing ADD COLUMN article_version INTEGER');
    this.db = new LocalDatabase(this.db);
  }
  async get(id) { return this.db.prepare('SELECT * FROM writing WHERE id=?').get(id); }
  async saveOriginal(entry) {
    return this.db.transaction(async () => {
      await this.db.prepare('INSERT OR IGNORE INTO writing (id,date,topic_id,title,hash,content,answers,hints_used,words,created_at,article_id,article_version) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(entry.id, entry.date, entry.topicId, entry.title, entry.hash, entry.content, JSON.stringify(entry.answers), JSON.stringify(entry.hintsUsed), entry.words, new Date().toISOString(), entry.articleId || null, entry.articleVersion || null);
      const saved = await this.get(entry.id);
      if (saved.hash !== entry.hash) throw new Error('original_conflict');
      return saved;
    });
  }
  async setEmbedding(id, embedding) { await this.db.prepare('UPDATE writing SET embedding=? WHERE id=?').run(JSON.stringify(embedding), id); }
  async saveReview(id, review, sessionId) { await this.db.prepare('UPDATE writing SET review=?,rubric_version=?,session_id=? WHERE id=?').run(JSON.stringify(review), RUBRIC_VERSION, sessionId, id); }
  async prior(entry) { return this.db.prepare('SELECT * FROM writing WHERE date < ? AND id != ? AND review IS NOT NULL AND rubric_version=? ORDER BY date DESC LIMIT 500').all(entry.date, entry.id, RUBRIC_VERSION); }
  async search(entry, vector, limit = 3) {
    return (await this.prior(entry)).filter(row => row.embedding).map(row => ({ row, similarity: cosine(vector, JSON.parse(row.embedding)) })).filter(hit => hit.similarity >= 0.2).sort((a, b) => b.similarity - a.similarity).slice(0, limit).map(({ row, similarity }) => ({
      id: row.id, date: row.date, topicId: row.topic_id, title: row.title, original: row.content.slice(0, 6000),
      hintsUsed: JSON.parse(row.hints_used), words: row.words, review: JSON.parse(row.review), articleId: row.article_id, articleVersion: row.article_version, similarity: Number(similarity.toFixed(3))
    }));
  }
  async history() {
    return (await this.db.prepare('SELECT id,date,topic_id,title,words,hints_used,review,rubric_version FROM writing WHERE review IS NOT NULL AND rubric_version=? ORDER BY date DESC LIMIT 30').all(RUBRIC_VERSION)).map(row => ({ id: row.id, date: row.date, topicId: row.topic_id, title: row.title, words: row.words, hintsUsed: JSON.parse(row.hints_used), review: JSON.parse(row.review), rubricVersion: row.rubric_version }));
  }
  async startRun(requestId, entryId) { await this.db.prepare('INSERT INTO runs (request_id,entry_id,status,created_at) VALUES (?,?,?,?)').run(requestId, entryId, 'creating', new Date().toISOString()); }
  async updateRun(requestId, status, sessionId = null) { await this.db.prepare('UPDATE runs SET status=?,session_id=COALESCE(?,session_id) WHERE request_id=?').run(status, sessionId, requestId); }
  async unresolved(entryId) { return this.db.prepare("SELECT * FROM runs WHERE entry_id=? AND status IN ('creating','running','uncertain') ORDER BY created_at DESC LIMIT 1").get(entryId); }
  async close() { await this.db.close(); }
}
