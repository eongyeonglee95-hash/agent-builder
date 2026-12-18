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
  const why = citedAnswer({status:'partial',gap:'reason',ids:[1]},[
    {...recent[0],fields:[{label:'남긴 말',value:'버섯이 질겨서 아이가 남겼다.'}]}
  ],'아이가 버섯을 왜 남겼지?');
  assert.equal(why.status,'partial');
  assert.match(why.answer,/버섯이 질겨서 아이가 남겼다/);
  assert.doesNotMatch(why.answer,/찾지 못했|적혀 있지/);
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

test('first-use menu retrieval and meal-day constraints apply before AI selection', async () => {
  const { Store } = await import('../lib/store.mjs');
  const { planQuestion } = await import('../lib/meal-memory.mjs');
  const { mealTiming, menuResult, statedWeather } = await import('../lib/menu-retrieval.mjs');
  const { seedMemory, memoryFixture } = await import('./meal-memory-fixture.mjs');
  const store = new Store(':memory:');
  try {
    const ask = question => planQuestion(store,question,now);
    const hot = ask('날씨가 너무 덥다').menu;
    assert.ok(hot.menus.length && hot.menus.length <= 3);
    assert.ok(hot.menus.every(r=>!r.personal && r.fit && !r.configured && /냉|콩국수/.test(r.recipe.title)));
    assert.ok(ask('뭐 먹지?').menu.menus.length);
    const noStock = menuResult({choice:1,step:'없는 문장'},hot);
    assert.deepEqual(noStock.sources.map(s=>s.type),['public-recipe']);
    assert.doesNotMatch(noStock.answer,/없는 문장|등록된 재료로/);
    assert.throws(()=>menuResult({choice:4},hot),/memory_model_failed/);
    assert.equal(ask('내일 날씨에 맞는 메뉴 추천해 줘').direct.status,'scope');
    assert.equal(ask('내일 비가 올까? 뭐 먹지?').direct.status,'scope');
    assert.equal(statedWeather('비가 오지 않을 때'),'');
    assert.equal(statedWeather('갈비가 오는 날'),'');
    assert.equal(statedWeather('덥지 않아'),'');
    const kstNewYear = new Date('2026-12-30T15:00:00Z');
    assert.equal(mealTiming('내일 저녁',kstNewYear).date,'2027-01-01');
    assert.equal(mealTiming('오늘까지인 재료로 내일 요리',kstNewYear).dueDate,'2026-12-31');
    seedMemory(store,await memoryFixture());
    const rainy = ask('내일 비가 올꺼같네. 뭐 해먹지').menu;
    assert.ok(rainy.menus.every(r=>r.fit && !r.have.includes('두부')));
    assert.equal(rainy.readyAlternative.recipe.id,'R02');
    const readyOnly = ask('내일 냉장고 재료만으로 메뉴 추천해 줘').menu;
    assert.ok(readyOnly.menus.every(r=>r.ready));
    assert.equal(readyOnly.menus[0].recipe.id,'R02');
    assert.equal(ask('오늘까지인 재료로 내일 메뉴 추천해 줘').direct.status,'missing');
    assert.match(ask('내일 간장두부조림 추천해?').direct.answer,/기한/);
    store.write('recipes',1,[{id:'green',title:'대파전',ingredients:[{name:'대파'},{name:'소금'}]},
      {id:'blocked',title:'땅콩전',ingredients:[{name:'땅콩'}]}]);
    store.write('pantry',1,{ingredients:[{name:'땅콩'},{name:'대파',useBy:'2026-12-16'}],staples:['소금']});
    assert.deepEqual(ask('내일 비 오면 뭐 먹지?').menu.menus.map(r=>r.recipe.id),['green']);
  } finally { store.close(); }
});

test('the AI receives only retrieved menu candidates, and changed household data invalidates its choice', async t => {
  const { Store } = await import('../lib/store.mjs');
  const { MealMemory } = await import('../lib/meal-memory.mjs');
  const store = new Store(':memory:');
  t.after(()=>store.close());
  let concurrentEdit = false;
  const model = createServer(async (req,res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const {recipes} = JSON.parse(JSON.parse(body).messages[1].content);
    assert.equal(recipes.length,3);
    assert.ok(recipes.every(r=>r.origin==='식품안전나라'));
    const choice = recipes[1];
    if (concurrentEdit) store.write('family',0,{members:[]});
    res.end(JSON.stringify({choices:[{message:{content:JSON.stringify({choice:choice.choice,step:choice.steps[0]})}}]}));
  });
  model.listen(0,'127.0.0.1'); await once(model,'listening');
  t.after(()=>{model.closeAllConnections();model.close()});
  const memory = new MealMemory({MEAL_MEMORY_MODEL_PORT:model.address().port});
  const first = await memory.ask(store,'날씨가 너무 덥다',now);
  assert.ok(first.sources[0].fields.some(f=>f.label==='조리법' && first.answer.includes(f.value)));
  concurrentEdit=true;
  await assert.rejects(memory.ask(store,'너무 덥다',now),/memory_changed/);
});

test('disliked ingredients filter public and saved menu candidates, including pantry alternatives, while meal records stay searchable', async () => {
  const {Store}=await import('../lib/store.mjs');
  const {planQuestion}=await import('../lib/meal-memory.mjs');
  const {default:family}=await import('../mobile/family.js');
  const {default:recommendations}=await import('../mobile/recommendations.js');
  const store=new Store(':memory:');
  const eggplant={id:'mine',title:'가지냉국',ingredients:[{name:'구운 가지'}],steps:[]};
  const people={members:[{id:'me',dislikedIngredients:['가지','계란']},{id:'other'}]};
  try {
    const sources=q=>planQuestion(store,q,now);
    const hot='날씨가 너무 덥다';
    assert.ok(sources(hot).menu.menus.some(m=>m.recipe.id==='fsk-678'));
    store.write('recipes',0,[eggplant]);
    store.write('pantry',0,{ingredients:[{name:'구운 가지'}]});
    store.write('entries',0,[{...note,title:'가지냉국'}]);
    store.write('family',0,people);
    const menu=sources(hot).menu;
    assert.ok(menu.menus.length && menu.menus.every(m=>m.recipe.id!=='fsk-678' && m.recipe.id!=='mine'));
    assert.ok(!menu.readyAlternative);
    assert.ok(menu.sources.some(s=>s.fields.some(f=>f.label==='싫어하는 재료' && f.value.includes('가지'))));
    assert.match(sources('가지냉국 추천해?').direct.answer,/싫어하는 재료/);
    assert.equal(sources('지난번 가지냉국은 어땠지?').records[0].id,note.id);
    assert.deepEqual(recommendations.rank({recipes:[eggplant],family:people}).items,[]);
    assert.equal(family.assess(eggplant,people).blocked,false);
    assert.deepEqual(family.assess(eggplant,people,['other']).disliked,[]);
    assert.deepEqual(family.assess({ingredients:[{name:'달걀'}]},people).disliked,['계란']);
    assert.deepEqual(family.assess({ingredients:[],steps:[{text:'가지는 얇게 썬다.'}]},people).disliked,['가지']);
    assert.deepEqual(family.assess({ingredients:[{name:'가자미'}]},people).disliked,[]);
    store.write('family',1,{members:[{id:'me',dislikedIngredients:[]}]});
    assert.equal(sources(hot).menu.menus[0].recipe.id,'mine');
  } finally {store.close();}
});

test('a dislike in the question filters this recommendation before AI selection and leaves the family profile untouched', async () => {
  const {Store} = await import('../lib/store.mjs');
  const {planQuestion} = await import('../lib/meal-memory.mjs');
  const {menuResult} = await import('../lib/menu-retrieval.mjs');
  const store=new Store(':memory:');
  const ask=q=>planQuestion(store,q,now);
  const hot='날씨가 너무 덥다';
  try {
    const first=ask(hot+'. 난 가지가 싫어').menu;
    assert.deepEqual(first.questionDislikes,['가지']);
    assert.ok(first.menus.length && first.menus.every(r=>r.fit && r.recipe.id!=='fsk-678'));
    assert.match(menuResult({choice:1},first).answer,/이번 추천에서 뺀 재료 · 가지/);
    assert.equal(store.versions().family,0);
    assert.ok(ask(hot).menu.menus.some(r=>r.recipe.id==='fsk-678'));
    assert.deepEqual(ask(hot+'. 가지는 싫어하지 않아').menu.questionDislikes,[]);
    const recipe=(id,title,names)=>({id,title,ingredients:names.map(name=>({name})),steps:[]});
    store.write('recipes',0,[recipe('eggplant','가지냉국',['구운 가지']),recipe('cuke','오이냉국',['오이']),
      recipe('egg','달걀냉국',['달걀']),recipe('carrot','당근냉국',['당근'])]);
    store.write('family',0,{members:[{name:'가족',dislikedIngredients:['오이']}]});
    store.write('pantry',0,{ingredients:['구운 가지','오이','달걀','당근'].map(name=>({name}))});
    const profile=store.read(['family']);
    const mixed=ask(hot+'. 가지랑 계란은 빼 줘. 당근은 좋아해').menu;
    assert.deepEqual(mixed.questionDislikes,['가지','계란']);
    assert.deepEqual(mixed.menus.map(r=>r.recipe.id),['carrot']);
    assert.match(ask('가지냉국 추천해? 난 가지가 싫어').direct.answer,/이번 질문에서 빼 달라고/);
    assert.equal(ask('저장한 것 중에 가지 빼고 하나 추천해').direct.sources[0].type,'recipe');
    const strict=ask('구운 가지로 내일 먹을 메뉴를 냉장고 재료만으로 추천해. 가지, 당근, 계란은 빼고').direct;
    assert.equal(strict.status,'missing');
    store.write('recipes',1,[recipe('eggplant','가지구이',['구운 가지'])]);
    const alternative=ask(hot+'. 나는 가지를 안 좋아해').menu;
    assert.ok(alternative.menus.length && !alternative.readyAlternative);
    assert.deepEqual(store.read(['family']),profile);
  } finally {store.close();}
});

test('pantry-first keeps suggestions with no or partial stock, while pantry-only requires a complete match', async () => {
  const {Store}=await import('../lib/store.mjs');
  const {planQuestion}=await import('../lib/meal-memory.mjs');
  const {menuResult}=await import('../lib/menu-retrieval.mjs');
  const store=new Store(':memory:');
  try {
    const ask=q=>planQuestion(store,q,now);
    const query='날씨가 너무 덥다. 오이는 싫어 그거 말고 추천해봥. 집에 있는 재료 부터 털어서 먹을까';
    const only='오이는 빼고 장보기 없이 있는 재료만으로 추천해줘';
    const contrast=ask('오이는 싫지만 가지는 좋아해. 너무 더운데 뭐 먹지?').menu;
    assert.deepEqual(contrast.questionDislikes,['오이']);
    assert.ok(contrast.menus.every(r=>r.fit));
    assert.ok(ask('저장한 레시피가 없어도 추천해 봐').menu.menus.length);
    const empty=ask(query).menu;
    assert.ok(empty.menus.length && empty.menus.every(r=>r.fit && !r.configured));
    assert.deepEqual(empty.questionDislikes,['오이']);
    assert.match(menuResult({choice:1},empty).answer,/등록된 재료가 없어/);
    assert.match(ask(only).direct.answer,/등록된 재료가 없어/);
    store.write('recipes',0,[{id:'mine',title:'가지냉국',ingredients:[{name:'가지'},{name:'식초'}]}]);
    store.write('pantry',0,{ingredients:[{name:'가지'}]});
    const partial=ask(query).menu;
    assert.equal(partial.menus[0].recipe.id,'mine');
    assert.match(menuResult({choice:1},partial).answer,/더 확인할 재료 · 식초/);
    assert.equal(ask(only).direct.status,'missing');
    store.write('pantry',1,{ingredients:[{name:'가지'}],staples:['식초']});
    assert.ok(ask(query).menu.menus.every(r=>r.ready));
    assert.ok(ask(only).menu.menus.every(r=>r.ready));
  } finally {store.close();}
});
