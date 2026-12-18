const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const pw = require(process.env.PLAYWRIGHT_MODULE||'../../../retire-together/web/node_modules/@playwright/test');
const root = 'http://127.0.0.1:4197/';
const side = process.env.B64_SIDE === '1';
const round = process.env.B64_ROUND === '1';
const folder = 'reviews/B-64/'+(round?'2026-12-18-round':side?'2026-12-18-side':'2026-12-18-soup-v04');
const { items } = require(path.resolve(folder,'generation.json'));
const sizes = [[320,640],[390,844],[430,932],[1440,738]];
const out = process.argv[2];
const engine = process.env.BROWSER === 'webkit' ? pw.webkit : pw.chromium;

function preview(id, asset) {
  const api = window.TableRecommendations, plan = api.homePlan, photos = window.FoodPhotos;
  api.homePlan = args => {
    const eligible = args.eligible.filter(r => [id,'fsk-216','fsk-873','fsk-329'].includes(r.id));
    const data = plan({...args,eligible,entries:asset?[]:args.entries,pickId:id});
    if(data.lead?.recipe.id !== id) throw Error('Missing recipe '+id);
    return {...data, picks:[data.lead,...data.picks.filter(item => item !== data.lead)], index:0};
  };
  if(!asset)return;
  const source = photos.homeSource;
  photos.homeSource = (key,title,thumb,rid)=>rid===id ? asset : source(key,title,thumb,rid);
}

(async()=>{
  const browser = await engine.launch();
  const positions = new Map(), errors = [];
  try {
    if(out)fs.mkdirSync(out,{recursive:true});
    const samples = [{id:'house-grilled-chicken',dish:'간장 닭다리구이',mode:'ref'},...
      (round?['round']:side?['side']:['near','whole']).flatMap(mode=>items.map(item=>({...item,mode})))];
    for(const {id,dish,mode} of samples) {
      const file = mode==='ref' ? '' : (mode==='whole'?'whole-':'')+id+'.png';
      const asset = file ? 'assets/home/'+file : '';
      const p = await browser.newPage({serviceWorkers:'block',timezoneId:'Asia/Seoul',locale:'ko-KR',reducedMotion:'reduce'});
      p.setDefaultTimeout(4500);
      p.on('pageerror', e=>errors.push(e.message));
      await p.clock.setFixedTime(new Date('2026-12-19T17:30:00+09:00'));
      await p.route('**/*', async route=>{
        const req=route.request(), url=req.url();
        if(!url.startsWith(root)||req.method()!=='GET')return route.abort();
        if(url===root+'api/config')return route.fulfill({json:{sharing:false}});
        if(asset && url===root+asset)return route.fulfill({path:path.join(folder,file),contentType:'image/png'});
        if(url.startsWith(root+'api/'))return route.abort();
        if(url===root+'meal-book.js'){
          const response=await route.fetch();
          const script='('+preview+')(...'+JSON.stringify([id,asset])+');';
          return route.fulfill({response,body:(await response.text())+'\n;'+script});
        }
        return route.continue();
      });
      await p.goto(root+'index.html#home');
      const img=p.locator('.lead-photo img');
      await img.evaluate(i=>i.decode());
      await p.evaluate(()=>document.fonts.ready);
      assert.equal((await p.locator('#menu-title-0').innerText()).trim().replaceAll(' ',''),dish.replaceAll(' ',''));
      if(asset) {
        assert.equal(await img.getAttribute('src'),asset);
        await p.addStyleTag({path:path.join(__dirname,'compare-b64-samples.css')});
        await img.evaluate((img,mode)=>img.parentElement.classList.add('sample',mode),mode);
      }
      for(const [width,height] of sizes){
        await p.setViewportSize({width,height});
        const data=await img.evaluate(async i=>{
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
          const a=i.parentElement.getBoundingClientRect(),b=i.getBoundingClientRect();
          const top=q=>document.querySelector(q).getBoundingClientRect().top;
          return {fit:[b.left-a.left,b.right-a.right],clip:{x:a.x,y:0,width:a.width,height:innerHeight},
            positions:[a.top,a.height,top('.pick-heading'),top('#menu-title-0'),top('.decision')]};
        });
        assert(Math.abs(data.fit[0]+data.fit[1])<.1 && data.fit[0]<=.1);
        if(positions.has(width))assert.deepEqual(data.positions,positions.get(width));
        positions.set(width,data.positions);
        if(out) {
          const target=path.join(out,mode+'-'+id+'-'+width+'.png');
          assert(!fs.existsSync(target),'Use an empty output folder');
          await p.screenshot({path:target,clip:data.clip,animations:'disabled'});
        }
      }
      await p.locator('.decision a').click();
      await p.locator('.recipe-sheet').waitFor();
      console.log('OK',mode,id);
      await p.close();
    }
    assert.deepEqual(errors,[]);
    console.log(engine.name(),'PASS same frame, title and buttons on 4 screens');
  }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,400));process.exitCode=1});
