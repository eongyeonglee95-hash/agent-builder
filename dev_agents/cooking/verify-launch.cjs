// Read-only check of the shipped Apple icon, startup images, loading state and normal startup.
// WebKit's desktop runner cannot install to iOS. Only force the standalone CSS media query in this test.
const {webkit,chromium}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:4267';
const out=process.argv[3];
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(base)||base==='https://our-table.fly.dev');
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await engine.launch();
  try{
    const errors=[],writes=[];
    const page=await browser.newPage({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:3,
      hasTouch:true,isMobile:true,serviceWorkers:'block',locale:'ko-KR',timezoneId:'Asia/Seoul'});
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(15000);
    let hold=true;
    await page.route('**/*',async route=>{
      const req=route.request(),url=req.url();
      if(req.method()!=='GET'){writes.push(req.method());return route.abort();}
      if(!url.startsWith(base+'/'))return route.abort();
      if(url===base+'/api/config')return route.fulfill({json:{login:false,sharing:false}});
      if(url.startsWith(base+'/api/'))return route.abort();
      if(hold&&url===base+'/app.js')return route.fulfill({contentType:'application/javascript',body:''});
      return route.continue();
    });
    const shot=async tag=>{if(out)await page.screenshot({path:path.join(out,engine.name()+'-'+tag+'.png'),scale:'css'})};
    await page.goto(base+'/#home',{waitUntil:'load'});
    await page.waitForSelector('#launch img',{state:'attached'});
    const links=await page.evaluate(()=>[...document.querySelectorAll('link[rel=apple-touch-startup-image]')].map(i=>[i.href,i.media]));
    assert.equal(links.length,13);
    const apple=await page.locator('[rel=apple-touch-icon]').getAttribute('href');
    assert.equal(apple,'assets/icon-black-180.png');
    assert.equal(await page.locator('[rel=icon]').getAttribute('href'),'assets/icon.svg');
    const files=[...links.map(([href])=>new URL(href).pathname.slice(1)),apple,'assets/icon.svg','assets/icon-192.png','assets/icon-512.png','manifest.webmanifest','sw.js'];
    for(let i=0;i<files.length;i+=4)await Promise.all(files.slice(i,i+4).map(async file=>{
      const response=await page.request.get(base+'/'+file);
      assert.equal(response.status(),200);
      const bytes=await response.body();
      assert(bytes.equals(fs.readFileSync(path.join('mobile',file))),file+' != reviewed version');
      if(file.endsWith('.png')){
        const wh=file.match(/jar-(\d+)x(\d+)/)?.slice(1).map(Number)||Array(2).fill(Number(file.match(/(\d+)\.png$/)[1]));
        assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],wh);
      }
    }));
    const iconPath=fs.readFileSync('mobile/assets/icon.svg','utf8').match(/<path [^>]*d="([^"]+)"/)[1];
    assert.equal(iconPath,await page.evaluate(()=>document.querySelector('#brand-mark').content.querySelector('path').getAttribute('d')));
    const manifest=JSON.parse(fs.readFileSync('mobile/manifest.webmanifest'));
    assert.equal(manifest.display,'standalone');assert.equal(manifest.background_color,'#000000');
    assert.equal(manifest.start_url,'./');assert.equal(manifest.id,'./');
    assert.equal(await page.locator('#launch').isVisible(),false);
    await page.evaluate(async()=>{
      const rule=[...document.querySelector('head style').sheet.cssRules].find(rule=>rule.conditionText?.includes('display-mode'));
      rule.media.mediaText='all';
      await document.querySelector('#launch img').decode();
      await document.fonts.ready;
    });
    for(const [width,height] of [[320,568],[390,844],[430,932]]){
      await page.setViewportSize({width,height});
      const info=await page.evaluate(()=>{
        const el=document.querySelector('#launch'),r=el.querySelector('img').getBoundingClientRect();
        return [getComputedStyle(el).backgroundColor,Math.round(r.x+r.width/2),Math.round(r.y+r.height/2),r.width,r.height];
      });
      assert.deepEqual(info,['rgb(0, 0, 0)',width/2,height/2,116,116]);
      await shot('launch-'+width);
    }
    await page.setViewportSize({width:390,height:844});
    hold=false;
    await page.addScriptTag({url:base+'/app.js'});
    await page.waitForSelector('#header .brand');
    assert.equal(await page.locator('#launch').count(),0);
    await page.waitForSelector('#main .lead-dish');
    await page.locator('#main .lead-photo img').evaluate(async img=>{
      await img.decode();
      await document.fonts.ready;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    });
    await shot('home-390');
    assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
    console.log('PASS',engine.name(),files.length,'assets, matching mark, 3 standalone sizes, no delay, home, zero writes');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
