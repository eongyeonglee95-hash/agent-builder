// node prototypes/hankki/kitchen-preview.mjs — local-only review of the real mobile HTML.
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
// The original fridge mockup used #pantry. Open the same doors as the app's fridge tab.
const route=()=>{
  if(location.hash==='#pantry')history.replaceState(null,'','#cabinet');
  return location.hash||'#home';
};
screenEl.src='/index.html'+route();
screenEl.onload=()=>{
  const app=screenEl.contentWindow;
  app.onhashchange=()=>history.replaceState(null,'',app.location.hash||'#home');
  window.onhashchange=()=>{if(app.location.hash!==route())app.location.hash=route()};
};
</script></html>`;

function seedPreview(){
  const key='today-table-mobile-v1';
  if(localStorage.getItem(key))return;
  const day=offset=>{
    const d=new Date();
    d.setDate(d.getDate()+offset);
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  };
  const names=['소고기','소고기 우설·알목심 모둠','무','대파','두부','달걀','김치','마늘','양파','팽이버섯','느타리버섯','파','미역','밥','스팸'];
  const ingredients=names.map((name,n)=>({name,...(n<2?{addedAt:day(-6),quantity:'300g'}:n<8?{useBy:day(n-2)}:{})}));
  const staples=['저염간장','국간장','맛간장','식용유','굴소스','간장','소금','후추','참깨','다진 마늘','설탕','참기름'];
  const entries=[{id:'local-note',servings:4,recipeId:'sprout-beef',title:'콩나물밥',date:day(-2)+'T18:00:00',tags:[],rating:'good',note:'양념장 따로'}];
  localStorage.setItem(key,JSON.stringify({version:1,recipes:[],saved:[],entries,pantry:{ingredients,staples}}));
}
const port=Number(process.env.PORT||4189);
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
