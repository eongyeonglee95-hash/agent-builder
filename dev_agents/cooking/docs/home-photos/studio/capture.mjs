// Run from cooking. The old photo uses the deployed app snapshot, the candidate uses 4197.
import {createRequire} from 'node:module';
import {readFileSync,existsSync,writeFileSync,renameSync} from 'node:fs';
import {join,extname} from 'node:path';
import assert from 'node:assert/strict';
import {catalog,store,hash} from './catalog.mjs';
const require=createRequire(import.meta.url);
const engine=require(process.env.PLAYWRIGHT_MODULE||'../../../../retire-together/web/node_modules/@playwright/test')[process.env.BROWSER||'chromium'];
const base='http://127.0.0.1:4197/';
const sizes=[[390,844],[320,640],[430,932],[1440,738]];
const input=process.argv[2]||'seaweed-wtable';
const mime={'.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2'};
function showMenu(id,asset){
  const plan=window.TableRecommendations.homePlan;
  window.TableRecommendations.homePlan=args=>{
    const eligible=args.eligible.filter(r=>[id,'fsk-216','fsk-873','fsk-329'].includes(r.id));
    const data=plan({...args,eligible,pickId:id,entries:[]});
    if(data.lead?.recipe.id!==id)throw Error('Not in catalogue: '+id);
    return {...data,picks:[data.lead,...data.picks.filter(x=>x!==data.lead)],index:0};
  };
  const source=window.FoodPhotos.homeSource;
  window.FoodPhotos.homeSource=(key,name,thumb,rid)=>rid===id?asset:source(key,name,thumb,rid);
}
const dpr=Number(process.env.DPR||1);
assert([1,2,3].includes(dpr));
const browser=await engine.launch();
try{
  const menus=catalog().filter(menu=>input==='all'||menu.id===input);
  assert(menus.length);
  for(const menu of menus)for(const version of menu.versions){
    const {prefix,original,digest,baseline}=version;
    if(process.env.LATEST_ONLY && version!==menu.versions.at(-1))continue;
    if(process.env.FIT && baseline)continue;
    const asset=baseline?menu.src:'api/photo-published/'+digest.slice(0,32)+'.webp';
    const legacy=join(store,'mobile');
    const errors=[];
    const page=await browser.newPage({deviceScaleFactor:dpr,serviceWorkers:'block',timezoneId:'Asia/Seoul',locale:'ko-KR',reducedMotion:'reduce'});
    page.setDefaultTimeout(5000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-12-19T17:30:00+09:00'));
    await page.route('**/*',async route=>{
      const req=route.request(),url=req.url();
      if(!url.startsWith(base)||req.method()!=='GET')return route.abort();
      const file=url.slice(base.length).split('?')[0];
      if(file===asset)return route.fulfill({path:original,contentType:mime[extname(original)]});
      if(file==='api/config')return route.fulfill({json:{sharing:false}});
      if(file.startsWith('api/')||file.includes('..'))return route.abort();
      if(file==='meal-book.js'){
        const code=baseline?readFileSync(join(legacy,file),'utf8'):await (await route.fetch()).text();
        const inject='\n;('+showMenu.toString()+')(...'+JSON.stringify([menu.id,asset])+');';
        return route.fulfill({contentType:mime['.js'],body:code+inject});
      }
      if(!baseline)return route.continue();
      if(!existsSync(join(legacy,file)))return route.abort();
      return route.fulfill({path:join(legacy,file),contentType:mime[extname(file)]});
    });
    await page.goto(base+'index.html#home');
    const img=page.locator('.lead-photo img');
    await img.evaluate(i=>i.decode());
    await page.evaluate(()=>document.fonts.ready);
    assert.equal((await page.locator('.lead-dish h2').innerText()).replace(/\s/g,''),menu.name.replace(/\s/g,''));
    assert.equal(await img.getAttribute('src'),asset);
    if(process.env.FIT&&version.offset)await img.evaluate((i,offset)=>i.style.setProperty('--lift',offset+'cqw'),version.offset);
    if(process.env.FIT)await page.addStyleTag({content:readFileSync(new URL('./fit.css',import.meta.url),'utf8')});
    const observed={};
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});
      const clip=await img.evaluate(async i=>{
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        const box=i.parentElement.getBoundingClientRect();
        return {x:box.x,y:0,width:box.width,height:innerHeight};
      });
      const bytes=await page.screenshot({clip,animations:'disabled'});
      observed[width]=hash(bytes);
      if(!process.env.VERIFY_ONLY){
        const file=prefix+(process.env.FIT?'-fit-':'-')+width+(dpr>1?'@'+dpr+'x':'')+'.png';
        writeFileSync(file+'.tmp',bytes);
        renameSync(file+'.tmp',file);
      }
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('PASS',engine.name(),menu.id,version.version,Object.keys(observed).length);
  }
}finally{await browser.close()}
