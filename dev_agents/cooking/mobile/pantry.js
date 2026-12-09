/* Saved ingredient names, not quantity availability or food-safety decisions. */
(function(root){
  const STAPLES=['소금','설탕','간장','참기름','식용유','후추','고춧가루','된장','고추장','식초','다진 마늘','참깨','들기름','맛술'];
  const QUICK=['쌀','콩나물','달걀','두부','대파','양파','감자','당근','소고기','닭다리살','무','버섯'];
  const empty=()=>({staples:[],ingredients:[],updatedAt:null});
  const clean=value=>typeof value==='string'?value.trim().replace(/\s+/g,' ').slice(0,60):'';
  function key(value){
    const name=clean(value).replace(/\s*\d.*$/,'').replace(/\s*\([^)]*\)\s*/g,'').replace(/\s/g,'').toLowerCase();
    return ({계란:'달걀',쇠고기:'소고기',백미:'쌀',통깨:'참깨',깨:'참깨'})[name]||name;
  }
  function normalize(input){
    const p=empty(),seen=new Set();
    if(!input||typeof input!=='object')return p;
    for(const name of Array.isArray(input.staples)?input.staples:[]){const n=clean(name),k=key(n);if(k&&!seen.has(k)){p.staples.push(n);seen.add(k);}if(p.staples.length>=40)break;}
    for(const item of Array.isArray(input.ingredients)?input.ingredients:[]){if(!item||typeof item!=='object')continue;const name=clean(item.name),k=key(name);if(k&&!seen.has(k)){p.ingredients.push({name,quantity:clean(item.quantity)});seen.add(k);}if(p.ingredients.length>=100)break;}
    p.updatedAt=typeof input.updatedAt==='string'&&!Number.isNaN(Date.parse(input.updatedAt))?input.updatedAt:null;
    return p;
  }
  function names(input){const p=normalize(input);return [...p.staples,...p.ingredients.map(i=>i.name)];}
  function match(recipe,input){
    const owned=new Set(names(input).map(key)),seen=new Set(),have=[],missing=[];
    for(const i of recipe.ingredients||[]){const name=clean(i?.name),k=key(name);if(!k||['물','생수'].includes(k)||seen.has(k))continue;seen.add(k);(owned.has(k)?have:missing).push(name);}
    return {have,missing,total:have.length+missing.length,configured:owned.size>0};
  }
  function merge(current,incoming){
    const a=normalize(current),b=normalize(incoming);
    const existing=new Set(names(a).map(key));
    return normalize({staples:[...a.staples,...b.staples.filter(n=>!existing.has(key(n)))],ingredients:[...a.ingredients,...b.ingredients.filter(i=>!existing.has(key(i.name)))],updatedAt:a.updatedAt||b.updatedAt});
  }
  function addMany(input,text){
    const p=normalize(input),seen=new Set(names(p).map(key));let added=0,skipped=0;
    for(const raw of String(text||'').split(/[,\n]+/)){
      const name=clean(raw),k=key(name);if(!k)continue;
      if(seen.has(k)||p.ingredients.length>=100){skipped++;continue;}
      p.ingredients.push({name,quantity:''});seen.add(k);added++;
    }
    return {pantry:p,added,skipped};
  }
  function usingIngredients(recipes,input){
    const p=normalize(input);if(!p.ingredients.length)return [];
    return recipes.filter(r=>match(r,{ingredients:p.ingredients}).have.length>0);
  }
  const api={STAPLES,QUICK,empty,key,normalize,names,match,merge,addMany,usingIngredients};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TablePantry=api;
})(typeof window==='undefined'?null:window);
