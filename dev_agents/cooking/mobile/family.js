/* Conservative ingredient flags, never an allergy safety certification. */
(function(root){
  const ALLERGENS=['대두','밀','우유','달걀','땅콩','호두','잣','기타 견과류','참깨','새우','게','생선','조개류','오징어','메밀','복숭아','토마토','돼지고기','닭고기','쇠고기','아황산류'];
  const AVATARS={bob:'단발',glasses:'동그란 안경',curls:'곱슬머리',buns:'양갈래',grandma:'할머니',grandpa:'할아버지',knot:'올림머리',cap:'야구 모자'};
  const empty=()=>({members:[],maxMinutes:30,equipment:'전체',preferences:[],example:false});
  function ingredientList(value){
    const items=typeof value==='string'?value.split(/[,，、\n]/):Array.isArray(value)?value:[];
    return [...new Set(items.filter(i=>typeof i==='string').map(i=>i.trim().normalize('NFKC')).filter(Boolean))];
  }
  function dislikedIn(recipe,members,questionDislikes){
    const dislikes=ingredientList([...members.flatMap(m=>m.dislikedIngredients||[]),...questionDislikes]);
    if(!dislikes.length)return [];
    const pantry=root?.TablePantry||(typeof require==='function'?require('./pantry.js'):null);
    const names=new Set();
    for(const i of recipe.ingredients||[]){
      const name=String(i?.name||'');
      for(const part of [name,...name.split(/[\s(),·/]+/)]){
        const key=pantry.key(part);
        if(key)names.add(key);
      }
    }
    // Some imported recipes name a main ingredient only in the cooking steps.
    for(const step of recipe.steps||[]){
      const text=typeof step==='string'?step:step?.text||'';
      for(const word of text.match(/[가-힣]+/g)||[]){
        names.add(pantry.key(word));
        names.add(pantry.key(word.replace(/(?:으로|에는|은|는|이|가|을|를|와|과|에|로|도)$/,'')));
      }
    }
    return dislikes.filter(i=>names.has(pantry.key(i)));
  }
  function normalize(input){
    if(!input || !Array.isArray(input.members))return empty();
    const members=input.members.filter(m=>m&&typeof m==='object'&&!Array.isArray(m)).slice(0,8).map((m,i)=>({
      id:typeof m.id==='string'?m.id:`member-${i}`,
      ...(typeof m.avatar==='string'&&Object.hasOwn(AVATARS,m.avatar)?{avatar:m.avatar}:{}),
      name:String(m.name||'가족').slice(0,24),
      kind:m.kind==='child'?'child':'adult',
      age:m.age===''||m.age==null?null:Math.max(0,Math.min(m.kind==='child'?17:100,Number(m.age)||0)),
      allergens:Array.isArray(m.allergens)?m.allergens.filter(a=>ALLERGENS.includes(a)):[],
      allergyStatus:['unknown','none','specified'].includes(m.allergyStatus)?m.allergyStatus:'unknown',
      dislikedIngredients:ingredientList(m.dislikedIngredients),
      note:String(m.note||'').slice(0,500)
    }));
    return {
      members,
      maxMinutes:[20,30,60,120].includes(Number(input.maxMinutes))?Number(input.maxMinutes):30,
      equipment:['전체','밥솥','냄비','팬'].includes(input.equipment)?input.equipment:'전체',
      preferences:Array.isArray(input.preferences)?input.preferences.filter(p=>['양념 따로','덜 달게','맵지 않게'].includes(p)):[],
      example:input.example===true
    };
  }
  function signals(r){
    const contains=new Set(r.contains||[]),check=new Set(r.check||[]);
    const names=(r.ingredients||[]).map(i=>i.name||'').join(' ');
    // Match explicit supported labels as words, including labels followed by a quantity.
    // Korean word boundaries cannot use \b; do not read 밀 inside 메밀, or 게 inside 들깨.
    for(const a of ALLERGENS){
      const label=a.replace(/ /g,'\\s+');
      if(new RegExp(`(^|[^\\p{L}])${label}($|[^\\p{L}])`,'u').test(names))contains.add(a);
    }
    const rules=[['대두',/콩나물|대두|두부|두유|간장|된장/],['우유',/우유|버터|치즈|생크림/],['달걀',/달걀|계란/],['밀',/밀가루|소면|우동|빵가루/],['땅콩',/땅콩/],['호두',/호두/],['잣',/잣/],['참깨',/참깨|참기름|깨소금|통깨|\b깨\b/],['새우',/새우/],['게',/게살|꽃게|대게/],['생선',/고등어|연어|명태|대구살|참치|멸치|갈치|가자미|조기|(?:^|\s)대구(?:\s|$)/],['조개류',/굴소스|바지락|홍합|조개|전복|꼬막|(?:^|\s)(?:생|참)?굴(?:\s|$)/],['오징어',/오징어/],['메밀',/메밀/],['복숭아',/복숭아/],['토마토',/토마토/],['돼지고기',/돼지고기|삼겹살|베이컨|햄/],['닭고기',/닭/],['쇠고기',/소고기|쇠고기/]];
    for(const [a,re]of rules)if(re.test(names))contains.add(a);
    if(/아몬드|캐슈|피스타치오|헤이즐넛|마카다미아|피칸|브라질너트/.test(names))contains.add('기타 견과류');
    if(/깨/.test(names)&&!contains.has('참깨'))check.add('참깨');
    if(/간장|된장|고추장|굴소스/.test(names))check.add('밀');
    for(const a of contains)check.delete(a);
    return {contains:[...contains],check:[...check],complete:false};
  }
  function assess(r,family,selected=[],questionDislikes=[]){
    const f=normalize(family),members=f.members.filter(m=>!selected.length||selected.includes(m.id)),s=signals(r);
    const conflicts=[],checks=[];
    for(const m of members)for(const a of m.allergens){
      const group=a==='기타 견과류'?['기타 견과류','호두','잣']: [a];
      if(group.some(x=>s.contains.includes(x)))conflicts.push({name:m.name,allergen:a});
      else checks.push({name:m.name,allergen:a,reason:group.some(x=>s.check.includes(x))?'양념 제품 확인':'전체 재료·제품 표시 확인'});
    }
    return {members,conflicts,checks,disliked:dislikedIn(r,members,questionDislikes),signals:s,blocked:conflicts.length>0,unknown:members.length===0||members.some(m=>m.allergyStatus==='unknown'),label:conflicts.length?'피할 재료 포함':members.some(m=>m.allergens.length)?'원문·제품 표시 확인':members.length?'재료 확인 필요':'가족 입맛 아직 안 적음'};
  }
  function reasons(r,family){
    const f=normalize(family),result=[];
    if(r.minutes!=null&&(f.maxMinutes===120||r.minutes<=f.maxMinutes))result.push(`${r.external?'원문 ':''}${r.minutes}분${r.external?' 이내':''}`);
    if(f.equipment!=='전체'&&r.equipment===f.equipment)result.push(`${f.equipment}로 만드는 방법`);
    if(r.sauceSeparate)result.push('양념장을 따로 곁들여요');
    return result.length?result:[r.external?'원문 조리법을 비교해 보세요':'재료와 만드는 방법을 살펴보세요'];
  }
  const api={ALLERGENS,AVATARS,empty,ingredientList,normalize,signals,assess,reasons};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TableFamily=api;
})(typeof window==='undefined'?null:window);
