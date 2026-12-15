import {example,spices,day,ymd} from './food.js';
import {btn,esc,icon,only} from './marks.js';
import {frame,findRecipe,jarFor,need,pages} from './kitchen.js';
import {fonts,queryResults,sheet} from './sheets.js';

const $=s=>document.querySelector(s);
const stage=$('#stage'),dialog=$('#sheet'),bar=$('#toolbar'),notice=$('#notice');
const storage='hankki-moon-preview-1';
const fresh=page=>({page,slide:0,filter:'all',fold:[],innerX:0,open:false,reveal:false});
const wide=matchMedia('(min-width:1130px)'),desk=matchMedia('(min-width:780px)');
const route=()=>Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1):'';
const defaultPage=()=>route()||'spice';
let selection={picked:new Set(),custom:[]};
let db,panes=[],stack=[],owner=0,timer,previousFocus;
try{db=JSON.parse(localStorage.getItem(storage))}catch{}
if(!Array.isArray(db?.foods)||!Array.isArray(db?.jars))db=example();
const id=()=>Math.random().toString(36).slice(2,11);
function notify(msg){
  clearTimeout(timer);notice.textContent=msg;notice.classList.add('show');
  timer=setTimeout(()=>notice.classList.remove('show'),2100);
}
function store(){
  try{localStorage.setItem(storage,JSON.stringify(db))}
  catch{notify('이 브라우저에서는 새로고침하면 변경 내용이 사라져요.')}
}
function setFont(){
  document.documentElement.dataset.title=db.font;
  document.documentElement.dataset.ink=db.ink;
}
function toolbar(){
  const multi=desk.matches&&!route();
  bar.innerHTML=`<div class="board-name"><h1>달항아리 찬장</h1><span>우리집 한끼 시안</span></div>
    <div class="modes">
      ${btn('multi',icon('compare')+'나란히','',`aria-pressed="${multi}"`)}
      ${btn('single',icon('single')+'한 화면','',`aria-pressed="${!multi}"`)}
    </div>
    <div class="bar-actions">${btn('fonts',icon('settings')+'글씨 비교','font-link') }${only('reset','reset','처음으로')}</div>`;
}
function layout(){
  if(dialog.open)close();
  const map=desk.matches&&!route()?(wide.matches?['home','pantry','spice']:['home','spice']):[defaultPage()];
  panes=map.map(fresh);owner=panes.length-1;
  stage.dataset.count=panes.length;
  toolbar();
  stage.innerHTML=panes.map((p,k)=>`<section class="phone" data-k="${k}"></section>`).join('');
  if(panes.length===1&&desk.matches){
    stage.insertAdjacentHTML('afterbegin',`<nav class="jump" aria-label="화면 선택">${['home','pantry','spice'].map((n,i)=>btn('go|'+n,icon(['home','fridge','door'][i])+pages[n],'',`aria-pressed="${n===panes[0].page}"`)).join('')}</nav>`);
  }
  paint();
}
const box=k=>stage.querySelector('[data-k="'+k+'"]');
function draw(k,reset=false){
  const p=panes[k],el=box(k);
  const pos=reset?0:el.querySelector('.scroll-view')?.scrollTop||0;
  const offset=reset?0:el.querySelector('.food-rail,.front-grid')?.scrollLeft||0;
  el.dataset.page=p.page;el.setAttribute('aria-label',pages[p.page]);
  el.innerHTML=frame(db,p);p.reveal=false;
  const view=el.querySelector('.scroll-view');view.scrollTop=pos;
  const row=el.querySelector('.food-rail,.front-grid');
  if(row){row.scrollLeft=offset;draggable(row)}
  const inner=el.querySelector('.inner-rail');
  if(inner){
    inner.scrollLeft=p.innerX;
    inner.addEventListener('scroll',()=>p.innerX=inner.scrollLeft,{passive:true});
    draggable(inner);
  }
  const hero=el.querySelector('.hero-rail');
  if(hero){
    const sync=()=>{
      p.slide=Math.min(2,Math.max(0,Math.round(hero.scrollLeft/Math.max(hero.clientWidth,1))));
      el.querySelectorAll('.dot').forEach((n,i)=>n.setAttribute('aria-pressed',String(i===p.slide)));
    };
    hero.scrollLeft=hero.clientWidth*p.slide;
    hero.addEventListener('scroll',sync,{passive:true});
    hero.addEventListener('keydown',e=>{
      if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(k,p.slide+(e.key==='ArrowRight'?1:-1))}
    });
    draggable(hero,true,k);
  }
}
function move(k,i){
  const target=Math.min(2,Math.max(0,i)),hero=box(k).querySelector('.hero-rail');
  hero?.scrollTo({left:target*hero.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
function draggable(row,snap=false,k){
  let start=null,stop=false;
  row.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button===0){
      stop=false;start={x:e.clientX,scroll:row.scrollLeft};
    }
  });
  row.addEventListener('pointermove',e=>{
    if(!start||!e.buttons)return;
    const dx=start.x-e.clientX;
    if(Math.abs(dx)>5||stop){
      if(!stop){stop=true;row.setPointerCapture(e.pointerId);row.classList.add('dragging')}
      row.scrollLeft=start.scroll+dx;
    }
  });
  const done=e=>{
    if(stop&&start){
      const dx=start.x-e.clientX;
      if(snap)move(k,Math.round(start.scroll/row.clientWidth)+(Math.abs(dx)>36?Math.sign(dx):0));
      row.classList.remove('dragging');
      setTimeout(()=>stop=false,40);
    }
    start=null;
  };
  row.addEventListener('pointerup',done);row.addEventListener('pointercancel',done);
  row.addEventListener('pointerleave',e=>{if(!stop)start=null});
  row.addEventListener('click',e=>{if(stop){e.preventDefault();e.stopPropagation()}},true);
}
function paint(){setFont();panes.forEach((p,k)=>draw(k))}
function go(page,k=owner){
  if(dialog.open)close();
  if(panes.length===1&&page!==defaultPage()){
    location.hash=page;return;
  }
  if(panes[k].page!==page)panes[k]=fresh(page);
  draw(k,true);
}
function refresh(){
  const current=stack.at(-1);
  if(!current)return;
  const spec=sheet(db,...current,selection);
  if(!spec)return close();
  const [title,inside]=spec;
  dialog.dataset.type=current[0];
  dialog.innerHTML=`<header class="sheet-head">${stack.length>1?btn('back','이전','text return'):''}<h2 id="sheet-title">${esc(title)}</h2>${only('close','close','닫기')}</header><div class="sheet-body">${inside}</div>`;
  if(!dialog.open)dialog.showModal();
  dialog.querySelector('[autofocus]')?.focus();
}
function open(type,key='',extra=''){
  if(!dialog.open)stack=[];
  if(type==='addJar')selection={picked:new Set(),custom:[]};
  stack.push([type,key,extra]);refresh();
}
function restoreFocus(){
  if(!previousFocus)return;
  const target=[...box(owner)?.querySelectorAll('[data-act]')||[]].find(e=>e.dataset.act===previousFocus);
  target?.focus({preventScroll:true});previousFocus=null;
}
function close(){stack=[];dialog.close();restoreFocus()}
function back(){stack.pop();stack.length?refresh():close()}
dialog.addEventListener('cancel',e=>{e.preventDefault();back()});
dialog.addEventListener('click',e=>{
  if(e.target===dialog){
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
  }
});
function update(message='',mode='close'){
  const y=dialog.querySelector('.sheet-body')?.scrollTop||0;
  const here=document.activeElement?.dataset.act;
  store();paint();
  if(dialog.open){
    if(mode==='back')back();
    else if(mode==='stay'){
      refresh();const body=dialog.querySelector('.sheet-body');if(body)body.scrollTop=y;
      if(here)[...dialog.querySelectorAll('button')].find(b=>b.dataset.act===here)?.focus({preventScroll:true});
    }else close();
  }else if(here){
    [...box(owner).querySelectorAll('button')].find(b=>b.dataset.act===here)?.focus({preventScroll:true});
  }
  if(message)notify(message);
}
function buy(name,kind){
  if(db.bag.some(x=>x.name===name&&!x.done))return false;
  db.bag=db.bag.filter(x=>x.name!==name);
  db.bag.push({id:id(),name,kind,done:false});return true;
}
function putJar(name){
  const j=jarFor(db,name);
  if(j){if(j.level!==2)return false;j.level=0}
  else db.jars.push({id:id(),name,level:0});
  db.bag=db.bag.filter(x=>x.name!==name);
  return true;
}
function error(t){
  const el=dialog.querySelector('.form-error');if(el)el.textContent=t;
}
function addSeason(names){
  let last=0;
  for(const name of names){
    if(putJar(name))last=db.jars.filter(j=>j.level!==2).findIndex(j=>j.name===name);
  }
  for(const p of panes)if(p.page==='spice'&&last>=6){p.open=true;p.innerX=last*1000}
  update(names.length===1?names[0]+' 추가':names.length+'개 추가');
}
function selectSeason(name){
  if(jarFor(db,name)?.level<2)return error('이미 찬장에 있어요.');
  const field=dialog.querySelector('input');
  const y=dialog.querySelector('.sheet-body').scrollTop;
  const userEntry=document.activeElement===field||!spices.includes(name)&&!selection.custom.includes(name);
  if(selection.picked.has(name))selection.picked.delete(name);
  else{
    selection.picked.add(name);
    if(!spices.includes(name)&&!selection.custom.includes(name))selection.custom.unshift(name);
  }
  refresh();
  dialog.querySelector('.sheet-body').scrollTop=userEntry?0:y;
  dialog.querySelector('[data-act="selectJar|'+encodeURIComponent(name)+'"]')?.focus({preventScroll:!userEntry});
}
function helperBag(){
  for(const x of db.bag.filter(x=>x.done)){
    if(x.kind==='jar'||jarFor(db,x.name)||spices.includes(x.name)){
      const j=jarFor(db,x.name);
      if(j)j.level=0;
      else db.jars.push({id:id(),name:x.name,level:0});
    }else if(!db.foods.some(f=>f.name===x.name)){
      db.foods.push({id:id(),name:x.name,amount:'',due:null,place:0});
    }
  }
  db.bag=db.bag.filter(x=>!x.done);
  update('장본 것들을 채웠어요.');
}
document.addEventListener('click',e=>{
  const control=e.target.closest('[data-act]');if(!control)return;
  const el=control.closest('.phone');
  if(el){owner=Number(el.dataset.k);previousFocus=control.dataset.act}
  const [act,key,extra]=control.dataset.act.split('|'),p=panes[owner];
  const j=db.jars.find(x=>x.id===key),f=db.foods.find(x=>x.id===key);
  switch(act){
    case 'multi': if(route())location.hash='';else layout();break;
    case 'single': if(!route())location.hash=panes[owner].page;break;
    case 'go':go(key);break;
    case 'close':close();break;
    case 'back':back();break;
    case 'slide':move(owner,+key);break;
    case 'fridgeDoor':{
      p.open=!p.open;p.reveal=p.open;p.filter='all';p.fold=[];draw(owner,true);
      box(owner).querySelector('.door-link').focus({preventScroll:true});break;
    }
    case 'door':{
      p.open=!p.open;const phone=box(owner);
      const inner=phone.querySelector('.inside');
      inner.classList.toggle('is-open',p.open);
      const leaves=inner.querySelector('.peony-doors');
      leaves.inert=p.open;leaves.setAttribute('aria-hidden',String(p.open));
      inner.querySelector('.hidden-shelf').inert=!p.open;
      const t=phone.querySelector('.door-link');
      t.innerHTML=icon('door')+(p.open?'문 닫기':'문 열기')+t.querySelector('span').outerHTML;
      t.setAttribute('aria-expanded',String(p.open));t.focus({preventScroll:true});break;
    }

    case 'fold':p.fold=p.fold.includes(+key)?p.fold.filter(k=>k!==+key):[...p.fold,+key];draw(owner);break;
    case 'filter':p.reveal=!p.open;p.open=true;p.filter=p.filter===key?'all':key;p.fold=[];draw(owner,true);break;
    case 'save':{
      const removing=db.saved.includes(key);
      db.saved=removing?db.saved.filter(x=>x!==key):[key,...db.saved];
      update(removing?'저장 취소':'우리집 손맛에 저장','stay');break;
    }
    case 'level':if(j){j.level=+extra;update('', 'stay')}break;
    case 'deleteJar':db.jars=db.jars.filter(x=>x.id!==key);update('찬장에서 뺐어요.');break;
    case 'pin':if(j){db.jars=[j,...db.jars.filter(x=>x!==j)];update('', 'stay')}break;
    case 'selectJar':selectSeason(decodeURIComponent(key));break;
    case 'insertJars':if(selection.picked.size)addSeason([...selection.picked]);break;
    case 'pickJar':if(spices[+key])addSeason([spices[+key]]);break;
    case 'buyFood':case 'buyJar':{
      const item=j||f;if(!item)break;
      if(buy(item.name,j?'jar':'food'))update(item.name+' 장보기 추가');else open('bag');break;
    }
    case 'part':{
      const name=decodeURIComponent(extra);
      if(buy(name,spices.includes(name)?'jar':'food'))update('장보기 추가','stay');else open('bag');break;
    }
    case 'need':need(db,findRecipe(key)).forEach(n=>buy(n,'jar'));update('','close');open('bag');break;
    case 'showSpice':go('spice');break;
    case 'date':dialog.querySelector('[name="date"]').value=key===''?'':ymd(day()+Number(key));break;
    case 'deleteFood':db.foods=db.foods.filter(x=>x.id!==key);update('냉장고에서 뺐어요.');break;
    case 'pack':{
      const x=db.bag.find(v=>v.id===key);if(x)x.done=!x.done;update('','stay');break;
    }
    case 'unbag':db.bag=db.bag.filter(x=>x.id!==key);update('','stay');break;
    case 'unpack':helperBag();break;
    case 'people':db.servings=Math.min(8,Math.max(1,db.servings+Number(key)));update();break;
    case 'record':{
      const recent=db.history.find(h=>h.id===key&&h.day===day());
      if(recent)db.history=db.history.filter(x=>x!==recent);
      else db.history.unshift({id:key,day:day()});
      update(recent?'기록 취소':'먹은 기록에 추가');break;
    }
    case 'choose':db[key]=extra;update('','stay');break;
    case 'copy':{
      const text=`우리집 한끼 · 제목 ${fonts.font[db.font]}, 항아리 ${fonts.ink[db.ink]}, 로고 동해독도, 본문 원티드 산스`;
      navigator.clipboard?.writeText(text).then(()=>{control.textContent='복사했어요'}).catch(()=>{control.textContent='복사 실패'});
      if(!navigator.clipboard)control.textContent='복사 불가';break;
    }
    case 'confirmReset':db=example();store();close();layout();notify('처음 상태로 돌아왔어요.');break;
    default:open(act,key,extra);
  }
});
dialog.addEventListener('input',e=>{if(e.target.id==='lookup')dialog.querySelector('.results').innerHTML=queryResults(db,e.target.value)});
dialog.addEventListener('submit',e=>{
  e.preventDefault();
  const form=e.target,{name:raw,amount,place,date}=Object.fromEntries(new FormData(form)),name=raw?.trim();
  if(!name)return error('이름을 적어 주세요.');
  switch(form.dataset.form){
    case 'food':{
      const key=form.dataset.id;
      const item={id:key||id(),name,amount:amount.trim(),place:+place,due:date?Math.floor(Date.parse(date+'T00:00:00Z')/86400000):null};
      if(key)db.foods=db.foods.map(f=>f.id===key?item:f);else db.foods.push(item);
      panes.forEach(p=>{if(p.page==='pantry'){p.open=true;p.filter='all';p.fold=p.fold.filter(k=>k!==item.place)}});
      update(name+' 저장');break;
    }
    case 'bag':if(buy(name,spices.includes(name)?'jar':'food'))update('','stay');else error('이미 목록에 있어요.');break;
    case 'newJar':selectSeason(name);break;
  }
});
window.addEventListener('hashchange',layout);
for(const m of [wide,desk])m.addEventListener('change',layout);
window.addEventListener('storage',e=>{
  if(e.key===storage&&e.newValue&&!dialog.open){try{db=JSON.parse(e.newValue);paint()}catch{}}
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!dialog.open)paint()});
layout();
