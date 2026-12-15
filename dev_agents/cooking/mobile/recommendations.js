/* Local, deterministic menu ranking. This does not fetch, invent, or certify recipes. */
(function(root){
  'use strict';
  const F=root?.TableFamily||(typeof require==='function'?require('./family.js'):null);
  const P=root?.TablePantry||(typeof require==='function'?require('./pantry.js'):null);
  const dishKey=r=>String(r.dish||r.title||'').replace(/\s/g,'').replace(/계란/g,'달걀').replace(/쇠고기/g,'소고기').toLowerCase();
  const localDay=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  function hash(text){let h=2166136261;for(const char of text){h^=char.codePointAt(0);h=Math.imul(h,16777619);}return h>>>0;}
  // Keep menu reactions separate from completed meals and cooking drafts.
  const MAX_REACTIONS=500;
  const basics=new Set([...P.STAPLES,'물','생수','마늘','국간장','양조간장','맛간장','굴소스','후춧가루'].map(P.key));
  const tags=r=>[...new Set((r.mainIngredients?.length?r.mainIngredients:r.ingredients.map(i=>i.name))
    .map(P.key).filter(k=>k&&!basics.has(k)))].slice(0,12);
  function normalizeReactions(input){
    if(!Array.isArray(input))return [];
    const byId=new Map();
    for(const event of input){
      if(!event||typeof event.id!=='string'||!event.id||typeof event.key!=='string'||!event.key||
        !['like','unlike','pass'].includes(event.action)||!['fridge','season'].includes(event.deck)||
        typeof event.at!=='string'||!Number.isFinite(Date.parse(event.at))||!Array.isArray(event.ingredients))continue;
      if(!byId.has(event.id))byId.set(event.id,{...event,ingredients:event.ingredients.filter(x=>typeof x==='string').slice(0,12)});
    }
    return [...byId.values()].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)).slice(-MAX_REACTIONS);
  }
  function reaction({id,recipe,action,deck,featured='',now=new Date(),mealDate=now}){
    return {id,at:now.toISOString(),day:localDay(now),mealDay:localDay(mealDate),deck,action,
      recipeId:recipe.id,key:dishKey(recipe),dish:recipe.dish||recipe.title,course:recipe.course||'',
      ingredients:tags(recipe),featured};
  }
  function tasteProfile(events,now=new Date()){
    const day=localDay(now),likes=new Map(),skips=new Map(),passed=new Set();
    for(const event of normalizeReactions(events)){
      if(Date.parse(event.at)>now.getTime())continue;
      if(event.action==='like')likes.set(event.key,event);
      else if(event.action==='unlike')likes.delete(event.key);
      else{
        if(event.day===day)passed.add(event.key);
        if(now-Date.parse(event.at)<=60*86400000){
          if(!skips.has(event.key))skips.set(event.key,new Set());
          skips.get(event.key).add(event.day);
        }
      }
    }
    const favorites=new Map();
    for(const event of likes.values())for(const name of event.ingredients)favorites.set(name,(favorites.get(name)||0)+1);
    function score(recipe){
      const key=dishKey(recipe),repeats=skips.get(key)?.size||0;
      const affinity=tags(recipe).reduce((sum,k)=>sum+(favorites.get(k)||0),0);
      return (likes.has(key)?8:0)+Math.min(6,affinity*3)-Math.min(30,Math.max(0,repeats-1)*12);
    }
    return {likes,passed,score};
  }
  function rank({recipes=[],family=F.empty(),pantry=P.empty(),entries=[],now=new Date(),limit=4,fridge=false,profile}={}){
    const f=F.normalize(family),p=P.normalize(pantry),day=localDay(now),byId=new Map(recipes.map(r=>[r.id,r]));
    const staples=new Set([...P.STAPLES,...p.staples,'물','생수','마늘','국간장','양조간장','맛간장','굴소스','올리고당','액젓','멸치 액젓','후춧가루'].map(P.key));
    const owned=new Set(p.ingredients.map(i=>P.key(i.name)).filter(k=>!staples.has(k)));
    const soon=new Map();
    for(const i of p.ingredients){
      const f=P.freshness(i,now);
      if(Number.isFinite(f?.left)&&f.left>=0&&f.left<=(fridge?3:1))soon.set(P.key(i.name),{name:i.name,left:f.left,estimated:!!f.guess});
    }
    const history=new Map();
    for(const e of [...entries].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))){
      const r=byId.get(e.recipeId)||e.recipeSnapshot||{title:e.title};
      const key=dishKey(r),time=Date.parse(e.date);
      if(key&&Number.isFinite(time)&&time<=now.getTime()&&!history.has(key))history.set(key,e);
    }
    const groups=new Map();let blockedCount=0;
    for(const r of recipes){
      if(r.sample)continue;
      const review=F.assess(r,f);if(review.blocked){blockedCount++;continue;}
      const key=dishKey(r);if(!key||profile?.passed.has(key))continue;
      const core=[...new Set((r.mainIngredients||r.ingredients.map(i=>i.name)).map(P.key).filter(k=>k&&!staples.has(k)))];
      const have=core.filter(k=>owned.has(k)),coverage=core.length?have.length/core.length:0;
      const stock=fridge?fridgeMatch(r,p,owned,staples):null;
      if(fridge&&!stock)continue;
      const rescue=(stock?.keys||have).map(k=>soon.get(k)).filter(Boolean).sort((a,b)=>a.left-b.left);
      const knownTime=Number.isFinite(r.minutes)&&r.minutes>0;
      const timeFit=f.members.length>0&&knownTime&&(f.maxMinutes===120||r.minutes<=f.maxMinutes);
      const toolFit=f.members.length>0&&f.equipment!=='전체'&&r.equipment===f.equipment;
      const previous=history.get(key),age=previous?(now.getTime()-Date.parse(previous.date))/86400000:Infinity;
      const taste=previous?.rating==='good'?15:previous?.rating==='poor'?-20:0;
      const recency=age<3?35:age<7?15:0;
      // Day rotation is deliberately small: it cannot undo an allergen exclusion.
      const preference=45*coverage+Math.min(have.length,3)*2+(timeFit?18:0)+(toolFit?6:0)+taste-recency+(knownTime?2:0)+Math.min(rescue.length,2)*25+hash(`${day}:${key}`)%7;
      const affinity=profile?.score(r)||0;
      const score=fridge?fridgeScore(rescue,stock.missing.length)+affinity+preference/1000:preference+affinity;
      const reasons=rescue.length?[deadlineReason(rescue[0])]:[];
      const item={key,dish:r.dish||r.title,recipe:r,score,have,stock,rescue:rescue.map(i=>i.name),review,reasons,liked:previous?.rating==='good',count:1};
      const existing=groups.get(key);
      if(!existing)groups.set(key,item);
      else if(item.score>existing.score){item.count=existing.count+1;groups.set(key,item);}
      else existing.count++;
    }
    const ranked=[...groups.values()].sort((a,b)=>b.score-a.score||a.key.localeCompare(b.key,'ko'));
    return {items:ranked.slice(0,Math.max(0,limit)),total:ranked.length,blockedCount,day};
  }
  function fridgeScore(urgent,missing){
    return urgent.reduce((score,i)=>score+(Number.isInteger(i.left)&&i.left>=0&&i.left<=3?10*(4-i.left):0),-25*missing);
  }
  function fridgeMatch(recipe,pantry,owned,staples){
    const {have,missing}=P.match(recipe,pantry);
    const keys=have.map(P.key).filter(k=>owned.has(k));
    if(!keys.length||missing.length>2)return null;
    // A matching garnish must not turn a dish missing its main ingredient into a fridge pick.
    const food=[...new Set(recipe.ingredients.map(i=>P.key(i.name)).filter(k=>k&&!staples.has(k)))];
    const declared=(recipe.mainIngredients||[]).map(P.key).filter(k=>k&&!staples.has(k));
    const named=food.filter(k=>dishKey(recipe).includes(k));
    const main=declared.length?declared:named.length?named:food.slice(0,1);
    if(!main.length||main.some(k=>!owned.has(k)))return null;
    return {keys,missing,partial:recipe.ingredientCoverage==='partial'};
  }
  // Use calendar dates, even when a meal was logged late at night or across a DST change.
  const dayNumber=d=>Date.parse(localDay(d))/86400000;
  function mealHistory(entries,recipes,now){
    const byId=new Map(recipes.map(r=>[r.id,r]));
    return entries.filter(e=>Date.parse(e.date)<=now.getTime())
      .sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))
      .map(entry=>{
        const recipe=entry.recipeSnapshot||byId.get(entry.recipeId);
        const date=new Date(entry.date);
        return {entry,recipe,key:dishKey(recipe||entry),date,days:dayNumber(now)-dayNumber(date)};
      });
  }
  function foodGroup(r){
    const ingredients=(r.ingredients||[]).map(i=>P.key(i.name));
    if(ingredients.some(name=>P.foodType(name)===1)||/닭|소고기|쇠고기|돼지고기|삼겹살|불고기|갈비/.test(r.dish||r.title))return '고기 요리';
    if(ingredients.some(name=>P.foodType(name)===2))return '해산물 요리';
    if(ingredients.includes('달걀'))return '달걀 요리';
    if(ingredients.includes('두부'))return '두부 요리';
    if(r.course==='국')return '국물 요리';
    return '';
  }
  // Short labels for the home card, full descriptions for screen readers and detail.
  function deadlineReason({name,left,estimated}){
    const prefix=estimated?'예상 ':'';
    if(left<0)return {kind:'over',label:`${name} ${prefix}기한 지남`,description:`${name} ${prefix}기한이 지났어요`};
    return {
      kind:left===0?'today':'tomorrow',
      label:`${name} ${prefix}D-${left}`,
      description:`${name} ${estimated?'예상 기한은 ':''}${left===0?'오늘':left===1?'내일':left+'일 후'}까지예요`
    };
  }
  function shoppingReason(recipe,pantry){
    const {configured,total,missing}=P.match(recipe,pantry);
    if(!configured||!total)return null;
    if(recipe.ingredientCoverage==='partial'){
      return missing.length?{kind:'partial',label:`${missing[0]} 필요`,description:`${missing[0]} 필요해요`}:null;
    }
    if(!missing.length)return {kind:'ready',label:'장보기 없이',description:'장 안 봐도 돼요'};
    if(missing.length===1)return {kind:'one',label:`${missing[0]}만 구매`,description:`${missing[0]}만 사면 돼요`};
    return {kind:'several',label:`재료 ${missing.length}개 부족`,description:`재료 ${missing.length}개 더 필요해요`};
  }
  function why(item,history,now,pantry){
    const reasons=[];
    if(item.rescue.length){
      const label=item.rescue.slice(0,2).join('·')+' 소진';
      reasons.push({kind:item.reasons[0].kind,label,description:label});
    }else if(item.stock?.keys.length){
      const label=item.stock.keys.slice(0,2).join('·')+' 활용';
      reasons.push({kind:'ready',label,description:label+(item.stock.partial?' · 전체 재료는 원문 확인':'')});
    }
    const shopping=shoppingReason(item.recipe,pantry);
    if(shopping)reasons.push(shopping);
    if(item.liked)reasons.push({kind:'liked',label:'지난번 만족',description:'지난번 맛있었어요'});
    const group=foodGroup(item.recipe),sinceMonday=(now.getDay()+6)%7;
    if(group&&!history.some(h=>h.days<=sinceMonday&&foodGroup(h.recipe||h.entry)===group)){
      reasons.push({kind:'variety',label:`이번 주 첫 ${group}`,description:`이번 주 ${group} 처음`});
    }
    return reasons;
  }
  // Stock must last until the meal. Labels such as '내일까지' are relative to now.
  function mealPantry(pantry,mealDate){
    return {...pantry,ingredients:pantry.ingredients.filter(i=>!(P.freshness(i,mealDate)?.left<0))};
  }
  // Monthly highlights from the school nutrition calendar, p.32 (see docs/seasonal-home.md).
  const seasons=[
    ['연근','우엉','굴','시금치','대구'],['꼬막','홍합','달래','시금치','봄동'],
    ['달래','쑥','미나리','냉이','봄동'],['두릅','전복','미나리','시금치','쑥'],
    ['고등어','미나리','오징어','시금치','도라지'],['감자','단호박','오이','양배추','전복'],
    ['가지','오징어','감자','오이','깻잎'],['깻잎','표고버섯','가지','오이','전복'],
    ['새우','갈치','고구마','양송이','전복'],['고구마','고등어','굴','새우','양송이'],
    ['배추','대구','갈치','감자','굴'],['굴','시금치','대구','배추','가자미']
  ];
  function seasonalPicks(recipes,options,excluded,mealDate,history){
    const month=mealDate.getMonth()+1;
    const owned=new Set(P.names(options.pantry).map(P.key));
    const choices=new Map();
    for(const r of recipes){
      const key=dishKey(r);
      if(r.sample||excluded.has(key)||r.ingredientCoverage==='partial')continue;
      const ingredients=new Set(r.ingredients.map(i=>P.key(i.name)));
      const featured=seasons[month-1].find(n=>!owned.has(n)&&ingredients.has(n)&&key.includes(n));
      if(featured)choices.set(r,featured);
    }
    // Include special dishes, even when they are outside the everyday catalogue.
    const ranked=rank({...options,recipes:[...choices.keys()]}).items;
    const eaten=new Set(history.map(h=>h.key));
    const pool=ranked.map(item=>({
      item,month,ingredient:choices.get(item.recipe),missing:P.match(item.recipe,options.pantry).missing,
      familiar:eaten.has(item.key),affinity:options.profile.score(item.recipe)
    }));
    if(!pool.length)return [];
    // First try one new ingredient. Show the real number to buy even when no exact match exists.
    const first=[...pool].sort((a,b)=>a.missing.length-b.missing.length||b.affinity-a.affinity||b.item.score-a.item.score)[0];
    const others=pool.filter(p=>p.item.key!==first.item.key);
    const priority=p=>seasons[month-1].indexOf(p.ingredient);
    const next=others.sort((a,b)=>
      Number(a.ingredient===first.ingredient)-Number(b.ingredient===first.ingredient)||
      Number(a.familiar)-Number(b.familiar)||b.affinity-a.affinity||
      priority(a)-priority(b)||b.item.score-a.item.score)[0];
    return [first,next].filter(Boolean);
  }
  function homePlan({recipes,eligible=recipes,seasonalRecipes=recipes,family,pantry=P.empty(),entries=[],active,reactions=[],now=new Date(),mealDate=now}){
    const history=mealHistory(entries,recipes,now);
    const usable=mealPantry(pantry,mealDate);
    const options={family,pantry:usable,entries,now,limit:Infinity,profile:tasteProfile(reactions,now)};
    const seen=new Set(active?[dishKey(active.recipeSnapshot||recipes.find(r=>r.id===active.recipeId)||active)]:[]);
    const recent=history.filter(h=>h.days<=2);
    const avoid=new Set(recent.map(h=>h.key));
    const ranked=rank({...options,recipes:eligible,fridge:true}).items;
    const skipped=recent.find(h=>!seen.has(h.key)&&ranked.some(item=>item.key===h.key));
    const omitted=skipped&&{...skipped,item:ranked.find(item=>item.key===skipped.key)};
    const choices=ranked.filter(item=>!seen.has(item.key)&&!avoid.has(item.key));
    const lead=choices.find(i=>i.rescue.length)||choices[0];
    if(lead)seen.add(lead.key);
    // Check every source again. A different recipe for a dish may need no shopping.
    const stockedChoices=rank({...options,fridge:true,recipes:seasonalRecipes.filter(r=>
      !r.sample&&!seen.has(dishKey(r))&&!avoid.has(dishKey(r))&&!P.match(r,usable).missing.length
    )}).items;
    const second=stockedChoices.find(item=>!item.stock.partial)||stockedChoices[0]||choices.find(item=>!seen.has(item.key));
    if(second)seen.add(second.key);
    const picks=[lead,second].filter(Boolean).map(item=>{
      const reasons=why(item,history,now,usable);
      return {item,reasons:reasons.slice(0,2),detailReasons:reasons.slice(2).map(reason=>reason.description)};
    });
    const seasonal=seasonalPicks(seasonalRecipes,options,new Set([...avoid,...seen]),mealDate,history);
    for(const {item} of seasonal)seen.add(item.key);
    // Check every variant before grouping. A different source for the same dish may need shopping.
    const stocked=new Set(usable.ingredients.map(i=>P.key(i.name)));
    const readyRecipes=stocked.size?recipes.filter(r=>{
      const key=dishKey(r);
      if(r.sample||r.ingredientCoverage==='partial'||seen.has(key)||avoid.has(key))return false;
      if(!r.ingredients.some(i=>stocked.has(P.key(i.name))))return false;
      return !P.match(r,usable).missing.length;
    }):[];
    const ready=rank({...options,recipes:readyRecipes}).items;
    ready.slice(0,2).forEach(item=>seen.add(item.key));
    if(omitted)seen.add(omitted.key);
    const records=[];
    for(const h of history){
      if(seen.has(h.key))continue;
      seen.add(h.key);
      records.push(h);
      if(records.length===3)break;
    }
    return {picks,seasonal,omitted,ready,records};
  }
  const api={rank,fridgeScore,reaction,normalizeReactions,tasteProfile,dishKey,localDay,homePlan,mealPantry};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TableRecommendations=api;
})(typeof window==='undefined'?null:window);
