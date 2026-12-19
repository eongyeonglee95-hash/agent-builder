// Exercise real static files, with read-only public fixtures in place of family and review APIs.
// node verify-photo-preview.cjs [http://127.0.0.1:4267 | https://our-table.fly.dev] [capture directory]
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
const base=process.argv[2]||'http://127.0.0.1:4267';
const out=process.argv[3];
assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(base)||base==='https://our-table.fly.dev');
if(out)fs.mkdirSync(out,{recursive:true});
const publicBase='https://www.foodsafetykorea.go.kr/uploadimg/cook/10_00114_';
const small=publicBase+'2.png',large=publicBase+'1.png';
const version='b'.repeat(32);
const chicken='assets/home/chicken.jpg';
const items=[
  ['chicken','간장 닭다리구이',chicken,'오늘 한끼','house-grilled-chicken'],
  ['stew','소고기미역국','assets/home/recipes/seaweed-wtable.webp','오늘 한끼','seaweed-wtable'],
  ['dumpling','닭가슴살 브로콜리 만두',small,'오늘 한끼','fsk-114'],
  ['recipe','새우 두부 계란찜',small.replace('00114','00028'),'레시피','fsk-28'],
  ['ingredient','양파','assets/market/onion.jpg','식재료'],
  ['broken','사진 오류','assets/test-unavailable.png','오늘 한끼']
].map(([id,name,src,area,recipe])=>({id,name,src,areas:[area],source:src.startsWith('https:')?'외부':'내장',
  recipes:recipe?[{id:recipe,title:name,...(id==='chicken'?{minutes:'25분',portions:'4인분'}:{})}]:[],status:'pending',revision:0}));
function measure(doc){
  const rect=selector=>{
    const box=doc.querySelector(selector).getBoundingClientRect();
    return [box.x,box.y,box.width,box.height];
  };
  return ['.photo-frame','.photo-frame img','.dish-info h2','.decision','#navigation'].flatMap(rect);
}
async function main(){
  const browser=await engine.launch();
  const errors=[],writes=[];
  let failLarge=false,showJob=false;
  try{
    const context=await browser.newContext({serviceWorkers:'block',viewport:{width:1366,height:840},locale:'ko-KR',
      reducedMotion:'reduce',timezoneId:'Asia/Seoul'});
    await context.route('**/*',async route=>{
      const req=route.request(),url=req.url();
      if(req.method()!=='GET'){writes.push(req.method());return route.abort();}
      if(url===large&&failLarge)return route.abort();
      if(url.startsWith('https://www.foodsafetykorea.go.kr/uploadimg/cook/')){
        if(!/10_00(114|028)_[12]\.png$/.test(url))return route.abort();
        if(process.env.PUBLIC_FIXTURES)return route.fulfill({path:path.join(process.env.PUBLIC_FIXTURES,path.basename(url))});
        return route.continue();
      }
      if(!url.startsWith(base+'/'))return route.abort();
      const pathname=new URL(url).pathname;
      if(pathname==='/api/photo-admin/photos')return route.fulfill({json:{items:items.map(item=>
        item.id==='stew'&&showJob?{...item,job:{state:'ready',version}}:item)}});
      if(pathname==='/api/photo-admin/candidate/'+version+'.webp'){
        const original=await route.fetch({url:base+'/assets/home/recipes/seaweed-wtable.webp'});
        return route.fulfill({response:original});
      }
      if(pathname==='/assets/test-unavailable.png')return route.abort();
      if(pathname==='/api/config')return route.fulfill({json:{sharing:false,login:false}});
      if(pathname.startsWith('/api/'))return route.abort();
      if(pathname==='/meal-book.js'){
        const result=await route.fetch();
        return route.fulfill({response:result,body:(await result.text())+`
        const originalPlan=window.TableRecommendations.homePlan;
        window.TableRecommendations.homePlan=args=>{
          const ids=['house-grilled-chicken','seaweed-wtable','fsk-114','soy-tofu-10000'];
          const pickId=new URLSearchParams(location.search).get('pick');
          return originalPlan({...args,eligible:args.eligible.filter(r=>ids.includes(r.id)),entries:[],pickId});
        };`});
      }
      return route.continue();
    });
    const p=await context.newPage(),app=await context.newPage();
    for(const page of [p,app]){
      page.setDefaultTimeout(14000);
      page.on('pageerror',e=>errors.push(e.message));
    }
    await app.clock.setFixedTime(new Date('2026-12-19T17:30:00+09:00'));
    const shot=async(page,name)=>{
      if(out)await page.screenshot({path:path.join(out,engine.name()+'-'+name+'.png')});
    };
    const open=async id=>{
      await p.goto(base+'/admin/photos?photo='+id,{waitUntil:'domcontentloaded'});
      await p.waitForSelector('#detail .screen:not(:disabled) iframe');
      await p.evaluate(()=>document.fonts.ready);
    };
    const visit=async id=>{
      await app.goto(base+'/?pick='+id+'#home',{waitUntil:'domcontentloaded'});
      await app.locator('.lead-photo img').evaluate(img=>img.decode());
      await app.evaluate(()=>document.fonts.ready);
    };
    await open('chicken');
    assert.equal(await p.evaluate(()=>window.TABLE_PUBLIC_RECIPES.filter(r=>r.photoLarge).length),188);
    for(const [width,height] of [[320,640],[390,844],[430,932]]){
      await p.setViewportSize({width,height});
      await app.setViewportSize({width,height});
      await p.selectOption('#detail select',String(width));
      await p.waitForSelector('#detail iframe[width="'+width+'"]');
      await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
      assert.equal(await p.evaluate(()=>document.querySelector('#detail iframe').contentWindow.innerWidth),width);
      await visit('house-grilled-chicken');
      assert.equal(await app.getAttribute('.lead-photo img','src'),chicken);
      const before=await app.evaluate('('+measure+')(document)');
      const simulated=await p.evaluate('('+measure+')(document.querySelector("#detail iframe").contentDocument)');
      assert(before.every((v,i)=>Math.abs(v-simulated[i])<1.1),JSON.stringify({before,simulated}));
      assert(await p.evaluate(()=>{
        const modal=document.querySelector('#detail'),raw=modal.querySelector('.stage').getBoundingClientRect();
        const view=modal.querySelector('iframe').getBoundingClientRect();
        return modal.scrollWidth<=modal.clientWidth+1 && raw.right<=view.left+1 && view.bottom<innerHeight && view.width>95;
      }));
      await shot(p,'detail-'+width);
      if(width===390){
        await shot(app,'home-'+width);
        for(const target of ['.screen','.stage']){
          await p.click('#detail '+target);
          await p.waitForSelector('#zoom '+(target==='.screen'?'iframe':'img'));
          await p.click('#zoom .close');
        }
      }
    }
    await p.setViewportSize({width:1366,height:840});await p.selectOption('#detail select','390');
    await shot(p,'desktop');
    await p.click('#next');await p.waitForSelector('#detail .screen:not(:disabled) iframe');
    assert.equal(await p.getAttribute('#original','alt'),'소고기미역국');
    await p.click('#prev');await p.waitForSelector('#detail .screen:not(:disabled) iframe');
    await open('dumpling');
    assert.equal(await p.getAttribute('#original','src'),large);
    await shot(p,'large');
    await app.setViewportSize({width:390,height:844});
    for(const id of items.slice(0,3).map(i=>i.recipes[0].id).concat('soy-tofu-10000')){
      await visit(id);
      console.log(id,await app.getAttribute('.lead-photo img','src'));
      if(id==='fsk-114')assert.equal(await app.getAttribute('.lead-photo img','src'),large);
      await shot(app,'pick-'+id);
    }
    await open('recipe');await shot(p,'recipe');
    await app.goto(base+'/#recipe?id=fsk-114');
    await app.waitForFunction(src=>{const i=document.querySelector('.recipe-thumb-large img');return i?.naturalWidth&&i.src===src},large);
    await open('ingredient');await shot(p,'ingredient');
    failLarge=true;
    await open('dumpling');assert.equal(await p.getAttribute('#original','src'),small);
    await visit('fsk-114');assert.equal(await app.getAttribute('.lead-photo img','src'),small);
    await app.goto(base+'/#recipe?id=fsk-114');
    await app.waitForFunction(src=>{const i=document.querySelector('.recipe-thumb-large img');return i?.naturalWidth&&i.src===src},small);
    await p.goto(base+'/admin/photos?photo=broken');
    await p.waitForSelector('#original + span:visible');assert.equal(await p.locator('#detail iframe').count(),0);
    showJob=true;await open('stew');
    await p.locator('#pair .screen:not(:disabled) iframe').nth(1).waitFor();
    assert(await p.isEnabled('#publish'));
    await shot(p,'studio');
    await p.setViewportSize({width:390,height:844});
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
    assert(await p.evaluate(()=>[...document.querySelectorAll('#studio iframe')].every(f=>{
      const frame=f.getBoundingClientRect(),box=f.parentElement.getBoundingClientRect();
      return frame.width<=box.width+1 && frame.height<=box.height+1;
    })));
    await shot(p,'studio-390');
    assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
    console.log('PASS',engine.name(),'mobile geometry, zoom, navigation, candidate, external fallback, zero writes');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
