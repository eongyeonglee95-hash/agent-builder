// Meal notes can change a specific, reviewed step. Never rewrite a source link or a personal recipe.
(() => {
  'use strict';
  const {dishKey}=window.TableRecommendations;
  const {key,today}=window.TablePantry;
  const rice={
    id:'house-beef-pot-rice',title:'소고기 버섯솥밥',dish:'소고기 버섯솥밥',course:'한끼',minutes:45,servings:4,equipment:'냄비',
    photo:'assets/beef-pot-rice.webp',
    description:'밥을 짓는 동안 버섯과 소고기를 볶아 고명으로 올려요.',
    ingredients:[['소고기',300,'g'],['버섯',5,'개'],['쌀',2,'컵'],['당근',1/3,'개'],['대파',0.5,'대'],
      ['간장',3,'큰술'],['설탕',1,'작은술'],['참기름',2,'작은술'],['참깨',1,'작은술']].map(([name,amount,unit])=>({name,amount,unit})),
    steps:[
      {title:'쌀 불리기',text:'씻은 쌀을 찬물에 15분 불려요. 체에 밭쳐 물기를 빼고, 불린 쌀과 같은 부피의 물을 준비해요.'},
      {title:'고명 손질하기',text:'표고버섯은 밑동을 떼고 도톰하게 썰어요. 당근은 가늘게 채 썰고 대파는 송송 썰어요.'},
      {title:'밥 짓기',text:'두꺼운 냄비에 쌀과 물을 넣고 중불로 끓여요. 끓어오르면 뚜껑을 덮고 약불로 12분 익혀요. 불을 끄고 10분간 뜸을 들여요.'},
      {title:'고명 볶기',text:'소고기에 간장의 ⅓과 설탕을 버무려요. 팬에 참기름의 절반을 두르고 버섯과 당근을 볶아 덜어내요. 소고기를 넣고 속까지 익혀요.'},
      {title:'양념장 곁들이기',text:'밥 위에 고명과 대파를 올려요. 남은 간장과 참기름에 물과 깨를 섞어 양념장을 만들고 밥에 조금씩 넣어 비벼요.'}
    ],
    references:[
      {name:'정미경 · EBS 최고의 요리비결',title:'버섯솥밥',url:'https://www.youtube.com/watch?v=kbrLWcgD-vU'},
      {name:'새미네부엌 · 요리연구소',title:'버섯불고기솥밥',url:'https://www.semie.cooking/recipe-lab/archive/beoseot-bulgogi-sotbap'}
    ]
  };
  rice.ingredients.push({name:'물',quantity:'불린 쌀과 같은 부피, 양념장용 약간'});
  window.TABLE_HOUSE_RECIPES.push(rice);

  const chicken={
    id:'house-grilled-chicken',title:'간장 닭다리구이',dish:'간장 닭다리구이',course:'반찬',
    minutes:25,servings:4,equipment:'팬',
    description:'닭다리살을 껍질부터 굽고 대파와 양파를 넣어 간장 양념에 졸여요.',
    ingredients:[['닭다리살',600,'g'],['대파',1,'대'],['양파',1,'개'],['간장',3,'큰술'],
      ['설탕',1,'큰술'],['물',3,'큰술'],['참기름',1,'작은술']].map(([name,amount,unit])=>({name,amount,unit})),
    steps:[
      {title:'껍질부터 굽기',text:'닭다리살의 물기를 닦고 껍질 쪽부터 노릇하게 구워요.'},
      {title:'채소와 함께 익히기',text:'닭을 뒤집고 큼직하게 썬 대파와 양파를 넣어 속까지 익혀요.'},
      {title:'양념 넣고 졸이기',text:'간장, 설탕, 물을 넣고 윤기가 나도록 졸여요. 불을 끄고 참기름을 둘러요.'}
    ]
  };
  window.TABLE_HOUSE_RECIPES.push(chicken);

  const notes=['양념장 따로','덜 짜게','채소 잘게 썰기'];
  // Only the exact quick notes and short, unambiguous equivalents are carried to another dish.
  const riceRules=[
    {note:notes[0],match:/^양념장(?:은|을)?\s*따로(?:\s*(?:내기|두기|두니 아이도 잘 먹었어요))?[.!]?$/,
      accepts:name=>/밥$/.test(name),step:4,
      text:'밥에 고명과 대파를 올려요. 남은 간장과 참기름에 물과 깨를 섞고, 작은 종지에 따로 내서 각자 간을 맞춰요.'},
    {note:notes[1],match:/^덜 짜게[.!]?$/,accepts:(_,items)=>items.includes('간장'),step:3,
      text:'간장의 ⅓보다 적은 양과 설탕을 소고기에 버무려요. 팬에 참기름의 절반을 두르고 버섯과 당근을 볶아 덜어내요. 소고기를 넣고 속까지 익혀요.'},
    {note:notes[2],match:/^채소 잘게 썰기[.!]?$/,accepts:(_,items)=>items.some(n=>['버섯','표고버섯','당근','대파'].includes(n)),step:1,
      text:'표고버섯은 밑동을 떼고 당근과 함께 잘게 다져요. 대파도 잘게 썰어요.'}
  ];
  const changes=new Map([
    [rice.id,riceRules],
    [chicken.id,[{
      note:'대파 두 배로',match:/^대파(?:는|를)?\s*두 배(?:로)?[.!]?$/,accepts:name=>name===dishKey(chicken),
      ingredient:'대파',multiplier:2,step:1,
      text:'닭을 뒤집고 큼직하게 썬 대파를 평소의 두 배로 넣어요. 양파를 넣고 닭을 속까지 익혀요.'
    },{...riceRules[1],step:2,
      text:'설탕과 물을 넣고 간장은 조금씩 넣어 간을 맞춰요. 윤기가 나도록 졸이고 불을 끈 뒤 참기름을 둘러요.'}]],
    ['preview-cabbage',[{...riceRules[2],step:0,
      text:'배추와 대파는 잘게 썰고, 두부는 한입 크기로 썰어요.'}]],
    ['preview-tofu',[{...riceRules[1],step:1,
      text:'팬에 두부를 놓고 물에 간장을 조금만 섞어 부어요. 약불에 졸이고 간을 본 뒤 대파와 참기름을 더해요.'}]]
  ]);
  function suggestion(r,entries,lookup){
    const rules=changes.get(r.id);
    if(!r.house||!rules)return null;
    const seen=new Set();
    for(const e of entries){
      const prior=e.recipeSnapshot||lookup(e.recipeId)||e;
      const name=dishKey(prior);
      if(!name||seen.has(name)||Date.parse(e.date)>Date.now())continue;
      seen.add(name);
      if(e.rating!=='good')continue;
      const items=(prior.ingredients||[]).map(i=>key(i.name));
      const memo=e.next?.trim()||e.note?.trim()||e.familyNotes?.find(m=>m.note?.trim())?.note||'';
      const words=memo.split('·').map(s=>s.trim());
      const rule=rules.find(t=>words.some(w=>t.match.test(w))&&t.accepts(name,items));
      if(rule&&r.steps[rule.step])return {...rule,entry:e,dish:prior.dish||e.title,memo};
    }
    return null;
  }
  function storageLabel(r,stock){
    const m=window.TablePantry.match(r,stock);
    if(!m.configured||!m.total)return '';
    if(r.ingredientCoverage==='partial')return m.missing.length?m.missing[0]+' 필요':'원문 확인';
    return !m.missing.length?'장보기 없이':m.missing.length===1?m.missing[0]+' 필요':m.missing.length+'개 부족';
  }
  // Backdated meals use the local calendar. Editing a memo leaves the original time intact.
  function mealTime(day,old,now=new Date()){
    if(old&&today(new Date(old))===day)return old;
    const d=day===today(now)?now:new Date(day+'T12:00:00');
    return Number.isFinite(+d)&&today(d)===day&&d<=now?d.toISOString():null;
  }
  // Count local meal dates once per family, even when several meals share a date.
  function homeCooking(records,month,now){
    const days=new Set();
    for(const {entry,day} of records){
      if(entry.homeCooked===true&&day<=now)days.add(day);
    }
    const count=[...days].filter(day=>day.startsWith(month)).length;
    const throughYesterday=!days.has(now);
    let streak=0;
    if(month===now.slice(0,7)){
      // Walk calendar dates, including across months and daylight saving changes.
      const cursor=new Date(now+'T12:00:00');
      if(throughYesterday)cursor.setDate(cursor.getDate()-1);
      while(days.has(today(cursor))){
        streak++;
        cursor.setDate(cursor.getDate()-1);
      }
    }
    return {days,count,streak,throughYesterday};
  }
  // Logged photos are local raster data. A recipe illustration is never evidence of a meal.
  function photo(value){
    return typeof value==='string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)?value:'';
  }
  function familyPhoto(r,history){
    const dish=dishKey(r);
    const log=history.find(h=>h.key===dish&&photo(h.entry.photo));
    if(log)return log.entry.photo;
    if(!r.external&&!r.house&&!r.public&&!r.sample)return photo(r.photo);
    return '';
  }
  function memory(r,history){
    const dish=dishKey(r),main=key(r.mainIngredients?.[0]||r.ingredients[0]?.name||'');
    const previous=history.find(h=>h.key===dish);
    if(previous)return previous;
    // Show the actual source dish. Only connect a related meal when the main
    // ingredient matches and a second ingredient is shared.
    if(!main||['물','생수','쌀','밥','소금','설탕','식용유'].includes(main))return null;
    const rest=new Set(r.ingredients.map(i=>key(i.name)).filter(k=>k!==main&&k!=='물'));
    const seen=new Set();
    return history.find(({entry:e,key:k,recipe:prior})=>{
      if(seen.has(k))return false;
      seen.add(k);
      if(e.rating!=='good'||!prior||!(prior.ingredients||[]).length)return false;
      if(key(prior.mainIngredients?.[0]||prior.ingredients[0].name)!==main)return false;
      return prior.ingredients.some(i=>rest.has(key(i.name)));
    })||null;
  }
  function dinnerTime(now,minutes){
    if(now.getHours()<16||now.getHours()>=21||!Number.isFinite(minutes)||minutes<=0)return '';
    const end=new Date(+now+minutes*60000);
    if(today(end)!==today(now))return '';
    const m=end.getMinutes();
    return '지금 시작하면 저녁 '+(end.getHours()%12||12)+'시'+(m===30?' 반':m?' '+m+'분':'')+'쯤 먹어요.';
  }
  window.TableMeals={suggestion,notes,storageLabel,mealTime,homeCooking,photo,familyPhoto,memory,dinnerTime};
})();
