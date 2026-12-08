import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { PostgresDatabase } from '../lib/database.mjs';
import { WritingArchive, validateSubmission } from '../lib/archive.mjs';
import { ReadingLibrary } from '../lib/readings.mjs';
import { Discovery } from '../lib/discovery.mjs';

const alice='11111111-1111-4111-8111-111111111111', bob='22222222-2222-4222-8222-222222222222';
export async function cloudFixture() {
  const database=new PGlite();
  await database.exec(`CREATE ROLE authenticated; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    GRANT USAGE ON SCHEMA auth TO authenticated; INSERT INTO auth.users VALUES ('${alice}'),('${bob}');`);
  await database.exec(await readFile(new URL('../supabase/migrations/001_english_daily.sql',import.meta.url),'utf8'));
  let tail=Promise.resolve();
  const pool={async connect(){const prior=tail;let release;tail=new Promise(r=>{release=r});await prior;return{query:(...args)=>database.query(...args),release};}};
  return {database,pool,a:new PostgresDatabase(pool,alice),b:new PostgresDatabase(pool,bob)};
}
const submission=(text='I enjoy walking near my home every morning.')=>validateSubmission({date:'2026-12-08',topicId:'daily',title:'My daily walk',answers:[text,'','',''],hintsUsed:[]});

test('Postgres RLS isolates identical entry IDs, retrieval, preferences, and direct writes',async()=>{
  const f=await cloudFixture();
  try {
    const a=new WritingArchive(null,f.a),b=new WritingArchive(null,f.b),original=submission();
    await a.saveOriginal(original);
    assert.equal(await b.get(original.id),undefined);
    await b.saveOriginal(submission('I read a book before breakfast every morning.'));
    assert.equal((await a.get(original.id)).content,original.content);
    await assert.rejects(a.saveOriginal(submission('I changed this saved original completely.')),/original_conflict/);
    await assert.rejects(f.a.prepare('UPDATE writing SET user_id=? WHERE id=?').run(bob,original.id));
    assert.equal((await f.b.prepare('SELECT * FROM writing').all()).length,1);
    const da=new Discovery(a),db=new Discovery(b);await Promise.all([da.ready,db.ready]);
    const preferences={categories:['science'],keywords:['moon'],excluded:[],publishers:[],difficulty:'easy'};
    await da.savePreferences(preferences);
    assert.deepEqual((await db.preferences()).keywords,[]);
    assert.deepEqual((await da.preferences()).keywords,['moon']);
    const readings=new ReadingLibrary(a);await readings.ready;assert.equal((await readings.list()).length,8);
    const otherReadings=new ReadingLibrary(b);await otherReadings.ready;assert.equal((await otherReadings.list()).length,8);
    await f.a.transaction(async()=>{
      await f.a.prepare('UPDATE reader_preferences SET payload=? WHERE id=1').run(JSON.stringify({...preferences,keywords:['rollback']}));
      throw new Error('rollback');
    }).catch(e=>assert.equal(e.message,'rollback'));
    assert.deepEqual((await da.preferences()).keywords,['moon']);
  } finally {await f.database.close();}
});

test('cloud drafts reject stale device writes and preserve both users; AI caps are atomic',async()=>{
  const {Notebook}=await import('../lib/notebook.mjs');
  const {UsageBudget}=await import('../lib/usage.mjs');
  const f=await cloudFixture();
  try{
    const a=new WritingArchive(null,f.a),b=new WritingArchive(null,f.b),na=new Notebook(a),nb=new Notebook(b);
    const value={date:'2026-12-08',topicId:'daily',answers:['My first draft.','','',''],hintsUsed:[],visibleQuestions:1};
    const id='2026-12-08:daily';
    const first=await na.save({id,value,revision:0});assert.equal(first.revision,1);
    assert.deepEqual(await nb.list(),[]);
    const second=await na.save({id,value:{...value,answers:['A newer device draft.','','','']},revision:1});assert.equal(second.revision,2);
    const stale=await na.save({id,value,revision:1});assert.equal(stale.conflict,true);assert.equal(stale.value.answers[0],'A newer device draft.');
    assert.equal((await na.list())[0].revision,2);
    await assert.rejects(f.b.prepare('INSERT INTO notebook_entries (id,payload,revision,updated_at,user_id) VALUES (?,?,1,?,?)').run('stolen','{}','now',alice));
    const ua=new UsageBudget(a,{review:2,reading:1}),ub=new UsageBudget(b,{review:2,reading:1});
    const results=await Promise.allSettled(Array.from({length:5},()=>ua.use('review','2026-12-08')));
    assert.equal(results.filter(r=>r.status==='fulfilled').length,2);
    assert.equal(await ub.use('review','2026-12-08'),1);
    assert.equal(await ua.use('review','2026-12-09'),1);
  }finally{await f.database.close();}
});
