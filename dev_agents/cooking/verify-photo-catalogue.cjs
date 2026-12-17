// Review bundled recipes only. No login, personal records or image generation.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=process.argv[2],online=process.argv.includes('--online');
const assetDir=path.resolve(__dirname,'mobile');
const base='http://localhost/';
async function review(){
  const browser=await chromium.launch();
  try {
    const p=await browser.newPage({viewport:{width:1440,height:960},serviceWorkers:'block'});
    await p.route('**/*',route=>{
      const url=route.request().url();
      if(url===base)return route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ko"><body></body></html>'});
      if(url.startsWith(base+'assets/')){
        const file=path.resolve(assetDir,new URL(url).pathname.slice(1));
        if(file.startsWith(assetDir+'/assets/')&&fs.existsSync(file))return route.fulfill({path:file});
      }
      if(online&&url.startsWith('https://www.foodsafetykorea.go.kr/')&&route.request().resourceType()==='image')return route.continue();
      return route.abort();
    });
    await p.goto(base);
    for(const name of ['food-photos','data','catalogue','weekend-recipes','public-recipes','family','pantry','recommendations','meal-book'])
      await p.addScriptTag({path:path.join(assetDir,name+'.js')});
    await p.addStyleTag({path:path.join(assetDir,'porcelain.css')});
    await p.addStyleTag({content:`
      body{margin:0;color:white;background:#111;display:grid;grid-template-columns:repeat(6,240px)}
      article{padding:2px;overflow:hidden} .lead-photo{display:block;position:relative;--photo-height:321px;overflow:hidden} .lead-photo::after{height:494px}
      section{font:14px/20px sans-serif;padding:6px;height:40px}`});
    const recipes=await p.evaluate(()=>{
      const data=[...TABLE_CATALOGUE,...TABLE_HOUSE_RECIPES,...TABLE_PUBLIC_RECIPES.map(r=>({...r,public:true})),...TABLE_RECIPES];
      return data.map(r=>{
        const name=r.dish||r.title;
        const source=FoodPhotos.homeSource(TableRecommendations.dishKey(r),name,FoodPhotos.thumbnail(r,r.photo),r.id)||'';
        return {id:r.id,name,eligible:!r.public||!!r.everyday,source};
      });
    });
    assert.equal(new Set(recipes.map(r=>r.id)).size,recipes.length);
    for(const r of recipes){
      assert(!r.source||r.source.startsWith('https://www.foodsafetykorea.go.kr/')||/^assets\/[\w./-]+$/.test(r.source));
      if(r.source.startsWith('assets/'))assert(fs.existsSync(path.resolve(assetDir,r.source)),r.id);
      r.status=!r.source?'missing':'listed';
    }
    const selected=recipes.filter(r=>r.eligible&&r.source);
    const dir=out&&!out.startsWith('-')?out:null;
    if(dir)fs.mkdirSync(dir,{recursive:true});
    const sources=[...new Map(selected.map(r=>[r.source,r])).values()];
    const queue=sources.filter(r=>online||r.source.startsWith('assets/'));
    for(let i=0;i<queue.length;i+=18){
      const batch=queue.slice(i,i+18);
      const results=await p.evaluate(async rows=>{
        document.body.replaceChildren();
        const output=[];
        for(const row of rows){
          const box=document.createElement('article'),stage=document.createElement('span'),frame=document.createElement('span'),img=new Image(),label=document.createElement('section');
          stage.className='lead-photo';frame.className='photo-frame';frame.append(img);stage.append(frame);
          box.append(stage,label);document.body.append(box);
          label.textContent=row.id+' · '+row.name;
          img.referrerPolicy='no-referrer';img.src=row.source;
          try {await img.decode()}catch{output.push({status:'unavailable'});continue}
          FoodPhotos.framePhoto(img);
          const width=img.naturalWidth,height=img.naturalHeight;
          output.push({status:'decoded',width,height});
          label.append(document.createElement('br'),width+' × '+height);
          const portrait=FoodPhotos.homeFiles.includes(row.source);
          const legacyBowl=row.id==='fsk-651'&&row.source.startsWith('https://');
          if(portrait||legacyBowl){
            // The old two-bowl recipe photo uses its foreground bowl. New portraits fit edge to edge.
            const [left,top,right,bottom]=portrait?[0,.1,1,.8]:[.15,.45,.75,.86];
            for(const [w,h] of [[480,480],[320,416],[390,549],[430,606]]){
              frame.style.width=w+'px';frame.style.height=h+'px';
              const area=frame.getBoundingClientRect(),photo=img.getBoundingClientRect();
              if(photo.left+photo.width*left<area.left || photo.left+photo.width*right>area.right ||
                photo.top+photo.height*top<area.top || photo.top+photo.height*bottom>area.top+.805*h)
                throw Error(row.id+' 그릇이 사진 밖으로 나가거나 제목에 가려짐 '+w);
            }
            frame.style.removeProperty('width');frame.style.removeProperty('height');
          }
        }
        return output;
      },batch);
      batch.forEach((item,n)=>selected.filter(r=>r.source===item.source).forEach(r=>Object.assign(r,results[n])));
      if(dir)await p.screenshot({path:path.join(dir,'sheet-'+(1+i/18)+'.png'),fullPage:true});
    }
    if(dir)fs.writeFileSync(path.join(dir,'catalogue.json'),JSON.stringify(recipes,null,2));
    const eligible=recipes.filter(r=>r.eligible);
    const lowResolution=sources.filter(r=>Math.min(r.width,r.height)<480).length;
    console.log(JSON.stringify({catalogue:recipes.length,eligible:eligible.length,distinct:sources.length,lowResolution,
      decoded:selected.filter(r=>r.status==='decoded').length,unavailable:selected.filter(r=>r.status==='unavailable').map(r=>r.id),
      missing:eligible.filter(r=>!r.source).map(r=>r.name),unverified:selected.filter(r=>r.status==='listed').length}));
    if(selected.some(r=>r.status==='unavailable'))process.exitCode=1;
  }finally{await browser.close()}
}
review().catch(e=>{console.error(e.message.slice(0,300));process.exitCode=1});
