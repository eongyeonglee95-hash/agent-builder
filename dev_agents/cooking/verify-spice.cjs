// Run against a local server or the deployed app. The browser never reads or writes family data.
// node verify-spice.cjs http://127.0.0.1:4186/ [capture-directory]
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const P=require('./mobile/pantry.js'),S=require('./mobile/shopping.js'),Sync=require('./mobile/sync.js');
const BASE=process.argv[2]||process.env.BASE_URL||'http://127.0.0.1:4186/';
const out=process.argv[3],engine=process.env.BROWSER==='webkit'?webkit:chromium;
const KEY='today-table-mobile-v1';
const staples=['소금','설탕','간장','참기름','고추장','된장','후추','식초','맛술'];
const ingredients='콩나물 두부 우유 달걀 닭다리살 배추 오이 토마토 버섯 대파 당근 쌀 감자 양파'.split(' ').map(name=>({name,quantity:''}));
const fixture={version:1,recipes:[],entries:[],saved:[],shopping:[],pantry:{ingredients,staples,spiceStock:[{name:'간장',level:'low'}]}};
if(out)mkdirSync(out,{recursive:true});

function models(){
  const pantry=P.normalize(fixture.pantry);
  const depleted=P.setSpice(pantry,'간장','out');
  const recipe={ingredients:[{name:'간장'},{name:'설탕'}]};
  assert.deepEqual(P.match(recipe,depleted).missing,['간장']);
  assert.deepEqual(P.normalize(JSON.parse(JSON.stringify(depleted))),depleted);
  assert.deepEqual(P.merge(P.empty(),depleted),depleted);
  assert.equal(P.setSpice(pantry,'두부','full'),null);
  const result=S.bought([{name:'간장'}],depleted,['간장']);
  assert.deepEqual(result.pantry.staples,staples);
  assert.equal(result.pantry.spiceStock,undefined);
  assert.deepEqual(result.pantry.ingredients,ingredients);
  const base=Sync.SPECS.pantry.base(pantry);
  const local={...pantry,staples:['후추',...staples.filter(n=>n!=='후추')]};
  const remote=P.setSpice(P.setSpice(pantry,'설탕','low'),'굴소스','full');
  const merged=Sync.SPECS.pantry.merge(base,local,remote);
  assert.equal(merged.staples[0],'후추');
  assert.ok(merged.staples.includes('굴소스'));
  assert.equal(P.spiceLevel(merged,'설탕'),'low');
  assert.deepEqual(P.normalize({staples:['소금'],ingredients:[],updatedAt:null}),{staples:['소금'],ingredients:[],updatedAt:null});
}

async function run(browser,width,height){
  const context=await browser.newContext({viewport:{width,height},isMobile:width<740,hasTouch:true,locale:'ko-KR',
    timezoneId:'Asia/Seoul',serviceWorkers:'block',reducedMotion:width===320?'reduce':'no-preference'});
  const errors=[],unsafe=[];
  await context.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.href===BASE+'api/config'&&req.method()==='GET')return route.fulfill({json:{sharing:false}});
    if(req.method()!=='GET'){unsafe.push(req.method());return route.abort();}
    if(!url.href.startsWith(BASE)||url.pathname.startsWith('/api/'))return route.abort();
    return route.continue();
  });
  const page=await context.newPage();
  page.setDefaultTimeout(6500);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(BASE))errors.push(r.status()+' '+r.url());});
  await page.addInitScript(({key,fixture})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(fixture));},{key:KEY,fixture});
  const $=s=>page.locator(s),tap=s=>$(s).first().tap();
  const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
  const close=()=>tap('.moon-sheet header button');
  const jar=n=>`.shelf-jar[data-moon="jar"][data-value="${n}"]`;
  const m=name=>`[data-moon="${name}"]`;
  const d=action=>'.moon-sheet '+m(action);
  const shot=async(name,save=true)=>{
    const overflow=await page.evaluate(async()=>{
      await document.fonts.ready;
      const door=new Image();door.src='assets/peony.png';await door.decode();
      await Promise.all([...document.querySelectorAll('.porcelain img,.moon-recipe img')].map(i=>{i.loading='eager';return i.decode().catch(()=>{});}));
      await Promise.allSettled(document.getAnimations().filter(a=>a.transitionProperty).map(a=>a.finished));
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      return [...document.querySelectorAll('html,body,.moon-cupboard,.moon-sheet[open],.moon-body,.moon-grid,.jar-name')]
        .filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.textContent.slice(0,18),el.clientWidth,el.scrollWidth]);
    });
    assert.deepEqual(overflow,[],name+' '+width+' horizontal overflow '+JSON.stringify(overflow));
    if(out&&save)await page.screenshot({path:join(out,`${name}-${width}.png`),animations:'disabled'});
  };
  await page.goto(BASE+'#spice',{waitUntil:'domcontentloaded'});
  await expect($('.open-shelves .jar-name')).toHaveText(staples.slice(0,6));
  await expect($('.moon-tabs')).toContainText('양념 9');
  await expect($('.door-link')).toContainText('안쪽 3개');
  await expect($('.hidden-shelf')).toHaveAttribute('inert','');
  await expect($('.shortage')).toContainText('간장');
  await shot('spice');
  const drawer=await $('.furniture').boundingBox(),dock=await $('#navigation').boundingBox();
  assert(Math.abs(drawer.x+drawer.width/2-(dock.x+dock.width/2))<2,'navigation is centered under the cabinet');
  assert(Math.abs(drawer.x+drawer.width/2-width/2)<2,'cabinet is centered');
  assert(await page.evaluate(()=>[...document.querySelectorAll('.open-shelves img')].every(i=>i.naturalWidth>0)));
  assert(await page.evaluate(()=>document.fonts.check('32px MoonBrush')&&document.fonts.check('700 18px MoonPaper')));
  await tap('.peony-doors');
  await expect($('.door-link')).toHaveAttribute('aria-expanded','true');
  await expect($('.hidden-shelf .jar-name')).toHaveText(staples.slice(6));
  await shot('open',width===390);
  assert.deepEqual(await $('.furniture').boundingBox(),drawer);
  await tap(jar('후추'));await expect($('#moon-title')).toHaveText('후추');await close();
  await tap('.door-link');await expect($('.hidden-shelf')).toHaveAttribute('inert','');
  await tap(jar('간장'));await expect($('.moon-levels [aria-pressed=true]')).toHaveText('조금 남음');
  await expect($('.moon-recipe').first()).toBeVisible();
  await shot('detail',width===390);
  await tap(d('level')+'[data-value="out"]');await close();
  await expect($(jar('간장'))).toHaveCount(0);await expect($('.moon-tabs')).toContainText('양념 8');
  await expect($('.low-jar')).toContainText('다 씀');
  await tap('.shortage '+m('buy'));await page.reload();
  await expect($('.shortage .in-bag')).toBeVisible();
  await shot('out',width===390);
  await tap('.shortage .in-bag');
  await expect($('.shopping-item')).toHaveCount(1);
  await tap('.shopping-select');await tap('[data-action="shopping-bought"]');
  await expect($('.shopping-item')).toHaveCount(0);
  await tap('#header a[href="#cabinet?tab=spices"]');
  await expect($('.open-shelves .jar-name')).toHaveText(staples.slice(0,6));
  await expect($('.shortage')).toHaveCount(0);
  assert.deepEqual((await saved()).pantry.ingredients,ingredients);
  assert.deepEqual((await saved()).shopping,[]);

  if(width===390||width===320){
    await tap('.moon-add');await expect($('.moon-grid .pick')).toHaveCount(15);
    for(const name of ['올리고당','고춧가루'])await tap(d('pick')+`[data-value="${name}"]`);
    await shot('add',width===390);
    await $('#moon-name').fill('두부');await tap('#moon-add button');await expect($('.moon-error')).not.toBeEmpty();
    await $('#moon-name').fill('다진마늘');await tap('#moon-add button');
    await expect($('.moon-grid .pick[aria-pressed=true]')).toHaveCount(3);
    await tap(d('save'));
    await expect($('.moon-tabs')).toContainText('양념 12');
    await expect($('.hidden-shelf .inner-rail')).toBeVisible();
    await tap(m('undo'));await expect($('.moon-tabs')).toContainText('양념 9');
    await tap(m('arrange'));await tap(d('pin')+'[data-value="맛술"]');
    await expect($('.moon-grid .jar-name').first()).toHaveText('맛술');
    await shot('order',width===390);
    await tap('.moon-sheet footer button');await page.reload();
    await expect($('.open-shelves .jar-name').first()).toHaveText('맛술');
    await expect($('.door-link')).toHaveAttribute('aria-expanded','false');
    await tap(m('recipes'));await expect($('.moon-recipe').first()).toBeVisible();
    await shot('recipes',width===390);
    await tap('.moon-recipe');await expect(page).toHaveURL(/#recipe\?id=.+from=spice$/);
    await tap('#header a[href="#cabinet?tab=spices"]');
    await tap(m('search'));await $('.moon-search').fill('두부');
    await expect($('.moon-recipe').first()).toBeVisible();await close();
    await tap('.moon-add');await tap(m('bulk'));
    await expect($('.open-shelves .shelf-jar')).toHaveCount(6);
    await expect($('.inner-rail .shelf-jar')).toHaveCount(18);
    await $('.inner-rail').evaluate(e=>{e.scrollLeft=0;});
    await shot('many',width===390);
    await tap(m('undo'));await tap('.moon-add');
    const custom='<img src=x onerror=alert(1)>';
    await $('#moon-name').fill(custom);await tap('#moon-add button');await tap(d('save'));
    await expect($('.moon-cupboard img[onerror]')).toHaveCount(0);
    assert.ok((await saved()).pantry.staples.includes(custom));
    await expect($('.moon-cupboard [data-moon="jar"]')).toHaveCount(10);
    await tap(m('undo'));
    await page.goto(BASE+'#pantry?tab=staples');
    await expect($('.door-link')).toHaveAttribute('aria-expanded','false');
  }

  // Suggested jars are actions, not stock. Opening a door must never seed the pantry.
  const reset=async pantry=>{
    await page.evaluate(({key,pantry,fixture})=>localStorage.setItem(key,JSON.stringify({...fixture,pantry})),{key:KEY,pantry,fixture});
    await page.reload();
    await $('.moon-cupboard').waitFor();
  };
  const suggestion=n=>`[data-moon="suggest"][data-value="${n}"]`;
  await reset({staples:[],ingredients:[]});
  await expect($('.moon-tabs')).toContainText('양념 0');
  await expect($('.open-shelves .quick-jar .jar-name')).toHaveText(staples.slice(0,6));
  await expect($('.hidden-shelf')).toHaveAttribute('inert','');
  await expect($(m('basics'))).toHaveText('기본 양념 6개 담기');
  await expect($(m('recipes'))).toHaveCount(0);
  await shot('empty',width<740);
  await tap('.door-link');
  await expect($('.hidden-shelf .quick-jar .jar-name')).toHaveText(staples.slice(6));
  await shot('empty-open',width===390);
  assert.deepEqual((await saved()).pantry,{staples:[],ingredients:[]});
  await expect($(suggestion('설탕'))).toHaveAccessibleName('설탕 담기');
  const slot=await $(suggestion('설탕')).boundingBox();
  await tap(suggestion('설탕'));
  await expect($('.moon-sheet')).not.toBeVisible();
  await expect($('.moon-tabs')).toContainText('양념 1');
  assert.deepEqual(await $(jar('설탕')).boundingBox(),slot,'Adding a jar must not shuffle the other targets');
  assert.deepEqual((await saved()).pantry.staples,['설탕']);
  await tap(suggestion('맛술'));
  await expect($('.door-link')).toContainText('안쪽 1개');
  assert.deepEqual((await saved()).pantry.staples,['설탕','맛술']);
  await shot('quick-add',width===390);
  await tap(m('undo'));
  assert.deepEqual((await saved()).pantry.staples,['설탕']);
  await page.reload();
  await expect($(jar('설탕'))).toHaveCount(1);
  await expect($(suggestion('설탕'))).toHaveCount(0);
  await tap(jar('설탕'));await tap(d('level')+'[data-value="out"]');await close();
  await expect($('.open-shelves .quick-jar')).toHaveCount(6);
  await expect($(suggestion('설탕'))).toHaveCount(0);
  await expect($('.shortage')).toContainText('다 씀');
  await shot('last-used',width===390);
  await reset({staples:[],ingredients:[{name:'간장',quantity:'한 병'}]});
  await expect($(suggestion('간장'))).toHaveCount(0);
  const shown=await $('.open-shelves .jar-name').allTextContents();
  await tap(m('basics'));
  assert.deepEqual((await saved()).pantry.staples,shown);
  assert.deepEqual((await saved()).pantry.ingredients,[{name:'간장',quantity:'한 병'}]);
  await expect($('.open-shelves [data-moon="jar"]')).toHaveCount(6);
  await expect($('.moon-tabs')).toContainText('양념 6');
  await tap('.door-link');
  await expect($('.hidden-shelf .quick-jar')).toHaveCount(3);
  await tap(m('undo'));
  assert.deepEqual((await saved()).pantry.staples,[]);
  await reset({staples:[],ingredients:[]});
  await tap(m('basics'));
  assert.deepEqual((await saved()).pantry.staples,staples.slice(0,6));
  await tap('.door-link');
  await shot('six-open',width===390);
  if(width===390||width===320){
    await tap(m('undo'));
    await page.goto(BASE+'#pantry');
    await tap('.inlay.jars .lacquer');
    await expect($('.inlay.jars .quick-jar')).toHaveCount(4);
    await expect($('.inlay.jars .lacquer')).toHaveCSS('visibility','hidden');
    await shot('quick-preview',width===390);
    await tap(suggestion('참기름'));
    assert.deepEqual((await saved()).pantry.staples,['참기름']);
    await tap(m('undo'));
    assert.deepEqual((await saved()).pantry.staples,[]);
    await tap('.inlay-close');
    await expect($('.inlay.jars .lacquer')).toBeVisible();
  }
  assert.deepEqual(unsafe,[]);assert.deepEqual(errors,[]);
  await context.close();
  console.log('PASS',engine.name(),width,'cabinet, stock, shopping, order, navigation and layout. No API writes.');
}
(async()=>{
  models();
  const browser=await engine.launch();
  try{
    for(const [w,h] of [[390,844],[320,740],[430,932],[1440,960]])await run(browser,w,h);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
