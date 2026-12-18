// Run from cooking with node docs/home-photos/compare-b67.mjs
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';

const folder='/reviews/B-67/2026-12-18-compare/';
const allowed=new Set(['seaweed.png','tofu.png'].map(f=>folder+f));
for(const dish of ['seaweed-wtable','fsk-137'])allowed.add('/reviews/B-64/2026-12-18-round/'+dish+'.png');
for(const index of ['3a','3b','4a','4b'])for(const size of [320,390,430,1440])allowed.add(folder+index+'-'+size+'.png');
createServer(async (req,res)=>{
  const path=req.url.split('?')[0];
  const html=path==='/'||path==='/photo-review/';
  if(req.method!=='GET'||(!html&&!allowed.has(path)))return res.writeHead(404).end();
  try{
    const bytes=await readFile(new URL(html?'./compare-b67.html':'../..'+path,import.meta.url));
    res.writeHead(200,{'Content-Type':html?'text/html; charset=utf-8':'image/png',
      'Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"}).end(bytes);
  }catch{res.writeHead(404).end()}
}).listen(4201,'127.0.0.1',()=>console.log('http://127.0.0.1:4201/photo-review/#3'));
