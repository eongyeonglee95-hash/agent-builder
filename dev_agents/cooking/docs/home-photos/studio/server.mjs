// Loopback-only review desk. No app DB, provider API or production write path.
import {createServer} from 'node:http';
import {readFileSync,writeFileSync,renameSync,existsSync,statSync} from 'node:fs';
import {join,extname} from 'node:path';
import {candidateBrief} from '../../../lib/photo-candidates.mjs';
import {catalog,store,rounds} from './catalog.mjs';

const port=Number(process.env.STUDIO_PORT||4202);
const host='127.0.0.1:'+port;
const ledger=join(process.env.STUDIO_TEST_DIR||store,'choices.json');
const types={'.txt':'text/plain; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const source=new URL('./',import.meta.url);
const assets=new Map([
  ['/reference/seaweed.txt',join(rounds[1],'gemini-seaweed.txt')],
  ['/reference/chicken.jpg',new URL('../chicken-reference.jpg',source)]
]);
const options=['기존 유지','새 후보 선택','둘 다 아쉬워요'];
let stamp,items;
function refresh(){
  const changed=rounds.map(dir=>statSync(join(dir,'generation.json')).mtimeMs).join(':');
  if(stamp===changed)return;
  const next=catalog().map(({id,name,versions,recipe})=>{
    const nextPrompt=candidateBrief({areas:['오늘 한끼'],recipes:[{id}]},recipe,name,'dish').prompt;
    const photos=versions.map(({digest,original,version,prefix,baseline})=>{
      const file=key=>prefix+'-'+key+'.png';
      const keys=[320,390,430,1440];
      const layout=!baseline&&keys.every(w=>existsSync(file('fit-'+w)));
      const url='/asset/'+digest+'/';
      assets.set(url+'raw',original);
      for(const w of keys){
        assets.set(url+w,file(w));
        if(layout)assets.set(url+'fit-'+w,file('fit-'+w));
      }
      return {url,version,layout,digest};
    });
    // Only the two photos on screen identify a comparison. Preserve prior votes separately.
    const pair=photos.length===1?photos:[photos[0],photos.at(-1)];
    const keyFor=versions=>[id,...versions.map(p=>p.digest)].join(':');
    const past=photos.slice(1,-1).map(photo=>({version:photo.version,key:keyFor([photos[0],photo])}));
    return {id,name,photos:pair,key:keyFor(pair),past,nextPrompt,prompt:versions.at(-1).prompt};
  });
  items=next;stamp=changed;
}
function readChoices(){return existsSync(ledger)?JSON.parse(readFileSync(ledger,'utf8')):{}}
refresh();
const server=createServer(async(req,res)=>{
  const path=req.url.split('?')[0];
  function reply(code,value={}){
    res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'}).end(JSON.stringify(value));
  }
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'");
  if(req.headers.host!==host)return reply(403);
  try{
    if(req.method==='GET'){
      if(path==='/api/catalog'){
        refresh();const choices=readChoices();
        return reply(200,items.map(({past,...i})=>({...i,choice:choices[i.key]||null,
          history:past.filter(p=>choices[p.key]).map(p=>({version:p.version,...choices[p.key]}))})));
      }
      const file=['/admin/photos','/','/admin/photos/'].includes(path)?new URL('index.html',source):
        ['/style.css','/app.js'].includes(path)?new URL(path.slice(1),source):assets.get(path);
      if(!file||!existsSync(file))return reply(404);
      const bytes=readFileSync(file);
      res.writeHead(200,{'Content-Type':types[extname(String(file))]}).end(bytes);return;
    }
    if(req.method!=='POST'||!['/api/choice','/api/choices'].includes(path))return reply(405);
    if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return reply(403);
    let data='';req.setEncoding('utf8');
    for await(const chunk of req){data+=chunk;if(data.length>65536)return reply(413)}
    let input;try{input=JSON.parse(data)}catch{return reply(400)}
    refresh();
    const batch=path==='/api/choices';
    const updates=batch?input:[input];
    if(!Array.isArray(updates)||!updates.length||updates.length>items.length)return reply(400);
    const choices=readChoices(),saved=new Map();
    for(const row of updates){
      const item=items.find(i=>i.key===row?.key);
      if(!item||item.photos.length<2)return reply(409);
      if(saved.has(item.key)||![...options,null].includes(row.pick)||typeof row.note!=='string'||row.note.length>240)return reply(400);
      const last=choices[item.key]?.time||null;
      if(last!==row.previous)return reply(409,{id:item.id});
      const layout=row.layout==='fit'&&item.photos.at(-1).layout?'fit':'current';
      const time=new Date(Math.max(Date.now(),last?Date.parse(last)+1:0)).toISOString();
      const choice={pick:row.pick,note:row.note.trim(),layout,time};
      saved.set(item.key,choice);
      choices[item.key]=choice;
    }
    // No filesystem changes until the entire batch passes validation.
    writeFileSync(ledger+'.tmp',JSON.stringify(choices,null,2)+'\n',{mode:0o600});
    renameSync(ledger+'.tmp',ledger);
    reply(200,batch?Object.fromEntries(saved):saved.get(input.key));
  }catch(error){console.error(error.code||'studio error');reply(500)}
});
server.listen(port,'127.0.0.1',()=>console.log('http://'+host+'/admin/photos'));
