import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { WritingArchive, validateSubmission, fingerprint, countWords } from '../lib/archive.mjs';
import { ReadingLibrary, readingKey, EMBEDDING_DIMENSIONS } from '../lib/readings.mjs';
import { validateReview } from '../lib/coach.mjs';
import { READING_ARTICLES, READING_CATEGORIES } from '../dist/reading-catalog.mjs';

const vector = index => Array.from({ length: EMBEDDING_DIMENSIONS }, (_, i) => i === index ? 1 : 0);
const answers = ['I like walking because it helps me think about my work in a different way. Yesterday I walked around the park and had an idea for a new story about a small cafe.', '', '', ''];
const raw = { date: '2026-12-07', topicId: 'walking', title: 'A walk', answers, hintsUsed: [] };

test('catalog has complete short readings, verified source metadata, categories and four questions', async () => {
  assert.equal(new Set(READING_ARTICLES.map(a => a.id)).size, 8);
  for (const article of READING_ARTICLES) {
    assert.ok(READING_CATEGORIES.some(c => c.id === article.category));
    assert.ok(countWords(article.paragraphs.join(' ')) >= 100);
    assert.ok(countWords(article.paragraphs.join(' ')) <= 140);
    assert.equal(new URL(article.source.url).protocol, 'https:');
    assert.equal(article.questions.length, 4);
    assert.ok(article.questions.every(q => q.length === 3 && q.every(Boolean)));
  }
});

test('RAG indexes actual passages once and retrieves selected reading even when vectors differ', async () => {
  const archive = new WritingArchive(':memory:');
  try {
    const library = new ReadingLibrary(archive);
    let calls = 0;
    const client = { embeddings: { create: async request => {
      calls++;
      assert.ok(request.input[0].includes(READING_ARTICLES[0].paragraphs[1]));
      return { data: request.input.map((_, i) => ({ index: i, embedding: vector(i === 1 ? 1 : 0) })) };
    } } };
    await Promise.all([library.ensureIndexed(client), library.ensureIndexed(client)]);
    await library.ensureIndexed(client);
    assert.equal(calls, 1);
    const selected = READING_ARTICLES[1];
    const hits = (await library.search(vector(0), { articleId: selected.id, articleVersion: selected.version }));
    assert.equal(hits.length, 3);
    assert.equal(hits[0].role, 'selected_reading');
    assert.deepEqual(hits[0].paragraphs, selected.paragraphs);
    assert.equal(hits[0].source.url, selected.source.url);
    assert.ok(hits.slice(1).every(a => a.role === 'related_reading'));
    const technology = (await library.search(vector(0), { category: 'technology' }));
    assert.equal(technology.length, 2);
    assert.ok(technology.every(a => a.category === 'technology'));
    await assert.rejects(async () => (await library.search(vector(0), { articleId: 'article-unknown' })), /invalid_article/);
  } finally { (await archive.close()); }
});

test('article updates preserve the exact version and source used in an older review', async () => {
  const archive = new WritingArchive(':memory:');
  try {
    const old = structuredClone(READING_ARTICLES[0]);
    await new ReadingLibrary(archive, [old]).ready;
    const modified = { ...old, paragraphs: ['A newly authored passage.'] };
    await assert.rejects(new ReadingLibrary(archive, [modified]).ready, /reading_version_conflict/);
    const library = new ReadingLibrary(archive, [{ ...modified, version: 2 }]);
    assert.deepEqual((await library.get(old.id, 1)).paragraphs, old.paragraphs);
    assert.deepEqual((await library.get(old.id)).paragraphs, modified.paragraphs);
    assert.equal((await library.citation(readingKey(old))).version, 1);
    assert.equal((await library.citation('article-made-up:v1')), null);
  } finally { (await archive.close()); }
});

test('source ID and version are bound to immutable writing without changing legacy hashes', async () => {
  assert.equal(validateSubmission(raw).hash, fingerprint(raw));
  const selected = READING_ARTICLES[0];
  const linked = { ...raw, topicId: selected.id, articleId: selected.id, articleVersion: 1 };
  const entry = validateSubmission(linked);
  assert.throws(() => validateSubmission({ ...linked, articleVersion: 0 }), /invalid_article/);
  assert.throws(() => validateSubmission({ ...linked, articleId: 'article-other' }), /invalid_article/);
  assert.throws(() => validateSubmission({ ...linked, articleId: undefined }), /invalid_article/);
  const archive = new WritingArchive(':memory:');
  try {
    (await archive.saveOriginal(entry));
    assert.equal((await archive.get(entry.id)).article_id, selected.id);
    assert.equal((await archive.get(entry.id)).article_version, 1);
    await assert.rejects(async () => (await archive.saveOriginal(validateSubmission({ ...linked, articleVersion: 2 }))), /original_conflict/);
  } finally { (await archive.close()); }
});

test('invented article citations cannot appear as reading evidence', async () => {
  const review = { summary: '샘플', scores: Object.fromEntries(['grammar', 'vocabulary', 'sentence_variety', 'coherence'].map(m => [m, { score: 3, reason: '샘플' }])), strengths: ['샘플'], corrections: [], next_practice: { focus: '', question: '', hint: '' }, comparison: { summary: '', reference_ids: [], comparable: false }, reading_context: { summary: '읽지 않은 글에 근거한 주장', reference_ids: ['article-invented:v1'] } };
  validateReview(review, answers.join(' '), [], [{ referenceId: 'article-walking-ideas:v1' }]);
  assert.deepEqual(review.reading_context, { summary: '', reference_ids: [] });
});

test('existing SQLite writings survive the article column migration', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'english-migration-'));
  const filename = join(dir, 'writing.sqlite');
  let archive;
  try {
    const db = new DatabaseSync(filename);
    db.exec('CREATE TABLE writing (id TEXT PRIMARY KEY, date TEXT NOT NULL, topic_id TEXT NOT NULL, title TEXT NOT NULL, hash TEXT NOT NULL, content TEXT NOT NULL, answers TEXT NOT NULL, hints_used TEXT NOT NULL, words INTEGER NOT NULL, embedding TEXT, review TEXT, rubric_version TEXT, session_id TEXT, created_at TEXT NOT NULL)');
    const entry = validateSubmission(raw);
    db.prepare('INSERT INTO writing (id,date,topic_id,title,hash,content,answers,hints_used,words,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)').run(entry.id, entry.date, entry.topicId, entry.title, entry.hash, entry.content, JSON.stringify(answers), '[]', entry.words, '2026-12-07');
    db.close();
    archive = new WritingArchive(filename);
    assert.equal((await archive.get(entry.id)).content, entry.content);
    assert.equal((await archive.get(entry.id)).article_id, null);
    await assert.doesNotReject(async () => (await archive.saveOriginal(entry)));
  } finally { (await archive?.close()); rmSync(dir, { recursive: true, force: true }); }
});
