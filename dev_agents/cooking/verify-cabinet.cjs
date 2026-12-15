const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const assert=require('node:assert/strict');
const base=process.argv[2]||process.env.BASE_URL||'http://127.0.0.1:4263/';
const out=process.argv[3];
const widths=process.argv.slice(4).map(Number);
(async()=>{
 const safari=process.env.BROWSER==='webkit';
 const browser=await (safari?webkit:chromium).launch(safari?{headless:true}:{headless:true,channel:'chromium-headless-shell'});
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
     await pg.evaluate(()=>Promise.allSettled(document.getAnimations().filter(a=>['transform','grid-template-rows'].includes(a.transitionProperty)).map(a=>a.finished)));
     assert(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+name);
     await pg.evaluate(async()=>{
       const el=document.querySelector('.lacquer');
       if(el){
         const style=getComputedStyle(el,'::before');
         if(style.content==='none'||!style.backgroundImage.includes('.png'))throw Error('missing cabinet door artwork');
         await Promise.all([...document.querySelectorAll('.inlay .porcelain img')].map(img=>img.decode()));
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
     await expect($('.cabinet-contents :is(.fridge-chip, .inlay-shelf li a)')).toHaveCount(n);
     await expect($('.cabinet-contents')).not.toHaveAttribute('inert','');
   };
   await opened(5);
   await $('.cabinet-enter b').tap();
   await pg.reload();
   await closed();
   await expect($('.fridge-chip,.cabinet-row')).toHaveCount(0);
   await expect($('.cabinet-contents')).toHaveAttribute('inert','');
   await shot('closed');
   const enter=await $('.cabinet-enter').boundingBox();
   if(width<=430)assert(enter.y+enter.height<=(await $('#navigation').boundingBox()).y,'covered button at '+width);
   const rect=await $('.cabinet-art').boundingBox();
   await pg.mouse.move(rect.x+80,rect.y+10);
   await closed();
   await $('.cabinet-enter b').tap();
   await opened(5);
   assert(pg.url().endsWith('#cabinet'));
   await expect($('.cabinet-contents')).toContainText('반 모');
   const tofu=$('.fridge-chip[aria-label="두부"]');
   await expect(tofu).toBeVisible();
   await shot('inside');
   assert.equal((await $('.cabinet-art').boundingBox()).width,rect.width);
   await $('.cabinet-enter').tap();
   await closed();
   await $('.cabinet-art .moon-tide').tap();
   await opened(5);
   await shot('reopened');
   await $('[data-action=due-filter][data-value="3"]').tap();
   await opened(3);
   await expect($('.fridge-name')).toHaveText(['콩나물','두부','배추']);
   await $('[data-action=due-filter][data-value="0"]').tap();
   await opened(5);
   await tofu.tap();
   await expect($('.fridge-panel')).toContainText('반 모');
   await $('[data-action=pantry-edit]').tap();
   await $('#pantry-edit-quantity').fill('한 모');
   await $('#pantry-edit-form [type=submit]').tap();
   await expect(tofu).toContainText('한 모');
   await $('[data-action=pantry-place][data-value=freezer]').tap();
   await expect($('.fridge-comp-freezer .fridge-name')).toHaveText('두부');
   await $('[data-action=pantry-remove]').tap();
   await opened(4);
   await $('[data-action=pantry-undo]').tap();
   await opened(5);
   await $('.fridge-comp-freezer .fridge-chip').tap();
   await $('.food-recipes').tap();
   await expect($('.results-heading')).toContainText('두부');
   await pg.getByRole('link',{name:'이전 화면'}).click();
   await opened(5);
   await $('.food-search').tap();
   await expect($('.results-heading')).toContainText('냉털 메뉴');
   await pg.getByRole('link',{name:'이전 화면'}).click();
   await opened(5);
   await pg.goto(base+'#pantry');
   await expect($('.spice-closed')).toBeVisible();
   await shot('pantry');
   await $('.cabinet-art').tap();
   await opened(3);
   await expect($('.inlay.jars .quick-jar .jar-name')).toHaveText('설탕');
   await shot('fridge-peek');
   await $('#navigation a[href="#cabinet"]').click();
   await $('.cabinet-tabs a').last().click();
   const moonClosed=async()=>expect($('.peony-doors')).toHaveAttribute('aria-expanded','false');
   await moonClosed();
   await expect($('.open-shelves [data-moon="jar"] .jar-name')).toHaveText(['소금','간장','참기름']);
   await expect($('.open-shelves [data-moon="suggest"] .jar-name')).toHaveText(['설탕','고추장','된장']);
   await expect($('.moon-tabs')).toContainText('양념 3');
   await shot('peony');
   await $('.door-link').tap();
   await expect($('.hidden-shelf')).not.toHaveAttribute('inert','');
   await expect($('.hidden-shelf [data-moon="suggest"] .jar-name')).toHaveText(['후추','식초','맛술']);
   assert(pg.url().endsWith('#cabinet?tab=spices'));
   await shot('jars');
   await $('.moon-add').tap();
   await expect($('.moon-grid .pick')).toHaveCount(21);
   await shot('spices');
   await $('[data-moon="bulk"]').tap();
   await expect($('.moon-cupboard [data-moon="jar"]')).toHaveCount(24);
   await $('[data-moon="undo"]').tap();
   await expect($('.open-shelves [data-moon="jar"]')).toHaveCount(3);
   await expect($('.open-shelves [data-moon="suggest"]')).toHaveCount(3);
   await pg.reload();
   await moonClosed();
   await $('.cabinet-tabs a').first().click();

   await opened(5);
   await expect($('.fridge-comp-freezer .fridge-chip')).toContainText('한 모');
   await pg.goto(base+'#pantry');
   await expect($('.moon-sheet')).not.toBeVisible();
   await $('.spice-closed').click();
   await expect($('.open-shelves [data-moon="jar"]')).toHaveCount(3);
   await expect($('.open-shelves [data-moon="suggest"]')).toHaveCount(3);
   await $('#navigation a[href="#home"]').click();
   await $('#navigation a[href="#cabinet"]').click();
   await expect($('.cabinet-art .moon-tide')).toBeVisible();
   await $('.cabinet-tabs a').last().click();
   await pg.reload();
   await moonClosed();
   await expect($('.moon-sheet')).not.toBeVisible();
   await $('.cabinet-tabs a').first().click();
   await $('.moon-tabs [data-action="cabinet-add"]').click();
   await $('#pantry-name').fill('양파');
   await $('#pantry-form [type=submit]').click();
   await expect($('.fridge-chip')).toHaveCount(6);
   assert(pg.url().endsWith('#cabinet'));
   await $('[data-action=pantry-add-close]').tap();
   await opened(6);
   await pg.reload();
   await expect($('.cabinet-tabs')).toContainText('식재료 6');
   await opened(6);

   await opened(6);
   await expect($('.cabinet-contents')).toContainText('양파');
   await shot('six');
   await $('.cabinet-tabs a').last().tap();
   await moonClosed();
   await pg.goBack();
   await opened(6);
   if(width!==430&&!safari){
     await pg.evaluate(()=>{
       const key='today-table-mobile-v1', data=JSON.parse(localStorage.getItem(key));
       data.pantry.ingredients.push(...['우유','쌀','감자','버섯','오이','사과','당근'].map(name=>({name})));
       data.pantry.staples=window.TableSeasoning.ITEMS.map(x=>x.name);
       localStorage.setItem(key,JSON.stringify(data));
     });
     await pg.reload();
     await opened(13);
     await $('.cabinet-enter').tap();
     await closed();
     await shot('large-closed');
     const session=await ctx.newCDPSession(pg);
     const swipe=async (from,to)=>{
       for(let i=0;i<=6;i++){
         const x=from[0]+(to[0]-from[0])*i/6,y=from[1]+(to[1]-from[1])*i/6;
         await session.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y}]});
       }
       await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     };
     await swipe([130,342],[130,275]);
     await closed();
     await $('.cabinet-enter').tap();
     await opened(13);
     await expect($('.food .fridge-shelf')).toHaveCount(4);
     await expect($('.food .shelf-pager')).toHaveCount(0);
     if(width===390){
       await pg.evaluate(()=>{
         const moves=document.querySelector('.lacquer').getAnimations({subtree:true}).filter(a=>a.transitionProperty==='transform');
         if(moves.length!==2)throw Error('both doors must swing');
         for(const move of moves){move.pause();move.currentTime=110;}
       });
       // Pausing the animation advances its clock, not the network. Wait for the first shelf's images.
       if(out){
         await pg.evaluate(()=>Promise.all([...document.querySelectorAll('.food .fridge-chip img')].map(i=>i.decode())));
         await pg.screenshot({path:out+'/opening-390.png'});
       }
       await pg.evaluate(()=>document.querySelector('.lacquer').getAnimations({subtree:true}).forEach(a=>a.play()));
     }
     await shot('first-shelf');
     const inside=await $('.cabinet-contents').evaluate(el=>{
       const frame=el.getBoundingClientRect();
       return el.scrollWidth<=el.clientWidth&&[...el.querySelectorAll('.fridge-chip')].every(chip=>{
         const r=chip.getBoundingClientRect();
         return r.top>=frame.top&&r.bottom<=frame.bottom+1&&r.left>=frame.left&&r.right<=frame.right+1;
       });
     });
     assert(inside,'Every ingredient must fit inside a single cabinet.');
     await $('.fridge-comp-room .fridge-chip').last().tap();
     await expect($('.fridge-comp-room .fridge-panel')).toBeInViewport();
     await expect.poll(()=>pg.evaluate(()=>document.querySelector('.fridge-panel').getBoundingClientRect().bottom<=document.querySelector('#navigation').getBoundingClientRect().top)).toBeTruthy();
     await shot('last-shelf');
     await $('.cabinet-tabs a').last().tap();
     await moonClosed();
     await $('.peony-doors').tap();
     await expect($('.open-shelves .shelf-jar')).toHaveCount(6);
     await expect($('.hidden-shelf .shelf-jar')).toHaveCount(18);
     await expect($('.hidden-shelf .inner-rail')).toBeVisible();
     await shot('many-jars');
     await $('.cabinet-tabs a').first().tap();
     await opened(13);

     await opened(13);
     await pg.goto(base+'#pantry');
     await expect($('.fridge-chip')).toHaveCount(13);
     await $('.cabinet-art').tap();
     await opened(24);
     await shot('compact-many');
     await $('[data-action="next-shelf"]').tap();
     await expect($('.shelf-pager span')).toHaveText('2 / 6');
     await expect.poll(()=>$('.cabinet-contents').evaluate(el=>Math.abs(el.scrollLeft-el.clientWidth))).toBeLessThan(1);
     await swipe([width-60,200],[50,200]);
     await expect($('.shelf-pager span')).toHaveText('3 / 6');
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
     await expect(fresh.locator('.cabinet-enter')).toHaveText('문 닫기');
     await fresh.locator('.cabinet-enter').tap();
     if(out)await fresh.screenshot({path:out+'/empty-390.png',animations:'disabled'});
     await fresh.locator('.cabinet-art').tap();
     await expect(fresh.locator('.inlay-empty')).toContainText('담아 둔 재료가 없어요');
     if(out)await fresh.screenshot({path:out+'/empty-inside-390.png',animations:'disabled'});
     await fresh.locator('.inlay-empty button').tap();
     await expect(fresh.locator('#pantry-name')).toBeVisible();
     console.log('PASS empty cabinet and first ingredient');
   }
   await ctx.close();
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
