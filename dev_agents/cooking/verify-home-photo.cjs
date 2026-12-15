// Run the app preview on 4185. APP_ONLY=1 skips the separate private Site bundle on 4291.
const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const assert=require('node:assert/strict');
const out=process.env.PHOTO_OUT;
const site=process.env.MOON_URL||'http://127.0.0.1:4291/';
const engines=process.env.BROWSER==='webkit'?[webkit]:[chromium];
const home=[
 ['간장 닭다리구이','assets/home/soy-chicken.jpg'],
 ['소고기 버섯솥밥','assets/beef-pot-rice.webp'],
 ['배추 된장국','assets/home/cabbage-soup.jpg'],
 ['달걀볶음밥','assets/home/egg-rice.jpg']
];
async function checkHome(p,engine,width){
 const photo=p.locator('.lead-photo img'),title=p.locator('.lead-dish h2');
 await p.evaluate(()=>document.fonts.ready);
 for(const [i,[dish,path]] of home.entries()){
  await expect(title).toHaveText(dish);
  await expect(photo).toHaveAttribute('src',path);
  await expect(p.locator('.lead-photo .thumb-credit')).toHaveText('AI 예시');
  await expect(p.locator('.meal-pager [aria-live]')).toContainText((i+1)+' / '+home.length);
  const dim=await photo.evaluate(async img=>{
   await img.decode();
   const r=img.getBoundingClientRect(),s=getComputedStyle(img);
   return {w:r.width,h:r.height,nw:img.naturalWidth,nh:img.naturalHeight,fit:s.objectFit,position:s.objectPosition,filter:s.filter};
  });
  assert(dim.w>0 && Math.abs(dim.w*5/8-dim.h)<1);
  assert.equal(dim.filter,'none');
  if(path.startsWith('assets/home/')){
   assert.equal(dim.nw*5,dim.nh*8);
   assert.equal(dim.fit,'contain');
  }else{
   assert.equal(dim.fit,'cover');
   assert.equal(dim.position,'85% 50%');
  }
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(out)await p.screenshot({path:out+'/'+engine.name()+'-'+width+'-'+(i+1)+'.png',animations:'disabled'});
  await p.locator('[aria-label="다음 추천"]').click();
 }
 await expect(title).toHaveText(home[0][0]);
 await p.locator('[aria-label="이전 추천"]').click();
 await expect(photo).toHaveAttribute('src',home[3][1]);
 console.log(engine.name(),width,'four home photos, forward and backward OK');
}
(async()=>{
for(const engine of engines){
 const b=await engine.launch(engine===chromium?{channel:'chromium-headless-shell'}:{});
 try{
  for(const [width,height] of [[390,844],[320,740],[430,932],[844,390],[1440,900]])for(const app of process.env.APP_ONLY==='1'?[true]:[true,false]){
   const p=await b.newPage({viewport:{width,height},isMobile:width<500,serviceWorkers:'block',locale:'ko-KR',timezoneId:'Asia/Seoul'});
   const origin=app?'http://127.0.0.1:4185/':site;
   const id=app?'app':'site';
   await p.route('**/*',r=>r.request().method()==='GET'&&r.request().url().startsWith(origin)&&!r.request().url().startsWith(origin+'api/')?r.continue():r.abort());
   p.setDefaultTimeout(5500);
   if(app)await p.clock.setFixedTime(new Date('2026-12-15T09:19:00+09:00'));
   await p.goto(origin+(app?'index.html#home':'#home'));
   if(app){
    await expect(p.locator('.dish-track,.dish-pages')).toHaveCount(0);
    await expect(p.locator('.lead-dish')).toHaveCount(1);
    await checkHome(p,engine,width);
    await p.close();
    continue;
   }
   const photo=p.locator('.picture img[src$="/soy-chicken-thumb.jpg"]').first();
   await photo.waitFor({timeout:4200});
   await photo.evaluate(async i=>{await document.fonts.ready;await i.decode()});
   const dim=await photo.evaluate(i=>{
    const r=i.getBoundingClientRect();
    return {w:r.width,h:r.height,nw:i.naturalWidth,nh:i.naturalHeight,fit:getComputedStyle(i).objectFit};
   });
   console.log(engine.name(),width,id,dim.w,dim.h,dim.fit);
   if(out)await p.screenshot({path:out+'/'+id+'-'+width+'.png',animations:'disabled'});
   assert(dim.nw>0&&dim.nh>0&&Math.abs(dim.h-dim.w*dim.nh/dim.nw)<1,'Keep full native photo ratio');
   assert.equal(dim.fit,'contain');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   const dots=p.locator('.dots .dot');
   assert.equal(await dots.count(),3);
   if(width===390){
    const first=await photo.boundingBox();
    await dots.nth(1).click();
    await expect(dots.nth(1)).toHaveAttribute('aria-pressed','true');
    const second=await p.locator('.slide .picture').nth(1).boundingBox();
    assert(Math.abs(second.height-first.height)<1,'The rail keeps a fixed height');
    await dots.first().click();
    await expect(dots.first()).toHaveAttribute('aria-pressed','true');
   }
   await p.close();
  }
 } finally{await b.close()}
}
})().catch(e=>{console.error(e.message);process.exitCode=1});
