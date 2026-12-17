'use strict';
const $ = (s,p=document) => p.querySelector(s);
const all = (s,p=document) => [...p.querySelectorAll(s)];
const icons={
  open:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  door:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M12 4v16M8.5 11v2m7-2v2"/>',
  close:'<path d="M5 5l14 14M19 5 5 19"/>',
  check:'<path d="m5 12 5 5L20 7"/>',
  pot:'<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 12h2m16 0h2M3 7h18M10 4h4"/>'
};
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>';
const designs=[
  ['shelf','달빛 선반','칸별로 나란히 놓고, 옆으로 넘겨요.'],
  ['drawer','모란 서랍','한 칸을 펼쳐 재료를 크게 봐요.'],
  ['due','기한 순','먼저 써야 하는 재료부터 모아 봐요.']
];
const rooms=['상부칸','하부칸','냉동실','실온'];
const levels=['기본 양념','기름과 장','안쪽 양념'];
const ingredients=[
  ['콩나물','sprouts',0,1,'한 봉'],['두부','tofu',0,3,'한 모'],['우유','milk',0,6,'500㎖'],['달걀','eggs',0,20,'6개'],
  ['닭다리살','chicken',1,1,'600g'],['배추','cabbage',1,2,'반 포기'],['버섯','mushroom',1,4,'4개'],['오이','cucumber',1,4,'2개'],
  ['토마토','tomato',1,4,'한 팩'],['대파','scallions',1,6,'한 대'],['당근','carrot',1,9,'한 개'],
  ['감자','potato',3,null,'3개'],['쌀','rice',3,null,'2㎏'],
  ['소고기','beef',2,14,'300g'],['사과','apple',0,7,'3개'],['무','radish',1,10,'반 개'],['마늘','garlic',3,15,'2통'],['양파','onion',3,12,'2개']
];
// Each stress-test entry represents a different ingredient. Use brush initials where no photo exists.
const extras=[
  '치즈 요거트 버터 생크림 햄 어묵 소시지 메추리알 명란 오징어젓 김치 깍두기 단무지 피클 두유 딸기 포도 키위 블루베리 레몬',
  '상추 시금치 깻잎 부추 양배추 브로콜리 연근 우엉 파프리카 고추 가지 애호박 아스파라거스 쑥갓 미나리 치커리 청경채 숙주 콜리플라워 샐러리 죽순',
  '새우 오징어 고등어 갈치 조기 삼치 연어 낙지 홍합 바지락 전복 꽃게 가리비 문어 참치 돼지갈비 삼겹살 오리고기 만두 떡국떡 완두콩 옥수수',
  '고구마 단호박 바나나 귤 파인애플 멜론 호두 아몬드 땅콩 귀리 보리 밀가루 소면 라면 당면 미역 다시마 김 깨'
].map(s=>s.split(' '));
for(let i=0;i<Math.max(...extras.map(a=>a.length));i++){
  for(const slot of [2,0,1,3]){
    const name=extras[slot][i];
    if(name)ingredients.push([name,'',slot,slot===3?null:4+(i*3+slot)%25,slot===2?'한 팩':'한 봉']);
  }
}
const food=ingredients.map(([name,pic,slot,days,qty],id)=>({id,name,pic,slot,days,qty}));
const jars='소금 설탕 간장 참기름 고추장 된장 후추 식초 맛술'.split(' ').map((name,i)=>({
  id:i+100,name,slot:Math.floor(i/3),low:i===2||i===6,qty:i===2||i===6?'조금 남음':'넉넉함',jar:true
}));
const meals=[
  ['콩나물밥','sprout-rice-thumb','콩나물 쌀 대파 간장 참기름','쌀 위에 콩나물을 올려 밥을 짓고 대파를 다져 넣은 양념간장을 곁들여요.'],
  ['간장 닭다리구이','chicken','닭다리살 대파 간장 설탕 후추 맛술','닭다리살을 노릇하게 구운 뒤 간장과 맛술로 만든 양념을 입혀 속까지 익혀요.'],
  ['배추 된장국','cabbage-soup','배추 버섯 대파 두부 된장','된장을 푼 국물에 배추와 버섯을 넣고 끓여요. 두부와 대파를 넣어 마무리해요.'],
  ['간장두부조림','soy-tofu','두부 대파 간장 참기름 설탕','물기를 뺀 두부를 앞뒤로 지진 뒤 간장과 대파를 넣고 자작하게 졸여요.'],
  ['달걀볶음밥','egg-rice','달걀 대파 쌀 소금 간장','대파를 볶아 향을 낸 팬에 달걀을 풀어 익히고 밥을 넣어 고슬고슬하게 볶아요.']
];
let count=13, tab='food', selected=new Set(), active='shelf';
let views={};
const narrow=matchMedia('(max-width: 999px)');
const sheet=$('#sheet');
const data=()=>tab==='food'?food.slice(0,count):jars;
const groupName=i=>(tab==='food'?rooms:levels)[i];
const state=key=>views[key]??=( {open:true, slot:tab==='food'?1:0, limit:0, pages:{},scroll:0} );
const stamp=item=>item.jar?item.qty:item.days==null?item.qty:'D-'+item.days;
const color=item=>item.jar?(item.low?'soon':''):item.days==null?'':item.days<=3?'soon':item.days<=7?'week':'';
const dateTag=i=>'<span class="date '+color(i)+'">'+stamp(i)+'</span>';
function visual(i){
  const inside=i.jar?'<img src="assets/moon-jar.png" alt=""><span>'+i.name+'</span>':
    i.pic?'<img src="assets/food/'+i.pic+'.jpg" alt="" draggable="false">':'<span>'+i.name[0]+'</span>';
  return '<span aria-hidden="true" class="visual '+(i.jar?'jar':i.pic?'photo':'initial')+'">'+inside+'<i>'+icon('check')+'</i></span>';
}
function itemButton(item,list=false){
  const meta=item.jar?'':groupName(item.slot)+(item.days==null?'':' · '+item.qty);
  return '<button class="item '+(list?'row':'tile')+'" data-id="'+item.id+'" aria-pressed="'+selected.has(item.id)+'" aria-label="'+item.name+' '+groupName(item.slot)+' '+stamp(item)+'">'+
    visual(item)+'<span class="item-name">'+item.name+'</span>'+(list?'<small>'+(item.jar?groupName(item.slot):meta)+'</small>':'')+dateTag(item)+'</button>';
}
function pages(key,slot,items,capacity){
  const chunks=[];
  for(let i=0;i<items.length;i+=capacity)chunks.push(items.slice(i,i+capacity));
  const n=chunks.length;
  const pos=state(key).pages[slot]||0;
  const rail='<div class="rail" data-slot="'+slot+'" aria-label="'+groupName(slot)+' 재료">'+chunks.map((items,i)=>
    '<div class="page" role="group" aria-label="'+(i+1)+' / '+n+'">'+items.map(v=>itemButton(v)).join('')+'</div>').join('')+'</div>';
  const pager=n<2?'':'<button class="page-toggle" data-act="page" data-slot="'+slot+'" aria-label="'+groupName(slot)+' 페이지 선택">'+
    '<span class="range"><i style="width:'+100/n+'%;transform:translateX('+100*pos+'%)"></i></span><span class="number">'+(pos+1)+' / '+n+'</span></button>';
  return {rail,pager};
}
function cabinet(key){
  const bySlot=(tab==='food'?rooms:levels).map((_,i)=>data().filter(item=>item.slot===i));
  const groups=bySlot.filter(a=>a.length);
  const opened=state(key).slot;
  if(key==='shelf'){
    return '<div class="chest lacquer"><div class="crest" aria-hidden="true"><i></i><i></i></div><div class="shelves scroller">'+
      groups.map(items=>{
        const slot=items[0].slot;
        const {rail,pager}=pages(key,slot,items,tab==='food'?4:3);
        return '<section class="shelf-line"><div class="barline"><h3>'+groupName(slot)+' <span>'+items.length+'</span></h3>'+pager+'</div>'+rail+'</section>';
      }).join('')+'</div><div class="tide"></div></div>';
  }
  return '<div class="chest drawers '+(groups.length>3?'four':'')+'">'+groups.map((items,i)=>{
    const slot=items[0].slot,expanded=opened===slot;
    const {rail,pager}=pages(key,slot,items,6);
    return '<section class="drawer-line '+(expanded?'extended':'')+'"><h3><button data-act="drawer" data-slot="'+slot+'" aria-expanded="'+expanded+'" class="front face-'+i+'">'+
      '<span>'+groupName(slot)+' <small>'+items.length+'</small></span><i class="pull" aria-hidden="true"></i></button></h3>'+
      (expanded?'<div class="inset">'+rail+pager+'</div>':'')+'</section>';
    }).join('')+'</div>';
}
function byDate(){
  const limit=state('due').limit;
  const arr=data().slice().sort((a,b)=>a.jar?Number(b.low)-Number(a.low):(a.days??999)-(b.days??999));
  const match=(i,n)=>!n||(i.jar?i.low:(i.days!=null&&i.days<=n));
  const urgent=arr.filter(i=>match(i,3));
  const filters=tab==='food'?[[0,'전체'],[3,'3일 이내'],[7,'7일 이내']]:[[0,'전체'],[3,'조금 남음']];
  return '<div class="agenda"><button class="landscape" data-act="limit" data-limit="'+(limit===3?0:3)+'">'+
    '<strong>'+(tab==='food'?'먼저 쓸 재료':'채워 둘 양념')+'</strong><span>'+(tab==='food'?'3일 이내':'조금 남음')+' <b>'+urgent.length+'개</b></span></button>'+
    '<div class="filters">'+filters.map(([n,label])=>'<button data-act="limit" data-limit="'+n+'" aria-pressed="'+(limit===n)+'">'+label+' <span>'+arr.filter(i=>match(i,n)).length+'</span></button>').join('')+'</div>'+
    '<div class="scroller sorted">'+arr.filter(i=>match(i,limit)).map(i=>itemButton(i,true)).join('')+'</div></div>';
}
function primary(){
  const n=selected.size;
  return icon('pot')+(n?'선택한 '+n+'개로 요리 찾기':tab==='food'?'이 재료로 요리 찾기':'이 양념으로 요리 찾기');
}
function panel(key,title,caption){
  const s=state(key);
  const closed=!s.open;
  return '<article class="design '+key+'" data-key="'+key+'" aria-label="'+title+'">'+
    '<header class="intro"><div><h2>'+title+'</h2><p>'+caption+'</p></div><button class="tool" data-act="expand"></button></header>'+
    '<div class="phone"><div class="top">'+
      '<button class="category" data-tab="food" aria-pressed="'+(tab==='food')+'">식재료 <span>'+count+'</span></button>'+
      '<button class="category" data-tab="jars" aria-pressed="'+(tab==='jars')+'">양념 <span>9</span></button>'+
      '<button aria-label="재료 검색" class="tool" data-act="search">'+icon('search')+'</button>'+
      '<button class="door-btn" data-act="door" aria-expanded="'+s.open+'">'+icon('door')+(closed?'문 열기':'문 닫기')+'</button></div>'+
    '<div class="scene '+(closed?'closed':'')+'"><div class="interior" '+(closed?'inert':'')+'>'+(key==='due'?byDate():cabinet(key))+'</div>'+
    '<button class="doors" aria-label="자개문 열기" data-act="door" '+(!closed?'inert':'')+'><i></i><i></i></button></div>'+
    '<div class="actions"><button class="find" data-act="find">'+primary()+'</button>'+
    '<button data-act="clear" class="tool clear" aria-label="선택 모두 해제" '+(!selected.size?'hidden':'')+'>'+icon('close')+'</button></div></div></article>';
}
function present(){
  const key=location.hash.slice(1);
  const focus=designs.some(d=>d[0]===key);
  active=focus?key:'shelf';
  document.body.classList.toggle('solo',focus&&!narrow.matches);
  for(const el of all('.design')){
    const show=!(narrow.matches||focus)||el.dataset.key===active;
    el.hidden=!show;
    const btn=$('[data-act=expand]',el);
    btn.innerHTML=icon(focus?'grid':'open');
    btn.title=focus?'세 시안 비교':el.getAttribute('aria-label')+' 크게 보기';
    btn.setAttribute('aria-label',btn.title);
    if(show)restore(el);
  }
  for(const button of all('[data-view]'))button.setAttribute('aria-pressed',button.dataset.view===active);
}
function restore(el){
  const s=state(el.dataset.key);
  for(const rail of all('.rail',el))rail.scrollLeft=(s.pages[rail.dataset.slot]||0)*rail.clientWidth;
  const scroll=$('.scroller',el);
  if(scroll)scroll.scrollTop=s.scroll;
}
function render(){
  $('#stage').innerHTML=designs.map(d=>panel(...d)).join('');
  for(const b of all('[data-count]'))b.setAttribute('aria-pressed',Number(b.dataset.count)===count);
  present();
}
function update(key,focus){
  const el=$('[data-key="'+key+'"]');
  const def=designs.find(d=>d[0]===key);
  el.outerHTML=panel(...def);
  present();
  if(focus)$(focus,$('[data-key="'+key+'"]'))?.focus({preventScroll:true});
}
function refreshSelection(){
  for(const b of all('[data-id]'))b.setAttribute('aria-pressed',selected.has(Number(b.dataset.id)));
  for(const b of all('.find'))b.innerHTML=primary();
  for(const b of all('.clear'))b.hidden=!selected.size;
  $('#status').textContent=selected.size?selected.size+'개 선택':'선택 해제';
}
function dialog(title,content){
  sheet.innerHTML='<header><h2 id="sheet-title">'+title+'</h2><button data-act="dismiss" class="tool" aria-label="닫기">'+icon('close')+'</button></header>'+content;
  sheet.showModal();
}
function search(){
  dialog(tab==='food'?'식재료 찾기':'양념 찾기','<label class="query">'+icon('search')+'<input type="search" placeholder="이름으로 검색" aria-label="이름으로 검색"></label><div class="results"></div>'+
    '<footer><button class="find" data-act="find">'+primary()+'</button></footer>');
  const input=$('input',sheet);
  input.oninput=()=>{
    const matches=data().filter(i=>i.name.includes(input.value.trim()));
    $('.results',sheet).innerHTML=matches.length?matches.map(i=>itemButton(i,true)).join(''):'<p class="message">이름이 맞는 재료가 없어요.</p>';
  };
  input.oninput();input.focus();
}
function find(){
  const items=data().filter(i=>!selected.size||selected.has(i.id));
  const recipes=meals.map(([name,pic,ingredients,idea])=>({
    name,pic,idea,matched:items.filter(i=>ingredients.split(' ').includes(i.name)).map(i=>i.name)
  })).filter(r=>r.matched.length).sort((a,b)=>b.matched.length-a.matched.length);
  dialog('이 재료로 만드는 요리','<div class="results recipes">'+(recipes.length?recipes.map(({name,pic,idea,matched})=>
    '<details><summary><img alt="" src="assets/meals/'+pic+'.jpg"><span><b>'+name+'</b><small>'+matched.join(' · ')+'</small></span></summary><p>'+idea+'</p></details>').join('')+'<p class="credit">예시 메뉴 5종 중 재료가 겹치는 요리예요. 사진은 AI 예시예요.</p>':
    '<p class="message">고른 재료를 쓰는 예시 요리가 없어요.</p><button class="find" data-act="all-meals">전체 재료로 다시 찾기</button>')+'</div>');
}
function pageList(key,slot){
  const list=data().filter(i=>i.slot===slot);
  const size=key==='shelf'?4:6;
  let content='';
  for(let i=0;i<list.length;i+=size){
    const n=i/size;
    content+='<button class="jump" aria-pressed="'+(n===(state(key).pages[slot]||0))+'" data-jump="'+n+'" data-key-ref="'+key+'" data-slot="'+slot+'"><b>'+(n+1)+'</b>'+list.slice(i,i+size).map(i=>i.name).join(' · ')+'</button>';
  }
  dialog(groupName(slot)+' '+list.length+'개','<div class="results pages">'+content+'</div>');
}
document.addEventListener('click',e=>{
  if(e.target===sheet){
    const box=sheet.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)sheet.close();
    return;
  }
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset,article=b.closest('.design'),key=article?.dataset.key;
  if(d.view){location.hash=d.view;return}
  if(d.count){
    count=Number(d.count);views={};selected.clear();tab='food';render();return;
  }
  if(d.tab){
    if(tab!==d.tab){tab=d.tab;views={};selected.clear();render();$('[data-tab="'+tab+'"]',$('[data-key="'+key+'"]')).focus({preventScroll:true})}
    return;
  }
  if(d.id!=null){
    const id=Number(d.id);
    if(selected.has(id))selected.delete(id);else selected.add(id);
    refreshSelection();return;
  }
  if(d.jump!=null){
    sheet.close();
    const rail=$('[data-key="'+d.keyRef+'"] .rail[data-slot="'+d.slot+'"]');
    rail.scrollLeft=Number(d.jump)*rail.clientWidth;return;
  }
  switch(d.act){
    case 'reset': count=13;tab='food';views={};selected.clear();render();break;
    case 'clear':selected.clear();refreshSelection();break;
    case 'expand':location.hash=location.hash==='#'+key?'compare':key;break;
    case 'door':{
      const open=state(key).open=!state(key).open;
      $('.scene',article).classList.toggle('closed',!open);
      $('.interior',article).inert=!open;
      $('.doors',article).inert=open;
      const door=$('.door-btn',article);
      door.setAttribute('aria-expanded',open);
      door.innerHTML=icon('door')+(open?'문 닫기':'문 열기');
      door.focus({preventScroll:true});break;
    }
    case 'drawer':{
      state(key).slot=state(key).slot===Number(d.slot)?-1:Number(d.slot);
      update(key,'[data-act=drawer][data-slot="'+d.slot+'"]');break;
    }
    case 'limit':state(key).limit=Number(d.limit);state(key).scroll=0;update(key,'.filters [aria-pressed=true]');break;
    case 'page':pageList(key,Number(d.slot));break;
    case 'find':if(sheet.open)sheet.close();find();break;
    case 'all-meals':sheet.close();selected.clear();refreshSelection();find();break;
    case 'search':search();break;
    case 'dismiss':sheet.close();break;
  }
});
document.addEventListener('scroll',e=>{
  const el=e.target;
  if(!el.matches?.('.rail,.scroller')||!el.isConnected||!el.clientWidth)return;
  const s=state(el.closest('.design').dataset.key);
  if(el.matches('.scroller')){s.scroll=el.scrollTop;return}
  const pos=Math.max(0,Math.min(el.childElementCount-1,Math.round(el.scrollLeft/el.clientWidth)));
  s.pages[el.dataset.slot]=pos;
  const pager=$('.page-toggle',el.closest('section'));
  if(!pager)return;
  $('.number',pager).textContent=(pos+1)+' / '+el.childElementCount;
  $('.range i',pager).style.transform='translateX('+100*pos+'%)';
},true);
$('.switch').innerHTML=designs.map(([key,title])=>'<button data-view="'+key+'">'+title+'</button>').join('');
window.addEventListener('hashchange',present);
window.addEventListener('resize',()=>requestAnimationFrame(present));
render();
