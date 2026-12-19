// Capture the real local family views with synthetic profiles. No change to anyone's saved family.
const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../../../../retire-together/web/node_modules/@playwright/test');
const assert=require('node:assert/strict'), path=require('node:path');
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
const origin='http://127.0.0.1:4197/';
const output=process.argv[2];
const damchae=process.argv.includes('--damchae');
const styles=damchae?['base','custom','straight']:['ink','atelier','studio'];
const artDir=damchae?path.resolve(__dirname,'../damchae'):__dirname;
assert(output,'Specify an empty directory for review captures.');
(async()=>{
 const browser=await engine.launch();
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},locale:'ko-KR',isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce',deviceScaleFactor:2});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(5000);
  await p.route('**/*',route=>{
   const url=route.request().url(),match=url.match(/\/portraits\/(\w+)\.webp$/);
   if(!url.startsWith(origin)||route.request().method()!=='GET')return route.abort();
   if(match&&styles.includes(match[1]))return route.fulfill({contentType:'image/webp',path:path.join(artDir,match[1]+'.webp')});
   if(url.startsWith(origin+'api/'))return url.endsWith('/config')?route.fulfill({json:{sharing:false}}):route.abort();
   return route.continue();
  });
  await p.goto(origin+'index.html#family');
  await p.waitForSelector('#family-form');
  await p.evaluate(()=>{
   const key='today-table-mobile-v1',d=JSON.parse(localStorage.getItem(key));
   d.family={example:true,maxMinutes:30,equipment:'전체',members:['나','배우자','첫째','둘째','할머니','할아버지'].map((name,i)=>({
    name,kind:i===2||i===3?'child':'adult',avatar:['straight','glasses','curls','buns','grandma','grandpa'][i],
    age:[37,44,10,7,70,74][i],ageAvatar:false,
    note:['고수는 빼고','매운 음식 좋아해요','양념은 따로 담기','','국은 싱겁게','부드러운 반찬'][i],
    allergens:i===3?['땅콩']:[],allergyStatus:i===3?'specified':'none'
   }))};
   localStorage.setItem(key,JSON.stringify(d));
  });
  await p.reload();
  await expect(p.locator('.member-toggle')).toHaveCount(6);
  await p.evaluate(()=>document.fonts.ready);
  for(const view of ['list','table']){
   if(view==='table')await p.locator('.family-view').tap();
   await expect(p.locator('#family-form')).toHaveAttribute('data-layout',view);
   for(const style of styles){
    const src=origin+'portraits/'+style+'.webp';
    await p.evaluate(async src=>{const img=new Image();img.src=src;await img.decode()},src);
    const override=await p.addStyleTag({content:'#family-form .portrait[data-stage=original]{background-image:url("'+src+'");background-size:400% 200%}'});
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    const visible=await p.locator('.family-cast .portrait').evaluateAll(items=>items.map(el=>({w:el.clientWidth,src:getComputedStyle(el).backgroundImage})));
    assert.equal(visible.length,6);assert(visible.every(el=>el.w>=44&&el.src.includes(style+'.webp')));
    await p.screenshot({path:path.join(output,view+'-'+style+'.png')});
    await override.evaluate(el=>el.remove());
   }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',engine.name(),'6 portraits x',styles.length,'styles x 2 views at 390px, 2x');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
