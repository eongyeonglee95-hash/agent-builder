// Use only the synthetic fixture in docs/rag-questions.md. The answer key is
// read by the evaluator; neither the retrieval function nor the model sees it.
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Store } from '../lib/store.mjs';
import { MealMemory, planQuestion } from '../lib/meal-memory.mjs';

import { fixtureTime, memoryFixture, seedMemory } from './meal-memory-fixture.mjs';

const fixture = await readFile(new URL('../docs/rag-questions.md', import.meta.url), 'utf8');
const rows = fixture.split('\n').filter(line => line.startsWith('|')).map(line => line.slice(1,-1).split('|').map(c => c.trim()));
const family = await memoryFixture();
const questions = rows.filter(([id,,evidence]) => /^\d{2}$/.test(id) && /^(?:[MPFRX]\d{2}|없음)/.test(evidence));
assert.equal(questions.length, 30);
assert.equal(family.entries.length, 12);
assert.equal(family.recipes.length, 6);
const now = fixtureTime;
const root = await mkdtemp(path.join(tmpdir(), 'hankki-memory-eval-'));
const store = new Store(path.join(root, 'family'));
const other = new Store(path.join(root, 'other'));
const memory = new MealMemory(process.env);
const searchOnly = process.argv.includes('--search-only');
try {
  if (!searchOnly && !memory.enabled) throw new Error('로컬 모델 포트를 MEAL_MEMORY_MODEL_PORT로 지정하거나 --search-only를 사용하세요.');
  const original = family.entries;
  seedMemory(store, family);
  let entries = original;
  other.write('entries', 0, family.otherEntries);
  for (const [id, question, expected] of questions) {
    if (id === '04') entries = original.map(e => e.id === 'M02' ? {...e, note:'고춧가루는 그대로 두고 아이 몫에만 물 세 숟갈을 더하자.'} : e);
    if (id === '05') entries = entries.filter(e => e.id !== 'M02');
    if (id === '07') entries = original;
    if (['04','05','07'].includes(id)) store.write('entries', store.versions().entries, entries);
    const start = performance.now();
    const { records:candidates, direct } = planQuestion(store, question, now);
    const ids = candidates.map(item => item.id);
    const key = source => ({'family:exclusions':'F01','pantry:staples':'P02','pantry:ingredients':'P01'})[source.id] || source.id;
    const exact = entries.filter(e => question.includes(e.title)).sort((a,b) => b.date.localeCompare(a.date)).slice(0,5).map(e => e.id);
    assert.ok(ids.every(key => !key.startsWith('X')));
    if (id === '04') assert.ok(!JSON.stringify(candidates).includes('고춧가루를 절반'));
    if (id === '05' || id === '06') assert.ok(!ids.includes('M02'));
    const result = searchOnly ? null : await memory.ask(store, question, now);
    const required = expected.match(/[MPFRX]\d{2}/g) || [];
    const allFound = found => required.length ? required.every(key => found.includes(key)) : null;
    console.log(JSON.stringify({ id, question, required, exact, baselineHit:allFound(exact), candidates:ids,
      directSources:direct?.sources.map(key) || [], searchHit:allFound(direct ? direct.sources.map(key) : ids), status:result?.status, cited:result?.sources.map(key), answer:result?.answer,
      ms:Math.round(performance.now()-start) }));
  }
} finally {
  store.close(); other.close();
  await rm(root,{recursive:true,force:true});
}
