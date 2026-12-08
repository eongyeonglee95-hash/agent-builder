import test from 'node:test';
import assert from 'node:assert/strict';
import { WritingArchive, validateSubmission, cosine, countWords } from '../lib/archive.mjs';
import { validateReview } from '../lib/coach.mjs';

const answers = [
  'I want to spend more time reading books after work because it helps me feel calm.',
  'Yesterday I read a short story at home and enjoyed the quiet evening.',
  'This habit is important because I would like to learn new things every day.',
  'Tomorrow I will choose another book and read a few pages before dinner.'
];
const entry = (date = '2026-12-07', topicId = 'reading') => validateSubmission({ date, topicId, title: 'Reading every day', answers, hintsUsed: [1] });
const review = () => ({ summary: '샘플', scores: Object.fromEntries(['grammar', 'vocabulary', 'sentence_variety', 'coherence'].map(key => [key, { score: 3, reason: '테스트용' }])), strengths: ['테스트용'], corrections: [], next_practice: { focus: '테스트용', question: 'What did you read?', hint: '테스트용' }, comparison: { summary: '테스트용', reference_ids: [], comparable: false } });

test('original is immutable even when a caller submits changed writing', async () => {
  const db = new WritingArchive(':memory:');
  try {
    const original = entry();
    (await db.saveOriginal(original));
    const changed = validateSubmission({ ...original, answers: [...answers.slice(0, 3), answers[3] + ' I changed this draft.'] });
    await assert.rejects(async () => (await db.saveOriginal(changed)), /original_conflict/);
    assert.equal((await db.get(original.id)).content, original.content);
  } finally { (await db.close()); }
});

test('semantic retrieval excludes current and future dates and unrelated vectors', async () => {
  const db = new WritingArchive(':memory:');
  try {
    const old = entry('2026-12-05');
    const unrelated = entry('2026-12-04', 'food');
    const current = entry();
    const future = entry('2026-12-08');
    for (const record of [old, unrelated, current, future]) {
      (await db.saveOriginal(record));
      (await db.saveReview(record.id, review(), 'synthetic-test-session'));
      (await db.setEmbedding(record.id, record === unrelated ? [0, 1] : [1, 0]));
    }
    const results = (await db.search(current, [1, 0]));
    assert.deepEqual(results.map(r => r.id), [old.id]);
    assert.deepEqual(results[0].hintsUsed, [1]);
  } finally { (await db.close()); }
});

test('validation refuses impossible dates, excess content and too little English', async () => {
  assert.throws(() => entry('2026-02-30'), /invalid_date/);
  assert.throws(() => validateSubmission({ ...entry(), answers: ['안녕하세요', '', '', ''] }), /writing_too_short/);
  assert.throws(() => validateSubmission({ ...entry(), answers: ['x'.repeat(10001), '', '', ''] }), /invalid_answers/);
  assert.throws(() => validateSubmission({ ...entry(), answers: Array(4).fill('word '.repeat(1000)) }), /writing_too_long/);
  assert.equal(countWords("I'm writing one-page notes. 한국어 123"), 4);
  assert.equal(cosine([1, 0], [0, 1]), 0);
});

test('assessment cannot invent a quoted mistake or a prior writing citation', async () => {
  const result = review();
  result.corrections = [{ original: 'Invented sentence.', improved: 'Different sentence.', reason: 'bad' }, { original: answers[0], improved: answers[0], reason: 'okay' }];
  result.comparison = { summary: '실력이 엄청 향상됐어요', reference_ids: ['invented-id'], comparable: true };
  const checked = validateReview(result, answers.join('\n\n'), []);
  assert.equal(checked.corrections.length, 1);
  assert.equal(checked.comparison.comparable, false);
  assert.deepEqual(checked.comparison.reference_ids, []);
  assert.ok(checked.comparison.summary.includes('이전 글이 아직 없어요'));
});

test('short practice accepts five words and cannot acquire scores or comparable progress', async () => {
  const short = validateSubmission({ ...entry(), answers: ['I walk to school every morning.', '', '', ''] });
  assert.equal(short.words, 6);
  const feedback = review();
  feedback.comparison = { summary: 'Better score', reference_ids: ['prior'], comparable: true };
  const checked = validateReview(feedback, short.content, [{ id: 'prior', words: 60 }]);
  assert.equal(checked.mode, 'practice');
  assert.equal(checked.scores, null);
  assert.equal(checked.comparison.comparable, false);
  assert.throws(() => validateSubmission({ ...entry(), answers: ['I walk every day', '', '', ''] }), /writing_too_short/);
  assert.throws(() => validateReview({ ...review(), scores: null }, entry().content, []), /invalid_review/);
});

test('a scored writing cannot compare numerically against a short practice', async () => {
  const feedback = review();
  feedback.comparison = { summary: 'Earlier expression practice', reference_ids: ['short'], comparable: true };
  const checked = validateReview(feedback, entry().content, [{ id: 'short', words: 10 }]);
  assert.equal(checked.mode, 'rubric');
  assert.equal(checked.scores.grammar.score, 3);
  assert.equal(checked.comparison.comparable, false);
});
