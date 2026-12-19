// Only catalogue artwork and the generated thumbnail cache belong here.
// This module deliberately has no connection to the household's recipe / meal store.
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {join} from 'node:path';

const hash=value=>createHash('sha256').update(value).digest('hex');
const ingredientNames={
  apple:'사과',beef:'소고기',cabbage:'배추',carrot:'당근',chicken:'닭다리살',cucumber:'오이',eggs:'달걀',
  garlic:'마늘',milk:'우유',mushroom:'버섯',onion:'양파',potato:'감자',radish:'무',rice:'쌀',
  scallions:'대파','soy-sauce':'간장',sprouts:'콩나물',tofu:'두부',tomato:'토마토'
};
const extraNames={'soy-chicken':'간장 닭조림','sprout-rice':'콩나물밥','egg-rice':'달걀볶음밥',
  'kimchi-cabbage':'김치양배추볶음','soy-tofu':'간장두부조림','seaweed-soup':'소고기미역국',
  'doenjang-soup':'된장국','grilled-mackerel':'고등어구이','chicken-rice':'닭고기볶음밥'};

function catalogue(site) {
  // Execute the same bundled data and selectors as the mobile page, in an isolated window.
  const context=createContext({window:{}});
  for(const name of ['data','catalogue','weekend-recipes','public-recipes','family','pantry','recommendations','meal-book','food-photos']){
    runInContext(readFileSync(join(site,name+'.js'),'utf8'),context,{filename:name+'.js'});
  }
  const w=context.window,F=w.FoodPhotos,groups=new Map(),labels=new Map();
  const recipes=[...w.TABLE_CATALOGUE,...w.TABLE_HOUSE_RECIPES,
    ...w.TABLE_PUBLIC_RECIPES.map(r=>({...r,public:true})),...w.TABLE_RECIPES];
  function add(src,name,area,r){
    if(!src)return;
    const external=src.startsWith('https://www.foodsafetykorea.go.kr/');
    if(!external&&!/^assets\/(?:[\w-]+\/)*[\w-]+\.(?:jpg|webp|png)$/.test(src))throw Error('Invalid catalogue path');
    if(!groups.has(src)){
      // A replacement at the same local path gets its own review.
      const id=hash(external?src:src+'#'+hash(readFileSync(join(site,src))));
      groups.set(src,{id,src,name,source:external?'외부':'내장',areas:[],recipes:[]});
    }
    const row=groups.get(src);
    if(area&&!row.areas.includes(area))row.areas.push(area);
    if(r&&!row.recipes.some(x=>x.id===r.id))row.recipes.push({
      id:r.id,title:r.title,minutes:r.minutes>0?(r.timeLabel||r.minutes+'분'+(r.external?' 이내':'')):'',
      portions:r.public||r.external?'':(r.servings||2)+'인분'
    });
  }
  for(const r of recipes){
    const name=r.dish||r.title,thumb=F.thumbnail(r,r.photo);
    if(!r.sample&&(!r.public||r.everyday)){
      const cover=F.homeSource(w.TableRecommendations.dishKey(r),name,thumb,r.id);
      add(cover||F.homeCandidate(name,thumb),name,cover?'오늘 한끼':'홈 후보',r);
    }
    add(thumb,name,'레시피',r);
    if(r.public||!thumb)add(F.preset('dish',name),name,'레시피',r);
    add(r.photo,name,null,r);
    labels.set(hash('dish/'+F.key(name)),{name,kind:'dish'});
    for(const i of r.ingredients||[])if(i.name)labels.set(hash('ingredient/'+F.key(i.name)),{name:i.name,kind:'ingredient'});
  }
  for(const [file,name] of Object.entries(ingredientNames))add('assets/market/'+file+'.jpg',name,'식재료');
  // Include archived food files even if they aren't currently chosen by the app.
  for(const dir of ['','home/','home/recipes/','market/','tableware/']){
    if(dir==='home/recipes/'&&!existsSync(join(site,'assets',dir)))continue;
    for(const file of readdirSync(join(site,'assets',dir))){
      if(!/\.(?:jpg|png|webp)$/.test(file))continue;
      if(!dir&&/^(icon-|spices-|family\.|moon-|peony\.)/.test(file))continue;
      if(['basket.jpg','table.jpg','surfaces.jpg','collection.jpg','soup-pot.jpg','side-plate.jpg','rice-bowl.jpg'].includes(file))continue;
      const stem=file.split('.')[0];
      add('assets/'+dir+file,extraNames[stem]||stem);
    }
  }
  for(const row of groups.values())if(!row.areas.length)row.areas.push('보관');
  return {rows:[...groups.values()],labels,recipes:new Map(recipes.map(r=>[r.id,r]))};
}

export class PhotoReview {
  constructor(site,thumbnails){
    this.cache=thumbnails;
    this.site=site;
    this.listeners=new Set();
  }
  get db(){
    if(!this.database){
      this.database=this.cache.db;
      this.database.exec(`CREATE TABLE IF NOT EXISTS photo_review (
          revision INTEGER PRIMARY KEY, id TEXT NOT NULL, status TEXT NOT NULL, reason TEXT NOT NULL,
          note TEXT NOT NULL, updated TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS review_by_photo ON photo_review(id,revision);
        CREATE VIEW IF NOT EXISTS current_photo_review AS
          SELECT * FROM photo_review WHERE revision IN (SELECT max(revision) FROM photo_review GROUP BY id);`);
    }
    return this.database;
  }
  items(){
    this.base??=catalogue(this.site);
    const generated=this.db.prepare('SELECT p.id,l.name,l.kind FROM photos p LEFT JOIN photo_labels l ON p.id=l.id ORDER BY p.rowid DESC').all();
    return [...this.base.rows,...generated.map(row=>{
      const {id}=row, label=row.name?row:this.base.labels.get(id);
      return {id:hash('generated/'+id),src:'api/thumbnails/'+id+'.webp',name:label?.name||'이전 생성 사진 '+id.slice(0,6),
        source:'서버 생성',areas:[label?.kind==='ingredient'?'식재료':label?'레시피':'이전 생성'],recipes:[]};
    })];
  }
  list(){
    const latest=new Map(this.db.prepare('SELECT * FROM current_photo_review').all().map(r=>[r.id,r]));
    return this.items().map(row=>({status:'pending',revision:0,...row,...latest.get(row.id)}));
  }
  excluded(){
    if(!this.blocked){
      const ids=new Set(this.db.prepare("SELECT id FROM current_photo_review WHERE status='excluded'").all().map(r=>r.id));
      this.blocked=new Set(ids.size?this.items().filter(item=>ids.has(item.id)).map(item=>item.src):[]);
    }
    return this.blocked;
  }
  change(input){
    this.db.exec('BEGIN IMMEDIATE');
    try{
      this.record(input);
      this.db.exec('COMMIT');
    }catch(e){this.db.exec('ROLLBACK');throw e;}
    this.notify();
  }
  record(input){
    const {photos,status,reason='',note=''}=input||{};
    if(!['liked','excluded','pending'].includes(status)||!Array.isArray(photos)||photos.length<1||photos.length>100||
      typeof note!=='string'||note.length>300||
      (status==='excluded'?!['품질 저하','그릇·음식 잘림','메뉴 불일치','식기·배경','빛·질감','기타'].includes(reason):!!reason||!!note)||
      typeof reason!=='string'||(reason==='기타'&&!note.trim()))throw Error('invalid_request');
    const ids=new Set();
    const current=new Map(this.list().map(item=>[item.id,item]));
    const write=this.db.prepare('INSERT INTO photo_review(id,status,reason,note,updated) VALUES (?,?,?,?,?)');
    for(const target of photos){
      const old=current.get(target?.id);
      if(!old||ids.has(old.id))throw Error('invalid_request');
      if(target.revision!==old.revision)throw Error('review_conflict');
      if(old.status==='excluded'&&status!=='pending')throw Error('invalid_request');
      ids.add(old.id);
      write.run(old.id,status,reason,note.trim(),new Date().toISOString());
    }
  }
  notify(){
    this.blocked=null;
    for(const send of this.listeners)send();
  }
  stream(response,policy){
    response.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-store, no-transform','x-accel-buffering':'no'});
    const send=()=>response.write('data: '+JSON.stringify(policy())+'\n\n');
    const timer=setInterval(()=>response.write(': alive\n\n'),25000);
    this.listeners.add(send);
    response.on('close',()=>{clearInterval(timer);this.listeners.delete(send);});
    send();
  }
}
