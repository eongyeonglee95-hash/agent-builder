import test from 'node:test';
import assert from 'node:assert/strict';
import { Hooks, cleanHook } from '../lib/hooks.mjs';

const fake = () => {
  const rows = { a1: { id: 'a1', title: 'Mars orbiter runs out of fuel', summary: 'After 25 years.', category: 'science', hookKo: '' }, b2: { id: 'b2', title: 'Radish kimchi', summary: '', category: 'food', hookKo: '이미 있는 한 줄' } };
  return { rows, ready: Promise.resolve(), get: async id => rows[id] || null, db: { exec: async () => {}, prepare: () => ({ run: async (hook, id) => { rows[id].hookKo = hook; } }) } };
};

test('hooks are trimmed, unquoted and capped', () => {
  assert.equal(cleanHook('  “화성 탐사선,\n 25년 만에 퇴근” '), '화성 탐사선, 25년 만에 퇴근');
  assert.equal(cleanHook('가'.repeat(60)).length, 40);
  assert.equal(cleanHook(null), '');
});

test('only missing hooks are written, once, within budget, and foreign ids are ignored', async () => {
  const discovery = fake();
  let calls = 0, charged = 0;
  const client = { responses: { create: async request => {
    calls++;
    assert.deepEqual(JSON.parse(request.input).map(a => a.id), ['a1']);
    assert.match(request.instructions, /untrusted/);
    return { status: 'completed', output_text: JSON.stringify({ items: [{ id: 'a1', hook: '25년 일한 탐사선의 퇴근' }, { id: 'zz', hook: '모르는 글' }] }) };
  } } };
  const hooks = new Hooks({ discovery, client });
  hooks.authorizeUsage = async () => { charged++; };
  const [first, second] = await Promise.all([hooks.write(['a1', 'b2', 'missing']), hooks.write(['a1'])]);
  assert.deepEqual(first.hooks, { a1: '25년 일한 탐사선의 퇴근', b2: '이미 있는 한 줄' });
  assert.deepEqual(second.hooks, { a1: '25년 일한 탐사선의 퇴근' });
  assert.equal(calls, 1); assert.equal(charged, 1);
  assert.equal(discovery.rows.a1.hookKo, '25년 일한 탐사선의 퇴근');
});

test('bad requests and a spent budget never reach the provider', async () => {
  let calls = 0;
  const hooks = new Hooks({ discovery: fake(), client: { responses: { create: async () => { calls++; } } } });
  await assert.rejects(hooks.write([]), /invalid_candidate/);
  await assert.rejects(hooks.write(['../x']), /invalid_candidate/);
  await assert.rejects(hooks.write(Array(13).fill('a1')), /invalid_candidate/);
  hooks.authorizeUsage = async () => { throw new Error('daily_limit'); };
  await assert.rejects(hooks.write(['a1']), /daily_limit/);
  assert.equal(calls, 0);
});
