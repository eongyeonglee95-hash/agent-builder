// Run against the local mobile app. Set BROWSER=webkit for a second engine.
const assert=require('node:assert/strict');
const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
const base=process.env.BASE_URL||'http://127.0.0.1:4186/';
const key='today-table-mobile-v1';
const ingredients=[
  {name:'기한 지남',useBy:'2026-12-13'}, {name:'쌀'}, {name:'달걀',useBy:'2026-12-19'},
  {name:'두부',useBy:'2026-12-15'}, {name:'닭다리살',useBy:'2026-12-14'}
];

async function verifyHeader(p){
  const header=p.locator('#header');
  for(const [width,height] of [[320,740],[390,844],[430,932],[844,390],[1440,950]]){
    await p.setViewportSize({width,height});
    let reference;
    for(const tab of ['home','cabinet','cabinet?tab=spices','notes','shelf','family','pantry']){
      await p.goto(base+'#'+tab);
      await expect(p.locator('body')).toHaveAttribute('data-page',tab.split('?')[0]);
      if(tab.includes('spices'))await expect(p.locator('.fr-jars')).toBeVisible();
      await expect(p.locator('h1')).toHaveCount(1);
      await expect(header.getByRole('heading',{level:1})).toHaveAccessibleName('우리집 한끼');
      await expect(header.locator('.brand')).toHaveAccessibleName('우리집 한끼');
      await expect(header.locator('.brand')).toHaveText('우리집 한끼');
      await expect(p.locator('.today-line')).toHaveCount(tab==='home'?1:0);
      const info=await header.evaluate(async el=>{
        await document.fonts.ready;
        const part=selector=>el.querySelector(selector);
        const rect=selector=>part(selector).getBoundingClientRect();
        const icon=part('.brand svg');
        const family=selector=>getComputedStyle(part(selector)).fontFamily.split(',')[0];
        const nav=document.querySelector('.registration-footer, #navigation').getBoundingClientRect();
        const box=el.getBoundingClientRect();
        return {
          gap:rect('.brand-words').left-icon.getBoundingClientRect().right,
          icon:icon.getAttribute('viewBox'),font:family('.brand-words').replaceAll('"',''),
          ready:[...document.fonts].some(f=>f.family.replaceAll('"','')==='Pretendard'&&f.status==='loaded'),
          top:box.y,height:box.height,aligned:!nav.width||Math.abs(nav.left+nav.width/2-box.left-box.width/2)<1,
          overflow:document.documentElement.scrollWidth>innerWidth
        };
      });
      assert.equal(info.icon,'154 181 400 448');
      assert.equal(info.gap,7);
      assert.equal(info.font,'Pretendard');
      assert(info.ready&&!info.overflow,tab+' '+JSON.stringify(info));
      assert.equal(info.top,0);
      assert.equal(info.height,tab==='home'?78:height<500?46:60);
      if(height>=500)assert(info.aligned,tab+' footer offset at '+width);
      if(tab==='family'){
        await expect(header).toHaveCSS('background-color','rgb(243, 244, 251)');
        await expect(header.locator('.brand-words')).toHaveCSS('font-weight','600');
        await expect(header.locator('.brand-words')).toHaveCSS('font-size','16px');
        continue;
      }
      const pixels=await header.locator('.brand').screenshot({animations:'disabled'});
      if(tab==='home')continue; // The photo header has a white wordmark.
      if(!reference)reference=pixels;
      assert(reference.equals(pixels),`${width}px #${tab} differs from the home header`);
    }
    console.log('PASS',engine.name(),width,'consistent wordmarks and accessible names');
  }
  const wordmark=header.locator('.brand-words');
  await expect(wordmark).toHaveCSS('font-size','16px');
  await expect(wordmark).toHaveCSS('font-weight','600');
  await header.locator('.brand').click();
  await expect(p.locator('#TD-01')).toBeVisible();
}

async function verifySummary(p){
  await p.setViewportSize({width:320,height:740});
  await p.clock.install({time:new Date('2026-12-14T20:58:00+09:00')});
  await p.clock.pauseAt(new Date('2026-12-14T20:59:59+09:00'));
  await p.reload();
  const line=p.locator('.today-line');
  await expect(line).toHaveText('오늘 저녁');
  await expect(line).toHaveCSS('font-size','14px');
  await expect(line).toHaveCSS('color',/rgba?\(255, 255, 255/);
  const more=async()=>{
    const n=await p.locator('.pick-position i').count();
    for(let i=1;i<n;i++)await p.locator('[data-action=next-dish]').click();
    await expect(p.locator('.pick-more')).toBeVisible();
  };
  await expect(p.locator('.due-reason')).toContainText(/오늘까지|내일까지/);
  const due=(await p.locator('.due-reason').innerText()).split(' ')[0];
  await more();
  await expect(p.locator('.priority-items a')).toHaveCount(2);
  await expect(p.locator('.priority-items')).toContainText(due);
  await p.locator('[data-action=next-dish]').click();
  await p.locator('[data-action="toggle-search"]').dispatchEvent('click');
  await p.locator('#search').fill('찌개');
  await p.clock.fastForward(1000);
  await expect(line).toHaveText('내일 아침');
  await expect(p.locator('#search')).toHaveValue('찌개');
  await p.clock.fastForward('03:00:00');
  await expect(line).toHaveText('오늘 저녁');
  await expect(p.locator('#search')).toHaveValue('찌개');
  await p.locator('[data-action="toggle-search"]').dispatchEvent('click');
  await p.clock.fastForward(100);
  await expect(p.locator('.urgent time,.due-reason')).toHaveCount(1);
  await expect(p.locator('.urgent time,.due-reason')).toContainText(/오늘까지|D-0/);
  const name='닭다리살 <i>한 팩</i> '+'길게 쓴 식재료 '.repeat(4);
  await p.evaluate(({name,key})=>{
    const data=JSON.parse(localStorage.getItem(key));
    data.pantry.ingredients=[{name,useBy:'2026-12-15'},{name:'두부',addedAt:'2026-12-14'},
      {name:'콩나물',useBy:'2026-12-16'},{name:'대파',useBy:'2026-12-16'}];
    const newValue=JSON.stringify(data);
    localStorage.setItem(key,newValue);
    window.dispatchEvent(new StorageEvent('storage',{key,newValue}));
  },{name,key});
  await more();
  await expect(p.locator('.priority-items i')).toHaveCount(0);
  await expect(p.locator('.priority-items')).toContainText(name.trim());
  await expect(p.locator('.priority-items')).toContainText('예상 D-3');
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  console.log('PASS',engine.name(),'21:00, midnight, search persistence, D-0, estimated, expired, undated and long names');
}

(async()=>{
  const browser=await engine.launch();
  try{
    const p=await browser.newPage({
      locale:'ko-KR',timezoneId:'Asia/Seoul',isMobile:true,hasTouch:true,deviceScaleFactor:3,
      serviceWorkers:'block',reducedMotion:'reduce'
    });
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',r=>{
      const req=r.request();
      if(req.url()===base+'api/config')return r.fulfill({json:{sharing:false}});
      if(!req.url().startsWith(base)||req.method()!=='GET'||req.url().startsWith(base+'api/'))return r.abort();
      return r.continue();
    });
    await p.addInitScript(({key,ingredients})=>{
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,recipes:[],saved:[],entries:[],pantry:{ingredients,staples:['소금']},shopping:[{name:'간장'}]}));
    },{key,ingredients});
    await verifyHeader(p);
    await verifySummary(p);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
