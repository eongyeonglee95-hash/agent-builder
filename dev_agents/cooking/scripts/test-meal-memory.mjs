import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { citedAnswer, prepareMealQuery } from '../lib/meal-memory.mjs';

const now = new Date('2026-12-15T20:00:00+09:00');
const note = { id:'meal-3', title:'가지구이', date:'2026-12-14T16:01:00Z',
  actual:'팬에 구웠다.', next:'다음엔 가지를 더 얇게 썰자.', familyNotes:[{name:'가족',note:'껍질이 질겼다.'}] };

test('Korean calendar, notes from older versions, all meals on a date, and verbatim evidence', () => {
  const old = {id:'old',date:'2026-12-14',recipeSnapshot:{title:'파전'},tags:['조금 짜요']};
  const entries = [note,old,null,{note:'제목·날짜 없음'}];
  const recent = prepareMealQuery(entries, '오늘 가지구이 반응은?', now).records;
  assert.deepEqual(recent.map(d => d.id), ['meal-3']);
  assert.equal(recent[0].date, '2026-12-15');
  assert.equal(prepareMealQuery(entries, '어제 파전은 어땠지?', now).records[0].fields[0].value, '조금 짜요');
  assert.deepEqual(prepareMealQuery(entries, '어제 가지구이 어땠어?', now).direct.sources, []);
  assert.equal(prepareMealQuery(entries,'리소토를 지난번에 만들고 남긴 말이 있어?',now).direct.status,'missing');
  const many = Array.from({length:7}, (_, i) => ({...note,id:'meal-'+i}));
  assert.equal(prepareMealQuery(many, '오늘 먹은 음식 전부 알려줘', now).direct.sources.length, 7);
  assert.match(prepareMealQuery(entries, '지난주에 미역국 몇 번 끓였어?', now).direct.answer,/0건/);
  assert.equal(prepareMealQuery(entries,'오늘 가지구이 다시 만들 건데 지난번에 뭐랬지?',now).records.length,1);
  const response = citedAnswer({status:'found',ids:[1],quotes:['더 얇게 썰자.']},recent);
  assert.ok(response.sources[0].fields.some(f => f.label === '다음에 기억할 점' && f.value === note.next));
  assert.ok(response.answer.includes(note.next));
  assert.ok(!citedAnswer({status:'found',ids:[1],quotes:['존재하지 않는 인용문']},recent).answer.includes('존재하지 않는'));
  assert.throws(()=>citedAnswer({status:'found',ids:[9]},recent),/memory_model_failed/);
});

test('family API reads the latest SQLite version and discards an answer if the memo changes during inference', async t => {
  const data = await mkdtemp(join(tmpdir(),'meal-memory-api-'));
  t.after(()=>rm(data,{recursive:true,force:true}));
  let received, hold, release;
  const model = createServer(async (req,res) => {
    let body = '';
    for await (const chunk of req) body+=chunk;
    received = JSON.parse(JSON.parse(body).messages[1].content);
    if (hold) { hold(); await new Promise(resolve=>{release=resolve}); }
    res.setHeader('content-type','application/json');
    res.end(JSON.stringify({choices:[{message:{content:JSON.stringify({status:'found',ids:[1],quotes:[note.next]})}}]}));
  });
  model.listen(0,'127.0.0.1'); await once(model,'listening');
  t.after(()=>{model.closeAllConnections();model.close()});
  const app=spawn(process.execPath,['server.mjs'],{cwd:new URL('../',import.meta.url),env:{...process.env,NODE_ENV:'test',HOST:'127.0.0.1',PORT:'0',
    FAMILY_PASSCODE:'fixture-only',DATA_DIR:data,MEAL_MEMORY_MODEL_PORT:String(model.address().port)},stdio:['ignore','pipe','inherit']});
  t.after(async()=>{if(app.exitCode===null&&app.signalCode===null){const exited=once(app,'exit');app.kill();await exited}});
  const [message]=await once(app.stdout,'data');
  const base=message.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  let cookie='';
  const post=(url,data,method='POST')=>fetch(base+url,{method,headers:{'content-type':'application/json',cookie},body:JSON.stringify(data)});
  const ask=()=>post('/api/meal-memory',{question:'가지구이 다음에는 어떻게 하기로 했지?'});
  assert.equal((await ask()).status,401);
  const login=await post('/api/login',{passcode:'fixture-only'});
  cookie=login.headers.get('set-cookie').split(';')[0];
  assert.equal((await post('/api/meal-memory',{question:'  '})).status,400);
  assert.equal((await post('/api/state/entries',{base:0,data:[{...note,date:new Date(Date.now()-86400000).toISOString(),photo:'unrelated image',privateField:'omit this'}]},'PUT')).status,200);
  const first=await (await ask()).json();
  assert.equal(first.sources[0].id,note.id);
  assert.equal(received.records.length,1);
  assert.doesNotMatch(JSON.stringify(received.records),/unrelated image|omit this/);
  let started;const waiting=new Promise(resolve=>{started=resolve});hold=started;
  const pending=ask();
  await waiting;
  assert.equal((await ask()).status,429);
  assert.equal((await post('/api/state/entries',{base:1,data:[]},'PUT')).status,200);
  release();
  assert.equal((await pending).status,409);
  assert.equal((await (await ask()).json()).status,'missing');
});

test('saved recipes use the current pantry, family rules, and the most recent matching memo', async () => {
  const { Store }=await import('../lib/store.mjs');
  const { planQuestion, MealMemory }=await import('../lib/meal-memory.mjs');
  const store=new Store(':memory:');
  try {
    const recipe={id:'mine-1',title:'연근구이',ingredients:[{name:'연근'},{name:'소금'}],steps:[{text:'팬에 굽는다.'}]};
    store.write('recipes',0,[recipe,{...recipe,id:'mine-2',title:'연근땅콩무침',ingredients:[{name:'연근'},{name:'땅콩'}]}]);
    store.write('entries',0,[{...note,title:'연근구이',next:'다음엔 얇게 썰자.'}]);
    store.write('family',0,{members:[{name:'아이',allergens:['땅콩'],allergyStatus:'specified'}]});
    store.write('pantry',0,{ingredients:[{name:'연근',useBy:'2026-12-15'},{name:'땅콩'}],staples:['소금']});
    const ask=q=>planQuestion(store,q,now).direct;
    assert.equal(planQuestion(store,'지난번 연근구이에서 아이가 골라낸 게 뭐였지?',now).direct,null);
    const menu=ask('오늘까지인 재료로 요리 추천해 줘. 지난번 반응도 알려줘.');
    assert.match(menu.answer,/연근구이/);assert.ok(!menu.sources.some(s=>s.id==='mine-2'));
    assert.ok(menu.sources.some(s=>s.type==='meal'));
    assert.match(ask('연근땅콩무침은 아이랑 먹어도 괜찮아?').answer,/제외/);
    assert.match(ask('냉장고에 뭐 있어?').answer,/연근/);
    store.write('pantry',1,{ingredients:[{name:'연근',useBy:'2026-12-14'}],staples:[]});
    assert.equal(ask('오늘까지인 재료로 요리 추천해 줘').status,'missing');
    assert.match(ask('연근구이 재료 다 있어?').answer,/소금/);
    store.write('recipes',1,[]);
    assert.equal(ask('연근구이 레시피에는 뭐가 들어가?').status,'missing');
    assert.throws(()=>new MealMemory({MEAL_MEMORY_MODEL_ORIGIN:'http://example.org'}));
  } finally { store.close(); }
});
