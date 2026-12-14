// Run the app preview on 4185 and the private Site bundle on 4291 with synthetic data.
const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const assert=require('node:assert/strict');
const out=process.env.PHOTO_OUT;
const site=process.env.MOON_URL||'http://127.0.0.1:4291/';
const engines=process.env.BROWSER==='webkit'?[webkit]:[chromium];
(async()=>{
for(const engine of engines){
 const b=await engine.launch(engine===chromium?{channel:'chromium-headless-shell'}:{});
 try{
  for(const [width,height] of [[390,844],[320,740],[430,932],[844,390],[1440,900]])for(const app of [true,false]){
   const p=await b.newPage({viewport:{width,height},isMobile:width<500,serviceWorkers:'block',locale:'ko-KR',timezoneId:'Asia/Seoul'});
   const origin=app?'http://127.0.0.1:4185/':site;
   const id=app?'app':'site';
   await p.route('**/*',r=>r.request().method()==='GET'&&r.request().url().startsWith(origin)&&!r.request().url().startsWith(origin+'api/')?r.continue():r.abort());
   p.setDefaultTimeout(5500);
   await p.goto(origin+(app?'index.html#home':'#home'));
   const photo=p.locator(app?'.lead-dish img[src$="/soy-chicken-thumb.jpg"]':'.picture img[src$="/soy-chicken-thumb.jpg"]').first();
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
   if(app){
    await expect(p.locator('.dish-track,.dish-pages')).toHaveCount(0);
    await expect(p.locator('.lead-dish')).toHaveCount(1);
    await p.close();
    continue;
   }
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
