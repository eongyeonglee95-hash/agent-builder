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
  const pick=async button=>{
    if(mobile)await click('.sample-trigger');
    await click(button);
    if(mobile)await expect($('.sample-trigger')).toHaveAttribute('aria-expanded','false');
  };
  async function shot(label){
    await page.evaluate(async()=>{
      await document.fonts.ready;
      const sheets=new Set([...document.querySelectorAll('.cutout')].map(el=>el.style.backgroundImage.match(/market-\d+\.webp/)[0]));
      await Promise.all([...sheets].map(f=>{const img=new Image();img.src='assets/food/'+f;return img.decode()}));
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
    await pick('[data-count="'+count+'"]');
    for(const key of ['shelf','drawer','due']){
      await show(key);
      const b=await bounds(key);
      if(!sizes[key])sizes[key]=b;
      assert.deepEqual(b,sizes[key]);
      assert(b[2]<=height+1&&b[3]<=height,[key,width,b].join(' '));
      const frame=$('.design.'+key);
      const overflow=await frame.evaluate(el=>[...el.querySelectorAll('.rail,.tile,.page,.top,.front,.filters')].filter(r=>r.scrollHeight>r.clientHeight+2||(!r.classList.contains('rail')&&r.scrollWidth>r.clientWidth+3)).map(r=>[r.className,r.scrollHeight-r.clientHeight,r.scrollWidth-r.clientWidth]));
      assert.deepEqual(overflow,[],[key,width,count,JSON.stringify(overflow)].join(' '));
      if(key==='due'){
        const names=await frame.locator('.item-name').allInnerTexts();
        assert.equal(new Set(names).size,count);
        const tiles=await frame.locator('.cutout').evaluateAll(els=>els.map(el=>el.style.cssText));
        assert.equal(new Set(tiles).size,count);
      }else{
        const clipped=await frame.locator('.tile').evaluateAll(els=>els.filter(el=>{
          const label=el.querySelector('.item-name'),pic=el.querySelector('.cutout');
          return label.scrollWidth>label.clientWidth+1||pic.offsetHeight<19||pic.offsetWidth<15;
        }).map(el=>el.getAttribute('aria-label')));
        assert.deepEqual(clipped,[],[key,width,count,clipped].join(' '));
        await expect(frame.locator('.date:not(.soon)').filter({hasText:'D-'})).toHaveCount(0);
      }
      if(key==='shelf'){
        await expect(frame.locator('.date.soon')).toHaveCount(4);
        if(count===100&&b[0]>=575)assert(await frame.locator('.shelves').evaluate(el=>el.scrollHeight<=el.clientHeight+1));
      }
      if(count!==40&&(mobile||key==='shelf'))await shot(key+count);
    }
    if(count===100&&width===320){
      await show('shelf');
      const shelves=$('.shelf .shelves');
      await shelves.evaluate(el=>el.scrollTop=el.scrollHeight);
      await expect($('.shelf .shelf-line').last()).toBeInViewport({ratio:.95});
      await shot('bottom');
      await shelves.evaluate(el=>el.scrollTop=0);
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
      await click('.due .filters [data-limit="3"]');await expect($('.due .row')).toHaveCount(2);
    }
  }
  await show('shelf');
  await click('.shelf .page-toggle[data-slot="1"]');await shot('pages');
  await click('[data-jump="7"]');
  await expect($('.shelf .page-toggle[data-slot="1"] .number')).toHaveText('8 / 8');
  await click('.shelf [data-act=search]');
  await expect($('.results .item')).toHaveCount(100);
  await $('input').fill('옥수수');await shot('search');await expect($('.results .item')).toHaveCount(1);
  await click('.results .item');await click('dialog .find');
  await expect($('dialog .message')).toBeVisible();
  await click('[data-act=all-meals]');await expect($('dialog details')).toHaveCount(5);
  await click('[data-act=dismiss]');
  if(!mobile){
    await click('.drawer [data-act=expand]');await expect($('.design:visible')).toHaveCount(1);
    await click('.drawer [data-act=expand]');await expect($('.design:visible')).toHaveCount(3);
  }
  if(out&&width===1420){
    // A contact sheet built only in the test tab from the 100 shelf buttons.
    await page.evaluate(()=>{
      const grid=document.createElement('div');
      grid.id='contact';
      grid.className='lacquer';
      grid.style.cssText='display:grid;grid-template-columns:repeat(10,1fr);width:1100px;grid-auto-rows:112px;background:#181b1b;color:white';
      for(const item of document.querySelectorAll('.shelf .tile')){
        const copy=item.cloneNode(true);
        copy.querySelector('.date').remove();
        copy.querySelector('.visual').style.cssText='width:72px;margin-bottom:4px';
        grid.append(copy);
      }
      document.body.append(grid);
    });
    await $('#contact').screenshot({path:join(out,engine.name()+'-contact.png')});
    await $('#contact').evaluate(el=>el.remove());
  }
  await pick('.reset');await expect($('.shelf .item')).toHaveCount(13);
  if(mobile){await click('.sample-trigger');await page.keyboard.press('Escape');await expect($('.sample-trigger')).toHaveAttribute('aria-expanded','false')}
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
