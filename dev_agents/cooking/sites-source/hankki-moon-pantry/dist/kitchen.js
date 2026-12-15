import {day,places,productPhotos,recipes} from './food.js';
import {art,btn,esc,icon,jar,only} from './marks.js';

export const pages={home:'오늘 한끼',pantry:'식재료',spice:'양념',history:'먹은 기록',saved:'우리집 손맛',family:'우리 가족'};
export const left = f=>f.due==null?null:f.due-day();
export const findRecipe=id=>recipes.find(r=>r.id===id);
export const jarFor=(db,n)=>db.jars.find(j=>j.name===n);
export const need=(db,r)=>r.spice.filter(([n])=>![0,1].includes(jarFor(db,n)?.level)).map(([n])=>n);
export const hasJar=j=>j.level!==2;
export const ingredient=(n,cls='')=>Object.hasOwn(productPhotos,n)
  ?`<img class="food-shot ${cls}" loading="lazy" src="assets/ingredients/${productPhotos[n]}.jpg" alt="" draggable="false">`
  :`<span class="food-shot initial ${cls}">${esc(n.slice(0,2))}</span>`;
export function stamp(f){
  const d=left(f);
  const word=d===null?'기한 없음':d===0?'오늘':d>0?'D-'+d:'기한 지남';
  return `<span class="expiry ${d===null?'':d<0?'past':d<=3?'soon':d<=7?'week':''}">${word}</span>`;
}
const clock=(r,n)=>`<span class="time">${icon('time')}${r.min}분 · ${n}인분</span>`;
export const saveButton=(db,r)=>{
  const on=db.saved.includes(r.id);
  return only('save|'+r.id,'bookmark',r.name+(on?' 저장 취소':' 저장'),'save',`aria-pressed="${on}"`);
};
const order=(a,b)=>{
  const rank=f=>left(f)===null?1e6:left(f)<0?1e5:left(f);
  return rank(a)-rank(b)
};
const chip=(f,mode)=>btn(mode+'|'+f.id,ingredient(f.name)+`<b>${esc(f.name)}</b>`+stamp(f),'ingredient');
const nav=[['home','home','오늘 한끼'],['pantry','fridge','냉장고'],['history','history','먹은 기록'],['saved','saved','우리집 손맛'],['family','family','우리 가족']];
const notification=db=>db.bag.some(x=>!x.done);
export function frame(db,p){
  const content={home,pantry,spice,history,saved,family}[p.page](db,p);
  return `<header class="app-head">
    ${btn('go|home','<img src="assets/moon.svg" width="31" height="31" alt="">우리집 한끼','brand','aria-label="우리집 한끼 홈"')}
    ${only('fonts','settings','글씨 비교','mobile-settings')}
    ${only('search','search','검색')}
    ${only('bag','bag','장보기',notification(db)?'has-bag':'')}
  </header>
  <div class="scroll-view" tabindex="0" role="region" aria-label="${pages[p.page]} 내용">${content}</div>
  <nav class="dock" aria-label="메뉴">${nav.map(([to,g,label])=>btn('go|'+to,icon(g)+label,'nav-item',(p.page===to||to==='pantry'&&p.page==='spice')?'aria-current="page"':'')).join('')}</nav>`;
}
function tabs(db,spicy){
  return `<div class="pantry-tabs">
    ${[['pantry','식재료',db.foods.length],['spice','양념',db.jars.filter(hasJar).length]].map(([id,text,count])=>btn('go|'+id,`${text} <span>${count}</span>`,'tab',`aria-pressed="${spicy===(id==='spice')}"`)).join('')}
    ${btn(spicy?'addJar':'addFood',icon('plus')+'추가','add','aria-label="'+(spicy?'양념':'식재료')+' 추가"')}
  </div>`;
}
export const miniCard=(db,r)=>`<article class="mini">${btn('dish|'+r.id,art(r)+`<strong>${r.name}</strong>`+clock(r,db.servings),'mini-main')}${saveButton(db,r)}</article>`;
const heading=(title,action='',label='')=>`<div class="row heading"><h2>${title}</h2>${action?btn(action,label,'text'):''}</div>`;
function home(db,p){
  const priority=db.foods.slice().sort(order);
  const lead=recipes.slice(0,3);
  return `<section class="feature" aria-label="추천 요리">
    <div class="rail hero-rail" tabindex="0" aria-label="추천 세 가지">
      ${lead.map((r,i)=>{
        const f=priority.find(item=>left(item)!==null&&left(item)>=0&&r.foods.some(([n])=>item.name===n));
        const missing=need(db,r);
        return `<article class="slide">
          ${btn('dish|'+r.id,art(r)+'<span class="credit">AI 예시</span>','picture','aria-label="'+r.name+' 레시피"')}
          <div class="title-row">${btn('dish|'+r.id,r.name,'title-link') }${saveButton(db,r)}</div>
          <div class="details">${clock(r,db.servings)}${f?`<span class="due">${esc(f.name)} ${stamp(f)}</span>`:''}</div>
          ${btn('recipeJars|'+r.id,`<img src="assets/jar.png" alt="">${missing.length?'부족한 양념 · '+missing.join(', '):r.spice.map(([n])=>n).join(' · ')}<span>${missing.length?'담기':icon('check')+'있음'}</span>`,'season-line'+(missing.length?' needed':''),'aria-label="'+r.name+' 양념 확인"')}
        </article>`;
      }).join('')}
    </div>
    <div class="dots">${lead.map((r,i)=>btn('slide|'+i,'','dot',`aria-label="${i+1}번째 추천 ${r.name}" aria-pressed="${p.slide===i}"`)).join('')}</div>
  </section>
  ${priority.length?`<section class="first-use">${heading('먼저 쓸 재료','go|pantry','냉장고')}
    <div class="rail food-rail">${priority.map(f=>chip(f,'food')).join('')}</div></section>`:''}
  ${heading('30분 이내','quick','전체 보기')}
  <div class="dish-grid">${recipes.slice(3).map(r=>miniCard(db,r)).join('')}</div>`;
}
function fullPantryAction(db){
  return btn(db.foods.length?'filter|all':'addFood',db.foods.length?'전체 보기':'식재료 추가','full secondary below');
}
function pantry(db,p){
  const groups=[['3','3일 이내'],['7','7일 이내']];
  const match=(f,d)=>d==='all'||left(f)!==null&&left(f)>=0&&left(f)<=+d;
  const filtered=db.foods.filter(f=>match(f,p.filter));
  const doors=`<i class="leaf left-door"></i><i class="leaf right-door"></i>`;
  const top=`${tabs(db,false)}<div class="expiry-filters">
    ${btn('fridgeDoor',icon('door')+(p.open?'문 닫기':'문 열기'),'door-link',`aria-expanded="${p.open}"`)}
    ${groups.map(([val,label])=>btn('filter|'+val,`${label} <span>${db.foods.filter(f=>match(f,val)).length}</span>`,'filter f'+val,`aria-pressed="${p.filter===val}"`)).join('')}
  </div>`;
  if(!p.open){
    const first=db.foods.filter(f=>left(f)!==null&&left(f)>=0).sort(order).slice(0,4);
    return `${top}<div class="furniture moon-door">
      ${btn('fridgeDoor',doors,'peony-doors','aria-label="달밤의 학 자개문 열기"')}
    </div>
    ${first.length?`<section class="front-items">${heading('먼저 쓸 재료','filter|all','전체 보기')}
      <div class="front-grid rail" aria-label="먼저 쓸 재료" tabindex="0">${first.map(f=>btn('food|'+f.id,ingredient(f.name)+`<b>${esc(f.name)}</b>`+stamp(f),'front-item')).join('')}</div></section>`:fullPantryAction(db)}
    ${db.foods.length?btn('fromFood','냉장고 재료로 요리 찾기','full dark below'):''}`;
  }
  return `${top}<div class="cupboard-open">
  ${p.reveal?`<div class="reveal moon-door" aria-hidden="true">${doors}</div>`:''}
  ${p.filter!=='all'?btn('filter|all','전체 보기 · '+db.foods.length,'text see-all'):''}
  ${filtered.length?`<div class="cooler">${places.map((label,k)=>{
    const items=filtered.filter(f=>f.place===k);
    if(!items.length)return '';
    const expanded=!p.fold.includes(k);
    const rows=[];
    for(let i=0;i<items.length;i+=4) rows.push(`<div class="fridge-row">${items.slice(i,i+4).map(f=>chip(f,'food')).join('')}</div>`);
    return `<section class="compartment">
      ${btn('fold|'+k,icon(['upper','lower','ice','room'][k])+label+`<span>${items.length}</span>`+icon(expanded?'minus':'plus'),'compartment-label',`aria-expanded="${expanded}"`)}
      ${expanded?rows.join(''):''}</section>`;
  }).join('')}</div>${btn('fromFood','냉장고 재료로 요리 찾기','full dark below')}`:
  `<div class="empty">${db.foods.length?'이 기간에 해당하는 재료가 없어요.':'냉장고가 비었어요.'}${btn(db.foods.length?'filter|all':'addFood',db.foods.length?'전체 보기':'식재료 추가','secondary')}</div>`}</div>`;
}
const shelfJar=j=>btn('jar|'+j.id,jar(j.name),'shelf-jar'+(j.level===1?' low':''),`aria-label="${esc(j.name)}${j.level===1?', 조금 남음':''}"`);
function shelf(jars,count=3){
  return `<div class="pot-row" style="--slots:${Math.min(count,jars.length+1)}">${jars.map(shelfJar).join('')}${jars.length<count?btn('addJar',icon('plus'),'pot-space','aria-label="빈자리에 양념 추가"'):''}</div>`;
}
function spice(db,p){
  const owned=db.jars.filter(hasJar),front=owned.slice(0,6),inside=owned.slice(6),low=db.jars.filter(j=>j.level>0);
  return `${tabs(db,true)}
    <div class="cabinet-top">
      ${btn('door',icon('door')+(p.open?'문 닫기':'문 열기')+`<span>안쪽 ${inside.length}개</span>`,'door-link',`aria-expanded="${p.open}"`)}
      ${btn('arrange','진열 순서','text')}
    </div>
    <section class="furniture" aria-label="자개 찬장">
      <div class="inside ${p.open?'is-open':''}">
        <div class="hidden-shelf" ${p.open?'':'inert'}>
          ${inside.length>3?`<div class="pot-row rail inner-rail" role="group" aria-label="안쪽 양념" tabindex="0">${inside.map(shelfJar).join('')}</div>`:shelf(inside)}
        </div>
        ${btn('door','<i class="leaf left-door"></i><i class="leaf right-door"></i>','peony-doors',`aria-label="모란 자개문 열기" ${p.open?'inert aria-hidden="true"':''}`)}
      </div>
      <div class="open-shelves">
        ${shelf(front.slice(0,3))}
        ${front.length>3?shelf(front.slice(3,6)):''}
      </div>
    </section>
    ${low.length?`<section class="restock">${low.map(j=>`<div class="row shortage">
      ${btn('jar|'+j.id,`<span class="level-mark"></span><strong>${esc(j.name)}</strong><span>${j.level===1?'조금 남음':'다 씀'}</span>`,'low-jar')}
      ${db.bag.some(x=>!x.done&&x.name===j.name)?btn('bag',icon('check')+'장보기','text'):btn('buyJar|'+j.id,icon('plus')+'장보기','text')}</div>`).join('')}</section>`:''}
    ${btn('fromSpice','이 양념으로 요리 찾기','full dark below')}`;
}
export function recipeRow(r,label=''){
  return btn('dish|'+r.id,`${art(r)}<span><strong>${r.name}</strong><small>${esc(label||r.min+'분')}</small></span>`,'recipe-row');
}
function history(db){
  return `${heading('먹은 기록') }${db.history.length?db.history.map(t=>recipeRow(findRecipe(t.id),t.day===day()?'오늘':t.day===day()-1?'어제':(day()-t.day)+'일 전')).join(''):'<p class="empty">아직 기록이 없어요.</p>'}${btn('go|home','오늘 한끼','full secondary below')}`;
}
function saved(db){
  return `${heading('우리집 손맛')}${db.saved.length?`<div class="dish-grid">${db.saved.map(id=>miniCard(db,findRecipe(id))).join('')}</div>`:'<p class="empty">저장한 요리가 없어요.</p>'}
  ${btn('quick','레시피 보기','full secondary below')}`;
}
function family(db){
  return `${heading('우리 가족')}<section class="servings">
    <div class="row"><strong>한 끼 분량</strong><div class="counter">
    ${only('people|-1','minus','인분 줄이기','',db.servings<=1?'disabled':'')}<b>${db.servings}인분</b>${only('people|1','plus','인분 늘리기','',db.servings>=8?'disabled':'')}</div></div>
    <p class="sub">레시피 재료의 양도 함께 바뀝니다.</p></section>
    ${btn('go|home','오늘 한끼','full dark below')}${btn('fonts','글씨 비교','full secondary below') }`;
}
