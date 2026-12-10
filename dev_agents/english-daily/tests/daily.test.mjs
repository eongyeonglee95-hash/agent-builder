import test from 'node:test';
import assert from 'node:assert/strict';
import { DailySentence, cleanAnswer } from '../lib/daily.mjs';
import { SENTENCES, koreaDay, sentenceFor } from '../lib/sentences.mjs';
import { familyConfiguration, createFamilyAuth } from '../lib/family.mjs';

const reply = { note: { accuracy: 80, better: 'I do not feel like doing anything today.', why: 'want to 대신 feel like를 쓰면 자연스러워요.' }, versions: [{ label: 'a', en: 'I do not want to do anything today.', why: '쉬운 말' }, { label: 'b', en: "I don't feel like doing anything today.", why: '흔한 말' }, { label: 'c', en: "I'm not up for anything today.", why: '친구끼리' }] };
const client = calls => ({ responses: { create: async request => { calls.push(request); return { status: 'completed', output_text: JSON.stringify(reply) }; } } });
const me = { id: 'm1', name: '나' }, partner = { id: 'm2', name: '남편' };

test('the day follows Korean midnight and every day has a sentence', () => {
  assert.equal(koreaDay(Date.parse('2026-12-10T14:59:00Z')), '2026-12-10');
  assert.equal(koreaDay(Date.parse('2026-12-10T15:00:00Z')), '2026-12-11');
  assert.ok(SENTENCES.length >= 100 && new Set(SENTENCES).size === SENTENCES.length);
  assert.notEqual(sentenceFor('2026-12-10'), sentenceFor('2026-12-11'));
  assert.ok(SENTENCES.includes(sentenceFor('1969-12-31')));
});

test('other answers open only after writing, and the first line stays', async () => {
  const calls = [], daily = new DailySentence({ filename: ':memory:', client: client(calls), now: () => Date.parse('2026-12-10T03:00:00Z') });
  await daily.answer(partner, 'I hate everything today.');
  const before = await daily.view(me);
  assert.deepEqual([before.mine, before.others, before.versions, before.waiting], [null, null, null, 1]);
  const after = await daily.answer(me, '  I want do nothing today. ');
  assert.equal(after.mine.text, 'I want do nothing today.');
  assert.deepEqual(after.mine.note, reply.note);
  assert.deepEqual(after.others, [{ name: '남편', text: 'I hate everything today.' }]);
  assert.deepEqual(after.versions.map(item => item.label), ['쉬운 말', '자연스러운 말', '원어민다운 말']);
  assert.equal(JSON.parse(calls.at(-1).input).learner, 'I want do nothing today.');
  const again = await daily.answer(me, 'A different line.');
  assert.equal(again.mine.text, 'I want do nothing today.');
  assert.equal(calls.length, 2);
  await daily.close();
});

test('a failed AI call keeps the line and can be retried', async () => {
  let limit = true;
  const calls = [], daily = new DailySentence({ filename: ':memory:', client: client(calls) });
  const authorize = async () => { if (limit) throw new Error('daily_limit'); };
  const first = await daily.answer(me, 'I am lazy today.', authorize);
  assert.deepEqual([first.failed, first.mine.note, first.versions], ['limit', null, null]);
  limit = false;
  const second = await daily.answer(me, 'I am lazy today.', authorize);
  assert.equal(second.failed, false);
  assert.ok(second.mine.note && second.versions);
  await daily.close();
});

test('only visible lines can be kept, and the book lists past days', async () => {
  const daily = new DailySentence({ filename: ':memory:', client: client([]) });
  await daily.answer(partner, 'No energy at all.');
  const day = (await daily.view(me)).day;
  await assert.rejects(daily.keep(me, { day, text: 'No energy at all.' }), /invalid_submission/);
  await daily.answer(me, 'I am tired of all.');
  assert.deepEqual((await daily.keep(me, { day, text: 'No energy at all.' })).kept, ['No energy at all.']);
  await assert.rejects(daily.keep(me, { day, text: 'made up' }), /invalid_submission/);
  const book = await daily.book(me);
  assert.deepEqual(book.days[0].kept, [{ text: 'No energy at all.', source: '남편' }]);
  assert.deepEqual((await daily.keep(me, { day, text: 'No energy at all.', on: false })).kept, []);
  assert.throws(() => cleanAnswer('한글만'), /daily_answer/);
  await daily.close();
});

test('family login needs the passcode, then a name, and the cookie names the member', async () => {
  assert.deepEqual(familyConfiguration({}), { enabled: false });
  assert.throws(() => familyConfiguration({ FAMILY_PASSCODE: 'short', FAMILY_MEMBERS: 'a' }));
  assert.throws(() => familyConfiguration({ FAMILY_PASSCODE: 'long-enough-1', FAMILY_MEMBERS: 'a,b', APP_URL: 'http://example.com' }));
  let time = Date.parse('2026-12-10T00:00:00Z');
  const config = familyConfiguration({ FAMILY_PASSCODE: 'long-enough-1', FAMILY_MEMBERS: '아내, 남편', APP_URL: 'https://haru.example' });
  const auth = createFamilyAuth(config, () => time);
  assert.throws(() => auth.login({ passcode: 'wrong' }), /family_passcode/);
  assert.deepEqual(auth.login({ passcode: 'long-enough-1' }), { members: ['아내', '남편'] });
  const { user, cookie } = auth.login({ passcode: 'long-enough-1', member: 1 });
  assert.deepEqual(user, { id: 'm2', email: '남편', name: '남편' });
  assert.match(cookie, /HttpOnly; SameSite=Lax; Max-Age=\d+; Secure$/);
  const header = cookie.split(';')[0];
  assert.deepEqual(await auth.authenticate({ headers: { cookie: `x=1; ${header}` } }), user);
  await assert.rejects(auth.authenticate({ headers: { cookie: header.replace(/=1\./, '=0.') } }), /authentication_required/);
  await assert.rejects(auth.authenticate({ headers: {} }), /authentication_required/);
  time += 181 * 86400000;
  await assert.rejects(auth.authenticate({ headers: { cookie: header } }), /authentication_required/);
  const other = createFamilyAuth({ ...config, passcode: 'another-code-2' }, () => Date.parse('2026-12-10T00:00:00Z'));
  await assert.rejects(other.authenticate({ headers: { cookie: header } }), /authentication_required/);
  for (let i = 0; i < 10; i++) assert.throws(() => other.login({ passcode: 'nope' }), /family_passcode/);
  assert.throws(() => other.login({ passcode: 'another-code-2' }), /family_locked/);
});
