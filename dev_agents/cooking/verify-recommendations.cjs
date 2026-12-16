const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const R=require('./mobile/recommendations.js'),F=require('./mobile/family.js');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync('mobile/catalogue.js','utf8'),ctx);
const catalogue=JSON.parse(JSON.stringify(ctx.window.TABLE_CATALOGUE));
const now=new Date('2026-12-09T12:00:00+09:00');
const base={recipes:catalogue,now};
const original=JSON.stringify(catalogue);
const cold=R.rank(base);assert.equal(cold.items.length,4);assert.equal(new Set(cold.items.map(x=>x.key)).size,4);
assert.equal(cold.items.find(x=>x.key==='콩나물밥').count,9);
assert.deepEqual(R.rank(base),cold,'Same date and inputs stay stable');
assert.ok(cold.items.every(x=>x.review.unknown&&!x.review.blocked),'Unknown family is not asserted safe');
const stocked=R.rank({...base,pantry:{ingredients:[{name:'두부'},{name:'대파'}],staples:[]}});
assert.equal(stocked.items[0].dish,'간장두부조림');assert.equal(stocked.items[0].have.length,2);
assert.deepEqual(R.rank({...base,pantry:{staples:['간장','소금','참기름'],ingredients:[]}}).items.map(x=>x.score),cold.items.map(x=>x.score),'Staples alone do not boost recommendations');
const family=allergens=>({members:[{id:'child',name:'아이',kind:'child',age:7,allergens,allergyStatus:'specified'}],maxMinutes:30});
const blocked=R.rank({...base,family:family(['대두','달걀'])});assert.equal(blocked.items.length,0);assert.ok(blocked.blockedCount>0);
const checked=R.rank({...base,family:family(['밀'])});assert.equal(checked.items.length,4);assert.ok(checked.items.every(x=>x.review.label==='원문·제품 표시 확인'));
const preferred=R.rank({...base,family:{members:[{id:'me',name:'나',allergyStatus:'none'}],maxMinutes:20}});
assert.ok(preferred.items.slice(0,2).every(x=>x.recipe.minutes<=20));
const fixtures=['가','나','다','라','마','바','사','아'].map((dish,i)=>({id:`r${i}`,dish,title:dish,minutes:25,equipment:'팬',ingredients:[{name:'감자'}]}));
const order=R.rank({recipes:fixtures,now,limit:8});
const second=order.items[1].recipe;
const oldDate='2026-11-01T12:00:00+09:00',today=now.toISOString();
const good=R.rank({recipes:fixtures,now,entries:[{recipeId:second.id,date:oldDate,rating:'good'}],limit:8});assert.equal(good.items[0].recipe.id,second.id);
const recent=R.rank({recipes:fixtures,now,entries:[{recipeId:second.id,date:today,rating:'good'}],limit:8});assert.equal(recent.items.at(-1).recipe.id,second.id);
const poor=R.rank({recipes:fixtures,now,entries:[{recipeId:second.id,date:oldDate,rating:'poor'}],limit:8});assert.equal(poor.items.at(-1).recipe.id,second.id);
const dated=new Set(Array.from({length:10},(_,i)=>R.rank({recipes:fixtures,now:new Date(2026,11,9+i)}).items.map(x=>x.key).join(',')));assert.ok(dated.size>1,'Day rotation changes comparable candidates');
const sparse=R.rank({recipes:[{...fixtures[0],minutes:null},{...fixtures[1],sample:true}],now});assert.equal(sparse.items.length,1);assert.equal(sparse.items[0].recipe.minutes,null);
assert.equal(JSON.stringify(catalogue),original,'Ranking does not mutate source data');
assert.equal(R.dishKey({title:'계란 볶음밥'}),R.dishKey({dish:'달걀볶음밥'}));
{const urgent=R.rank({...base,pantry:{staples:[],ingredients:[{name:'두부',addedAt:'2026-12-06'},{name:'감자',addedAt:'2026-12-09'}]},limit:Infinity});
 const first=urgent.items.find(x=>x.rescue.length);assert.ok(first,'A dish using soon-to-expire tofu is ranked');assert.equal(first.rescue[0],'두부');assert.match(first.reasons[0].description,/두부 예상 기한은 (오늘|내일)까지예요/);
 assert.ok(urgent.items.indexOf(first)<=urgent.items.findIndex(x=>!x.rescue.length),'Expiring-ingredient dishes come before the rest');}
console.log('PASS: unique dishes, stable daily ranking, day variety, pantry weighting, no staples-only boost, hard exclusions, unknown labels, time preference, good/poor feedback, recency penalty, no padding, immutable sources.');

// Separate the ranking contract from home placement. A recipe can be ranked yet
// left out of today's suggestions (another source for yesterday's meal, for example).
const day=new Date(2026,11,16,14);
const chicken={id:'pan',title:'닭구이',course:'반찬',minutes:25,ingredients:[{name:'닭다리살'},{name:'간장'}]};
const homeRecipes=[chicken,...fixtures,{...fixtures[0],id:'variant'},{...fixtures[1],id:'partial',dish:'링크',ingredientCoverage:'partial'},
 {...fixtures[1],id:'gone',dish:'양파전',ingredients:[{name:'양파'}]},{...fixtures[2],id:'missing',dish:'감자전',ingredients:[{name:'감자'},{name:'참기름'}]}];
const setup={recipes:homeRecipes,eligible:homeRecipes,now:day,pantry:{ingredients:[{name:'닭다리살',useBy:'2026-12-17'},{name:'양파',useBy:'2026-12-15'},{name:'감자'}],staples:['간장']}};
const past=(d,title,recipeId)=>({date:new Date(2026,11,d,10).toISOString(),recipeId,title});
const plan=R.homePlan({...setup,entries:[past(13,'닭조림'),past(14,'가','variant'),past(15,'나','r1'),past(17,'닭구이','pan')]});
assert.equal(plan.lead.key,'닭구이');
assert.ok(plan.detailReasons.includes('이번 주 고기 요리 처음'));
assert.equal(plan.omitted.item.key,'나');
assert.equal(plan.omitted.days,1);
assert.ok(plan.alternatives.every(({item})=>!['가','나'].includes(item.key)));
assert.ok(plan.ready.length>2);
assert.ok(plan.ready.every(i=>!['가','나','닭구이','링크','양파전','감자전',...plan.alternatives.map(a=>a.item.key)].includes(i.key)));
assert.ok(!R.homePlan({...setup,entries:[past(14,'소고기볶음')]}).detailReasons.includes('이번 주 고기 요리 처음'));
assert.ok(!R.homePlan({...setup,entries:[past(14,'닭구이','pan')]}).lead.key.includes('닭'));
assert.equal(R.homePlan({...setup,entries:[past(13,'닭구이','pan')]}).omitted,undefined);
assert.equal(R.homePlan({...setup,entries:[],family:family(['닭고기'])}).lead.key.includes('닭'),false);
assert.equal(R.homePlan({...setup,entries:[],pantry:{ingredients:[],staples:[]}}).ready.length,0);
assert.equal(R.homePlan({...setup,entries:[],active:{recipeId:'pan'}}).lead.key.includes('닭'),false);
console.log('PASS: calendar exclusions, weekly variety, duplicates, shopping and missing ingredients, family and active recipe.');

const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
const BASE=process.env.TEST_BASE||'http://127.0.0.1:4185/',KEY='today-table-mobile-v1';
const output=process.env.HOME_OUT;
async function testHome(b){
 const p=await b.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Seoul',locale:'ko-KR',isMobile:true,hasTouch:true,
   reducedMotion:'reduce',serviceWorkers:'block'});
 const errors=[];p.on('pageerror',err=>errors.push(err.message));
 await p.route('**/*',route=>{
   const request=route.request(),url=request.url();
   if(url===BASE+'api/config')return route.fulfill({json:{sharing:false}});
   return url.startsWith(BASE)&&request.method()==='GET'&&!url.startsWith(BASE+'api/')?route.continue():route.abort();
 });
 const $=s=>p.locator(s),back=()=>p.getByRole('link',{name:'이전 화면',exact:true}).click();
 const shot=async name=>{
   if(!output)return;
   await p.evaluate(async()=>{await document.fonts.ready;await Promise.allSettled([...document.images].filter(i=>i.getBoundingClientRect().top<innerHeight).map(i=>i.decode()))});
   await p.screenshot({path:output+'/'+engine.name()+'-'+name+'.png',animations:'disabled'});
 };
 const data=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
 const set=async value=>{await p.evaluate(({key,value})=>localStorage.setItem(key,JSON.stringify(value)),{key:KEY,value});await p.reload()};
 p.setDefaultTimeout(5000);
 await p.clock.setFixedTime(new Date('2026-12-14T12:00:00+09:00'));
 await p.goto(BASE+'index.html#home');
 const initial=await data();
 const lead=$('.lead-dish'),cta=$('.decision .button'),save=$('#header [data-action=bookmark]');
 await expect(lead).toHaveCount(1);
 await expect($('.dish-track,.dish-pages,.mini-dish,.fridge-more')).toHaveCount(0);
 await expect($('.today-line')).toHaveText('오늘 저녁');
 await expect(lead.locator('h2')).toHaveText('간장 닭다리구이');
 await expect($('.menu-time span')).toHaveText(['25분','4인분','장보기 없이']);
 await expect($('.due-reason')).toHaveText('닭다리살 내일까지예요.');
 await expect($('.home-memory')).toContainText('간장은 한 숟갈만');
 await expect($('.home-memory')).toContainText('간장 닭조림 · 또 해요');
 const next=$('[data-action=next-dish]');
 const picks=['간장 닭다리구이','소고기 버섯솥밥','배추 된장국','달걀볶음밥'];
 const showMore=async()=>{
   for(const [i,dish] of picks.entries()){
     await expect($('.lead-dish h2')).toHaveText(dish);
     if(i===1)await expect($('.home-memory')).toContainText(/콩나물밥 때처럼\s*양념장 따로/);
     if(i===2)await expect($('.stock-ready')).toHaveText('장보기 없이');
     await next.click();
   }
 };
 await showMore();
 await expect($('.skipped')).toHaveText('콩나물밥은 어제 드셔서 이번엔 뺐어요 · 그래도 보기');
 await expect($('.priority h2')).toHaveText('3일 안에 끝나는 재료 4개');
 await expect($('.priority-items time')).toHaveText(['D-1','D-1','D-2','D-3']);
 await expect($('.priority-items .urgent')).toHaveCount(2);
 await expect($('.priority-items')).toContainText('닭다리살');
 assert(!(await $('.alternatives strong').allTextContents()).some(text=>picks.includes(text)));
 await expect($('.table-row button')).toHaveCount(3);
 await expect($('.table-row time')).toHaveText(['지난 목','지난 수','지난 월']);
 await expect($('.bag-link span')).toHaveText('2');
 await next.click();await expect(cta).toHaveText('레시피 보기');
 const dishes=await $('.home-feed [data-key]').evaluateAll(nodes=>nodes.map(x=>x.dataset.key));
 assert.equal(new Set(dishes).size,dishes.length);
 assert.doesNotMatch(await $('#TD-01').innerText(),/먼저 써요|뚝딱|분쯤|분 이내|다시 만들기|다른 요리|점심/);
 for(const [width,height]of [[320,740],[375,812],[390,844],[430,932],[844,390],[1440,1000]]){
   await p.setViewportSize({width,height});
   await p.evaluate(async()=>{await document.fonts.ready;scrollTo({top:0,behavior:'instant'})});
   assert(await lead.locator('h2').evaluate(h=>parseFloat(getComputedStyle(h).fontSize)>=23));
   await expect($('.menu-time')).toContainText('4인분');
   await expect($('.cover-source')).toHaveText('AI 예시');
   const action=await cta.boundingBox(),nav=await $('#navigation').boundingBox();
   if(width<500)assert(action.y+action.height<=nav.y);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert(await $('.home-feed :is(button,a)').evaluateAll(els=>els.every(e=>e.offsetWidth>=44&&e.offsetHeight>=44)));
   if([320,390,430].includes(width)){
     await shot('home-'+width);
     await p.evaluate(()=>scrollTo({top:document.body.scrollHeight,behavior:'instant'}));
     await shot('lower-'+width);
   }
   console.log('PASS',engine.name(),width,'layout and controls');
 }
 await p.setViewportSize({width:390,height:844});
 await $('#header .brand').click();
 await expect.poll(()=>p.evaluate(()=>scrollY)).toBe(0);
 await save.click();await expect(save).toHaveAttribute('aria-pressed','true');
 await p.reload();await expect(save).toHaveAttribute('aria-pressed','true');
 await save.click();assert.deepEqual((await data()).saved,initial.saved);await p.reload();
 await cta.click();await expect($('.detail-title h1')).toHaveText('간장 닭다리구이');
 await expect($('.servings output')).toHaveText('4인분');
 assert.equal((await data()).entries.length,initial.entries.length);
 await expect($('.more-reasons')).toContainText('이번 주 고기 요리 처음');
 await shot('detail');await back();
 await showMore();await $('.skipped').click();await expect($('.detail-title h1')).toHaveText('한 번에 짓는 밥솥 콩나물밥');await back();
 for(const row of await $('.dish-row').all()){
   await row.click();await expect($('.detail-title h1')).toBeVisible();await back();
 }
 await $('.priority-items a').filter({hasText:'배추'}).click();
 await expect($('.results-heading')).toContainText('배추');
 const ids=await $('.candidate-main,.previous-choice').evaluateAll(els=>els.map(e=>new URLSearchParams(e.hash.split('?')[1]).get('id')));
 assert(ids.includes('preview-cabbage'));
 assert(await p.evaluate(ids=>ids.every(id=>[...window.TABLE_PUBLIC_RECIPES,...window.TABLE_HOUSE_RECIPES].find(r=>r.id===id)?.ingredients.some(i=>window.TablePantry.key(i.name)==='배추')),ids));
 await shot('ingredient');await back();
 const ready=$('.ready-more');
 const count=Number((await ready.innerText()).match(/\d+/)[0]);
 await ready.click();await expect($('.candidate')).toHaveCount(count);
 await expect($('.results-heading h1')).toHaveText('장 안 보고 바로');
 await $('.candidate-main').first().click();await back();await expect($('.results-heading h1')).toHaveText('장 안 보고 바로');await back();
 await $('.table-row button').nth(1).click();await expect($('.progress-header')).toContainText('4인분');
 assert.equal((await data()).active.referenceEntry.id,'preview-3');
 await p.goto(BASE+'index.html#home');
 await set({...initial,shopping:[],family:family(['닭고기','달걀'])});
 await expect($('.bag-link span')).toHaveCount(0);
 assert.doesNotMatch(await $('.lead-dish,.alternatives,.ready-dishes').allInnerTexts().then(list=>list.join('')),/간장 닭다리구이|달걀볶음밥/);
 await expect($('.menu-time')).toContainText('1인분');
 await set({...initial,entries:[],pantry:{ingredients:[],staples:[]}});
 await expect($('.ready-dishes,.priority,.recent-cook,.skipped')).toHaveCount(0);
 const search=p.getByRole('button',{name:'요리 검색'});
 await search.click();await expect($('#search')).toBeFocused();await p.keyboard.press('Escape');await expect(search).toBeFocused();
 await p.clock.setFixedTime(new Date('2026-12-14T21:00:00+09:00'));
 await set(initial);
 await expect($('.today-line')).toHaveText('내일 아침');await shot('morning');
 await p.route('**/assets/**/*.jpg',r=>r.abort());
 await p.reload();await expect($('.lead-photo img')).toHaveCount(0);await expect($('.lead-photo')).toBeVisible();
 await cta.focus();await expect(cta).toBeFocused();
 assert.notEqual(await cta.evaluate(e=>getComputedStyle(e).outlineStyle),'none');
 await shot('fallback');await cta.click();await expect($('.detail-title')).toBeVisible();
 assert.deepEqual(errors,[]);
 console.log('PASS',engine.name(),'recommendations, pantry, exclusion, shopping, family, navigation, bookmarks, history, missing photo');
}
(async()=>{
 const b=await engine.launch(engine===chromium?{channel:'chromium-headless-shell'}:{});
 try{await testHome(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
