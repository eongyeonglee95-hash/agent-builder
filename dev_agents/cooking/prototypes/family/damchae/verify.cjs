const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../../../../retire-together/web/node_modules/@playwright/test');
const path=require('node:path'),assert=require('node:assert/strict');
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
const origin=process.env.BASE_URL||'http://127.0.0.1:4299/';
(async()=>{
 const browser=await engine.launch();
 try{
  const page=await browser.newPage({viewport:{width:1100,height:910},hasTouch:true,isMobile:true,locale:'ko-KR',serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await page.route('**/*',r=>{
   if(r.request().method()==='GET'&&r.request().url().startsWith(origin))return r.continue();
   errors.push('Unexpected request');return r.abort();
  });
  page.setDefaultTimeout(8000);
  const shot=async(name,fullPage=false)=>{
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.images].map(im=>im.decode()));
      await Promise.all(['base','custom','straight'].map(async id=>{
       const image=new Image();image.src=id+'.webp';await image.decode();
       if(image.naturalWidth!==2*image.naturalHeight)throw Error('Invalid sheet ratio');
      }));
    });
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(name&&process.argv[2])await page.screenshot({path:path.join(process.argv[2],engine.name()+'-'+name+'.png'),fullPage});
  };
  const note=page.locator('#note'),after=page.locator('#after'),members=page.locator('.roster button');
  for(const width of [1100,320,390,430]){
   await page.setViewportSize({width,height:width===1100?910:844});
   await page.goto(origin+'family/damchae/');
   await expect(members).toHaveCount(6);
   const hero=page.locator('figure i').first();
   await expect(note).toHaveValue('긴 생머리');
   await expect(hero).toHaveAttribute('data-sheet','straight');
   await expect(hero).toHaveCSS('background-position','0% 0%');
   await shot(width===1100?'desktop':width===390?'phone':null);
   const choices=page.locator('.choices button');
   await expect(choices).toHaveCount(3);
   for(const [i,position] of [/^66\.666\d+% 100%$/,'0% 0%','100% 100%'].entries()){
    await choices.nth(i).tap();
    await expect(choices.nth(i)).toHaveAttribute('aria-pressed','true');
    await expect(hero).toHaveCSS('background-position',position);
   }
   for(const phrase of ['긴생머리','긴 생머리','긴생머리에','긴생머리에 앞머리 없이','긴 생머리에 안경 없이']){
    await note.fill(phrase);
    await expect(hero).toHaveCSS('background-position','0% 0%');
    await expect(page.locator('#prompt')).toContainText(phrase);
    await expect(hero).toBeVisible();
    await expect(page.locator('.choices [aria-pressed=true]')).toHaveText('긴 생머리');
   }
   await note.fill('긴생머리에');
   await page.locator('[data-view=table]').tap();
   await expect(page.locator('.screens a').last()).toHaveAttribute('href','table-straight.png');
   await shot(width===320?'small':null,true);
   for(let i=1;i<6;i++){
    await members.nth(i).tap();
    await expect(after.locator('i')).toHaveAttribute('data-sheet','straight');
    await expect(hero).toHaveAttribute('data-sheet','base');
    if(i===4&&width===390)await shot('senior',true);
   }
   await members.first().tap();
   await expect(note).toHaveValue('긴생머리에');
   await page.locator('#reset').tap();
   await expect(note).toHaveValue('');
   await expect(hero).toHaveCSS('background-position',/^66\.666\d+% 100%$/);
   await page.locator('header a').tap();
   await expect(page.locator('.medium')).toHaveText('수묵담채 시안');
   for(let person=0;person<6;person++){
    await members.nth(person).tap();
    const options=page.locator('.choices button');
    await expect(options).toHaveCount(person===0?6:1);
    for(const [index,button] of (await options.all()).entries()){
     await button.tap();
     await expect(button).toHaveAttribute('aria-pressed','true');
     await expect(after).toBeVisible();
     const sheet=person===0?['custom','base','base','custom','straight','custom'][index]:'custom';
     await expect(after.locator('i')).toHaveAttribute('data-sheet',sheet);
     await expect(members.nth(person).locator('i')).toHaveAttribute('data-sheet',sheet);
     const cell=person===0?[0,6,7,6,0,7][index]:person;
     const result=await after.locator('i').evaluate(el=>[getComputedStyle(el).backgroundPositionX,getComputedStyle(el).backgroundPositionY]);
     assert(Math.abs(parseFloat(result[0])-cell%4*100/3)<0.01&&parseInt(result[1])===(cell<4?0:100));
     const coords=await page.locator('figure i').first().evaluate(el=>[getComputedStyle(el).backgroundPositionX,getComputedStyle(el).backgroundPositionY]);
     assert(Math.abs(parseFloat(coords[0])-person%4*100/3)<0.01&&parseInt(coords[1])===(person<4?0:100));
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    if(width===390&&person===4){
     await page.locator('summary').tap();await expect(page.locator('#prompt')).toContainText('70세');
     await shot('grandma',true);await page.locator('summary').tap();
    }
    await page.locator('#reset').tap();
    await expect(note).toHaveValue('');await expect(after).toBeHidden();
    await expect(page.locator('#prompt')).toContainText('추가 설명이 없으니');
    await options.first().tap();
   }
   await members.first().tap();
   await expect(note).toHaveValue(/앞머리/);
   await note.fill('머리를 묶고 안경을 써요');
   await expect(page.locator('#after i')).toHaveAttribute('data-sheet','custom');
   await expect(page.locator('.choices [aria-pressed=true]')).toHaveText('올림머리와 안경');
   await note.fill('준비되지 않은 예시');
   await expect(after).toBeHidden();
   await page.locator('.choices button').nth(1).tap();
   await page.locator('[data-view=table]').tap();
   await expect(page.locator('.screens a').last()).toHaveAttribute('href','table-custom.png');
   await shot(null);
   await page.locator('[data-view=list]').tap();
   await expect(page.locator('.screens a').first()).toHaveAttribute('href','list-base.png');
  }
  const [popup]=await Promise.all([page.waitForEvent('popup'),page.locator('.screens a').first().tap()]);
  await popup.waitForLoadState('load');
  assert.equal(await popup.locator('img').evaluate(im=>im.naturalWidth),780);
  assert.deepEqual(errors,[]);
  console.log('PASS',engine.name(),'320/390/430/1100, 6 people, straight hair + 3 haircuts, 11 previous-view examples, reset, fallback, template, list/table, 2x preview');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
