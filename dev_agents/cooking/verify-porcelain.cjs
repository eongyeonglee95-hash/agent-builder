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
    const start=$('[data-action=start]');
    for(const [width,height] of [[320,640],[393,884],[430,932],[390,844],[390,700],[844,390],[1440,900]]){
      await p.setViewportSize({width,height});
      await expect(title).toHaveText('간장 닭다리구이');
      await expect($('.lead-photo img')).toHaveAttribute('src',original.entries.find(e=>e.id==='stitch-meal').photo);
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
      await shot([320,393].includes(width)?'recipe-'+width:null);
      if(width===430)await $('.sheet-backdrop').click({position:{x:100,y:30}});
      else if(width===393)await p.keyboard.press('Escape');
      else await close.click();
      await expect(title).toHaveText('간장 닭다리구이');
    }
    await p.setViewportSize({width:393,height:884});
    const number=await $('.pick-position i').count();
    assert(number>1);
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
    await open.click();
    await $('[data-action=shopping-add][data-name=양파]').click();
    await expect($('.shopping-added')).toHaveText('담았어요');
    await expect($('.purchase-header h3')).toHaveText('장보기 목록');
    await p.reload();
    await expect($('.shopping-added')).toHaveCount(1);
    assert.deepEqual((await data()).shopping.filter(i=>i.name==='양파').map(i=>i.for),['1개 · 간장 닭다리구이']);
    await $('.step-history summary').click();
    await expect(toggle).toHaveAttribute('aria-checked','false');
    await toggle.click();await expect(amount('대파')).toHaveText('2대');
    await expect($('#changed-step>p')).toContainText('두 배');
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
    await p.goto(root+'index.html#recipe?id=house-grilled-chicken&from=home');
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
    await p.goto(root+'index.html#recipe?id=house-grilled-chicken&from=home');
    for(let i=0;i<2;i++)await $('[data-action=servings][data-delta="-1"]').click();
    await expect($('.purchase-group')).toHaveCount(0);
    await expect(amount('닭다리살')).toHaveText('300g');
    await shot('stocked');
    const unknown=structuredClone(original);
    unknown.pantry={ingredients:[],staples:[]};
    await replace(unknown);
    await expect($('.purchase-group')).toHaveCount(0);
    await expect($('.shopping-unknown')).toBeVisible();
    partial.family.members[0].allergyStatus='specified';
    partial.family.members[0].allergens=['닭고기'];
    await replace(partial);
    await p.goto(root+'index.html#home');
    await expect($('.lead-dish,.alternatives').first()).not.toContainText('닭다리구이');
    await p.goto(root+'index.html#recipe?id=house-grilled-chicken&from=home');
    await expect(start).toBeDisabled();
    await expect($('.allergy-alert')).toBeVisible();
    await shot('excluded');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine.name(),'B-48 home, rotate, return, sizes, shopping, quantities, step edits, cooking, reload and exclusion.');
  }finally{await b.close()}
}
verify().catch(e=>{console.error(e);process.exitCode=1});
