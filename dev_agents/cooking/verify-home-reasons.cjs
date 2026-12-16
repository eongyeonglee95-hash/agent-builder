// Run against prototypes/hankki/preview.mjs. All changes stay in a fresh test context.
const assert=require('node:assert/strict');
const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const R=require('./mobile/recommendations.js');
const preview={TableRecommendations:R,TablePantry:require('./mobile/pantry.js'),TABLE_HOUSE_RECIPES:[]};
require('node:vm').runInNewContext(require('node:fs').readFileSync('mobile/meal-book.js','utf8'),{window:preview});
const M=preview.TableMeals;
const food=(title,names)=>({title,ingredients:names.map(name=>({name}))});
const roast=food('간장 닭다리구이',['닭다리살','대파','간장']);
const prior=food('간장 닭조림',['닭다리살','간장','물']);
const history=(r,rating='good')=>({recipe:r,key:R.dishKey(r),entry:{title:r.title,rating}});
assert.equal(M.memory(roast,[]),null);
assert.equal(M.memory(roast,[history(prior,'poor'),history(prior)]),null);
assert.equal(M.memory(roast,[history(food('우엉조림',['우엉','간장']))]),null);
assert.equal(M.memory(roast,[history(prior)]).entry.title,'간장 닭조림');
assert.equal(M.memory(roast,[history(prior),history(roast)]).entry.title,'간장 닭다리구이');
assert.equal(M.dinnerTime(new Date(2026,11,15,18,30),30),'지금 시작하면 저녁 7시쯤 먹어요.');
assert.equal(M.dinnerTime(new Date(2026,11,15,21),30),'');
assert.equal(M.dinnerTime(new Date(2026,11,15,18),0),'');
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
const base=new URL(process.argv[2]||'http://127.0.0.1:4185/index.html');
const out=process.argv[3];
const soup={id:'test-soup',title:'소고기미역국',course:'국',minutes:20,servings:2,equipment:'냄비',
  ingredients:['소고기','미역','간장','참기름','물'].map(name=>({name})),steps:[{text:'국을 끓여요.'}]};
const liked={id:'liked',recipeId:soup.id,title:soup.title,date:'2026-12-01T17:00:00+09:00',tags:[],rating:'good'};
const beef={name:'쇠고기',useBy:'2026-12-14'},seaweed={name:'미역'};
const staples=['간장','참기름'];
const urgent='쇠고기 오늘까지예요',ready='장 안 봐도 돼요',shop='미역만 사면 돼요';
const taste='지난번 맛있었어요',variety='이번 주 고기 요리 처음';

function checkPlan(ingredients,home,detail,{recipe=soup,entries=[liked],stock=staples,mealDate}={}){
  const result=R.homePlan({recipes:[recipe],eligible:[recipe],entries,mealDate,now:new Date(2026,11,14,18),pantry:{ingredients,staples:stock}});
  assert.deepEqual(result.reasons.map(r=>r.description),home);
  assert.deepEqual(result.detailReasons,detail);
  return result.reasons.map(r=>[r.kind,r.label]);
}
checkPlan([beef,seaweed],[urgent,ready],[taste,variety]);
checkPlan([beef],[urgent,shop],[taste,variety]);
checkPlan([{...beef,useBy:'2026-12-15'},{...seaweed,useBy:'2026-12-14'}],['미역 오늘까지예요',ready],[taste,variety]);
checkPlan([beef,seaweed],['소고기만 사면 돼요',taste],[variety],{mealDate:new Date(2026,11,15,8)});
checkPlan([beef,seaweed],[urgent,'간장만 사면 돼요'],[taste,variety],{stock:['참기름']});
checkPlan([beef],[urgent,'재료 3개 더 필요해요'],[taste,variety],{stock:[]});
checkPlan([beef,{...seaweed,useBy:'2026-12-13'}],[urgent,shop],[taste,variety]);
checkPlan([{name:'소고기'}],[shop,taste],[variety]);
assert.deepEqual(checkPlan([{name:'소고기'}],[shop,variety],[],{entries:[]}),
  [['one','미역만 구매'],['variety','이번 주 첫 고기 요리']]);
checkPlan([beef,seaweed],[urgent,taste],[variety],{recipe:{...soup,ingredientCoverage:'partial'}});
assert.deepEqual(checkPlan([beef],[urgent,'미역 필요해요'],[taste,variety],{recipe:{...soup,ingredientCoverage:'partial'}}),
  [['today','쇠고기 D-0'],['partial','미역 필요']]);
checkPlan([], [variety],[],{stock:[],entries:[]});
checkPlan([beef,seaweed],[urgent,ready],[],{entries:[{date:new Date(2026,11,14,10),title:'닭구이'}]});

async function verify(browser){
  const p=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Seoul',locale:'ko-KR',
    isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[], $=selector=>p.locator(selector);
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(5000);
  await p.route('**/*',r=>{
    const request=r.request(),url=new URL(request.url());
    return url.origin===base.origin&&request.method()==='GET'&&!url.pathname.startsWith('/api/')?r.continue():r.abort();
  });
  const shot=async name=>{
    await p.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.allSettled([...document.images].filter(i=>i.getBoundingClientRect().top<innerHeight).map(i=>i.decode()));
    });
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
    if(out)await p.screenshot({path:`${out}/${engine.name()}-${name}.png`,animations:'disabled'});
  };
  await p.clock.install({time:new Date('2026-12-14T18:29:00+09:00')});
  await p.clock.pauseAt(new Date('2026-12-14T18:30:00+09:00'));
  await p.goto(base.href+'#home');
  const line=$('.today-line'),title=$('.lead-dish h2'),stock=$('.menu-time [class^=stock-]'),extra=$('.more-reasons li');
  await expect(line).toHaveText('오늘 저녁');
  await expect(line).toHaveCSS('font-size','14px');
  await expect(line).toHaveCSS('color',/rgba?\(255, 255, 255/);
  await expect(title).toHaveText('간장 닭다리구이');
  await expect($('.menu-time span')).toHaveText(['25분','4인분','장보기 없이']);
  await expect($('.due-reason')).toHaveText('닭다리살 내일까지예요.');
  await expect(stock).toHaveAttribute('aria-label',ready);
  await expect($('.finish-time')).toHaveText('지금 시작하면 저녁 6시 55분쯤 먹어요.');
  await expect($('.home-memory')).toContainText('간장은 한 숟갈만');
  await expect($('.lead-dish')).not.toContainText(variety);
  for(const [width,height] of [[320,740],[430,932],[390,844]]){
    await p.setViewportSize({width,height});
    await shot('home-'+width);
    assert.ok((await title.boundingBox()).height<52);
    const cta=await $('.decision').boundingBox();assert.ok(cta.y+cta.height<=(await $('#navigation').boundingBox()).y);
  }
  await p.clock.fastForward(60000);
  await expect($('.finish-time')).toContainText('6시 56분쯤');
  await $('.home-memory').click();await expect($('.note-highlight')).toContainText('간장은 한 숟갈만');await p.goBack();
  await $('.due-reason').click();await expect($('.results-heading')).toContainText('닭다리살');await p.goBack();
  for(const selector of ['.lead-dish h2 a','.decision a']){
    await $(selector).first().click();
    await expect($('.detail-title')).toBeVisible();
    await expect(extra).toHaveText([variety]);
    if(selector==='.lead-dish h2 a')await shot('detail-390');
    await p.goBack();
    await expect($('.lead-dish')).toBeVisible();
  }
  const next=$('[data-action=next-dish]');
  for(let i=1;i<await $('.pick-position i').count();i++)await next.click();
  await $('.alternatives .dish-row').first().click();
  await expect($('.more-reasons')).toHaveCount(0);
  await p.goBack();await next.click();
  await p.clock.fastForward('02:29:00');
  await expect($('.finish-time')).toBeEmpty();
  await expect(line).toHaveText('내일 아침');
  await expect(title).toHaveText('간장 닭다리구이');
  await shot('morning-390');
  await p.evaluate(({soup,liked})=>{
    const key='today-table-mobile-v1',s=JSON.parse(localStorage.getItem(key));
    s.entries=[liked];s.recipes=[soup];s.shopping=[];s.pantry.ingredients=[{name:'소고기',useBy:'2026-12-15'},{name:'미역',useBy:'2026-12-14'}];
    localStorage.setItem(key,JSON.stringify(s));
  },{soup,liked});
  await p.reload();
  await expect($('.due-reason')).toHaveText('소고기 내일까지예요.');
  await expect(stock).toHaveText('미역만 구매');
  await expect(stock).toHaveAttribute('aria-label',shop);
  await shot('missing-390');
  await $('.decision a').click();
  await expect(extra).toHaveText([taste,variety]);
  await expect($('.ing-count')).toHaveText('4개 중 3개 있어요');
  await expect($('.ing-no')).toContainText('미역');
  await shot('both-390');
  await $('[data-action="shopping-add"][data-name="미역"]').click();
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('today-table-mobile-v1')).shopping.map(i=>i.name)),['미역']);
  await p.goBack();
  await $('[data-action="toggle-search"]').click();
  await $('#search').fill('찌개');
  await p.clock.fastForward('03:00:00');
  await expect(line).toHaveText('오늘 저녁');
  await expect($('#search')).toHaveValue('찌개');
  const setStock=async(ingredients,staples)=>{
    await p.evaluate(({ingredients,staples})=>{
      const key='today-table-mobile-v1',state=JSON.parse(localStorage.getItem(key));
      state.pantry={ingredients,staples};
      state.shopping=[];
      localStorage.setItem(key,JSON.stringify(state));
    },{ingredients,staples});
    await p.reload();
  };
  await setStock([{name:'소고기',addedAt:'2026-12-12'}],[]);
  await expect($('.due-reason')).toHaveText('소고기 예상 기한은 오늘까지예요.');
  await expect(stock).toHaveText('재료 3개 부족');
  await shot('estimate-390');
  await setStock([{name:'소고기'},{name:'미역'}],staples);
  await expect(stock).toHaveText('장보기 없이');
  await expect($('.home-memory')).toContainText('또 해요');
  await shot('liked-390');
  await $('.lead-dish h2 a').click();
  await expect(extra).toHaveText([variety]);
  assert.deepEqual(errors,[]);
  console.log('PASS',engine.name(),'shopping, priority, 320/390/430px, 21:00, midnight, search, detail and alternatives');
}
(async()=>{
  const browser=await engine.launch(engine===chromium?{channel:'chromium-headless-shell'}:{});
  try{await verify(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
