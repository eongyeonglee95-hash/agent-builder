const {chromium,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:4263/';
const out=process.argv[3];
const widths=process.argv.slice(4).map(Number);
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chromium-headless-shell'});
 try{
  for(const width of widths.length?widths:[390,320,430]){
   const ctx=await browser.newContext({viewport:{width,height:width===390?844:width===320?740:932},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:width===390?'no-preference':'reduce',timezoneId:'Asia/Seoul'});
   const errors=[];
   await ctx.route('**/*',route=>{
     const req=route.request(),url=req.url();
     if(url===base+'api/config')return route.fulfill({json:{sharing:false}});
     if(!url.startsWith(base)||url.startsWith(base+'api/')||req.method()!=='GET')return route.abort();
     return route.continue();
   });
   const pg=await ctx.newPage();
   pg.on('pageerror',err=>errors.push(err.message));
   pg.setDefaultTimeout(6500);
   await pg.addInitScript(()=>{
     const key='today-table-mobile-v1';
     if(localStorage.getItem(key))return;
     const ingredients=[['두부','반 모',1],['콩나물','한 봉',1],['배추','반 통',3],['대파','두 대',5],['달걀','여섯 알',12]].map(([name,quantity,left])=>{
       const d=new Date();d.setDate(d.getDate()+left);
       return {name,quantity,useBy:[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
     });
     localStorage.setItem(key,JSON.stringify({version:1,recipes:[],entries:[],saved:[],pantry:{ingredients,staples:['소금','간장','참기름']}}));
   });
   const $=s=>pg.locator(s);
   async function shot(name){
     await pg.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.loading!=='lazy'||i.getBoundingClientRect().top<innerHeight).map(i=>i.decode().catch(()=>{})))});
     await expect($('.swing-doors')).toHaveCount(0);
     assert(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+name);
     if(out)await pg.screenshot({path:out+'/'+name+'-'+width+'.png',animations:'disabled'});
   }
   await pg.goto(base+'#home');
   await $('#navigation a[href="#cabinet"]').click();
   await expect($('.moon-tide')).toBeVisible();
   await expect($('.cabinet-tabs')).toContainText('식재료 5');
   await pg.evaluate(()=>Promise.all(['moon-tide','peony'].map(name=>{const img=new Image();img.src='assets/'+name+'.png';return img.decode()})));
   await shot('closed');
   const enter=await $('.cabinet-enter').boundingBox();
   if(width<=430)assert(enter.y+enter.height<=(await $('#navigation').boundingBox()).y,'covered button at '+width);
   await $('.cabinet-art').click();
   await expect($('.fridge-chip')).toHaveCount(5);
   await expect($('.spice-closed')).toBeVisible();
   await shot('pantry');
   await $('#navigation a[href="#cabinet"]').click();
   await $('.cabinet-tabs a').last().click();
   await expect($('.cabinet-art .lacquer:not(.moon-tide)')).toBeVisible();
   await expect($('.spice-card')).toHaveCount(0);
   await shot('peony');
   await $('.cabinet-enter').click();
   await expect($('.spice-card')).toHaveCount(24);
   await expect($('.spice-shelf-item')).toHaveCount(3);
   await shot('spices');
   await $('[data-action="staple-all"]').click();
   await expect($('.spice-shelf-item')).toHaveCount(24);
   await $('[data-action="staple-undo"]').click();
   await expect($('.spice-shelf-item')).toHaveCount(3);
   await pg.reload();
   await expect($('.cabinet-art .lacquer:not(.moon-tide)')).toBeVisible();
   await $('.cabinet-tabs a').first().click();
   await $('.cabinet-enter').click();
   await expect($('.spice-closed')).toBeVisible();
   await expect($('.spice-shelf-item')).toHaveCount(0);
   await $('.spice-closed').click();
   await expect($('.spice-shelf-item')).toHaveCount(3);
   await $('#navigation a[href="#home"]').click();
   await $('#navigation a[href="#cabinet"]').click();
   await expect($('.cabinet-art .moon-tide')).toBeVisible();
   await $('.cabinet-tabs a').last().click();
   await pg.reload();
   await expect($('.cabinet-art .lacquer:not(.moon-tide)')).toBeVisible();
   await expect($('.spice-shelf-item')).toHaveCount(0);
   await $('.cabinet-header [data-action="cabinet-add"]').click();
   await $('#pantry-name').fill('양파');
   await $('#pantry-form [type=submit]').click();
   await expect($('.fridge-chip')).toHaveCount(6);
   await $('#navigation a[href="#cabinet"]').click();
   await pg.reload();
   await expect($('.cabinet-tabs')).toContainText('식재료 6');
   await $('.cabinet-enter').click();
   await expect($('.fridge-chip')).toHaveCount(6);
   await pg.reload();
   await expect($('.cabinet-art .moon-tide')).toBeVisible();
   await $('.cabinet-art').click();
   await expect($('.fridge-chip')).toHaveCount(6);
   await pg.goBack();
   await expect($('.cabinet-art .moon-tide')).toBeVisible();
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'closed cabinet, actual pantry and seasoning controls, undo, reload, back, add, no overflow');
   if(width===390){
     await pg.evaluate(()=>localStorage.removeItem('today-table-mobile-v1'));
     const fresh=await ctx.newPage();
     await fresh.goto(base+'#cabinet');
     await expect(fresh.locator('.cabinet-tabs')).toContainText('식재료 0');
     await expect(fresh.locator('.cabinet-art .moon-tide')).toBeVisible();
     if(out)await fresh.screenshot({path:out+'/empty-390.png',animations:'disabled'});
     await fresh.locator('.cabinet-first button').click();
     await expect(fresh.locator('#pantry-name')).toBeVisible();
     console.log('PASS empty cabinet and first ingredient');
   }
   await ctx.close();
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
