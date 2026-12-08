import { cosine, fingerprint } from './archive.mjs';
import { READING_ARTICLES, READING_CATEGORIES } from '../dist/reading-catalog.mjs';

export const EMBEDDING_MODEL = 'text-embedding-3-small';
export const EMBEDDING_DIMENSIONS = 512;
const indexKey = `${EMBEDDING_MODEL}:${EMBEDDING_DIMENSIONS}:reading-v1`;
export const readingKey = article => `${article.id}:v${article.version}`;
export const readingText = article => [article.title, article.titleKo, article.category, ...article.tags, ...article.paragraphs, ...article.questions.map(q => q[0])].join('\n\n');

export class ReadingLibrary {
  constructor(archive, catalog = READING_ARTICLES) {
    this.db = archive.db;
    this.catalog = catalog;
    this.indexing = null;
    this.ready = this.initialize(catalog);
  }
  async initialize(catalog) {
    if (!this.db.remote) await this.db.exec(`CREATE TABLE IF NOT EXISTS reading_articles (
      id TEXT NOT NULL, version INTEGER NOT NULL, category TEXT NOT NULL,
      hash TEXT NOT NULL, payload TEXT NOT NULL, embedding TEXT, embedding_model TEXT,
      created_at TEXT NOT NULL, PRIMARY KEY (id,version)
    )`);
    const insert = this.db.prepare('INSERT OR IGNORE INTO reading_articles (id,version,category,hash,payload,created_at) VALUES (?,?,?,?,?,?)');
    for (const article of catalog) {
      const hash = fingerprint(article);
      const old = await this.db.prepare('SELECT hash FROM reading_articles WHERE id=? AND version=?').get(article.id, article.version);
      // Never silently change the passage attached to an older assessment.
      if (old && old.hash !== hash) throw new Error(`reading_version_conflict: ${article.id}; increase its version`);
      await insert.run(article.id, article.version, article.category, hash, JSON.stringify(article), new Date().toISOString());
    }
    this.catalog = await this.listRows();
  }
  async listRows() { return (await this.db.prepare('SELECT a.payload FROM reading_articles a WHERE a.version=(SELECT MAX(b.version) FROM reading_articles b WHERE b.id=a.id) ORDER BY a.created_at').all()).map(row => JSON.parse(row.payload)); }
  async list() { await this.ready; return this.listRows(); }
  async add(article) {
    await this.ready;
    const hash = fingerprint(article);
    const old = await this.db.prepare('SELECT hash FROM reading_articles WHERE id=? AND version=?').get(article.id, article.version);
    if (old && old.hash !== hash) throw new Error('reading_version_conflict');
    await this.db.prepare('INSERT OR IGNORE INTO reading_articles (id,version,category,hash,payload,created_at) VALUES (?,?,?,?,?,?)').run(article.id, article.version, article.category, hash, JSON.stringify(article), new Date().toISOString());
    this.catalog = await this.listRows();
    return this.get(article.id, article.version);
  }
  async get(id, version) {
    await this.ready;
    const current = this.catalog.find(article => article.id === id);
    const row = await this.db.prepare('SELECT payload FROM reading_articles WHERE id=? AND version=?').get(id, version ?? current?.version ?? 0);
    return row ? JSON.parse(row.payload) : null;
  }
  async ensureIndexed(client) {
    if (this.indexing) return this.indexing;
    this.indexing = this.index(client).finally(() => { this.indexing = null; });
    return this.indexing;
  }
  async index(client) {
    await this.ready;
    const pending = await this.db.prepare('SELECT id,version,payload FROM reading_articles WHERE embedding IS NULL OR embedding_model IS NULL OR embedding_model != ?').all(indexKey);
    if (!pending.length) return { indexed: 0, total: this.catalog.length };
    const result = await client.embeddings.create({ model: EMBEDDING_MODEL, dimensions: EMBEDDING_DIMENSIONS, input: pending.map(row => readingText(JSON.parse(row.payload))) });
    const vectors = new Map(result.data?.map(item => [item.index, item.embedding]));
    if (vectors.size !== pending.length || pending.some((_, i) => !Array.isArray(vectors.get(i)) || vectors.get(i).length !== EMBEDDING_DIMENSIONS || !vectors.get(i).every(Number.isFinite))) throw new Error('invalid_embedding');
    const save = this.db.prepare('UPDATE reading_articles SET embedding=?,embedding_model=? WHERE id=? AND version=?');
    await this.db.transaction(async () => {
      for (const [i, row] of pending.entries()) await save.run(JSON.stringify(vectors.get(i)), indexKey, row.id, row.version);
    });
    return { indexed: pending.length, total: this.catalog.length };
  }
  async search(vector, { articleId, articleVersion, category, limit = 3 } = {}) {
    const selected = articleId ? await this.get(articleId, articleVersion) : null;
    if (articleId && !selected) throw new Error('invalid_article');
    await this.ready;
    const rows = await this.db.prepare('SELECT id,version,payload,embedding FROM reading_articles WHERE embedding IS NOT NULL AND embedding_model=?').all(indexKey);
    const current = new Set(this.catalog.map(readingKey));
    const related = rows.filter(row => row.id !== articleId && current.has(readingKey(row))).map(row => ({ article: JSON.parse(row.payload), similarity: cosine(vector, JSON.parse(row.embedding)) })).filter(hit => hit.similarity >= 0.2 && (!category || hit.article.category === category)).sort((a, b) => b.similarity - a.similarity).slice(0, Math.max(0, limit - (selected ? 1 : 0)));
    return [
      ...(selected ? [{ article: selected, role: 'selected_reading', similarity: null }] : []),
      ...related.map(hit => ({ ...hit, role: 'related_reading' }))
    ].map(({ article, role, similarity }) => ({ ...article, referenceId: readingKey(article), categoryName: READING_CATEGORIES.find(c => c.id === article.category)?.name || article.category, role, similarity }));
  }
  async citation(referenceId) {
    const match = /^(article-[a-z0-9-]+):v(\d+)$/.exec(referenceId);
    const article = match ? await this.get(match[1], Number(match[2])) : null;
    return article ? { referenceId, id: article.id, version: article.version, title: article.title, titleKo: article.titleKo, category: article.category, source: article.source } : null;
  }
}
