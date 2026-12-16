// Isolated design study. Edits and selections belong to this page only.
const $=s=>document.querySelector(s);
const selected=new Set();
const food=[
  ['닭다리살','300g','chicken-leg','오늘까지'],['두부','반 모','tofu','내일까지'],['대파','2대','scallion'],
  ['감자','3개','potato'],['양파','1개','onion'],['콩나물','200g','sprouts']
];
const spices=['진간장','참기름','소금','고춧가루','된장','식초'];
const check='<span class="check" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12 4.5 4.5L19 7"/></svg></span>';
const params=new URLSearchParams(location.search);
function showName(pantry){
  $('h1').textContent=pantry?'우리집 찬장':'냉장고';
  $('nav [aria-current] span').textContent=pantry?'찬장':'냉장고';
  document.title='우리집 한끼 · '+$('h1').textContent;
}
showName(params.get('name')==='pantry');
function refreshSelection(){
  document.querySelectorAll('[data-pick]').forEach(el=>el.setAttribute('aria-pressed',String(selected.has(el.dataset.pick))));
  $('#cook').textContent=selected.size?'선택한 '+selected.size+'가지로 추천받기':'있는 재료로 추천받기';
}
function render(){
  $('#count').textContent=food.length;
  $('.stock').innerHTML=food.map(([name,qty,pic])=>
    `<button data-pick="${name}"><span class="plate"><img alt="" src="assets/food-${pic}.jpg">${check}</span><b>${name}</b><small>${qty}</small></button>`).join('');
  $('.jars').innerHTML=spices.map(name=>
    `<button data-pick="${name}"><span class="jar${name.length>3?' long':''}"><b>${name}</b>${check}</span></button>`).join('');
  $('#priority').innerHTML=food.filter(x=>x[3]).map(([name,qty,pic,expiry])=>
    `<button data-pick="${name}"><img alt="" src="assets/food-${pic}.jpg"><b>${name}</b><em>${qty}</em><small class="${expiry==='오늘까지'?'today':''}">${expiry}</small>${check}</button>`).join('');
  refreshSelection();
}
const doors=$('#doors'),shelves=$('#shelves'),front=$('#front'),tray=$('#tray');
function setDoors(open){
  doors.querySelectorAll('.left,.right').forEach(side=>side.getAnimations().forEach(anim=>anim.cancel()));
  doors.inert=open;
  shelves.inert=!open;
  doors.setAttribute('aria-expanded',String(open));
  (open?$('#close-doors'):doors).focus({preventScroll:true});
  $('main').scrollTop=0;
}
doors.onclick=()=>setDoors(true);
$('#close-doors').onclick=()=>setDoors(false);
function revealDrawer(){
  if(tray.inert)return;
  const main=$('main');
  const delta=front.getBoundingClientRect().bottom-main.getBoundingClientRect().bottom+8;
  if(delta>0)main.scrollTop+=delta;
}
function setTray(open){
  tray.inert=!open;
  front.setAttribute('aria-expanded',String(open));
  $('#front .handle span').textContent=open?'양념 서랍 닫기':'양념 서랍 열기';
  if(open)requestAnimationFrame(revealDrawer);
}
front.onclick=e=>{
  setTray(tray.inert);
  if(!e.detail&&!tray.inert)tray.querySelector('button').focus({preventScroll:true});
};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!dialog.open&&!tray.inert){
    setTray(false);
    front.focus({preventScroll:true});
  }
});
// Keep the front in reach as the tray moves, including on short screens.
new ResizeObserver(revealDrawer).observe(tray);
$('main').onclick=e=>{
  const pick=e.target.closest('[data-pick]');
  if(!pick)return;
  const name=pick.dataset.pick;
  if(selected.has(name))selected.delete(name);else selected.add(name);
  refreshSelection();
};
const dialog=$('#sheet');
function show(title,html){
  $('#sheet-title').textContent=title;
  $('#choices').innerHTML=html;
  dialog.showModal();
}
$('#dismiss').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog&&e.clientY<dialog.getBoundingClientRect().top)dialog.close()};
const extra=[['달걀','6개','eggs'],['버섯','3개','mushroom'],['마늘','1통','garlic'],['설탕'],['고추장'],['후추']];
$('#add').onclick=()=>{
  const options=extra.filter(([name])=>!spices.includes(name)&&!food.some(f=>f[0]===name));
  show('재료 추가',options.length?options.map(([name,qty])=>
    `<button data-add="${name}">${name} ${qty||''}<small>${qty?'식재료':'양념 서랍'} ＋</small></button>`).join(''):'예시 재료를 모두 넣었어요.');
};
$('#choices').onclick=e=>{
  const add=e.target.closest('[data-add]');
  if(!add)return;
  const entry=extra.find(([name])=>name===add.dataset.add);
  dialog.close();
  if(entry[1]){
    food.push(entry);
    render();
    setDoors(true);
    $('.stock button:last-child').scrollIntoView({block:'nearest'});
  }else{
    spices.push(entry[0]);
    render();
    setTray(true);
  }
};
const recipes=[
  ['버섯 달걀볶음','15분','버섯 달걀 마늘 대파 소금 후추'],
  ['고추장 감자조림','25분','고추장 감자 양파 설탕 진간장 마늘'],
  ['간장 닭다리구이','25분','닭다리살 대파 양파 진간장 참기름 설탕'],
  ['두부조림','20분','두부 양파 대파 진간장 고춧가루 참기름'],
  ['감자 된장국','25분','감자 된장 두부 양파 대파'],
  ['콩나물무침','10분','콩나물 대파 참기름 소금 고춧가루'],
  ['새콤한 양파절임','10분','양파 식초 진간장 설탕']
];
$('#cook').onclick=()=>{
  const names=selected.size?[...selected]:[...food.map(f=>f[0]),...spices];
  const ranked=recipes.map(([name,time,list])=>({name,time,used:names.filter(n=>list.split(' ').includes(n))}))
    .filter(r=>r.used.length).sort((a,b)=>b.used.length-a.used.length);
  const matches=ranked.filter(r=>r.used.length===ranked[0].used.length).slice(0,3);
  show('추천 메뉴',matches.length?matches.map(r=>`<article><div><b>${r.name}</b><br><small>${r.used.join(' · ')}</small></div><small>${r.time}</small></article>`).join(''):
    '<p>이 양념으로 만드는 예시 메뉴가 없어요. 다른 재료도 골라 보세요.</p>');
};
render();
// The very first visit demonstrates the motion. No tap is required.
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!sessionStorage.getItem('cabinet-seen')){
  sessionStorage.setItem('cabinet-seen','1');
  for(const side of doors.querySelectorAll('.left,.right')){
    side.animate([{transform:'rotateY(0)'},{transform:getComputedStyle(side).transform}],
      {duration:530,easing:'cubic-bezier(.32,.04,.2,1)'});
  }
}
