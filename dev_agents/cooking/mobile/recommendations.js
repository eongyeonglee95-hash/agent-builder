/* Local, deterministic menu ranking. This does not fetch, invent, or certify recipes. */
(function(root){
  'use strict';
  const F=root?.TableFamily||(typeof require==='function'?require('./family.js'):null);
  const P=root?.TablePantry||(typeof require==='function'?require('./pantry.js'):null);
  const dishKey=r=>String(r.dish||r.title||'').replace(/\s/g,'').replace(/계란/g,'달걀').replace(/쇠고기/g,'소고기').toLowerCase();
  const localDay=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  function hash(text){let h=2166136261;for(const char of text){h^=char.codePointAt(0);h=Math.imul(h,16777619);}return h>>>0;}
  const MAX_MISSING=2;
  const seasonings=new Set([...P.STAPLES,'물','생수','국간장','양조간장','맛간장','굴소스','올리고당','액젓','멸치 액젓','후춧가루'].map(P.key));
  function scoreMenu({deadlines=[],missing=0,liked=false}){
    return deadlines.reduce((sum,{left,estimated})=>{
      if(!Number.isFinite(left))return sum;
      if(left<0)return sum+(estimated?50:0);
      return sum+Math.max(0,40-left*10);
    },(liked?10:0)-25*missing);
  }
  function mainKeys(recipe,keys){
    const specified=recipe.mainIngredients?.map(P.key).filter(k=>keys.includes(k)&&!seasonings.has(k));
    if(specified?.length)return specified;
    const foods=keys.filter(k=>!seasonings.has(k)),dish=dishKey(recipe);
    const named=foods.filter(k=>dish.includes(k));
    return named.length?named:foods.slice(0,1);
  }
  // A viable version wins within a dish. Preferences and day rotation only break ties.
  const compare=(a,b)=>Number(a.buy)-Number(b.buy)||b.score-a.score||b.tie-a.tie||a.key.localeCompare(b.key,'ko');
  function rank({recipes=[],family=F.empty(),pantry=P.empty(),entries=[],now=new Date(),mealDate=now,limit=4}={}){
    const f=F.normalize(family),p=P.normalize(pantry),day=localDay(now),byId=new Map(recipes.map(r=>[r.id,r]));
    const usable=mealPantry(p,mealDate),owned=new Set(P.names(usable).map(P.key));
    const soon=new Map();
    for(const i of p.ingredients){
      const date=P.freshness(i,now);
      if(!Number.isFinite(date?.left)||date.left>3)continue;
      // Only an estimate already overdue today can prompt a check. Never promote
      // a pack past its date or stock that will run out before tomorrow's meal.
      if(!owned.has(P.key(i.name))&&!(date.guess&&date.left<0))continue;
      soon.set(P.key(i.name),{name:i.name,left:date.left,estimated:!!date.guess});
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
      const key=dishKey(r);if(!key)continue;
      const keys=[...new Set(r.ingredients.map(i=>P.key(i.name)).filter(k=>k&&k!=='물'&&k!=='생수'))];
      const have=keys.filter(k=>owned.has(k));
      const deadlines=keys.map(k=>soon.get(k)).filter(Boolean).sort((a,b)=>a.left-b.left);
      const check=deadlines.filter(i=>i.left<0).map(i=>i.name);
      const missing=keys.filter(k=>!owned.has(k)&&!soon.has(k));
      const missingMain=mainKeys(r,keys).filter(k=>missing.includes(k));
      const buy=missing.length>MAX_MISSING||missingMain.length>0;
      const knownTime=Number.isFinite(r.minutes)&&r.minutes>0;
      const timeFit=f.members.length>0&&knownTime&&(f.maxMinutes===120||r.minutes<=f.maxMinutes);
      const toolFit=f.members.length>0&&f.equipment!=='전체'&&r.equipment===f.equipment;
      const previous=history.get(key),age=previous?(now.getTime()-Date.parse(previous.date))/86400000:Infinity;
      const liked=previous?.rating==='good';
      const score=scoreMenu({deadlines,missing:missing.length,liked});
      const tie=(timeFit?18:0)+(toolFit?6:0)+(knownTime?2:0)+(previous?.rating==='poor'?-20:0)
        -(age<3?35:age<7?15:0)+have.length+hash(day+':'+key)%7;
      const rescue=deadlines.filter(i=>i.left>=0).map(i=>i.name);
      const reasons=[];
      if(check.length)reasons.push({kind:'over',label:check.join('·')+' 기한 확인',description:check.join('·')+' 예상 기한이 지났어요'});
      if(rescue.length){
        const label=rescue.join('·')+' 소진';
        reasons.push({kind:deadlines.some(i=>i.left===0)?'today':'tomorrow',label,description:label});
      }
      const item={key,dish:r.dish||r.title,recipe:r,score,tie,have,rescue,check,missing,missingMain,buy,review,reasons,liked,count:1};
      const existing=groups.get(key);
      if(!existing)groups.set(key,item);
      else if(compare(item,existing)<0){item.count=existing.count+1;groups.set(key,item);}
      else existing.count++;
    }
    const ranked=[...groups.values()].sort(compare);
    return {items:ranked.slice(0,Math.max(0,limit)),total:ranked.length,blockedCount,day};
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
  function shoppingReason(item){
    const {recipe,missing,check}=item;
    if(check.length&&!missing.length)return null;
    if(recipe.ingredientCoverage==='partial'){
      return missing.length?{kind:'partial',label:`${missing[0]} 필요`,description:`${missing[0]} 필요해요`}:null;
    }
    if(!missing.length)return {kind:'ready',label:'장보기 없이',description:'장 안 봐도 돼요'};
    if(missing.length===1)return {kind:'one',label:`${missing[0]} 필요`,description:`${missing[0]} 필요해요`};
    return {kind:'several',label:`재료 ${missing.length}개 부족`,description:`재료 ${missing.length}개 더 필요해요`};
  }
  function why(item,history,now){
    const reasons=[...item.reasons]; // Urgent ingredient first, then shopping, taste and variety.
    const shopping=shoppingReason(item);
    if(shopping)reasons.splice(1,0,shopping);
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
  function homePlan({recipes,eligible,family,pantry,entries,active,now=new Date(),mealDate=now}){
    const history=mealHistory(entries,recipes,now);
    const usable=mealPantry(pantry,mealDate);
    const options={family,pantry,entries,now,mealDate,limit:Infinity};
    const ranked=rank({...options,recipes:eligible}).items;
    const seen=new Set(active?[dishKey(active.recipeSnapshot||recipes.find(r=>r.id===active.recipeId)||active)]:[]);
    const recent=history.filter(h=>h.days<=2);
    const skipped=recent.find(h=>!seen.has(h.key)&&ranked.some(item=>item.key===h.key));
    const omitted=skipped&&{...skipped,item:ranked.find(item=>item.key===skipped.key)};
    const avoid=new Set(recent.map(h=>h.key));
    const candidates=ranked.filter(item=>!seen.has(item.key)&&!avoid.has(item.key));
    const choices=candidates.filter(item=>!item.buy);
    const lead=choices[0];
    const alternatives=[];
    if(lead){
      seen.add(lead.key);
      const take=(item,label)=>{
        if(item&&!seen.has(item.key)&&alternatives.length<2){
          alternatives.push({item,label});
          seen.add(item.key);
        }
      };
      for(const item of choices.slice(1,3)){
        take(item,item.liked?'지난번에 맛있었던 것':item.recipe.course==='국'?'국물이 당기면':item.recipe.course==='반찬'?'반찬으로는':'다른 메뉴로');
      }
    }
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
    const shopping=candidates.filter(item=>item.buy&&!seen.has(item.key)&&!ready.some(r=>r.key===item.key));
    shopping.slice(0,3).forEach(item=>seen.add(item.key));
    if(omitted)seen.add(omitted.key);
    const records=[];
    for(const h of history){
      if(seen.has(h.key))continue;
      seen.add(h.key);
      records.push(h);
      if(records.length===3)break;
    }
    const reasons=lead?why(lead,history,now):[];
    // A date check, an urgent ingredient and a shopping need must all stay visible.
    const shown=lead?.check.length&&lead.rescue.length&&lead.missing.length?3:2;
    return {lead,shopping,reasons:reasons.slice(0,shown),detailReasons:reasons.slice(shown).map(reason=>reason.description),alternatives,omitted,ready,records};
  }
  const api={scoreMenu,rank,dishKey,localDay,homePlan,mealPantry};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TableRecommendations=api;
})(typeof window==='undefined'?null:window);
