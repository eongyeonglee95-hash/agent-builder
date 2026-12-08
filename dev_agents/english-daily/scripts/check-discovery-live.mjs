import OpenAI from 'openai';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { loadEnvironment as agentEnvironment } from '../lib/environment.mjs';
import { WritingArchive, countWords } from '../lib/archive.mjs';
import { Discovery } from '../lib/discovery.mjs';
import { ReadingLibrary } from '../lib/readings.mjs';
import { ReadingEditor } from '../lib/reading-editor.mjs';

const env = agentEnvironment(fileURLToPath(new URL('../', import.meta.url)));
const client = new OpenAI({ apiKey: env.OPENAI_API_KEY, maxRetries: 0, timeout: 120000 });
const archive = new WritingArchive(':memory:');
try {
  const discovery = new Discovery(archive);
  const local = new DatabaseSync(fileURLToPath(new URL('../.data/writing.sqlite', import.meta.url)), { readOnly: true });
  const source = local.prepare("SELECT * FROM article_candidates WHERE source_id='sciencedaily-psychology' ORDER BY published_at DESC LIMIT 1").get();
  local.close();
  assert.ok(source, 'Refresh the RSS sources first');
  const keys = Object.keys(source);
  await discovery.ready;
  await discovery.db.prepare(`INSERT INTO article_candidates (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`).run(...keys.map(k => source[k]));
  const library = new ReadingLibrary(archive);
  const editor = new ReadingEditor(discovery, library, client, env);
  const result = await editor.prepare(source.id);
  assert.equal(result.cached, false);
  assert.equal(result.article.source.url, source.url);
  assert.equal(result.article.questions.length, 4);
  const cached = await editor.prepare(source.id);
  assert.equal(cached.cached, true);
  assert.deepEqual(cached.article, result.article);
  await library.ensureIndexed(client);
  const embedding = await client.embeddings.create({ model: 'text-embedding-3-small', dimensions: 512, input: result.article.paragraphs.join(' ') });
  const retrieved = await library.search(embedding.data[0].embedding, { articleId: result.article.id, articleVersion: 1 });
  assert.equal(retrieved[0].source.url, source.url);
  console.log(JSON.stringify({ status: 'passed', source: source.url, title: result.article.title, words: countWords(result.article.paragraphs.join(' ')), cached: cached.cached, retrieved: retrieved.length, generatedSourceVerified: true, syntheticLearnerRecords: 0 }));
} catch (error) {
  console.error(JSON.stringify({ status: 'failed', category: ['article_unavailable', 'invalid_reading', 'invalid_embedding'].includes(error.message) ? error.message : 'upstream_or_assertion', httpStatus: error.status || null }));
  process.exitCode = 1;
} finally { await archive.close(); }
