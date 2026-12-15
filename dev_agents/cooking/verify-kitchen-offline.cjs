// Serve only this branch's mobile assets. No production API or family session.
const {chromium,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const {resolve,extname,sep}=require('node:path');
const assert=require('node:assert/strict');
const root=resolve(__dirname,'mobile');
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.jpg':'image/jpeg','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{
  const path=resolve(root,'.'+(req.url==='/'?'/index.html':req.url));
  try{
    if(req.method!=='GET'||!path.startsWith(root+sep)||!mime[extname(path)])throw Error('local assets only');
    const body=await readFile(path);
    res.writeHead(200,{'content-type':mime[extname(path)]});
    res.end(body);
  }catch{res.writeHead(404);res.end()}
});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage({viewport:{width:390,height:844}});
    await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
    await p.goto(url+'#cabinet');
    await p.waitForFunction(()=>navigator.serviceWorker.controller!==null,null,{timeout:9000});
    const paths=await p.evaluate(async()=>{
      const files=['./cabinet-art.js',...Object.values(window.CabinetArt)];
      return Promise.all(files.map(async f=>(await caches.match(f))?.ok));
    });
    assert.deepEqual(paths,[true,true,true]);
    await p.context().setOffline(true);
    await p.reload();
    await p.locator('.cabinet-enter').click();
    await expect(p.locator('.door-summary')).toBeVisible();
    await p.goto(url+'#cabinet?tab=spices');
    await expect(p.locator('.peony-doors')).toBeVisible();
    assert.match(await p.locator('.peony-doors .leaf').first().evaluate(e=>getComputedStyle(e).backgroundImage),/peony\.png/);
    await p.evaluate(async()=>Promise.all(Object.values(window.CabinetArt).map(path=>{
      const img=new Image();img.src=path;return img.decode();
    })));
    console.log('PASS offline worker install, cached configuration, fridge and spice images decoded offline');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
