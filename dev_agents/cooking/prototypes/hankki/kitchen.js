/* Sample data lives only in this prototype, separate from the app and earlier mockups. */
const Kitchen = (()=>{
  const {day, esc, asset} = UI;
  const key='hankki.design-preview.v1';
  const images={
    콩나물:'sprouts',두부:'tofu',우유:'milk',달걀:'eggs',닭다리살:'chicken',
    배추:'cabbage',오이:'cucumber',토마토:'tomato',버섯:'mushroom',대파:'scallions',당근:'carrot',
    쌀:'rice',감자:'potato',양파:'onion',간장:'soy-sauce',사과:'apple',마늘:'garlic',무:'radish',소고기:'beef'
  };
  const ingredients = [
    ['콩나물','1봉','upper',1],['두부','1모','upper',3],['우유','1병','upper',6],['달걀','6개','upper',20],
    ['닭다리살','600g','lower',1],['배추','반 통','lower',2],['오이','2개','lower',4],['토마토','1팩','lower',4],
    ['버섯','1팩','lower',4],['대파','2대','lower',6],['당근','2개','lower',9],
    ['쌀','1kg','pantry'],['감자','3개','pantry'],['양파','2개','pantry']
  ];
  const recipes = [
    {
      id:'chicken',name:'간장 닭다리구이',photo:'soy-chicken.png',time:25,people:3,
      ingredients:['닭다리살','대파','양파','간장'],
      steps:['닭다리살은 물기를 닦고 대파와 양파는 큼직하게 썬다.','팬에 닭다리살을 껍질부터 굽고 뒤집어 양파와 대파를 넣는다.','간장 양념을 넣고 속까지 익혀 윤기가 나도록 졸인다.']
    },
    {
      id:'tofu',name:'간장두부조림',photo:'soy-tofu.jpg',time:20,people:2,
      ingredients:['두부','대파','간장'],
      steps:['두부를 도톰하게 잘라 물기를 닦고 대파를 송송 썬다.','팬에 기름을 두르고 두부 양면을 노릇하게 굽는다.','간장과 물을 섞어 붓고 대파를 올려 약한 불에서 졸인다.']
    },
    {
      id:'rice',name:'콩나물밥',photo:'sprout-rice.png',time:40,people:3,
      ingredients:['콩나물','쌀','대파','간장'],
      steps:['쌀을 씻어 불리고 콩나물을 다듬는다.','평소보다 물을 약간 적게 잡고 콩나물을 얹어 밥을 짓는다.','대파를 다져 간장과 섞는다. 뜸 들인 밥에 곁들인다.']
    },
    {
      id:'egg',name:'달걀볶음밥',photo:'egg-rice.jpg',time:15,people:2,
      ingredients:['달걀','쌀','대파','당근'],
      steps:['대파와 당근을 잘게 썰고 달걀을 푼다.','대파와 당근을 볶다 한쪽으로 밀고 달걀을 넣어 익힌다.','밥을 넣고 재료를 고루 섞어 볶는다.']
    },
    {
      id:'soup',name:'소고기미역국',photo:'seaweed-soup.jpg',time:30,people:3,
      ingredients:['미역','소고기','간장'],
      steps:['불린 미역을 헹궈 먹기 좋게 자른다.','냄비에 소고기와 미역을 넣고 볶는다.','물을 부어 푹 끓인 뒤 간장으로 간한다.']
    },
    {
      id:'cabbage',name:'배추 된장국',photo:'tableware/doenjang-soup.jpg',time:25,people:3,
      ingredients:['배추','두부','대파','된장'],
      steps:['배추와 두부를 자르고 대파를 어슷하게 썬다.','물에 된장을 풀고 배추를 넣어 끓인다.','두부와 대파를 더해 한 번 더 끓인다.']
    }
  ];
  const seed=()=>({
    items: ingredients.map(([name,quantity,place,days])=>({name,quantity,place,useBy:days==null?'':day(days)})),
    saved:['rice','egg','tofu'], own:[], shopping:[],
    family:[{name:'나',note:'매콤한 볶음'},{name:'배우자',note:'국물 요리'},{name:'아이',note:'덜 맵게'}],
    records:[
      {date:day(-1),dish:'콩나물밥',memo:'양념장은 따로',rating:'또 해요'},
      {date:day(-4),dish:'간장두부조림',memo:'',rating:'또 해요'},
      {date:day(-7),dish:'달걀볶음밥',memo:'대파를 넉넉하게',rating:'또 해요'}
    ]
  });
  let data;
  try { data=JSON.parse(localStorage.getItem(key)) } catch {}
  if(!data?.items) data=seed();
  const save=()=>{
    try {localStorage.setItem(key,JSON.stringify(data));return true} catch {return false}
  };
  const all=()=>[...data.own,...recipes];
  const picture=name=>{
    const slug=images[TablePantry.key(name)];
    return typeof slug==='string' ? `<img src="${asset('market/'+slug+'.jpg')}" alt="">` :
      `<span class="substitute">${esc(name.slice(0,7))}</span>`;
  };
  const stock=()=>data.items.map((item,i)=>({...item,i,left:TablePantry.freshness(item)?.left??null}))
    .sort((a,b)=>(a.left??Infinity)-(b.left??Infinity));
  const due=(i,days)=>i.left!=null && i.left>=0 && i.left<=days;
  const stamp=(item,showName=false)=>{
    if(item.left==null) return `<span class="stamp unknown">${esc(typeof images[TablePantry.key(item.name)]==='string'?item.name:item.quantity||'–')}</span>`;
    const label=item.left<0?'기한 지남':item.left===0?'오늘':`D-${item.left}`;
    const mode=item.left<0?'past':item.left<=3?'soon':item.left<=7?'week':'later';
    const time=`<time datetime="${esc(item.useBy)}" aria-label="${TablePantry.remainingLabel(item)}">${label}</time>`;
    return `<span class="stamp ${mode}">${showName?esc(item.name)+' ':''}${time}</span>`;
  };
  return {data,save,all,stock,recipes,picture,stamp,due};
})();
