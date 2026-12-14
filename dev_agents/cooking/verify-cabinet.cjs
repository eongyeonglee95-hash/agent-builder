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
     await pg.evaluate(()=>Promise.allSettled(document.getAnimations().filter(a=>a.transitionProperty==='transform').map(a=>a.finished)));
     assert(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+name);
     await pg.evaluate(async()=>{
       const el=document.querySelector('.lacquer');
       if(el){
         const style=getComputedStyle(el,'::before');
         if(style.content==='none'||!style.backgroundImage.includes('.png'))throw Error('missing cabinet door artwork');
         const paths=[...document.querySelectorAll('.inlay .spice-art')].map(i=>getComputedStyle(i).backgroundImage.split('"')[1]);
         await Promise.all([...new Set(paths)].map(url=>{const img=new Image();img.src=url;return img.decode()}));
       }
     });
     if(out)await pg.screenshot({path:out+'/'+name+'-'+width+'.png',animations:'disabled'});
   }
   await pg.goto(base+'#home');
   await $('#navigation a[href="#cabinet"]').click();
   await expect($('.moon-tide')).toBeVisible();
   await expect($('.cabinet-tabs')).toContainText('식재료 5');
   await pg.evaluate(()=>Promise.all(['moon-tide','peony'].map(name=>{const img=new Image();img.src='assets/'+name+'.png';return img.decode()})));
   const closed=async()=>expect($('.inlay .lacquer')).toHaveAttribute('aria-expanded','false');
   const opened=async n=>{
     await expect($('.inlay .lacquer')).toHaveAttribute('aria-expanded','true');
     await expect($('.inlay-shelf li')).toHaveCount(n);
   };
   await closed();
   await shot('closed');
   const enter=await $('.cabinet-enter').boundingBox();
   if(width<=430)assert(enter.y+enter.height<=(await $('#navigation').boundingBox()).y,'covered button at '+width);
   const rect=await $('.cabinet-art').boundingBox();
   await pg.mouse.move(rect.x+80,rect.y-10);
   await opened(5);
   assert(pg.url().endsWith('#cabinet'));
   await expect($('.inlay-shelf')).toContainText('반 모');
   await expect($('.inlay-shelf')).toContainText('두부');
   await shot('inside');
   assert.deepEqual(await $('.cabinet-art').boundingBox(),rect);
   await $('.inlay-close').tap();
   await closed();
   await $('.cabinet-art').tap();
   await opened(5);
   await $('.cabinet-enter').tap();
   await expect($('.fridge-chip')).toHaveCount(5);
   await expect($('.spice-closed')).toBeVisible();
   await shot('pantry');
   await $('.cabinet-art').tap();
   await opened(3);
   await shot('fridge-peek');
   await $('#navigation a[href="#cabinet"]').click();
   await $('.cabinet-tabs a').last().click();
   await expect($('.cabinet-art .lacquer:not(.moon-tide)')).toBeVisible();
   await expect($('.spice-card')).toHaveCount(0);
   await closed();
   await shot('peony');
   await pg.mouse.wheel(0,60);
   await opened(3);
   await expect($('.inlay-shelf')).toContainText('참기름');
   await expect($('.inlay-shelf')).not.toContainText('설탕');
   assert(pg.url().endsWith('#cabinet?tab=spices'));
   await shot('jars');
   await $('.cabinet-enter').tap();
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
   await $('.cabinet-enter').tap();
   await opened(5);
   await $('.cabinet-enter').tap();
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
   await closed();
   await $('.cabinet-art').tap();
   await opened(6);
   await expect($('.inlay-shelf')).toContainText('양파');
   await shot('six');
   await $('.cabinet-enter').tap();
   await expect($('.fridge-chip')).toHaveCount(6);
   await pg.reload();
   await expect($('.cabinet-art .moon-tide')).toBeVisible();
   await closed();
   await $('.cabinet-art').tap();
   await opened(6);
   await $('.cabinet-enter').tap();
   await expect($('.fridge-chip')).toHaveCount(6);
   await pg.goBack();
   await expect($('.cabinet-art .moon-tide')).toBeVisible();
   if(width!==430){
     await pg.evaluate(()=>{
       const key='today-table-mobile-v1', data=JSON.parse(localStorage.getItem(key));
       data.pantry.ingredients.push(...['우유','쌀','감자','버섯','오이','사과','당근'].map(name=>({name})));
       data.pantry.staples=window.TableSeasoning.ITEMS.map(x=>x.name);
       localStorage.setItem(key,JSON.stringify(data));
     });
     await pg.reload();
     await closed();
     const session=await ctx.newCDPSession(pg);
     const swipe=async (from,to)=>{
       for(let i=0;i<=6;i++){
         const x=from[0]+(to[0]-from[0])*i/6,y=from[1]+(to[1]-from[1])*i/6;
         await session.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y}]});
       }
       await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     };
     await swipe([130,342],[130,275]);
     await opened(13);
     await expect($('.inlay-shelf')).toHaveCount(3);
     await expect($('.shelf-pager span')).toHaveText('1 / 3');
     if(width===390){
       await pg.evaluate(()=>{
         const moves=document.querySelector('.lacquer').getAnimations({subtree:true}).filter(a=>a.transitionProperty==='transform');
         if(moves.length!==2)throw Error('both doors must swing');
         for(const move of moves){move.pause();move.currentTime=475;}
       });
       // Pausing the animation advances its clock, not the network. Wait for the first shelf's images.
       if(out){
         await pg.evaluate(()=>Promise.all([...document.querySelectorAll('.inlay-shelf:first-child img')].map(i=>i.decode())));
         await pg.screenshot({path:out+'/opening-390.png'});
       }
       await pg.evaluate(()=>document.querySelector('.lacquer').getAnimations({subtree:true}).forEach(a=>a.play()));
     }
     await shot('first-shelf');
     await $('[data-action="next-shelf"]').tap();
     await expect($('.shelf-pager span')).toHaveText('2 / 3');
     await expect.poll(() => $('.cabinet-contents').evaluate(el=>Math.abs(el.scrollLeft-el.clientWidth))).toBeLessThan(1);
     await shot('second-shelf');
     await swipe([width-60,294],[50,294]);
     await expect($('.shelf-pager span')).toHaveText('3 / 3');
     await $('.cabinet-tabs a').last().tap();
     await closed();
     await $('.cabinet-art').tap();
     await opened(24);
     await expect($('.inlay-shelf')).toHaveCount(6);
     await shot('many-jars');
     await $('.cabinet-tabs a').first().tap();
     await closed();
     await $('.cabinet-enter').tap();
     await $('.cabinet-enter').tap();
     await expect($('.fridge-chip')).toHaveCount(13);
     await $('.cabinet-art').tap();
     await opened(24);
     await shot('compact-many');
     await session.detach();
     console.log('PASS',width,'touch gesture, next button, horizontal swipe, 13 ingredients and 24 jars');
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'closed cabinet, actual pantry and seasoning controls, undo, reload, back, add, no overflow');
   if(width===390){
     await pg.evaluate(()=>localStorage.removeItem('today-table-mobile-v1'));
     const fresh=await ctx.newPage();
     await fresh.goto(base+'#cabinet');
     await expect(fresh.locator('.cabinet-tabs')).toContainText('식재료 0');
     await expect(fresh.locator('.cabinet-art .moon-tide')).toBeVisible();
     if(out)await fresh.screenshot({path:out+'/empty-390.png',animations:'disabled'});
     await fresh.locator('.cabinet-art').tap();
     await expect(fresh.locator('.inlay-empty')).toContainText('담아 둔 재료가 없어요');
     if(out)await fresh.screenshot({path:out+'/empty-inside-390.png',animations:'disabled'});
     await fresh.locator('.cabinet-first button').tap();
     await expect(fresh.locator('#pantry-name')).toBeVisible();
     console.log('PASS empty cabinet and first ingredient');
   }
   await ctx.close();
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
