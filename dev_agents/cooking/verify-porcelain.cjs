// node prototypes/hankki/preview.mjs --stitch, then node verify-porcelain.cjs [capture directory]
const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const P=require('./mobile/pantry.js'), S=require('./mobile/shopping.js');
const root='http://127.0.0.1:4197/', key='today-table-mobile-v1';
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
const out=process.argv[2];
const chicken={servings:4,ingredients:[{name:'닭다리살',amount:600,unit:'g'}]};
const stock=quantity=>({ingredients:[{name:'닭다리살',quantity}]});
for(const [quantity,n,short] of [['300g',4,'300g'],['0.4 kg',4,'200g'],['300g',2,null],['1팩',4,null],['약 200g',4,null],['600ml',4,null]]){
  const m=P.match(chicken,stock(quantity),n);
  assert.equal(m.shortages['닭다리살']||null,short);
  assert.equal(m.missing.length,short?1:0);
  const result=S.add([],['닭다리살'],{pantry:stock(quantity),shortages:m.shortages,for:'닭구이'});
  assert.equal(result.added,short?1:0);
}
async function verify(){
  if(out)fs.mkdirSync(out,{recursive:true});
  const b=await engine.launch();
  try{
    const p=await b.newPage({viewport:{width:393,height:884},timezoneId:'Asia/Seoul',locale:'ko-KR',isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
    p.setDefaultTimeout(5000);
    const errors=[], $=s=>p.locator(s);
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',route=>{
      const req=route.request();
      if(req.url()===root+'api/config')return route.fulfill({json:{sharing:false}});
      return req.url().startsWith(root)&&!req.url().startsWith(root+'api/')&&req.method()==='GET'?route.continue():route.abort();
    });
    const data=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const replace=async value=>{
      await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,value]);
      await p.reload();
    };
    const shot=async name=>{
      await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.getBoundingClientRect().top<innerHeight).map(i=>i.decode()))});
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow');
      if(name&&out)await p.screenshot({path:out+'/'+engine.name()+'-'+name+'.png',animations:'disabled'});
    };
    await p.clock.setFixedTime(new Date('2026-12-16T17:30:00+09:00'));
    await p.goto(root+'index.html#home');
    const original=await data();
    const title=$('.lead-dish h2'),open=$('.decision a'),close=$('.sheet-close');
    const next=$('[data-action=next-dish]'),toggle=$('.step-history [role=switch]');
    const amount=name=>$('.ingredients li').filter({hasText:name}).locator('.ingredient-amount');
    const start=$('[data-action=start]'),badge=$('.recipe-sheet .cooked-label');
    const sheetUrl=root+'index.html#recipe?id=house-grilled-chicken&from=home';
    for(const [width,height] of [[320,640],[393,884],[430,932],[390,844],[390,700],[844,390],[1440,900]]){
      await p.setViewportSize({width,height});
      await expect(title).toHaveText('간장 닭다리구이');
      await expect($('.lead-photo img')).toHaveAttribute('src',original.entries.find(e=>e.id==='stitch-meal').photo);
      await expect($('.made-before')).toHaveText('만들어 본 요리');
      await expect($('.menu-time .shopping-link')).toHaveText('양파 1개 필요');
      await expect(next).toHaveText('다른 메뉴');
      const capture=[320,393,430].includes(width)||height===844;
      await shot(capture?'home-'+width:null);
      if(capture&&out){
        await p.evaluate(()=>window.scrollTo({top:document.body.scrollHeight,behavior:'instant'}));
        await shot('lower-'+width);
        await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      }
      if(height>500){
        const cta=await open.boundingBox(),nav=await $('#navigation').boundingBox();
        assert(cta.y+cta.height<=nav.y+1,'covered CTA '+width+': '+JSON.stringify({cta,nav}));
      }
      await open.click();
      await expect(close).toBeVisible();
      await expect(start).toBeEnabled();
      await expect(amount('닭다리살')).toHaveText('600g');
      await expect($('.purchase-header h3')).toHaveText('구매 필요');
      await expect($('.purchase-group li>div')).toHaveText('양파 1개');
      const buy=await $('.purchase-group').boundingBox(),inStock=await $('.in-stock').first().boundingBox();
      assert(buy.y+buy.height<=inStock.y+1,'missing items must be listed first');
      const add=await $('.purchase-group button').boundingBox();
      assert(add.height>=44&&add.x+add.width<=width,'add button size');
      await expect(badge).toHaveText('만들어 본 요리');
      await expect($('.recipe-supplies>.ingredients .ingredient-amount')).toHaveText(['600g','1대']);
      await expect($('.recipe-seasonings .ingredient-amount')).toHaveText(['3큰술','1큰술','3큰술','1작은술']);
      await expect($('.seasoning-title')).toHaveText('양념');
      await expect($('.recipe-method h2')).toHaveText('만드는 법');
      await expect($('.recipe-method li')).toHaveCount(3);
      await shot(capture?'recipe-'+width:null);
      if(capture&&height>=844){
        const last=await $('.recipe-method li:last-child p').boundingBox(),dock=await $('.meal-actions').boundingBox();
        assert(last.y+last.height<=dock.y+1,'last step hidden behind button '+JSON.stringify({last,dock}));
      }
      if(width===320&&out){
        await $('.recipe-method h2').evaluate(el=>scrollTo({top:el.getBoundingClientRect().top+scrollY-88,behavior:'instant'}));
        await shot('method-320');
      }
      if(width===430)await $('.sheet-backdrop').click({position:{x:100,y:30}});
      else if(width===393)await p.keyboard.press('Escape');
      else await close.click();
      await expect(title).toHaveText('간장 닭다리구이');
    }
    await p.setViewportSize({width:393,height:884});
    const number=await $('.pick-position i').count();
    assert(number>1);
    // One horizontal gesture on the menu, with vertical scrolling and screen edges left alone.
    const swipe=(x,y,dx,dy)=>$('.lead-dish').evaluate((el,{x,y,dx,dy})=>{
      const down={clientX:x,clientY:y},up={clientX:x+dx,clientY:y+dy};
      for(const type of ['touchstart','touchend']){
        const e=new Event(type,{bubbles:true,cancelable:true});
        Object.defineProperties(e,{touches:{value:type==='touchstart'?[down]:[]},changedTouches:{value:[up]}});
        el.dispatchEvent(e);
      }
    },{x,y,dx,dy});
    await swipe(200,190,75,130);
    await swipe(8,180,170,0);
    await expect(title).toHaveText('간장 닭다리구이');
    await swipe(302,180,-180,5);
    await expect(title).not.toHaveText('간장 닭다리구이');
    await expect($('.made-before')).toHaveCount(0);
    await swipe(96,180,180,8);
    await expect(title).toHaveText('간장 닭다리구이');
    await $('.home-memory').click();
    await expect($('.step-history[open]')).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-checked','false');
    await shot('from-memo');
    await close.click();
    const dishes=new Set();
    for(let i=0;i<number;i++){
      await next.click();
      const dish=await title.innerText();
      assert(!dishes.has(dish));dishes.add(dish);
      assert.equal(await $('.lead-photo').count(),i===number-1?1:0);
      if(i===0)await shot('alternate');
      await open.click();
      await expect($('.detail-title h1')).toBeVisible();
      if(i%2)await p.goBack();else await close.click();
      await expect(title).toHaveText(dish);
    }
    await expect(title).toHaveText('간장 닭다리구이');
    await $('#header [data-action=bookmark]').click();
    await p.reload();
    await expect($('#header [data-action=bookmark]')).toHaveAttribute('aria-pressed','true');
    await $('.menu-time .shopping-link').click();
    await $('[data-action=shopping-add][data-name=양파]').click();
    await expect($('.shopping-added')).toHaveText('담았어요');
    await expect($('.purchase-header h3')).toHaveText('장보기 목록');
    await p.reload();
    await expect($('.shopping-added')).toHaveCount(1);
    await close.click();
    await expect($('.menu-time .shopping-link')).toHaveText('양파 담았어요');
    await shot('added-home');
    await $('.menu-time .shopping-link').click();
    await expect($('.shopping-list')).toContainText('양파');
    await p.goBack();
    await open.click();
    assert.deepEqual((await data()).shopping.filter(i=>i.name==='양파').map(i=>i.for),['1개 · 간장 닭다리구이']);
    await $('.step-history summary').click();
    await expect(toggle).toHaveAttribute('aria-checked','false');
    const switchVisible=()=>p.evaluate(()=>
      document.querySelector('.step-history [role=switch]').getBoundingClientRect().bottom<=
      document.querySelector('.meal-actions').getBoundingClientRect().top);
    await expect.poll(switchVisible).toBe(true);
    await toggle.click();await expect(amount('대파')).toHaveText('2대');
    await expect($('#changed-step>p')).toContainText('두 배');
    await expect.poll(switchVisible).toBe(true);
    await shot('history');
    await $('[data-action=servings][data-delta="-1"]').click();await expect(amount('대파')).toHaveText('1.5대');
    await toggle.click();await expect(amount('대파')).toHaveText('0.75대');
    await toggle.click();await start.click();
    await expect($('.progress-header')).toContainText('3인분');
    await p.reload();await $('[data-action=step][data-delta="1"]').click();
    await expect($('.cooking-step')).toContainText('두 배');
    await expect($('.ingredients')).toContainText('1.5대');
    assert.equal((await data()).entries.length,original.entries.length);
    await shot('cook');
    const partial=structuredClone(original);
    partial.pantry.ingredients.find(i=>i.name==='닭다리살').quantity='300g';
    partial.pantry.ingredients.push({name:'양파',quantity:'1개'});
    await replace(partial);
    await p.goto(root+'index.html#home');
    await expect($('.menu-time')).toContainText('닭다리살 300g 더');
    await open.click();
    await expect($('.ing-no')).toContainText('300g 더 필요');
    await shot('short');
    await p.setViewportSize({width:320,height:640});
    await shot('short-320');
    await p.setViewportSize({width:393,height:884});
    await $('[data-action=shopping-add][data-name=닭다리살]').click();
    await $('.shopping-added').click();
    await expect($('.shopping-list')).toContainText('300g 더');
    const multiple=structuredClone(original);
    multiple.pantry.ingredients=multiple.pantry.ingredients.filter(i=>i.name!=='대파');
    multiple.pantry.staples=multiple.pantry.staples.filter(i=>i!=='참기름');
    await replace(multiple);
    await p.goto(sheetUrl);
    await p.setViewportSize({width:320,height:640});
    await expect($('.purchase-group li')).toHaveCount(3);
    await expect($('.shopping-add-all')).toHaveText('3가지 모두 담기');
    await shot('multiple');
    await $('[data-action=shopping-add][data-name=양파]').click();
    await expect($('.shopping-add-all')).toHaveText('2가지 모두 담기');
    await $('.shopping-add-all').click();
    await expect($('.shopping-added')).toHaveCount(3);
    await expect($('.shopping-add-all')).toHaveCount(0);
    const items=(await data()).shopping;
    assert.equal(items.filter(i=>i.name==='양파').length,1);
    assert.equal(items.find(i=>i.name==='참기름').for,'1작은술 · 간장 닭다리구이');
    await $('.shopping-added').first().click();
    await expect($('.shopping-list')).toContainText('1개 · 간장 닭다리구이');
    if(out){
      await expect($('#toast')).not.toHaveClass(/visible/);
      await shot('basket');
    }
    await p.setViewportSize({width:393,height:884});
    await replace(partial);
    await p.goto(sheetUrl);
    for(let i=0;i<2;i++)await $('[data-action=servings][data-delta="-1"]').click();
    await expect($('.purchase-group')).toHaveCount(0);
    await expect(amount('닭다리살')).toHaveText('300g');
    await shot('stocked');
    const unknown=structuredClone(original);
    unknown.pantry={ingredients:[],staples:[]};
    await replace(unknown);
    await expect($('.purchase-group')).toHaveCount(0);
    await expect($('.shopping-unknown')).toBeVisible();
    await shot('unknown');
    // Match the dish, not an ingredient, a bookmark, a restaurant visit or a future entry.
    const firstTime=structuredClone(original);
    firstTime.entries=firstTime.entries.filter(e=>e.id!=='stitch-meal');
    const logged=original.entries.find(e=>e.id==='stitch-meal');
    firstTime.saved.push(logged.recipeId);
    await replace(firstTime);
    await expect(badge).toHaveCount(0);
    await expect($('.sheet-photo')).toHaveCount(0);
    await shot('first-time');
    const meal={...logged,photo:'',rating:'okay',next:'',note:''};
    firstTime.entries.unshift({...meal,homeCooked:false},{...meal,id:'future',date:'2026-12-18T10:00:00Z'},
      {...meal,id:'legacy',homeCooked:undefined});
    await replace(firstTime);
    await expect(badge).toHaveCount(0);
    // Same meal entered by hand with different spacing. No rating or recipe link is needed.
    firstTime.entries.unshift({...meal,id:'manual',recipeId:'',title:'간장 닭다리 구이',rating:''});
    await replace(firstTime);
    await expect(badge).toHaveCount(1);
    await shot('manual');
    firstTime.entries[0].homeCooked=false;
    await replace(firstTime);
    await expect(badge).toHaveCount(0);
    partial.family.members[0].allergyStatus='specified';
    partial.family.members[0].allergens=['닭고기'];
    await replace(partial);
    await p.goto(root+'index.html#home');
    await expect($('.lead-dish,.alternatives').first()).not.toContainText('닭다리구이');
    await p.goto(sheetUrl);
    await expect(start).toBeDisabled();
    await expect($('.allergy-alert')).toBeVisible();
    await shot('excluded');
    const fresh={version:1,recipes:[],entries:[],saved:[],shopping:[],pantry:{ingredients:[],staples:[]}};
    await replace(fresh);
    await p.goto(root+'index.html#home');
    await expect($('.lead-photo,.made-before,.shopping-link')).toHaveCount(0);
    await expect($('.home-add-food')).toBeVisible();
    await shot('empty-home');
    await $('.home-add-food').click();
    await expect($('#pantry-name')).toBeVisible();
    assert.deepEqual(errors,[]);
    console.log('PASS',engine.name(),'B-48/B-50 home, memo shortcut, swipe, rotate, return, sizes, shopping, quantities, sheet sections, home-cooked labels, step edits, cooking, reload and exclusion.');
  }finally{await b.close()}
}
verify().catch(e=>{console.error(e);process.exitCode=1});
