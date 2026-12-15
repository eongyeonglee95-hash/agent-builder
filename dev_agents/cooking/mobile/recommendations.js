/* Local, deterministic menu ranking. This does not fetch, invent, or certify recipes. */
(function(root){
  'use strict';
  const F=root?.TableFamily||(typeof require==='function'?require('./family.js'):null);
  const P=root?.TablePantry||(typeof require==='function'?require('./pantry.js'):null);
  const dishKey=r=>String(r.dish||r.title||'').replace(/\s/g,'').replace(/계란/g,'달걀').replace(/쇠고기/g,'소고기').toLowerCase();
  const localDay=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  function hash(text){let h=2166136261;for(const char of text){h^=char.codePointAt(0);h=Math.imul(h,16777619);}return h>>>0;}
  function rank({recipes=[],family=F.empty(),pantry=P.empty(),entries=[],now=new Date(),limit=4}={}){
    const f=F.normalize(family),p=P.normalize(pantry),day=localDay(now),byId=new Map(recipes.map(r=>[r.id,r]));
    const staples=new Set([...P.STAPLES,...p.staples,'물','생수','마늘','국간장','양조간장','맛간장','굴소스','올리고당','액젓','멸치 액젓','후춧가루'].map(P.key));
    const owned=new Set(p.ingredients.map(i=>P.key(i.name)).filter(k=>!staples.has(k)));
    const soon=new Map();
    for(const i of p.ingredients){
      const f=P.freshness(i,now);
      if(f?.state==='soon'||f?.state==='over')soon.set(P.key(i.name),{name:i.name,left:f.left,estimated:!!f.guess});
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
      const core=[...new Set((r.mainIngredients||r.ingredients.map(i=>i.name)).map(P.key).filter(k=>k&&!staples.has(k)))];
      const have=core.filter(k=>owned.has(k)),coverage=core.length?have.length/core.length:0;
      const rescue=have.map(k=>soon.get(k)).filter(Boolean).sort((a,b)=>a.left-b.left);
      const knownTime=Number.isFinite(r.minutes)&&r.minutes>0;
      const timeFit=f.members.length>0&&knownTime&&(f.maxMinutes===120||r.minutes<=f.maxMinutes);
      const toolFit=f.members.length>0&&f.equipment!=='전체'&&r.equipment===f.equipment;
      const previous=history.get(key),age=previous?(now.getTime()-Date.parse(previous.date))/86400000:Infinity;
      const taste=previous?.rating==='good'?15:previous?.rating==='poor'?-20:0;
      const recency=age<3?35:age<7?15:0;
      // Day rotation is deliberately small: it cannot undo an allergen exclusion.
      const score=45*coverage+Math.min(have.length,3)*2+(timeFit?18:0)+(toolFit?6:0)+taste-recency+(knownTime?2:0)+Math.min(rescue.length,2)*25+hash(`${day}:${key}`)%7;
      const reasons=rescue.length?[deadlineReason(rescue[0])]:[];
      const item={key,dish:r.dish||r.title,recipe:r,score,have,rescue:rescue.map(i=>i.name),review,reasons,liked:previous?.rating==='good',count:1};
      const existing=groups.get(key);
      if(!existing)groups.set(key,item);
      else if(item.score>existing.score){item.count=existing.count+1;groups.set(key,item);}
      else existing.count++;
    }
    const ranked=[...groups.values()].sort((a,b)=>b.score-a.score||a.key.localeCompare(b.key,'ko'));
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
  function deadlineReason({name,left,estimated}){
    const prefix=estimated?'예상 ':'';
    if(left<0)return {kind:'over',label:`${name} ${prefix}기한 지남`,description:`${name} ${prefix}기한이 지났어요`};
    return {
      kind:left===0?'today':'tomorrow',
      label:`${name} ${prefix}D-${left}`,
      description:`${name} ${estimated?'예상 기한은 ':''}${left===0?'오늘':'내일'}까지예요`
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
    const reasons=[...item.reasons]; // Urgent ingredient first, then shopping, taste and variety.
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
  function homePlan({recipes,eligible,family,pantry,entries,active,now=new Date(),mealDate=now,suggestion,featuredKey}){
    const history=mealHistory(entries,recipes,now);
    const usable=mealPantry(pantry,mealDate);
    const options={family,pantry:usable,entries,now,limit:Infinity};
    const ranked=rank({...options,recipes:eligible}).items;
    const seen=new Set(active?[dishKey(active.recipeSnapshot||recipes.find(r=>r.id===active.recipeId)||active)]:[]);
    const recent=history.filter(h=>h.days<=2);
    const skipped=recent.find(h=>!seen.has(h.key)&&ranked.some(item=>item.key===h.key));
    const omitted=skipped&&{...skipped,item:ranked.find(item=>item.key===skipped.key)};
    const avoid=new Set(recent.map(h=>h.key));
    const choices=ranked.filter(item=>!seen.has(item.key)&&!avoid.has(item.key));
    const lead=choices.find(item=>item.rescue.length)||choices.find(item=>item.have.length>=2)||choices[0];
    const alternatives=[];
    if(lead){
      seen.add(lead.key);
      const take=(item,label)=>{
        if(item&&!seen.has(item.key)&&alternatives.length<2){
          alternatives.push({item,label});
          seen.add(item.key);
        }
      };
      const soup=item=>item.recipe.course==='국'||/(국|찌개|탕|전골)$/.test(item.dish);
      if(!soup(lead)){
        const soups=choices.filter(soup);
        const urgent=P.shelfRows(usable.ingredients,now).filter(({f})=>Number.isFinite(f?.left)&&f.left<=3)
          .sort((a,b)=>a.f.left-b.f.left);
        const stockedSoup=soups.filter(i=>!P.match(i.recipe,usable).missing.length);
        const firstDue=urgent.find(({i})=>stockedSoup.some(item=>item.have.includes(P.key(i.name))));
        take((firstDue&&stockedSoup.find(item=>item.have.includes(P.key(firstDue.i.name))))||stockedSoup[0]||soups[0],'국물이 당기면');
      }
      const timed=choices.filter(i=>i!==lead&&Number.isFinite(i.recipe.minutes)&&i.recipe.minutes>0);
      take(timed.sort((a,b)=>a.recipe.minutes-b.recipe.minutes)[0],'가장 빨리');
      take(choices.find(i=>!seen.has(i.key)&&i.liked),'지난번에 맛있었던 것');
      for(const item of choices){
        if(alternatives.length===2)break;
        take(item,item.recipe.course==='반찬'?'반찬으로는':item.recipe.course==='한끼'?'한 그릇으로':'다른 메뉴로');
      }
    }
    // A relevant family tip may add one option. Turning the page never changes the shortlist.
    const familiar=suggestion&&choices.find(item=>item.have.length&&suggestion(item.recipe));
    const picks=[...new Set([lead,familiar,...alternatives.map(a=>a.item)].filter(Boolean))];
    const featured=picks.find(item=>item.key===featuredKey)||lead;
    const otherPicks=picks.filter(item=>item!==featured).map(item=>({
      item,label:alternatives.find(a=>a.item===item)?.label||'오늘의 추천'
    }));
    if(familiar)seen.add(familiar.key);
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
    const reasons=featured?why(featured,history,now,usable):[];
    return {lead:featured,picks,reasons:reasons.slice(0,2),detailReasons:reasons.slice(2).map(reason=>reason.description),alternatives:otherPicks,omitted,ready,records};
  }
  const api={rank,dishKey,localDay,homePlan,mealPantry};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TableRecommendations=api;
})(typeof window==='undefined'?null:window);
