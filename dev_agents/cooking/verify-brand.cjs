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
      if(tab.includes('spices'))await expect(p.locator('.moon-cupboard')).toBeVisible();
      await expect(p.locator('h1')).toHaveCount(1);
      await expect(header.getByRole('heading',{level:1})).toHaveAccessibleName('우리집 한끼');
      await expect(header.locator('.brand')).toHaveAccessibleName('우리집 한끼');
      await expect(header.locator('.brand')).toHaveText('우리집 한끼.');
      await expect(p.locator('.today-line')).toHaveCount(tab==='home'?1:0);
      const info=await header.evaluate(async el=>{
        await document.fonts.ready;
        const part=selector=>el.querySelector(selector);
        const rect=selector=>part(selector).getBoundingClientRect();
        const icon=getComputedStyle(part('.brand'),'::before');
        const family=selector=>getComputedStyle(part(selector)).fontFamily.split(',')[0];
        const nav=document.querySelector('.registration-footer, #navigation').getBoundingClientRect();
        const box=el.getBoundingClientRect();
        return {
          gaps:[rect('.brand-house').left-rect('.brand').left-parseFloat(icon.width),rect('.brand-meal').left-rect('.brand-house').right],
          icon:icon.backgroundImage,font:family('.brand-meal').replaceAll('"',''),body:family('.brand-house')===getComputedStyle(document.documentElement).getPropertyValue('--font').split(',')[0].trim(),
          ready:[...document.fonts].some(f=>f.family.replaceAll('"','')==='Black Han Sans'&&f.status==='loaded'),
          top:box.y,height:box.height,aligned:!nav.width||Math.abs(nav.left-box.left)<1,
          overflow:document.documentElement.scrollWidth>innerWidth
        };
      });
      assert.match(info.icon,/assets\/moon\.svg/);
      assert.deepEqual(info.gaps,[6,6]);
      assert.equal(info.font,'Black Han Sans');
      assert(info.ready&&info.body&&!info.overflow,tab+' '+JSON.stringify(info));
      assert.equal(info.top,0);
      assert.equal(info.height,height<500?46:60);
      if(height>=500)assert(info.aligned,tab+' footer offset at '+width);
      const pixels=await header.screenshot({animations:'disabled'});
      if(!reference)reference=pixels;
      assert(reference.equals(pixels),`${width}px #${tab} differs from the home header`);
    }
    console.log('PASS',engine.name(),width,'identical headers and accessible names');
  }
  const house=header.locator('.brand-house'),meal=header.locator('.brand-meal');
  await expect(house).toHaveCSS('font-size','13px');
  await expect(house).toHaveCSS('font-weight','600');
  await expect(house).toHaveCSS('color','rgb(107, 100, 85)');
  await expect(meal).toHaveCSS('font-size','24px');
  await expect(meal).toHaveCSS('letter-spacing','-0.48px');
  await expect(meal).toHaveCSS('color','rgb(26, 26, 26)');
  await expect(meal.locator('.brand-dot')).toHaveCSS('color','rgb(224, 168, 0)');
  await header.locator('.brand').click();
  await expect(p.locator('#TD-01')).toBeVisible();
}

async function verifySummary(p){
  await p.setViewportSize({width:320,height:740});
  await p.clock.install({time:new Date('2026-12-14T10:59:00+09:00')});
  await p.clock.pauseAt(new Date('2026-12-14T10:59:59+09:00'));
  await p.reload();
  const line=p.locator('.today-line');
  await expect(line).toHaveText('월요일 아침 · 닭다리살 먼저 써요');
  await expect(line).toHaveCSS('font-size','14px');
  await expect(line).toHaveCSS('color','rgb(107, 100, 85)');
  await expect(line).toHaveCSS('font-weight','400');
  await expect(line.locator('strong')).toHaveText('닭다리살');
  await expect(line.locator('strong')).toHaveCSS('font-weight','700');
  const bar=await p.locator('#header').boundingBox();
  assert.equal((await line.boundingBox()).y,bar.y+bar.height);
  await p.locator('[data-action="toggle-search"]').dispatchEvent('click');
  await p.locator('#search').fill('찌개');
  await p.clock.fastForward(2000);
  await expect(line).toHaveText('월요일 점심 · 닭다리살 먼저 써요');
  await expect(p.locator('#search')).toHaveValue('찌개');
  await p.clock.fastForward('06:00:00');
  await expect(line).toHaveText('월요일 저녁 · 닭다리살 먼저 써요');
  await p.clock.fastForward('07:00:00');
  await expect(line).toHaveText('화요일 아침 · 두부 먼저 써요');
  await expect(p.locator('#search')).toHaveValue('찌개');
  await p.locator('[data-action="toggle-search"]').dispatchEvent('click');
  await p.clock.fastForward(100);
  async function change(items){
    await p.evaluate(({items,key})=>{
      const data=JSON.parse(localStorage.getItem(key));
      data.pantry.ingredients=items;
      const newValue=JSON.stringify(data);
      localStorage.setItem(key,newValue);
      window.dispatchEvent(new StorageEvent('storage',{key,newValue}));
    },{items,key});
  }
  for(const items of [[],ingredients.slice(0,2)]){
    await change(items);
    await expect(line).toHaveText('화요일 아침');
    await expect(line.locator('strong')).toHaveCount(0);
  }
  const name='닭다리살 <i>한 팩</i> '+ '길게 쓴 식재료 '.repeat(4);
  await change([{name,useBy:'2026-12-15'}]);
  await expect(line.locator('strong')).toHaveText(name.trim());
  await expect(line.locator('i')).toHaveCount(0);
  await p.evaluate(()=>document.fonts.ready);
  await expect.poll(()=>line.evaluate(el=>{
    const name=el.querySelector('strong');
    return el.offsetHeight===20&&el.scrollWidth===el.clientWidth&&name.scrollWidth>name.clientWidth;
  })).toBe(true);
  // The estimated tofu date and the printed egg date tie. Use shelf order.
  await change([{name:'두부',addedAt:'2026-12-15'},ingredients[2]]);
  await expect(line.locator('strong')).toHaveText('달걀');
  await change([{name:'두부',addedAt:'2026-12-14'},ingredients[2]]);
  await expect(line.locator('strong')).toHaveText('두부');
  assert.equal(await line.locator('strong').textContent(),await p.locator('.priority-name').first().textContent());
  console.log('PASS',engine.name(),'meal boundaries, midnight, stock edits, empty, expired, unknown, estimated and long names');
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
