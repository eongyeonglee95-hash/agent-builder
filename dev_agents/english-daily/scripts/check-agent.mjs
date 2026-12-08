import { loadEnvironment as agentEnvironment } from '../lib/environment.mjs';
import { WritingArchive } from '../lib/archive.mjs';
import { EnglishCoach } from '../lib/coach.mjs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { READING_ARTICLES } from '../dist/reading-catalog.mjs';

const archive = new WritingArchive(':memory:');
const coach = new EnglishCoach(archive, agentEnvironment(fileURLToPath(new URL('../', import.meta.url))));
const short = process.argv.includes('--short');
const answers = short ? ['I goes for a walk. It helps me think. I feel calm afterward.', '', '', ''] : [
  'A walk helps me when I am stuck on an idea for work. The article made me think about how I usually sit at my desk for hours.',
  'Last week I walked in the park after lunch. While I watched the trees, I thought of a different way to explain my project to a colleague.',
  'I would enjoy a walking meeting because I feel comfortable outside. However, I would still sit down when I need to check numbers carefully.',
  'Tomorrow I will take a short walk before I start writing. I want to see whether moving around helps me find a fresh idea.'
];
const article = READING_ARTICLES[0];
const task = { topicId: article.id, articleId: article.id, articleVersion: article.version, title: article.title, answers, hintsUsed: [] };
try {
  const first = await coach.review({ ...task, date: '2026-12-05' });
  assert.equal(first.review.comparison.reference_ids.length, 0);
  assert.ok(first.review.reading_context.reference_ids.includes(`${article.id}:v1`));
  assert.equal(first.readingSources[0].source.url, article.source.url);
  console.log(JSON.stringify({ stage: 'first_review', completed: true, metrics: Object.keys(first.review.scores || {}), mode: first.review.mode, history: first.history.length, reading_citations: first.readingSources.length }));
  if (short) {
    assert.equal(first.review.mode, 'practice');
    assert.equal(first.review.scores, null);
    assert.equal(first.review.comparison.comparable, false);
    assert.ok(first.review.corrections.length <= 2);
    const cached = await coach.review({ ...task, date: '2026-12-05' });
    assert.deepEqual(cached.review, first.review);
  } else {
  const later = { ...task, date: '2026-12-06', answers: [...answers.slice(0, 3), answers[3] + ' After a week, I will write about the ideas I found and decide whether to keep this habit.'] };
  const second = await coach.review(later);
  assert.ok(second.history.length === 2);
  assert.ok(second.review.comparison.reference_ids.includes(first.entryId), 'Second review must cite the real older sample');
  console.log(JSON.stringify({ stage: 'retrieval_review', completed: true, retrieved_references: second.references.length, history: second.history.length }));
  const cached = await coach.review(later);
  assert.deepEqual(cached.review, second.review);
  assert.deepEqual(cached.readingSources, second.readingSources);
  }
  const pending = await archive.db.prepare("SELECT request_id,session_id,status FROM runs WHERE status NOT IN ('completed','rejected','failed')").all();
  console.log(JSON.stringify({ cached_review_verified: true, remaining_sessions: pending }));
  if (pending.length) process.exitCode = 1;
} catch (error) {
  // Deliberately do not print SDK error text or request data.
  const allowed = ['invalid_review', 'incomplete_review', 'agent_run_failed', 'review_pending_recovery'];
  console.error(JSON.stringify({ test: 'failed', status: error.status || null, category: allowed.includes(error.message) ? error.message : error.name || 'error', error_code: typeof error.code === 'string' && /^[\w-]+$/.test(error.code) ? error.code : null }));
  const pending = await archive.db.prepare('SELECT request_id,session_id,status FROM runs').all();
  console.error(JSON.stringify({ sessions: pending }));
  process.exitCode = 1;
} finally { await archive.close(); }
