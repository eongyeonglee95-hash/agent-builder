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
    const soon=new Map(p.ingredients.filter(i=>['soon','over'].includes(P.freshness(i,now)?.state)).map(i=>[P.key(i.name),i.name]));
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
      const have=core.filter(k=>owned.has(k)),coverage=core.length?have.length/core.length:0,rescue=have.filter(k=>soon.has(k));
      const knownTime=Number.isFinite(r.minutes)&&r.minutes>0;
      const timeFit=f.members.length>0&&knownTime&&(f.maxMinutes===120||r.minutes<=f.maxMinutes);
      const toolFit=f.members.length>0&&f.equipment!=='전체'&&r.equipment===f.equipment;
      const previous=history.get(key),age=previous?(now.getTime()-Date.parse(previous.date))/86400000:Infinity;
      const taste=previous?.rating==='good'?15:previous?.rating==='poor'?-20:0;
      const recency=age<3?35:age<7?15:0;
      // Day rotation is deliberately small: it cannot undo an allergen exclusion.
      const score=45*coverage+Math.min(have.length,3)*2+(timeFit?18:0)+(toolFit?6:0)+taste-recency+(knownTime?2:0)+Math.min(rescue.length,2)*25+hash(`${day}:${key}`)%7;
      const reasons=[];
      if(rescue.length){const fr=P.freshness(p.ingredients.find(i=>P.key(i.name)===rescue[0]),now),n=soon.get(rescue[0]);reasons.push(fr?.state==='over'?`${n} 날짜 지났어요, 상태 보고 써요`:fr?.left===0?`${n} 오늘까지예요`:`${n} 내일까지예요`);}
      if(have.length)reasons.push(`주요 재료 ${have.length}개 있어요`);
      if(previous?.rating==='good')reasons.push('지난번 맛있었어요');
      if(timeFit&&f.maxMinutes!==120)reasons.push(`${f.maxMinutes}분 기준에 맞아요`);
      if(toolFit)reasons.push(`${f.equipment} 요리`);
      if(!reasons.length)reasons.push(r.menuNote||r.equipment&&`${r.equipment} 요리`||'우리 집 레시피');
      const item={key,dish:r.dish||r.title,recipe:r,score,have,rescue:rescue.map(k=>soon.get(k)),review,reasons:reasons.slice(0,2),count:1};
      const existing=groups.get(key);
      if(!existing)groups.set(key,item);
      else if(item.score>existing.score){item.count=existing.count+1;groups.set(key,item);}
      else existing.count++;
    }
    const ranked=[...groups.values()].sort((a,b)=>b.score-a.score||a.key.localeCompare(b.key,'ko'));
    return {items:ranked.slice(0,Math.max(0,limit)),total:ranked.length,blockedCount,day};
  }
  const api={rank,dishKey,localDay};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TableRecommendations=api;
})(typeof window==='undefined'?null:window);
