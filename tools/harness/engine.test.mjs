import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { openQueue, validate, overlaps } from './engine.mjs';
import { plan, simulate } from './simulate.mjs';

const first='1'.repeat(40), second='2'.repeat(40), third='3'.repeat(40);
const submitted = {revision:second, files:['mobile/sync.js'], test:'unit', passed:true};
const passed = {revision:second, evidence:'phone test', passed:true};
function queue(t, extra={}, clock) {
  const q=openQueue(':memory:',{...plan,...extra},first,clock);
  t.after(()=>q.close());
  return q;
}
test('scopes cannot include other projects, admin files, duplicate IDs or cyclic dependencies',()=>{
  for(const override of [{writes:['../file']},{writes:['/etc']},{writes:['TASKS.md']},
    {writes:['reviews/A-16.json']},{writes:['Tasks.md']},{writes:['.GIT/config']},{after:['A-17']},{id:'A-17'}]){
    const input=structuredClone(plan);
    Object.assign(input.jobs[0],override);
    assert.throws(()=>validate(input));
  }
  assert.equal(overlaps(['mobile'],['mobile/sync.js']),true);
  assert.equal(overlaps(['Mobile'],['mobile/SYNC.js']),true);
  assert.equal(overlaps(['작업'],['작업/결과'.normalize('NFD')]),true);
  assert.equal(overlaps(['mobile'],['mobile-test']),false);
});
test('parallel processes share a claim, and reopening the same queue preserves it',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'harness-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'queue.sqlite');
  const q=openQueue(file,plan,first);q.close();
  const run=promisify(execFile);
  const attempt=async i=>{
    const code="import {openQueue} from '"+new URL('./engine.mjs',import.meta.url)+"';"+
      'const q=openQueue('+JSON.stringify(file)+','+JSON.stringify(plan)+','+JSON.stringify(first)+');'+
      'console.log(q.claim("data","worker-'+i+'")?.id || "none");q.close();';
    return (await run(process.execPath,['--input-type=module','-e',code])).stdout.trim();
  };
  const ids=await Promise.all([1,2,3,4].map(attempt));
  assert.deepEqual(ids.sort(),['A-16','none','none','none']);
  const resumed=openQueue(file,plan,first);
  assert.equal(resumed.snapshot().used,1); resumed.close();
  assert.throws(()=>openQueue(file,plan,second),/plan or base/);
});
test('only the allowed file set can be submitted',t=>{
  for (const path of ['mobile/sync.js/../app.js','mobile/app.js','../TASKS.md']){
    const q=queue(t);
    const job=q.claim('data','alex');
    q.submit(job.lease,{...submitted,files:[path]});
    assert.equal(q.snapshot().jobs[0].state,'blocked');
    assert.equal(q.claim('qa','peer'),null);
  }
});
test('directory lock persists during review and only the exact approved revision advances',t=>{
  const jobs=structuredClone(plan.jobs);
  jobs[1].writes=['mobile'];
  const q=queue(t,{jobs});
  const job=q.claim('data','alex');
  assert.equal(q.claim('ui','bea'),null);
  q.submit(job.lease,submitted);
  assert.throws(()=>q.submit(job.lease,submitted),/stale/);
  assert.equal(q.claim('qa','alex'),null);
  const qa=q.claim('qa','peer');
  assert.equal(q.claim('ui','bea'),null);
  assert.throws(()=>q.review(qa.lease,{...passed,revision:first}),/match/);
  q.review(qa.lease,passed);
  assert.equal(q.claim('ui','bea'),null);
  const proof={revision:second,parent:first,result:third,check:'combined'};
  assert.throws(()=>q.integrate(job.id,{...proof,parent:third}),/fresh/);
  q.integrate(job.id,proof);
  assert.equal(q.claim('ui','bea').id,'A-17.test');
});
test('a new developer cannot make the previous developer an independent reviewer',t=>{
  const q=queue(t);
  const old=q.claim('data','alex');
  q.submit(old.lease,{...submitted,passed:false});
  const next=q.claim('data','bea');
  q.submit(next.lease,{...submitted,revision:third});
  assert.equal(q.claim('qa','alex'),null);
  assert.equal(q.claim('qa','peer').revision,third);
});
test('expired worker cannot write or be silently replaced',t=>{
  let now=0;
  const jobs=structuredClone(plan.jobs);
  jobs[1].writes=['mobile'];
  const q=queue(t,{jobs,leaseSeconds:5},()=>now);
  const job=q.claim('data','dev');
  now=3000;q.heartbeat(job.lease);
  now=6000;assert.equal(q.snapshot().jobs[0].state,'building');
  now=9000;assert.throws(()=>q.submit(job.lease,submitted),/stale/);
  assert.equal(q.claim('data','other'),null);
  assert.equal(q.claim('ui','other'),null);
  assert.equal(q.snapshot().jobs[0].state,'blocked');
});
test('pause and total allocation cap stop new work',t=>{
  const q=queue(t,{limit:1});
  q.pause(true);assert.equal(q.claim('data','dev'),null);
  q.pause(false);const dev=q.claim('data','dev');
  q.submit(dev.lease,submitted);assert.equal(q.claim('qa','peer'),null);
  assert.equal(q.snapshot().used,1);
});
test('failed unit tests count toward the same limit and expose reproduction notes',t=>{
  const q=queue(t);
  for(let i=0;i<3;i++){
    const job=q.claim('data','dev');
    assert.equal(job.notes.length,i);
    q.submit(job.lease,{...submitted,passed:false,test:'reopen fixture'});
  }
  assert.equal(q.claim('data','dev'),null);
  assert.equal(q.snapshot().jobs[0].state,'blocked');
});
test('all demo paths run against the dispatcher; human steps never self-complete',()=>{
  for(const mode of ['retry','pass','block','timeout']){
    const last=simulate(mode).at(-1);
    assert.equal(last.jobs[0].state,['timeout','block'].includes(mode)?'blocked':'integrated');
    assert.equal(last.jobs[0].failures,({retry:1,pass:0,block:3,timeout:0})[mode]);
    assert.equal(last.jobs[0].notes.length,last.jobs[0].failures);
    last.jobs[0].notes.forEach((note,i)=>{
      assert.equal(note.attempt,i+1);
      assert.match(note.reason,/재접속/);
    });
    assert.equal(last.jobs.at(-1).state,['timeout','block'].includes(mode)?'waiting':'human');
  }
});
