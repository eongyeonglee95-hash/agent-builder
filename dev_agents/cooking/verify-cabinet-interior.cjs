// B-52 · node verify-cabinet-interior.cjs [screenshot folder] · use the --stitch preview.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
const origin=new URL(process.env.BASE_URL||'http://127.0.0.1:4197/').origin;
assert(['127.0.0.1','localhost'].includes(new URL(origin).hostname));
const out=process.argv[2],key='today-table-mobile-v1';

async function verify(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,
    serviceWorkers:'block',locale:'ko-KR',timezoneId:'Asia/Seoul',reducedMotion:'reduce'});
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.origin!==origin||req.method()!=='GET')return route.abort();
    if(url.pathname.startsWith('/api/'))return route.fulfill({json:{sharing:false}});
    return route.continue();
  });
  const $=s=>page.locator(s);
  const open=()=>$('.cabinet-enter').tap();
  const size=async()=>page.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect();
    const {top,height}=box('.cabinet-art'),cta=box('.food-search');
    return [top,height,cta.top,cta.bottom,box('#navigation').top,document.documentElement.scrollHeight,scrollY];
  });
  const shot=async name=>{
    if(out)await $('.toast.visible').waitFor({state:'hidden',timeout:60000});
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()}));
      await Promise.all(['moon-tide','peony'].map(file=>{const img=new Image();img.src='assets/'+file+'.png';return img.decode()}));
    });
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page width: '+name);
    if(out)await page.screenshot({path:join(out,engine.name()+'-'+name+'-'+width+'.png'),animations:'disabled'});
  };
  await page.goto(origin+'/index.html#cabinet');
  await expect($('.cabinet-enter')).toHaveAttribute('aria-expanded','false');
  await shot('closed');
  await open();
  await expect($('.fridge-chip')).toHaveCount(13);
  await shot('open');
  const initial=await size();
  assert(initial[3]+7<=initial[4]&&initial[5]<=height+1&&initial[6]===0,JSON.stringify(initial));
  const lower='.fridge-comp-lower ';
  const next=$(lower+'.food-step').last(),prev=$(lower+'.food-step').first();
  await expect(prev).toBeDisabled();
  await expect($(lower+'.food-page-number')).toHaveText('1 / 2');
  if(engine===chromium&&width===390){
    const session=await page.context().newCDPSession(page);
    const r=await $(lower+'.food-pages').boundingBox();
    for(let i=0;i<=8;i++)await session.send('Input.dispatchTouchEvent',{
      type:i?'touchMove':'touchStart',touchPoints:[{x:r.x+r.width*(.9-i*.1),y:r.y+r.height/2}]});
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else await next.tap();
  await expect(next).toBeDisabled();
  await expect($(lower+'.food-page-number')).toHaveText('2 / 2');
  await expect($('.fridge-chip[aria-label=당근]')).toBeInViewport();
  await shot('second');
  await $('.fridge-chip[aria-label=당근]').tap();
  await $('[data-action=pantry-edit]').tap();
  await $('#pantry-edit-quantity').fill('반 개');
  await shot('edit');
  await $('#pantry-edit-form [type=submit]').tap();
  await expect($('.fridge-chip[aria-label=당근]')).toContainText('반 개');
  await expect($(lower+'.food-page-number')).toHaveText('2 / 2');
  await prev.tap();
  await expect($('.fridge-panel')).toHaveCount(0);
  await expect(prev).toBeDisabled();
  await $('[data-action=due-filter][data-value="3"]').tap();
  await expect($('.fridge-chip')).toHaveCount(4);
  await shot('three');
  assert.deepEqual(await size(),initial);
  await $('[data-action=due-filter][data-value="0"]').tap();
  await $('#shelf-lower button').tap();
  await expect($('#shelf-rows-lower')).toBeHidden();
  assert.deepEqual(await size(),initial);
  await $('.moon-tabs a').last().tap();
  await $('.door-link').tap();
  await shot('jars');
  assert(await page.evaluate(()=>document.querySelector('.moon-cta').getBoundingClientRect().bottom+6
    <=document.querySelector('#navigation').getBoundingClientRect().top),'jars and navigation');
  await $('.moon-drawer').tap();
  await expect($('#moon-title')).toHaveText('진열 순서');
  await $('.moon-sheet [data-value="후추"]').tap();
  await $('.moon-sheet footer button').tap();
  await expect($('.open-shelves .jar-name').first()).toHaveText('후추');
  const spiceSize=()=>page.evaluate(()=>['.furniture','.moon-cta'].map(s=>{
    const box=document.querySelector(s).getBoundingClientRect();
    return [box.top,box.height];
  }));
  const start=await spiceSize();
  await page.evaluate(key=>{
    const state=JSON.parse(localStorage.getItem(key));
    const staples=Array.from({length:40},(_,i)=>'양념'+String.fromCharCode(44032+i));
    state.pantry={ingredients:[],staples,spiceStock:staples.map(name=>({name,level:'low'}))};
    localStorage.setItem(key,JSON.stringify(state));
  },key);
  await page.reload();
  await $('.door-link').tap();
  await expect($('.shortage')).toHaveCount(40);
  assert.deepEqual(await spiceSize(),start);
  await $('.restock').evaluate(el=>el.scrollTop=el.scrollHeight);
  await expect($('.shortage').last()).toBeInViewport();
  await $('.moon-tabs a').first().tap();
  for(const count of [1,40,100,0]){
    await page.evaluate(({key,count})=>{
      const state=JSON.parse(localStorage.getItem(key));
      const examples='두부 콩나물 달걀 우유 닭다리살 배추 버섯 오이 소고기 무 당근 대파 감자 쌀 양파 마늘'.split(' ');
      const ingredients=Array.from({length:count},(_,i)=>{
        const group=count===100?0:Math.floor(i/4)%4;
        const name=examples[i]||'식재료'+String.fromCharCode(44032+i);
        return {name,place:['fridge','fridge','freezer','room'][group],shelf:group?'lower':'upper',quantity:'한 봉',
          useBy:count===100?window.TablePantry.today():undefined};
      });
      state.pantry={ingredients,staples:[]};
      localStorage.setItem(key,JSON.stringify(state));
    },{key,count});
    await page.reload();
    await open();
    await expect($('.fridge-chip')).toHaveCount(count);
    if(!count){
      await expect($('.inlay-empty button')).toBeVisible();
      await shot('empty');
      await $('.moon-tabs a').last().tap();
      await $('.moon-drawer').tap();
      await expect($('#moon-title')).toHaveText('양념 추가');
      break;
    }
    await shot('stock-'+count);
    assert.deepEqual(await size(),initial);
    if(count===100){
      await expect($('[data-action=due-filter][data-value="3"]')).toContainText('100');
    }
    if(count===1){
      await $('[data-action=due-filter][data-value="3"]').tap();
      await expect($('.empty-filter')).toBeVisible();
      await shot('none');
    }else{
      const rail=$('.food-pages').first();
      await rail.evaluate(el=>el.scrollLeft=el.scrollWidth);
      await expect($('.food-step').nth(1)).toBeDisabled();
      const last=rail.locator('.fridge-chip').last();
      await last.tap();
      await expect($('.fridge-panel strong')).toContainText(await last.getAttribute('aria-label'));
      await expect(last).toBeInViewport();
      assert.deepEqual(await size(),initial);
      if(count===40){
        await last.tap();
        await $('.cabinet-contents').evaluate(el=>el.scrollTop=el.scrollHeight);
        await $('.fridge-comp-room .fridge-chip').first().tap();
        await expect($('.fridge-panel')).toBeInViewport();
        await shot('last');
        assert.deepEqual(await size(),initial);
      }
    }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',engine.name(),width,'13/1/40/100, frame',initial[1],'CTA',initial[2],'empty, controls, edit, reorder and 40 low jars');
  await page.close();
}

(async()=>{
  const browser=await engine.launch();
  try{for(const [w,h] of [[390,844],[320,640],[393,884],[430,932]])await verify(browser,w,h);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
