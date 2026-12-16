// Run the app preview on 4185. APP_ONLY=1 skips the separate private Site bundle on 4291.
const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const assert=require('node:assert/strict');
const out=process.env.PHOTO_OUT;
const site=process.env.MOON_URL||'http://127.0.0.1:4291/';
const engines=process.env.BROWSER==='webkit'?[webkit]:[chromium];
async function checkHome(p,engine,width){
 const key='today-table-mobile-v1', $=s=>p.locator(s);
 const go=async hash=>{await p.goto('http://127.0.0.1:4185/index.html#'+hash);await expect($('body')).toHaveAttribute('data-page',hash.split('?')[0])};
 const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const shot=async label=>{
  await p.evaluate(()=>document.fonts.ready);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(out)await p.screenshot({path:out+'/'+engine.name()+'-'+label+'-'+width+'.png',animations:'disabled'});
 };
 await expect($('.lead-dish h2')).toHaveText('간장 닭다리구이');
 await expect($('.lead-photo img')).toHaveAttribute('src','assets/home/chicken.jpg');
 await expect($('.cover-source')).toHaveText('AI 예시');
 await shot('no-photo');
 if(width>500)return;
 const initial=await read();
 // An easily identified synthetic test card. No family pictures, camera access or live account.
 const data=await p.evaluate(()=>{
  const canvas=document.createElement('canvas');canvas.width=900;canvas.height=600;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#edeae1';ctx.fillRect(0,0,900,600);
  ctx.fillStyle='#23352c';ctx.font='bold 46px sans-serif';ctx.textAlign='center';ctx.fillText('사진 표시 테스트',450,316);
  return canvas.toDataURL('image/png');
 });
 const file={name:'sample.png',mimeType:'image/png',buffer:Buffer.from(data.split(',')[1],'base64')};
 const attach=async()=>{
  await $('#meal-photo').setInputFiles(file);
  await expect($('.meal-attachment img')).toBeVisible();
 };
 const save=()=>$('#record-form button[type=submit]').click();
 await go('record?recipe=house-grilled-chicken&day=2026-12-09');
 await $('.rating input[value=good]').click();
 await $('#meal-next').fill('대파는 넉넉하게');
 await $('#meal-photo').setInputFiles({...file,buffer:Buffer.from('invalid')});
 await expect($('#meal-photo-status')).toContainText('읽지 못했어요');
 await attach();
 await expect($('#meal-next')).toHaveValue('대파는 넉넉하게');
 await shot('attach');await save();
 await expect($('.meal-entry img')).toHaveCount(1);
 const logged=(await read()).entries.find(e=>e.recipeId==='house-grilled-chicken');
 assert(logged.photo.startsWith('data:image/jpeg;base64,')&&logged.photo.length<=108000);
 await go('home');await p.reload();
 const photo=$('.lead-photo img');
 await expect(photo).toHaveAttribute('src',logged.photo);
 await expect($('.home-memory')).toContainText('대파는 넉넉하게');
 await expect($('.home-feed .thumb-credit,.cover-source')).toHaveCount(0);
 const dim=await photo.evaluate(async i=>{
   await i.decode();const r=i.parentElement.getBoundingClientRect(),image=i.getBoundingClientRect();
   const visible=image.left>=r.left-1&&image.right<=r.right+1&&image.top>=r.top&&image.bottom<=r.bottom;
   return [visible&&Math.abs(image.width/image.height-i.naturalWidth/i.naturalHeight)<.01,i.naturalWidth,i.naturalHeight,r.height,Math.min(innerHeight*.65,innerWidth*1.45,710)];
 });
 assert(dim[0]&&dim[1]<=840&&dim[2]===560&&Math.abs(dim[3]-dim[4])<1);
 await shot('with-photo');
 await photo.click();await expect($('.detail-title h1')).toHaveText('간장 닭다리구이');
 await go('entry?id='+logged.id);await expect($('.logged-photo')).toHaveAttribute('src',logged.photo);
 await go('record?id='+logged.id);
 await $('[data-action=remove-meal-photo]').click();await save();await go('home');
 await expect(photo).toHaveAttribute('src','assets/home/chicken.jpg');
 if(width===390){
  const variants=await p.evaluate(([src,other])=>{
   const M=window.TableMeals;
   const r={id:'local',title:'계란 볶음밥',photo:other};
   const history=[{key:'달걀볶음밥',entry:{photo:'assets/egg-rice.jpg'}},{key:'달걀볶음밥',entry:{photo:src}}];
   return [M.familyPhoto(r,history)===src,M.familyPhoto(r,[])===other,M.familyPhoto({...r,external:true},[])==='',M.photo('data:image/svg+xml;base64,AAAA')===''];
  },[logged.photo,data]);assert(variants.every(Boolean));
  await go('recipe?id=house-grilled-chicken&from=home');await $('[data-action=start]').click();
  for(let step=0;step<2;step++)await $('[data-action=step][data-delta="1"]').click();
  await $('a[href="#feedback"]').click();await attach();await $('[data-action=rate][data-value=good]').click();
  await p.reload();await expect($('.meal-attachment img')).toBeVisible();
  await $('#feedback-form button[type=submit]').click();
  await expect($('.logged-photo')).toBeVisible();assert.equal((await read()).entries.length,initial.entries.length+2);
 }
 console.log(engine.name(),width,'PASS missing, upload, save, restore, memory, edit, remove, original size and shared photo frame');
}
(async()=>{
for(const engine of engines){
 const b=await engine.launch(engine===chromium?{channel:'chromium-headless-shell'}:{});
 try{
  for(const [width,height] of [[390,844],[320,740],[430,932],[844,390],[1440,900]])for(const app of process.env.APP_ONLY==='1'?[true]:[true,false]){
   const p=await b.newPage({viewport:{width,height},isMobile:width<500,serviceWorkers:'block',locale:'ko-KR',timezoneId:'Asia/Seoul'});
   const origin=app?'http://127.0.0.1:4185/':site;
   const id=app?'app':'site';
   p.on('pageerror',err=>console.error(err.message));
   await p.route('**/*',r=>{
    const url=r.request().url();
    return r.request().method()==='GET'&&(url.startsWith(origin)||url.startsWith('blob:'+origin))&&!url.startsWith(origin+'api/')?r.continue():r.abort();
   });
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
