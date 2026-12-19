const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../../../../retire-together/web/node_modules/@playwright/test');
const path=require('node:path'),assert=require('node:assert/strict');
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
const url=(process.env.BASE_URL||'http://127.0.0.1:4298/')+'family/portraits/';
(async()=>{
 const browser=await engine.launch();
 try{
  const p=await browser.newPage({viewport:{width:1120,height:1100},hasTouch:true,isMobile:true,locale:'ko-KR',serviceWorkers:'block'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  p.setDefaultTimeout(5000);
  await p.goto(url);
  const shot=async name=>{
    await p.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.images].map(im=>im.decode()));
    });
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(process.argv[2])await p.screenshot({path:path.join(process.argv[2],engine.name()+'-'+name+'.png'),fullPage:true});
  };
  await expect(p.locator('.screens a:visible')).toHaveCount(3);
  await shot('list');
  for(let i=0;i<8;i++){
    await p.selectOption('#person',{index:i});
    const coords=await p.locator('.style i').first().evaluate(el=>[getComputedStyle(el).backgroundPositionX,getComputedStyle(el).backgroundPositionY]);
    assert(Math.abs(parseFloat(coords[0])-i%4*100/3)<0.01&&parseInt(coords[1])===(i<4?0:100));
  }
  await p.selectOption('#person',{index:4});
  await p.locator('nav [data-view=table]').tap();
  await shot('table');
  for(const width of [390,320,430]){
    await p.setViewportSize({width,height:844});
    await expect(p.locator('.screens a:visible')).toHaveCount(1);
    for(const view of ['list','table']){
      await p.locator('nav [data-view='+view+']').tap();
      for(const art of ['atelier','studio','ink']){
        await p.locator('[data-art='+art+']').tap();
        await expect(p.locator('.screens a:visible')).toHaveAttribute('href',view+'-'+art+'.png');
      }
      if(width===390)await shot('phone-'+view);
    }
  }
  const [popup]=await Promise.all([p.waitForEvent('popup'),p.locator('.screens a:visible').tap()]);
  await popup.waitForLoadState('load');
  assert.equal(popup.url(),url+'table-ink.png');
  assert.equal(await popup.locator('img').evaluate(img=>img.naturalWidth),780);
  assert.deepEqual(errors,[]);
  console.log('PASS',engine.name(),'C/D desktop + 320, 390, 430px. All 8 people, 3 art styles and 2x enlargement.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
