// node prototypes/hankki/preview.mjs — local-only review of the real mobile HTML.
// Run on its own origin. No backend, API keys, family records or image generation.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const mobile=fileURLToPath(new URL('../../mobile/',import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const phone=`<!doctype html><html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>우리집 한끼 · 앱 미리보기</title>
<link rel="icon" href="/assets/moon.svg" type="image/svg+xml">
<style>*{box-sizing:border-box}body{margin:0;display:grid;place-content:center;min-height:100dvh;background:#ebeeee}
iframe{display:block;width:min(390px,100vw);height:min(844px,100dvh);border:0;background:white}
@media(min-width:501px){iframe{height:min(844px,calc(100dvh - 40px));border-radius:28px;box-shadow:0 0 0 6px #1c2022}}</style>
<iframe title="우리집 한끼 예시 데이터" src="about:blank"></iframe>
<script>
const screenEl=document.querySelector('iframe');
const route=()=>location.hash||'#home';
screenEl.src='/index.html'+route();
screenEl.onload=()=>{
  const app=screenEl.contentWindow;
  app.onhashchange=()=>history.replaceState(null,'',app.location.hash||'#home');
  window.onhashchange=()=>{if(app.location.hash!==route())app.location.hash=route()};
};
</script></html>`;

function seedPreview(){
  window.TABLE_SAMPLE_ORDERS={
    '마켓컬리':[['소고기','300g'],['무','1개'],['마늘','1봉']],
    'SSG.COM':[['사과','4개'],['두부','1모'],['우유','1L']]
  };
  const storageKey='today-table-mobile-v1';
  if(localStorage.getItem(storageKey))return;
  const day=offset=>{
    const d=new Date();
    return new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()+offset)).toISOString().slice(0,10);
  };
  const ingredients=[
    ['콩나물',1],['두부',3],['우유',6],['달걀',20],['닭다리살',1],['배추',2],['오이',4],['토마토',4],
    ['버섯',4],['대파',6],['당근',9],['쌀'],['감자'],['양파']
  ].map(([name,d])=>({name,...(d?{useBy:day(d)}:{})}));
  const entries=[['콩나물밥','sprout-cooker',-1,'양념장은 따로'],['간장 닭조림','soy-light',-4,'간장은 한 숟갈만'],['달걀볶음밥','egg-rice-wtable',-7,'대파를 넉넉하게']]
    .map(([title,recipeId,days,next],i)=>({id:'preview-'+i,title,recipeId,next,date:day(days)+'T10:00:00Z',tags:[],rating:'good',servings:3}));
  localStorage.setItem(storageKey,JSON.stringify({
    version:1,recipes:[],saved:entries.map(e=>e.recipeId),entries,pantry:{ingredients,staples:['참기름','소금','간장']}
  }));
}

const port=Number(process.env.PORT||4185);
createServer(async(req,res)=>{
  const send=(status,body='',type='text/plain')=>{
    res.writeHead(status,{'content-type':type,'cache-control':'no-store'});
    res.end(body);
  };
  try{
    const path=new URL(req.url,'http://127.0.0.1').pathname;
    if(path==='/api/config')return send(200,'{"sharing":false}','application/json');
    if(!['GET','HEAD'].includes(req.method)||path.startsWith('/api/'))return send(404);
    if(path==='/')return send(200,phone,mime['.html']);
    const file=resolve(mobile,'.'+decodeURIComponent(path));
    const type=mime[extname(file)];
    if(!file.startsWith(resolve(mobile)+sep)||!type)return send(404);
    if(path==='/index.html'){
      const html=await readFile(file,'utf8');
      return send(200,html.replace('<head>',`<head><script>(${seedPreview})();</script>`),type);
    }
    // No offline installation or API calls to a remote app on this preview origin.
    if(path==='/sw.js')return send(200,'// Local review',type);
    send(200,await readFile(file),type);
  }catch{send(404);}
}).listen(port,'127.0.0.1',()=>console.log(`우리집 한끼 · 예시 데이터 http://127.0.0.1:${port}/#home`));
