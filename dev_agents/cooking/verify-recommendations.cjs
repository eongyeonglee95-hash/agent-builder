const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const addOpen=async pg=>{if(!(await pg.locator('#pantry-name').count()))await pg.locator('[data-action="pantry-add-open"]').first().click();return pg;};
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
 const first=urgent.items.find(x=>x.rescue.length);assert.ok(first,'A dish using soon-to-expire tofu is ranked');assert.equal(first.rescue[0],'두부');assert.match(first.reasons[0],/두부 (오늘|내일)까지예요/);
 assert.ok(urgent.items.indexOf(first)<=urgent.items.findIndex(x=>!x.rescue.length),'Expiring-ingredient dishes come before the rest');}
console.log('PASS: unique dishes, stable daily ranking, day variety, pantry weighting, no staples-only boost, hard exclusions, unknown labels, time preference, good/poor feedback, recency penalty, no padding, immutable sources.');

const {chromium,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const BASE=process.env.TEST_BASE||'http://127.0.0.1:4175/',KEY='today-table-mobile-v1';
async function verifyHomeControls(p){
 await p.setViewportSize({width:390,height:660});
 await p.evaluate(key=>{
  const t=new Date();
  const day=n=>new Date(Date.UTC(t.getFullYear(),t.getMonth(),t.getDate()+n)).toISOString().slice(0,10);
  const ingredients=[['우유',5],['두부',1],['오이',7],['토마토',4],['버섯',6],['대파',3],['당근',2],['감자',8],['쌀'],['양파',-1]]
    .map(([name,days])=>({name,useBy:days===undefined?undefined:day(days)}));
  localStorage.setItem(key,JSON.stringify({version:1,pantry:{ingredients,staples:[]},entries:[],recipes:[],saved:[]}));
 },KEY);
 await p.reload();
 const ingredients=p.locator('.priority-items'),track=p.locator('.dish-track');
 await expect(ingredients.locator('a')).toHaveCount(10);
 await expect(p.locator('.priority h2')).toHaveCSS('font-size','17px');
 assert.equal(await ingredients.evaluate(el=>new Set([...el.children].map(a=>a.offsetTop)).size),1);
 await expect(ingredients.locator('a').first()).toContainText('두부');
 await expect(ingredients.locator('a').last()).toHaveAttribute('href','#cabinet');
 const at=async i=>{
  await expect(p.locator('.dish-pages [aria-pressed=true]')).toHaveAttribute('aria-controls','dish-'+i);
  await expect.poll(()=>track.evaluate(el=>el.scrollLeft/el.clientWidth)).toBeCloseTo(i,2);
 };
 const drag=async (row,dx)=>{
  const {x,y,width,height}=await row.boundingBox(),start=x+width*.75,mid=y+height*.55;
  await p.mouse.move(start,mid);await p.mouse.down();await p.mouse.move(start-dx,mid,{steps:8});await p.mouse.up();
 };
 await drag(track,110);await at(1);
 await drag(ingredients,190);assert.ok(await ingredients.evaluate(el=>el.scrollLeft>90));await at(1);
 await p.locator('.dish-pages button').last().click();await at(2);
 await p.keyboard.press('ArrowLeft');await at(1);
 const save=p.locator('#dish-1 [data-action="bookmark"]');
 await save.click();await expect(save).toHaveAttribute('aria-pressed','true');
 assert.deepEqual(await p.evaluate(key=>JSON.parse(localStorage.getItem(key)).saved,KEY),[await save.getAttribute('data-id')]);
 await p.locator('#dish-1 a').click();await p.getByRole('link',{name:'이전 화면',exact:true}).click();await at(1);
 for(const route of ['home','cabinet','notes','shelf','family']){
  if(route!=='home')await p.locator('#navigation [href="#'+route+'"]').click();
  await expect(p.locator('body')).toHaveAttribute('data-page',route);
  const brand=p.locator('#header .brand');
  await expect(brand).toHaveText('우리집 한끼.');
  await expect(brand).toHaveAccessibleName('우리집 한끼');
  await p.evaluate(()=>scrollTo({top:300,behavior:'instant'}));
  const {y}=await brand.boundingBox();assert.ok(y>=0&&y<12,route+' keeps the logo visible');
  await brand.click();await at(1);assert.equal(await p.evaluate(()=>scrollY),0);
 }
 await p.evaluate(()=>{location.hash='pantry'});
 await p.locator('#header [href="#home?search"]').click();await expect(p.locator('#search')).toBeFocused();
}
async function shot(p,name,selector){
 await p.waitForFunction(()=>[...document.images].every(i=>i.complete));
 const f=await p.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}'});
 await p.evaluate(s=>{document.activeElement?.blur();scrollTo({top:s?document.querySelector(s).getBoundingClientRect().top+scrollY-20:0,behavior:'instant'})},selector);
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 await p.screenshot({path:`.impeccable/review/${name}.png`});await f.evaluate(e=>e.remove());
}
(async()=>{
 const b=await chromium.launch({channel:'chromium-headless-shell'}),context=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 // Keep the photos and time groups stable even though the daily ranking rotates.
 await p.clock.setFixedTime(new Date('2026-12-14T12:00:00+09:00'));
 await p.goto(BASE);await expect(p.locator('.brand')).toContainText('우리집 한끼');await expect(p.locator('.menu-card')).toHaveCount(7);await expect(p.locator('.course-label')).toHaveCount(0);await expect(p.locator('.menu-visual .menu-category')).toHaveCount(7);
 const tableware={soupPot:'국',sidePlate:'반찬',riceBowl:'한끼'};
 for(const tile of await p.locator('.menu-visual').all()){
  assert.equal(await tile.locator('.menu-category').innerText(),tableware[await tile.getAttribute('data-vessel')]);
  const box=await tile.boundingBox();
  assert.ok(box.width>box.height,'Use a landscape frame without stretching the photo');
 }
 await expect(p.locator('.dish-track .lead-dish')).toHaveCount(3);
 await expect(p.locator('.dish-pages button')).toHaveCount(3);
 await expect(p.locator('.home-feed > .mini-dish > .menu-card')).toHaveCount(4);
 const [left,right]=await Promise.all([0,1].map(i=>p.locator('.home-feed > .mini-dish > .menu-card .menu-visual').nth(i).boundingBox()));
 assert.ok(Math.abs(left.y-right.y)<1 && Math.abs(left.width-right.width)<1,'Compare two dishes side by side below the lead card');

 const lead=await p.locator('.menu-visual').first().boundingBox();
 const title=p.locator('.lead-dish h2').first(),titleBox=await title.boundingBox();
 assert.ok(lead.width>=345 && lead.width>left.width*2 && lead.height>=180 && lead.height<=200 && lead.y<100,'Wide, low first photo at 390px');
 assert.ok(titleBox.y>=lead.y+lead.height && Math.abs(titleBox.x-lead.x)<1,'Title below the picture');
 await expect(title).toHaveCSS('font-size','20px');
 await expect(p.locator('.more-head h2').first()).toHaveCSS('font-size','17px');
 await expect(p.locator('.mini-dish h2').first()).toHaveCSS('font-size','15px');
 const mini=p.locator('.mini-dish [data-action="bookmark"]').first();
 await expect(mini).toHaveAccessibleDescription(await p.locator('.mini-dish h2').first().textContent());
 await mini.click();await expect(mini).toHaveAttribute('aria-pressed','true');
 await mini.click();await expect(mini).toHaveAttribute('aria-pressed','false');
 assert.deepEqual(await p.evaluate(key=>JSON.parse(localStorage.getItem(key)).saved,KEY),[]);
 await expect(p.locator('.more-head h2').first()).toHaveText('30분 이내');
 const quick=p.getByRole('link',{name:'30분 이내 전체 보기'});
 await quick.click();await expect(p.locator('.results-heading h1')).toHaveText('30분 이내');
 await expect(p.locator('.candidate').first()).toBeVisible();
 assert.ok((await p.locator('.candidate-time strong').allTextContents()).every(t=>parseInt(t)>0&&parseInt(t)<=30&&!t.includes('쯤')));
 await p.locator('.candidate-main').first().click();await expect(p.locator('.detail-title')).toBeVisible();
 const back=p.getByRole('link',{name:'이전 화면',exact:true});
 await back.click();await expect(p.locator('.results-heading h1')).toHaveText('30분 이내');
 await back.click();await expect(quick).toBeVisible();
 const search=p.getByRole('button',{name:'요리 검색'});
 await search.click();await expect(p.locator('#search')).toBeFocused();await p.keyboard.press('Escape');await expect(search).toBeFocused();
 const links=await p.locator('.menu-card').evaluateAll(els=>els.map(x=>x.getAttribute('href')));
 for(const link of links){await p.locator(`.menu-card[href="${link}"]`).click();await expect(p.locator('.candidate, .detail-title').first()).toBeVisible();await p.getByRole('link',{name:'이전 화면',exact:true}).click();await expect(p.locator('.menu-card')).toHaveCount(7);}
 for(const [width,height]of [[320,740],[375,812],[390,844],[430,932],[844,390],[1440,1000]]){
  await p.setViewportSize({width,height});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  for(const card of await p.locator('.menu-card').all()){const box=await card.boundingBox();assert.ok(box.width>=44&&box.height>=44);}
  await expect(title).toHaveCSS('font-size',width<=355?'19px':'20px');
  assert.ok(await p.locator('.menu-info h2').evaluateAll(els=>els.every(el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1)));
  await shot(p,`v8-home-${width}`);
 }
 await p.setViewportSize({width:390,height:844});await shot(p,'v8-home-lower','.home-feed > .mini-dish:last-child .menu-card');
 await expect(p.getByText('추천 기준',{exact:true})).toHaveCount(0);
 await expect(p.getByRole('link',{name:'이용 안내',exact:true})).toHaveCount(0);
 await p.goto(BASE+'#pantry');await (await addOpen(p)).locator('#pantry-name').fill('두부');await p.locator('#pantry-form [type="submit"]').click();await (await addOpen(p)).locator('#pantry-name').fill('대파');await p.locator('#pantry-form [type="submit"]').click();await p.goto(BASE+'#home');await expect(p.locator('.menu-card').first()).toContainText('간장두부조림');await expect(p.locator('.lead-dish').first().locator('.menu-why')).toHaveText('두부 · 대파');await p.reload();await expect(p.locator('.menu-card').first()).toContainText('간장두부조림');await shot(p,'v8-personalized');
 await p.goto(BASE+'#family');await p.locator('#member-toggle-2').click();await p.locator('#member-allergy-2').selectOption('specified');await p.locator('[data-action="allergen"][data-value="대두"]').click();await p.locator('[data-action="allergen"][data-value="달걀"]').click();await p.locator('#family-form [type="submit"]').click();await p.goto(BASE+'#home');await expect(p.locator('.menu-card',{hasText:'간장두부조림'})).toHaveCount(0);await expect(p.locator('.menu-card',{hasText:'달걀볶음밥'})).toHaveCount(0);await shot(p,'v8-allergy-filtered');
 await p.evaluate(key=>localStorage.removeItem(key),KEY);await p.reload();await p.locator('.menu-card').first().focus();await expect(p.locator('.menu-card').first()).toBeFocused();assert.notEqual(await p.locator('.menu-card').first().evaluate(e=>getComputedStyle(e).outlineStyle),'none');
 const broken=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await broken.route('**/assets/**/*.jpg',r=>r.abort());await broken.route('https://www.foodsafetykorea.go.kr/**',r=>r.abort());const bp=await broken.newPage();await bp.goto(BASE);await expect(bp.locator('.menu-card .image-failed')).toHaveCount(7);await expect(bp.locator('.menu-time')).toHaveCount(7);await shot(bp,'v8-image-failure');await bp.locator('.menu-card').first().click();await expect(bp.locator('.candidate, .detail-title').first()).toBeVisible();
 await verifyHomeControls(p);
 assert.deepEqual(errors,[]);await b.close();console.log('PASS: 3 recommendations, 4 more recipes, independent drags, bookmarks and back, sticky logo across 5 tabs, search, 320–1440 layouts, pantry persistence, allergen filtering and image fallback.');
})().catch(e=>{console.error(e);process.exit(1)});
