// B-55 · node sites-source/hankki-najeon/verify.cjs [capture directory]
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../../../retire-together/web/node_modules/@playwright/test');
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
const url=process.env.BASE_URL||'http://127.0.0.1:4285/';
const out=process.argv[2];
assert(['127.0.0.1','localhost'].includes(new URL(url).hostname));
async function check(browser,width,height){
  const mobile=width<1000;
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,locale:'ko-KR',reducedMotion:'reduce',serviceWorkers:'block'});
  page.setDefaultTimeout(35000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await page.route('**/*',r=>r.request().method()==='GET'&&new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.goto(url);
  const $=s=>page.locator(s);
  const click=s=>mobile?$(s).first().tap():$(s).first().click();
  const show=async key=>{
    if(mobile)await click('[data-view="'+key+'"]');
    await expect($('.design.'+key)).toBeVisible();
  };
  async function shot(label){
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.images].map(img=>img.decode()));
      await Promise.all(['moon-tide','peony'].map(f=>{const img=new Image();img.src='assets/'+f+'.png';return img.decode()}));
    });
    if(out)await page.screenshot({path:join(out,engine.name()+'-'+width+'-'+label+'.png'),animations:'disabled'});
  }
  const bounds=key=>page.evaluate(key=>{
    const group=document.querySelector('.design.'+key);
    const box=s=>group.querySelector(s).getBoundingClientRect();
    const heights=[box('.scene').height,box('.find').top,box('.find').bottom,document.documentElement.scrollHeight];
    return heights;
  },key);
  const sizes={};
  for(const count of [13,40,100]){
    await click('[data-count="'+count+'"]');
    for(const key of ['shelf','drawer','due']){
      await show(key);
      const b=await bounds(key);
      if(!sizes[key])sizes[key]=b;
      assert.deepEqual(b,sizes[key]);
      assert(b[2]<=height+1&&b[3]<=height+1,[key,width,b].join(' '));
      const frame=$('.design.'+key);
      const overflow=await frame.evaluate(el=>[...el.querySelectorAll('.rail,.tile,.page,.top,.front,.filters')].filter(r=>r.scrollHeight>r.clientHeight+2||(!r.classList.contains('rail')&&r.scrollWidth>r.clientWidth+3)).map(r=>[r.className,r.scrollHeight-r.clientHeight,r.scrollWidth-r.clientWidth]));
      assert.deepEqual(overflow,[],[key,width,count,JSON.stringify(overflow)].join(' '));
      if(key==='due'){
        const names=await frame.locator('.item-name').allInnerTexts();
        assert.equal(new Set(names).size,count);
      }
      if(count!==40&&(mobile||key==='shelf'))await shot(key+count);
    }
    if(count===13){
      await show('shelf');await click('.shelf .door-btn');await expect($('.shelf .interior')).toHaveAttribute('inert','');await shot('closed');
      await click('.shelf .doors');
      const rail=$('.shelf .rail[data-slot="1"]');
      if(mobile&&width===390&&engine===chromium){
        const session=await page.context().newCDPSession(page),r=await rail.boundingBox();
        for(let i=0;i<=8;i++)await session.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:r.x+r.width*(.9-i*.1),y:r.y+r.height/2}]});
        await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }else await rail.evaluate(r=>r.scrollLeft=r.scrollWidth);
      await expect($('.shelf .number')).toHaveText('2 / 2');
      await click('.shelf [data-id="10"]');await shot('selected');
      await show('drawer');await click('.drawer .page-toggle');await click('[data-jump="1"]');
      await expect($('.drawer [data-id="10"]')).toHaveAttribute('aria-pressed','true');
      await click('.drawer [data-act=drawer][data-slot="0"]');
      await expect($('.drawer .tile')).toHaveCount(4);
      await show('due');await click('.due .filters [data-limit="3"]');
      await expect($('.due .row')).toHaveCount(4);
      await click('.due .clear');await click('.due [data-id="1"]');await click('.due .find');
      await expect($('dialog details')).toHaveCount(2);
      await click('summary');await shot('recipes');await click('[data-act=dismiss]');
      await click('.due [data-tab=jars]');await expect($('.due .row')).toHaveCount(9);await shot('jars');
      await click('.due .landscape');await expect($('.due .row')).toHaveCount(2);
    }
  }
  await show('shelf');
  await click('.shelf .page-toggle[data-slot="1"]');await shot('pages');
  await click('[data-jump="7"]');
  await expect($('.shelf .page-toggle[data-slot="1"] .number')).toHaveText('8 / 8');
  await click('.shelf [data-act=search]');
  await expect($('.results .item')).toHaveCount(100);
  await $('input').fill('옥수수');await expect($('.results .item')).toHaveCount(1);
  await click('.results .item');await click('dialog .find');
  await expect($('dialog .message')).toBeVisible();
  await click('[data-act=all-meals]');await expect($('dialog details')).toHaveCount(5);
  await click('[data-act=dismiss]');
  if(!mobile){
    await click('.drawer [data-act=expand]');await expect($('.design:visible')).toHaveCount(1);
    await click('.drawer [data-act=expand]');await expect($('.design:visible')).toHaveCount(3);
  }
  await click('.reset');await expect($('.shelf .item')).toHaveCount(13);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  console.log('PASS',engine.name(),width,height,'scene and button',sizes.shelf,'13/40/100');
  await page.close();
}
(async()=>{
  const browser=await engine.launch();
  try{for(const [w,h] of [[1420,930],[390,844],[320,640],[430,932],[1250,738],[360,740],[1000,840],[375,792],[375,667]])await check(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
