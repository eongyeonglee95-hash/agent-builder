import test from 'node:test';
import assert from 'node:assert/strict';
import { WritingArchive, fingerprint, validateSubmission } from '../lib/archive.mjs';
import { Discovery, validatePreferences, matchesTerm } from '../lib/discovery.mjs';
import { FEED_SOURCES, parseFeed, sourceURL, fetchSource, extractArticle } from '../lib/feeds.mjs';
import { ReadingLibrary } from '../lib/readings.mjs';
import { ReadingEditor, validateReading } from '../lib/reading-editor.mjs';
import { READING_ARTICLES } from '../dist/reading-catalog.mjs';

const feed = '<rss><channel><item><title>AI &amp; creative ideas</title><link>https://www.sciencedaily.com/releases/example.htm?utm_source=test</link><description><![CDATA[<p>Researchers explain new ideas.</p><script>bad()</script>]]></description><pubDate>Sun, 06 Dec 2026 12:00:00 GMT</pubDate></item></channel></rss>';
const source = FEED_SOURCES[1];
const prefs = { categories: [], publishers: [], keywords: [], excluded: [], difficulty: 'easy' };
async function seed(discovery, id, { category = 'science', publisher = 'nasa', title = 'A new discovery', tags = ['space'], summary = 'An interesting research story.' } = {}) {
  await discovery.ready;
  const now = new Date().toISOString();
  (await discovery.db.prepare('INSERT INTO article_candidates (id,url,title,summary,source_id,publisher,category,tags,published_at,first_seen,last_seen) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(id, `https://www.nasa.gov/${id}/`, title, summary, 'nasa', publisher, category, JSON.stringify(tags), now, now, now));
}
test('RSS strips active HTML, deduplicates tracking links and rejects entities and untrusted hosts', async () => {
  const articles = parseFeed(feed, source);
  assert.equal(articles.length, 1);
  assert.equal(articles[0].title, 'AI & creative ideas');
  assert.equal(articles[0].summary, 'Researchers explain new ideas.');
  assert.equal(articles[0].url, 'https://www.sciencedaily.com/releases/example.htm');
  assert.throws(() => parseFeed('<!DOCTYPE test [<!ENTITY x "bad">]>' + feed, source), /invalid_feed/);
  for (const url of ['http://www.sciencedaily.com/a', 'https://www.sciencedaily.com.evil.test/a', 'https://user@www.sciencedaily.com/a', 'https://127.0.0.1/a']) assert.throws(() => sourceURL(url, source), /source_url_blocked/);
  let requests = 0;
  await assert.rejects(fetchSource(source.url, source, { fetcher: async () => { requests++; return new Response('', { status: 302, headers: { location: 'http://127.0.0.1:4180/.env.local' } }); } }), /source_url_blocked/);
  assert.equal(requests, 1);
});
test('feed refresh is idempotent, uses validators and preserves old candidates on failure', async () => {
  const archive = new WritingArchive(':memory:');
  let mode = 0, validator;
  const d = new Discovery(archive, { sources: [source], fetcher: async (url, options) => {
    validator = options.headers['If-None-Match'];
    if (mode === 1) return new Response(null, { status: 304 });
    if (mode === 2) throw new Error('network');
    return new Response(feed, { headers: { etag: 'test-etag' } });
  } });
  try {
    await d.refresh(); assert.equal((await d.total()), 1);
    await d.refresh(); assert.equal((await d.total()), 1);
    mode = 1; await d.refresh(); assert.equal(validator, 'test-etag'); assert.equal((await d.total()), 1);
    mode = 2; await d.refresh(); assert.equal((await d.total()), 1); assert.equal((await d.sourceState())[0].error, 'unavailable');
  } finally { (await archive.close()); }
});
test('publisher navigation is omitted from fresh RSS and existing cached excerpts', async () => {
  const boilerplate = 'APOD Science APOD Archive Submissions Index Search Calendar RSS Education About Discuss Astronomy Picture of the Day';
  assert.equal(parseFeed(feed.replace('<p>Researchers explain new ideas.</p><script>bad()</script>', boilerplate), source)[0].summary, '');
  assert.equal(parseFeed(feed.replace('<script>bad()</script>', '<nav>Archive Submissions Index Search Calendar RSS Education About Discuss</nav>'), source)[0].summary, 'Researchers explain new ideas.');
  const archive = new WritingArchive(':memory:');
  try {
    const d = new Discovery(archive); await seed(d, 'boilerplate', { summary: boilerplate }); await seed(d, 'useful');
    (await d.feedback({ id: 'boilerplate', saved: true }));
    const restored = new Discovery(archive);
    assert.equal((await restored.get('boilerplate')).summary, '');
    assert.equal((await restored.get('boilerplate')).saved, true);
    assert.equal((await restored.get('useful')).summary, 'An interesting research story.');
    assert.equal((await restored.total()), 2);
  } finally { (await archive.close()); }
});
test('preferences persist; recommendation separates interest from difficulty and honors exclusions', async () => {
  const archive = new WritingArchive(':memory:');
  try {
    const d = new Discovery(archive);
    await seed(d, 'ai', { category: 'technology', publisher: 'ars', title: 'AI can help creative workers', tags: ['ai', 'work'] });
    await seed(d, 'travel', { category: 'travel', publisher: 'guardian', title: 'A quiet journey', tags: ['travel'] });
    await seed(d, 'nature', { category: 'science', publisher: 'nasa', title: 'Oceans and distant planets' });
    await seed(d, 'excluded', { category: 'technology', title: 'War and AI', tags: ['ai'] });
    (await d.savePreferences({ ...prefs, categories: ['technology'], keywords: ['AI'], excluded: ['war'] }));
    assert.deepEqual((await new Discovery(archive).preferences()).keywords, ['AI']);
    const before = (await d.recommendations('2026-12-07'));
    assert.equal(before[0].id, 'ai'); assert.equal(before.length, 3); assert.ok(!before.some(a => a.id === 'excluded'));
    (await d.feedback({ id: 'ai', hard: true }));
    assert.equal((await d.get('ai')).interest, 0);
    assert.deepEqual((await d.recommendations('2026-12-07')).map(a => a.id), before.map(a => a.id));
    (await d.feedback({ id: 'ai', interest: -1 })); assert.ok(!(await d.recommendations()).some(a => a.id === 'ai'));
    (await d.feedback({ id: 'travel', saved: true })); assert.equal((await d.listing({ view: 'saved' })).articles[0].id, 'travel');
    assert.equal(matchesTerm('The scientist said it was surprising.', 'ai'), false);
    assert.equal(matchesTerm('An AI system', 'ai'), true);
    assert.equal(matchesTerm('An award for science', 'war'), false);
    assert.throws(() => validatePreferences({ ...prefs, categories: ['made-up'] }), /invalid_preferences/);
  } finally { (await archive.close()); }
});

test('browsing recommendations fill twelve places without duplicates or excluded stories', async () => {
  const archive = new WritingArchive(':memory:');
  try {
    const d = new Discovery(archive);
    for (let i = 0; i < 15; i++) await seed(d, `science-${i}`, { title: `Space discovery ${i}` });
    await seed(d, 'travel-pick', { category: 'travel', publisher: 'guardian', title: 'A quiet journey' });
    await seed(d, 'food-pick', { category: 'food', publisher: 'npr', title: 'Bread and breakfast' });
    await seed(d, 'excluded-pick', { title: 'Excluded politics story' });
    await d.savePreferences({ ...prefs, excluded: ['politics'] });
    await d.feedback({ id: 'science-0', interest: -1 });
    const picks = await d.recommendations('2026-12-10');
    assert.equal(picks.length, 12);
    assert.equal(new Set(picks.map(a => a.id)).size, 12);
    assert.ok(picks.some(a => a.id === 'travel-pick'));
    assert.ok(picks.some(a => a.id === 'food-pick'));
    assert.ok(!picks.some(a => ['science-0', 'excluded-pick'].includes(a.id)));
  } finally { await archive.close(); }
});
test('article extraction refuses short walls and declared paid content', async () => {
  assert.throws(() => extractArticle('<html><title>Access denied</title><body>Sign in.</body></html>', 'https://www.nasa.gov/a'), /article_unavailable/);
  assert.throws(() => extractArticle('<html><script type="application/ld+json">{"isAccessibleForFree":false}</script></html>', 'https://www.nasa.gov/a'), /article_unavailable/);
});
test('learning generation checks source evidence and persists a reusable dynamic reading', async () => {
  const archive = new WritingArchive(':memory:');
  try {
    const d = new Discovery(archive); await seed(d, 'sample');
    const library = new ReadingLibrary(archive);
    const sample = structuredClone(READING_ARTICLES[0]);
    const sourceText = sample.paragraphs.join(' ');
    (await d.db.prepare('UPDATE article_candidates SET body_text=?,body_hash=? WHERE id=?').run(sourceText, fingerprint(sourceText), 'sample'));
    const output = { ...sample, questions: sample.questions.map(([english, korean, hint]) => ({ english, korean, hint })), vocabulary: sample.vocabulary.map(([expression, meaning]) => ({ expression, meaning })), evidence: ['Imagine being stuck on a problem', 'walking helped people generate possibilities'] };
    assert.throws(() => validateReading({ ...output, evidence: ['A completely fabricated quote', 'Another unsupported invented quote'] }, sourceText), /invalid_reading/);
    let calls = 0;
    const client = { responses: { create: async () => { calls++; return { status: 'completed', output_text: JSON.stringify(output) }; } } };
    const editor = new ReadingEditor(d, library, client);
    const first = await editor.prepare('sample');
    assert.equal(first.article.candidateId, 'sample'); assert.equal(first.cached, false);
    assert.equal(first.article.source.url, 'https://www.nasa.gov/sample/');
    assert.deepEqual(first.article.questions, sample.questions);
    const restored = new ReadingLibrary(archive);
    assert.equal((await restored.get(first.article.id)).title, sample.title);
    const second = await new ReadingEditor(d, restored, client).prepare('sample');
    assert.equal(second.cached, true); assert.equal(calls, 1);
  } finally { (await archive.close()); }
});
test('revision is stored separately and never changes the assessed original', async () => {
  const archive = new WritingArchive(':memory:');
  try {
    const d = new Discovery(archive);
    const entry = validateSubmission({ date: '2026-12-07', topicId: 'small-change', title: 'A change', answers: ['I want to change my morning routine because I spend too much time on my phone. Tomorrow I will try to read a book before breakfast and take a short walk outside.', '', '', ''] });
    (await archive.saveOriginal(entry));
    await assert.rejects(async () => (await d.saveRevision({ entryId: entry.id, content: 'A new sentence.' })), /invalid_revision/);
    (await archive.saveReview(entry.id, { scores: {} }, 'test'));
    (await d.saveRevision({ entryId: entry.id, content: 'I would like to read before breakfast.' }));
    assert.equal((await archive.get(entry.id)).content, entry.content);
    assert.equal((await d.db.prepare('SELECT content FROM writing_revisions WHERE entry_id=?').get(entry.id)).content, 'I would like to read before breakfast.');
  } finally { (await archive.close()); }
});
