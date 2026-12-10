import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Thumbnails, thumbnailPrompt, thumbnailShape } from '../lib/thumbnails.mjs';

const article = { id: 'abc123', title: 'A quiet  street\nin winter', summary: 'Snow and lamps.', category: 'travel' };
const image = Buffer.alloc(2000, 7).toString('base64');

test('thumbnail prompt carries the story and distinguishes conceptual art from evidence', () => {
  const prompt = thumbnailPrompt(article);
  assert.match(prompt, /"A quiet street in winter"/);
  assert.match(prompt, /teal|ocean blue/);
  assert.match(prompt, /not evidence/);
  assert.match(prompt, /No text/);
  assert.match(prompt, /no identifiable people/);
});

test('a thumbnail is created once, within budget, and unknown or unsafe ids are refused', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'thumbs-'));
  try {
    let calls = 0, charged = 0;
    const client = { images: { generate: async request => { calls++; assert.equal(request.quality, 'low'); assert.equal(request.output_format, 'webp'); return { data: [{ b64_json: image }] }; } } };
    const thumbnails = new Thumbnails({ dir, client, discovery: { get: async id => id === article.id ? article : null } });
    thumbnails.authorizeUsage = async () => { charged++; };
    assert.equal(await thumbnails.read(article.id), null);
    const [first, second] = await Promise.all([thumbnails.generate(article.id), thumbnails.generate(article.id)]);
    assert.deepEqual([first.created, second.created], [true, true]);
    assert.equal((await thumbnails.generate(article.id)).created, false);
    assert.equal(calls, 1); assert.equal(charged, 1);
    assert.equal((await thumbnails.read(article.id)).length, 2000);
    await assert.rejects(thumbnails.generate('missing'), /invalid_candidate/);
    await assert.rejects(thumbnails.read('../secret'), /invalid_candidate/);
    assert.ok([0, 1, 2].includes(thumbnailShape(article.id)));
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('a refused request is not retried and a limit stops creation before any provider call', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'thumbs-'));
  try {
    let calls = 0;
    const client = { images: { generate: async () => { calls++; throw Object.assign(new Error('refused'), { status: 400, code: 'invalid_value' }); } } };
    const thumbnails = new Thumbnails({ dir, client, discovery: { get: async () => article } });
    const quiet = console.error; console.error = () => {};
    try {
      await assert.rejects(thumbnails.generate(article.id), /thumbnail_unavailable/);
      await assert.rejects(thumbnails.generate(article.id), /thumbnail_unavailable/);
    } finally { console.error = quiet; }
    assert.equal(calls, 1);
    const limited = new Thumbnails({ dir, client, discovery: { get: async () => article } });
    limited.authorizeUsage = async () => { throw new Error('daily_limit'); };
    await assert.rejects(limited.generate('other-id'), /daily_limit/);
    assert.equal(calls, 1);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
