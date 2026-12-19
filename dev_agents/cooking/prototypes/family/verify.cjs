const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../../../retire-together/web/node_modules/@playwright/test');
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
const assert=require('node:assert/strict'),path=require('node:path');
const base=process.env.BASE_URL||'http://127.0.0.1:4297/',dir=process.argv[2];
(async()=>{
 const browser=await engine.launch();
 const errors=[];
 try{
  const prepare=async(width,height)=>{
    const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR',serviceWorkers:'block'});
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(5000);
    await p.route('**/*',r=>{
      const req=r.request();
      if(req.url()===base+'api/config')return r.fulfill({json:{sharing:false}});
      return req.url().startsWith(base)&&req.method()==='GET'&&!req.url().startsWith(base+'api/')?r.continue():r.abort();
    });
    return p;
  };
  const shot=async(p,name)=>{
    await p.evaluate(()=>document.fonts.ready);
    await p.waitForTimeout(120);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow');
    if(dir)await p.screenshot({path:path.join(dir,engine.name()+'-'+name+'.png'),fullPage:name.startsWith('compare')});
  };
  const gallery=await prepare(1688,980);
  await gallery.goto(base+'family/');
  await expect(gallery.locator('iframe')).toHaveCount(4);
  for(const frame of gallery.frames().slice(1)){
    await frame.waitForSelector('.family-cast .portrait');
    await frame.evaluate(()=>document.fonts.ready);
  }
  await shot(gallery,'compare');
  await gallery.setViewportSize({width:390,height:844});
  await shot(gallery,'compare-phone');
  await gallery.close();
  for(const look of 'abcd'){
    const p=await prepare(390,844),url=base+'index.html?look='+look+'#family';
    await p.goto(url);
    await p.waitForSelector('.family-cast .portrait');
    await expect(p.locator('#family-form')).toHaveAttribute('data-look',look);
    await expect(p.locator('.member-toggle')).toHaveCount(4);
    for(const [width,height] of [[390,844],[320,568],[430,932]]){
      await p.setViewportSize({width,height});
      await shot(p,look+'-'+width);
      const controls=await p.locator(look==='c'?'.meal-options':'.family-choice').last().boundingBox();
      const nav=await p.locator('#navigation').boundingBox();
      assert(controls.y+controls.height<=nav.y-8,look+' '+width+' bottom controls unobstructed');
      await p.locator('#member-toggle-0').tap();
      await p.locator('[data-index="0"][data-value="cap"]').tap();
      await expect(p.locator('#member-toggle-0 .portrait')).toHaveAttribute('data-face','cap');
      await shot(p,look+'-'+width+'-edit');
      await p.locator('[data-action="cancel-family"]').tap();
      await expect(p.locator('#member-toggle-0 .portrait')).toHaveAttribute('data-face','straight');
    }
    if(look==='c')await p.locator('.meal-options summary').tap();
    await p.locator('#family-maxMinutes-0').tap();
    await p.locator('#family-equipment-1').tap();
    await p.locator('#family-form [type=submit]').tap();
    await p.reload();
    await expect(p.locator('#family-maxMinutes-0')).toBeChecked();
    await expect(p.locator('#family-equipment-1')).toBeChecked();
    await p.locator('[data-action="add-member"]').tap();
    await p.locator('#member-name-4').fill('새 식구');
    await p.locator('#family-form [type=submit]').tap();
    await expect(p.locator('.member-toggle')).toHaveCount(5);
    await shot(p,look+'-five');
    console.log('PASS',engine.name(),look,'320/390/430 edit, cancel, preferences, reload and family addition');
    await p.close();
  }
  const both=await prepare(860,1130);
  await both.goto(base+'family/?compare=age');
  await expect(both.locator('iframe')).toHaveCount(2);
  const [list,table]=both.frames().slice(1);
  await expect(list.locator('#family-form')).toHaveAttribute('data-layout','list');
  await expect(table.locator('#family-form')).toHaveAttribute('data-layout','table');
  await both.getByLabel('다음 캐릭터').tap();
  await expect(both.locator('.ages figure').first()).toHaveAttribute('aria-label','동그란 안경 7세');
  await list.locator('#member-toggle-0').tap();
  await list.locator('#member-age-0').fill('68');
  await list.locator('#family-form [type=submit]').tap();
  await expect(table.locator('#member-toggle-0 .portrait')).toHaveAttribute('data-stage','senior');
  await both.setViewportSize({width:390,height:844});
  await shot(both,'compare-age-phone');
  await both.close();
  console.log('PASS',engine.name(),'C/D linked example and age strip');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
