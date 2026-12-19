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

function seedPreview(examplePhoto){
  window.TABLE_SAMPLE_COVER=examplePhoto;
  window.TABLE_SAMPLE_ORDERS={
    '마켓컬리':[['소고기','300g'],['무','1개'],['마늘','1봉']],
    'SSG.COM':[['사과','4개'],['두부','1모'],['우유','1L']]
  };
  const storageKey='today-table-mobile-v1';
  const saved=localStorage.getItem(storageKey);
  const comparison=new URLSearchParams(location.search).has('look');
  const demo={example:true,members:['나','배우자','첫째','둘째'].map((name,i)=>({name,kind:i<2?'adult':'child'}))};
  const family=comparison?demo:{members:[]};
  // Upgrade the original demo only. Never reset edits, the shopping list or a saved family.
  let old;
  if(saved){
    try{old=JSON.parse(saved);}catch{return;}
    if(!old?.entries?.some?.(e=>e.id==='preview-0'))return;
    // Saving another tab can serialize the unchanged demo members with default fields.
    const normalized=demo.members.map((m,i)=>({
      id:'member-'+i,...m,age:null,allergens:[],allergyStatus:'unknown',dislikedIngredients:[],note:''
    }));
    const members=JSON.stringify(old.family?.members);
    if(!comparison&&old.family?.example===true&&
       (members===JSON.stringify(demo.members)||members===JSON.stringify(normalized))){
      old.family={...old.family,example:false,members:[]};
      localStorage.setItem(storageKey,JSON.stringify(old));
    }
    if(old.homePreviewVersion)return;
  }
  const day=offset=>{
    const d=new Date();
    return new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()+offset)).toISOString().slice(0,10);
  };
  const ingredients=[
    ['콩나물',1],['두부',3],['우유',6],['달걀',20],['닭다리살',1],['배추',2],['오이',4],['토마토',4],
    ['버섯',4],['대파',6],['당근',9],['쌀'],['감자'],['양파']
  ].map(([name,d])=>({name,...(d?{useBy:day(d)}:{})}));
  const entries=[['콩나물밥','sprout-cooker',-1,'양념장은 따로'],['간장 닭조림','soy-light',-4,'간장은 한 숟갈만'],['달걀볶음밥','egg-rice-wtable',-7,'대파를 넉넉하게'],
    ['소고기미역국','seaweed-wtable',-5,'미역을 조금 더'],['찜닭','house-jjimdak',-7,'당면은 마지막에']]
    .map(([title,recipeId,days,next],i)=>({id:'preview-'+i,title,recipeId,next,date:day(days)+'T10:00:00Z',tags:[],rating:i===3?'okay':'good',servings:4,homeCooked:true}));
  // A fresh calendar demo includes two additional home meals and one takeaway.
  // Never add sample meals to an existing calendar.
  if(!old&&location.hash==='#notes?example=streak'){
    for(const [days,title,next,homeCooked] of [
      [-2,'들깨수제비','들깻가루 한 숟갈 더',true],
      [-3,'감자전','가장자리가 바삭했어요',true],
      [-6,'포장 초밥','',false]
    ])entries.push({id:'preview-meal'+days,title,next,homeCooked,date:day(days)+'T10:00:00Z',tags:[],rating:'good',servings:4});
  }
  // A separate, fresh demo origin only. Never add this mock meal to saved records.
  if(examplePhoto&&!saved){
    ingredients.splice(ingredients.findIndex(i=>i.name==='양파'),1);
    ingredients.find(i=>i.name==='닭다리살').quantity='600g';
    entries.push({id:'stitch-meal',title:'간장 닭다리구이',recipeId:'house-grilled-chicken',
      date:day(-10)+'T10:00:00Z',tags:[],next:'대파 두 배로',note:'애들이 파부터 다 먹었다.',
      rating:'good',servings:4,homeCooked:true,photo:examplePhoto});
  }
  localStorage.setItem(storageKey,JSON.stringify({
    version:1,recipes:[],saved:entries.slice(0,3).map(e=>e.recipeId),pantry:{
      ingredients,staples:['소금','설탕','간장','참기름','고추장','된장','후추','식초','맛술'],
      spiceStock:[{name:'간장',level:'low'}]
    },shopping:[{name:'사과'},{name:'미역'}],...old,homePreviewVersion:2,
    family:old?.family??family,
    entries:[...(old?.entries||entries.slice(0,3)),...entries.slice(3)].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))
  }));
}

// Serve the design example on its own local origin. The app gets an ordinary saved meal.
const stitch=process.argv.includes('--stitch');
const examplePhoto=stitch?'data:image/jpeg;base64,'+(await readFile(new URL('../stitch-final/assets/chicken.jpg',import.meta.url))).toString('base64'):'';

// Complete, local versions of the prototype dishes. Unlike a link to a recipe,
// these can be checked against every stocked ingredient, including seasonings.
const previewRecipes=[
  {id:'preview-cabbage',title:'배추 된장국',dish:'배추 된장국',course:'국',minutes:25,servings:4,equipment:'냄비',
    ingredients:[{name:'배추',amount:6,unit:'장'},{name:'두부',amount:0.5,unit:'모'},{name:'대파',amount:1,unit:'대'},{name:'된장',amount:2,unit:'큰술'},{name:'물',amount:900,unit:'ml'}],
    steps:[{title:'썰기',text:'배추와 두부는 한입 크기로 썰고 대파는 어슷하게 썰어요.'},{title:'끓이기',text:'물에 된장을 풀고 배추가 부드러워지면 두부와 대파를 넣어 한 번 더 끓여요.'}]},
  {id:'preview-tofu',title:'간장두부조림',dish:'간장두부조림',course:'반찬',minutes:20,servings:4,equipment:'팬',
    ingredients:[{name:'두부',amount:1,unit:'모'},{name:'대파',amount:0.5,unit:'대'},{name:'간장',amount:2,unit:'큰술'},{name:'참기름',amount:1,unit:'작은술'},{name:'물',amount:100,unit:'ml'}],
    steps:[{title:'썰기',text:'두부는 도톰하게 썰고 대파는 송송 썰어요.'},{title:'졸이기',text:'팬에 두부를 놓고 간장과 물을 섞어 부어요. 약한 불에 졸인 뒤 대파와 참기름을 더해요.'}]},
  {id:'preview-stew',title:'된장두부찌개',dish:'된장두부찌개',course:'국',minutes:30,servings:4,equipment:'냄비',
    ingredients:[{name:'두부',amount:1,unit:'모'},{name:'감자',amount:1,unit:'개'},{name:'된장',amount:2,unit:'큰술'},{name:'물',amount:500,unit:'ml'}],
    steps:[{title:'썰기',text:'감자와 두부를 깍둑썰기해요.'},{title:'끓이기',text:'물에 된장을 풀고 감자를 넣어 익혀요. 두부를 넣고 한소끔 더 끓여요.'}]}
];

const port=Number(process.env.PORT||(stitch?4197:4185));
const memory = process.argv.includes('--meal-memory') ?
  await (await import('./meal-memory-preview.mjs')).memoryPreview(process.env.MEAL_MEMORY_MODEL_PORT || '4327') : null;
createServer(async(req,res)=>{
  const send=(status,body='',type='text/plain')=>{
    res.writeHead(status,{'content-type':type,'cache-control':'no-store'});
    res.end(body);
  };
  try{
    const url=new URL(req.url,'http://127.0.0.1'),path=url.pathname;
    if(memory && (path==='/meal-memory' || path==='/api/meal-memory'))return await memory(req,path,send);
    if(path==='/api/config')return send(200,'{"sharing":false}','application/json');
    if(!['GET','HEAD'].includes(req.method)||path.startsWith('/api/'))return send(404);
    if(/^\/family\/damchae\/(?:(?:base|custom|straight)\.webp|(?:list|table)-(?:base|custom|straight)\.png)?$/.test(path)){
      const file=path.split('/').pop()||'index.html';
      const root=file.endsWith('.png')?'../../reviews/B-65/2026-12-18-clean/':'../family/damchae/';
      return send(200,await readFile(new URL(root+file,import.meta.url)),mime[extname(file)]);
    }
    if(/^\/family\/portraits\/(?:(?:ink|atelier|studio)\.webp|(?:list|table)-(?:ink|atelier|studio)\.png)?$/.test(path)){
      const file=path.split('/').pop()||'index.html';
      const root=file.endsWith('.png')?'../../reviews/B-65/2026-12-18-portraits/':'../family/portraits/';
      return send(200,await readFile(new URL(root+file,import.meta.url)),mime[extname(file)]);
    }
    if(['/family/','/family/looks.js','/family/looks.css'].includes(path)){
      const file=path==='/family/'?'index.html':path.slice('/family/'.length);
      return send(200,await readFile(new URL('../family/'+file,import.meta.url)),mime[extname(file)]);
    }
    if(path==='/')return send(200,phone,mime['.html']);
    const file=resolve(mobile,'.'+decodeURIComponent(path));
    const type=mime[extname(file)];
    if(!file.startsWith(resolve(mobile)+sep)||!type)return send(404);
    if(path==='/index.html'){
      let html=await readFile(file,'utf8');
      if(['a','b','c','d'].includes(url.searchParams.get('look'))){
        html=html.replace('</head>','<link rel="stylesheet" href="/family/looks.css"><script src="/family/looks.js" defer></script></head>');
      }
      return send(200,html.replace('<head>',`<head><script>(${seedPreview})(${JSON.stringify(examplePhoto)});</script>`),type);
    }
    if(path==='/weekend-recipes.js'){
      const recipes=await readFile(file,'utf8');
      return send(200,`${recipes}\nwindow.TABLE_HOUSE_RECIPES.push(...${JSON.stringify(previewRecipes)});`,type);
    }
    // No offline installation or API calls to a remote app on this preview origin.
    if(path==='/sw.js')return send(200,'// Local review',type);
    send(200,await readFile(file),type);
  }catch{send(404);}
}).listen(port,'127.0.0.1',()=>console.log(`우리집 한끼 · 예시 데이터 http://127.0.0.1:${port}/#home`));
