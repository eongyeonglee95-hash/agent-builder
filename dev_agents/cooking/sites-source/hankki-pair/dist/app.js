'use strict';
const $=(s,root=document)=>root.querySelector(s);
const all=(s,root=document)=>[...root.querySelectorAll(s)];
const icons={
  expand:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  search:'<circle cx="10" cy="10" r="6.8"/><path d="m15.4 15.4 5 5"/>',
  door:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18M8.5 11v2m7-2v2"/>',
  close:'<path d="M5 5l14 14M19 5 5 19"/>',
  reset:'<path d="M3 4v6h6M3.6 9a8.5 8.5 0 1 1 1.7 8.6"/>',
  check:'<path d="m5 12 5 5L20 7"/>',
  pot:'<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 12h2m16 0h2M3 7h18M10 4h4"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  plus:'<path d="M12 4v16M4 12h16"/>',
  edit:'<path d="M4 16 16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4"/>',
};
const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;
const tool=(action,glyph,label)=>`<button class="tool" data-action="${action}" aria-label="${label}" title="${label}">${icon(glyph)}</button>`;
const stage=$('#stage'),sheet=$('#sheet'),mobile=matchMedia('(max-width:859px)');
const panels=['door','today'],categories=['식재료','양념'],levels=['넉넉해요','적당해요','조금 남음','다 썼어요'];
const spices='간장 고추장 된장 소금 설탕 참기름 식초 고춧가루 후추 들기름 물엿 액젓 올리브유 굴소스 맛술 쌈장 카레가루 꿀 케첩 마요네즈'.split(' ');
const locationNames=['냉장','냉장','냉동','실온'];
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const key=s=>s.normalize('NFC').replace(/\s+/g,'').toLowerCase();
const short=(s,n=9)=>esc(s.length>n?s.slice(0,n-1)+'…':s);
const post=s=>{const c=s.charCodeAt(s.length-1)-44032;return c>=0&&c<=11171&&c%28&&c%28!==8?'으로':'로'};
const dateStr=(delta=0)=>{const d=new Date();d.setDate(d.getDate()+delta);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const days=i=>i.date?Math.round((Date.parse(i.date)-Date.parse(dateStr()))/86400000):Infinity;
const due=i=>days(i)<0?'기한 지남':days(i)===0?'오늘까지':days(i)===1?'내일까지':i.date?`${days(i)}일 남음`:'';
const reading=i=>i.spice?levels[i.level]:[locationNames[i.slot],i.qty,due(i)].filter(Boolean).join(' · ');
const available=i=>i.spice?i.level!==3:days(i)>=0;
const soon=i=>i.spice?i.level>=2:days(i)<=1;
function photo(i){
  if(i.spice){
    const len=i.name.length;
    const scale=len<4?32:len<7?Math.floor(87/len):17;
    return `<span class="photo jar" aria-hidden="true"><img src="assets/moon-jar.png" alt=""><span style="font-size:${scale}cqw">${short(i.name,12)}</span></span>`;
  }
  return `<span class="photo" aria-hidden="true">${Object.hasOwn(artwork,i.name)||Object.hasOwn(fresh,i.name)?cutout(i.name):`<img src="assets/bowl.svg" class="bowl" alt="">`}</span>`;
}
const check=`<span class="tick">${icon('check')}</span>`;
let sample=13,items=[],opened=true,focusId,solo='',anchor='door',draft=[],addingSpice=false,editMode=false;
let state={};
const group=spice=>items.filter(i=>i.spice===spice);
const byId=id=>items.find(i=>i.id===Number(id));
const match=name=>items.find(i=>key(name)===key(i.name));
const focusList=()=>group(false).sort((a,b)=>Number(available(b))-Number(available(a))||days(a)-days(b));
const focusItem=()=>byId(focusId)||focusList()[0];
const freshState=()=>({spice:false,filter:'전체',page:0,picked:new Set()});
function loadSample(n,reset=false){
  sample=n;
  state={door:freshState(),today:freshState()};
  let saved;
  try{if(!reset)saved=JSON.parse(sessionStorage.getItem('pair-'+n))}catch{}
  items=saved||[
    ...food.slice(0,n).map(({id,name,qty,slot,days})=>({id,name,qty,slot,date:days==null?'':dateStr(days),spice:false})),
    ...spices.slice(0,9).map((name,x)=>({id:x+100,name,level:x===1?2:x%2,spice:true}))
  ];
  focusId=focusList()[0]?.id;
  if(reset)persist();
}
function persist(){
  try{sessionStorage.setItem('pair-'+sample,JSON.stringify(items))}catch{}
}
function route(){
  const hash=location.hash.slice(1);
  if(sheet.open)sheet.close();
  $('#status').className='sr';
  if(hash==='closed')opened=false;
  if(['door','jars','spices','batch'].includes(hash))opened=true;
  if(['jars','spices','today-jars'].includes(hash)){
    const keys=hash==='spices'?panels:[hash==='jars'?'door':'today'];
    keys.forEach(k=>Object.assign(state[k],{spice:true,page:0,filter:'전체'}));
  }
  solo=['closed','door','jars','batch'].includes(hash)?'door':['today','today-jars','quick'].includes(hash)?'today':'';
  render();
  if(hash==='batch'||hash==='quick'){
    anchor=solo;
    startAdd();
  }
}
function current(k){
  const s=state[k];
  const list=group(s.spice);
  if(s.filter==='전체')return list;
  return list.filter(i=>i.spice?soon(i):locationNames[i.slot]===s.filter);
}
function picked(k){
  const selected=[...state[k].picked].map(byId).filter(i=>i&&available(i));
  const hero=focusItem();
  if(k==='today'&&hero&&available(hero)&&(!state.today.spice||state.today.include!==false))selected.unshift(hero);
  return selected;
}
const action=(a,label,cl='primary')=>`<button data-action="${a}" class="${cl}">${label}</button>`;
function categoryBar(k){
  const s=state[k];
  const tabs=categories.map((label,x)=>{
    const inTab=s.spice!==!!x&&[...s.picked].some(id=>byId(id)?.spice===!!x);
    return `<button data-kind="${x}" aria-pressed="${s.spice===!!x}">${label} <small>${group(!!x).length}</small>${inTab?'<i aria-label="선택함"></i>':''}</button>`;
  }).join('');
  const filter=k==='today'&&!s.spice?'':action('filter',esc(s.filter)+icon('down'),'filter');
  return `<div class="category" role="group" aria-label="종류">${tabs}${filter}</div>`;
}
function grid(k){
  const s=state[k],list=current(k);
  const pages=Math.ceil(list.length/9);
  s.page=Math.min(s.page,Math.max(0,pages-1));
  const tiles=list.map(i=>{
    const stamp=soon(i)?`<small class="attention">${i.spice?(i.level===3?'다 씀':'조금 남음'):due(i)}</small>`:'';
    return `<button class="tile" data-select="${i.id}" aria-pressed="${s.picked.has(i.id)}" aria-label="${esc(i.name+' '+reading(i))}">
      ${photo(i)}<span class="caption">${i.spice?'':`<b>${short(i.name,7)}</b>`}${stamp}</span>${check}</button>`;
  });
  let html='';
  for(let i=0;i<list.length;i+=9)html+=`<div class="page">${tiles.slice(i,i+9).join('')}</div>`;
  if(!list.length)return `<div class="empty-state">${s.filter==='전체'?'아직 담아 둔 '+(s.spice?'양념이':'재료가')+' 없어요.':'여기에 해당하는 항목이 없어요.'}${s.filter==='전체'?action('add',icon('plus')+' 추가하기','soft'):action('clear-filter','전체 보기','soft')}</div>`;
  return `<div class="rail">${html}</div>
    <div class="pages">${pages<2?'':pages<=5?Array.from({length:pages},(_,n)=>`<button aria-label="${n+1}쪽" data-page="${n}" aria-pressed="${s.page===n}"><span></span></button>`).join(''):
    action('pages',`<span>${s.page+1} / ${pages}</span>${icon('down')}`,'page-no')}</div>`;
}
function hero(){
  const item=focusItem();
  if(!item)return grid('today');
  const list=focusList(), set=list.slice(0,4);
  if(!set.includes(item))set[3]=item;
  const meta=[item.qty?short(item.qty,9):'',locationNames[item.slot],item.date?`<strong class="${soon(item)?'soon':''}">${due(item)}</strong>`:''].filter(Boolean);
  return `<div class="feature" aria-label="옆으로 넘겨 재료 보기">
      <div class="portrait ${Object.hasOwn(fresh,item.name)?'':'regular'}">${photo(item)}</div>
      <div class="feature-title"><h4>${short(item.name,10)}</h4>
        <button data-edit="${item.id}" aria-label="${esc(item.name)} 정보 수정">${meta.join('<i>·</i>')}${icon('edit')}</button>
      </div>
    </div>
    <div class="picks">${set.map(i=>`<button data-focus="${i.id}" aria-pressed="${i.id===item.id}" aria-label="${esc(i.name)}">${photo(i)}</button>`).join('')}</div>`;
}
function footer(k){
  const s=state[k],chosen=picked(k),num=chosen.length;
  let label=num===0||num===1&&chosen[0].name.length>6?'요리 찾기':num===1?esc(chosen[0].name)+post(chosen[0].name)+' 요리 찾기':`${num}개로 요리 찾기`;
  if(num===2&&chosen[0].name.length+chosen[1].name.length<=6)label=chosen.map(i=>esc(i.name)).join(' + ')+' 요리 찾기';
  if(k==='today'&&!s.spice&&focusItem()&&!available(focusItem()))label='기한 확인하기';
  return `<div class="actions">${action('add',icon('plus')+(s.spice?'양념 추가':'재료 추가'),'soft')}${action('cook',(!num?icon('pot'):'')+label)}</div>`;
}
function panel(k){
  const door=k==='door',s=state[k],i=focusItem();
  const title=door?'자개문':'오늘의 재료';
  const desc=door?'장 본 재료를 한 번에 담아요.':'먼저 쓸 재료를 보고 한 가지씩 더해요.';
  const head=door?'우리집 냉장고':s.spice?'함께 쓸 양념':'먼저 쓸 재료';
  const summary=!door&&s.spice&&i&&available(i)?action('include',photo(i)+short(i.name,8)+' 함께 쓰기'+check,'include'):'';
  const cabinet=door?`<button class="cabinet" data-action="open" ${opened?'inert':''} aria-label="자개문 열기">
    <span class="leaf"></span><span class="leaf"></span>
    <span class="calligraphy">우리집 냉장고</span><span class="open-label">${icon('door')} 문 열기</span></button>`:'';
  return `<section data-panel="${k}" class="${k}" aria-label="${title}">
    <div class="intro"><div><h2>${title}</h2><p>${desc}</p></div>${tool('expand',solo?'grid':'expand',solo?'두 안 비교':'이 시안만 보기')}</div>
    <div class="screen ${opened?'opened':''} ${s.spice?'spice':''}">
      <div class="inside ${door?'ivory':''}" ${door&&!opened?'inert':''}>
        <div class="heading"><h3>${head}</h3>${door?action('search',icon('search')+'관리','manage')+tool('shut','door','자개문 닫기'):action('search',icon('grid')+'전체 보기','all-stock')}</div>
        ${categoryBar(k)}${summary}${door||s.spice?grid(k):hero()}${footer(k)}
      </div>${cabinet}
    </div></section>`;
}
function render(){
  const show=solo?[solo]:mobile.matches?['door']:panels;
  $('#tabs').innerHTML=panels.map((k,n)=>`<a href="#${k}" ${show[0]===k?'aria-current="page"':''}>${n?'오늘의 재료':'자개문'}</a>`).join('');
  $('.counter').innerHTML=`예시 ${sample}개${icon('down')}`;
  $('[data-action="reset"]').innerHTML=icon('reset');
  all('[data-count]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.count)===sample));
  stage.classList.toggle('solo',!!solo);
  stage.innerHTML=show.map(panel).join('');
  for(const card of all('[data-panel]')){
    const k=card.dataset.panel,s=state[k],rail=$('.rail',card);
    if($('.include',card))$('.include',card).setAttribute('aria-pressed',s.include!==false);
    if(rail){
      rail.scrollLeft=s.page*rail.clientWidth;
      rail.onscroll=()=>{
        if(!rail.clientWidth)return;
        s.page=Math.round(rail.scrollLeft/rail.clientWidth);
        all('[data-page]',card).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.page===s.page));
        if($('.page-no span',card))$('.page-no span',card).textContent=`${s.page+1} / ${rail.children.length}`;
      };
    }
    const feature=$('.feature',card);
    if(feature){
      let x;
      feature.onpointerdown=e=>{if(!e.target.closest('button')){x=e.clientX;feature.setPointerCapture(e.pointerId)}};
      feature.onpointercancel=()=>x=null;
      feature.onpointerup=e=>{
        if(x!=null&&Math.abs(e.clientX-x)>36){
          const list=focusList();
          focusId=list[(list.indexOf(focusItem())+(e.clientX<x?1:-1)+list.length)%list.length].id;
          render();
        }
        x=null;
      };
    }
  }
}
function modal(title,body){
  sheet.className=anchor;
  sheet.innerHTML=`<header><h2 id="sheet-title">${title}</h2>${tool('close','close','닫기')}</header>${body}`;
  if(!sheet.open)sheet.showModal();
  else $('header .tool',sheet).focus({preventScroll:true});
  sheet.scrollTop=0;
}
function notify(text){
  const el=$('#status');
  el.textContent=text;
  el.className='toast';
  clearTimeout(notify.timer);
  notify.timer=setTimeout(()=>el.className='sr',2300);
}
function optionList(title,options,idx,data){
  modal(title,`<div class="results scroller">${options.map((label,n)=>`<button class="jump" data-${data}="${n}" aria-pressed="${n===idx}">${esc(label)}${n===idx?icon('check'):''}</button>`).join('')}</div>`);
}
const filters=()=>state[anchor].spice?['전체','부족한 양념']:['전체','냉장','냉동','실온'];
function searchBox(hint){
  return `<label class="query">${icon('search')}<input type="search" autocomplete="off" placeholder="${hint}" aria-label="${hint}" maxlength="16"></label>`;
}
function showItem(i){
  const s=state[anchor];
  Object.assign(s,{spice:i.spice,filter:'전체',page:Math.max(0,Math.floor(group(i.spice).indexOf(i)/9))});
  if(anchor==='today'&&!i.spice)focusId=i.id;
  sheet.close();
  render();
  const el=$(`[data-panel="${anchor}"] [data-select="${i.id}"]`);
  if(el){
    el.focus({preventScroll:true});
    el.classList.add('located');
    setTimeout(()=>el.classList.remove('located'),1800);
  }
}
function browse(){
  const spice=state[anchor].spice;
  const list=spice?group(true):focusList();
  modal(spice?'양념 관리':'식재료 관리',`${searchBox(spice?'양념 찾기':'재료 찾기')}<div class="results scroller"></div>
    <div class="actions">${action('add',icon('plus')+(spice?'양념 추가':'재료 추가'))}</div>`);
  const input=$('input',sheet);
  input.oninput=()=>{
    const result=$('.results',sheet);
    result.innerHTML=list.filter(i=>key(i.name).includes(key(input.value))).map(i=>`
      <div class="row">
        <button class="look" data-look="${i.id}">${photo(i)}<span class="desc"><b>${esc(i.name)}</b><span class="${soon(i)?'soon':''}">${esc(reading(i))}</span></span></button>
        <button class="tool" data-edit="${i.id}" aria-label="${esc(i.name)} 수정">${icon('edit')}</button>
      </div>`).join('')||'<p class="empty">아직 없는 항목이에요.</p>';
    result.scrollTop=0;
  };
  input.oninput();
}
function newEntry(name){
  const existing=match(name);
  if(existing)return {...existing};
  const ref=food.find(i=>key(i.name)===key(name));
  return addingSpice?{name,spice:true,level:0}:{name:ref?.name||name,spice:false,slot:ref?.slot??0,date:'',qty:''};
}
function quickFooter(){
  if(!draft.length)return '<button class="primary" disabled>한 가지를 골라 주세요</button>';
  const i=draft[0];
  return action('details',i.spice?'남은 양 설정':'수량·기한 입력','soft')+
    action('save',short(i.name,6)+' 바로 담기');
}
function quickAdd(query){
  const tab=categories.map((c,x)=>`<button data-addkind="${x}" aria-pressed="${!!x===addingSpice}">${c}</button>`).join('');
  modal('한 가지 바로 담기',`
    <div class="subtabs">${tab}</div>
    ${searchBox('이름 검색 또는 직접 입력')}
    <div class="results scroller quick"></div>
    <div class="actions fast-footer">${quickFooter()}</div>`);
  const input=$('input',sheet),result=$('.quick',sheet);
  input.value=query;
  const category=addingSpice?spices:food.map(i=>i.name);
  const existing=group(addingSpice).map(i=>i.name);
  const list=[...new Set([...category.filter(name=>!match(name)),...existing])];
  input.oninput=()=>{
    draft=[];
    $('.fast-footer',sheet).innerHTML=quickFooter();
    const q=input.value.trim();
    const options=list.filter(name=>key(name).includes(key(q)));
    if(q&&!options.some(x=>key(q)===key(x)))options.push(q);
    result.innerHTML=options.map(name=>{
      const i=newEntry(name);
      return `<button class="fast" data-choose="${esc(name)}" aria-pressed="false">
        ${photo(i)}<span><b>${esc(i.name)}</b><small>${i.id!=null?'이미 있어요 · 수정':!list.includes(name)?'직접 추가':i.spice?'넉넉해요':locationNames[i.slot]+' 보관'}</small></span>
        ${i.id!=null?icon('edit'):check}</button>`;
    }).join('');
    result.scrollTop=0;
  };
  input.oninput();
}
function catalog(query=''){
  if(anchor==='today')return quickAdd(query);
  const types=categories.map((cat,x)=>`<button data-addkind="${x}" aria-pressed="${!!x===addingSpice}">${cat}</button>`).join('');
  modal(addingSpice?'양념 추가':'재료 추가',`
    <div class="subtabs">${types}</div>
    ${searchBox('이름 검색 또는 직접 입력')}
    <div class="results scroller"></div>
    <div class="cart"></div><div class="actions"></div>`);
  const input=$('input',sheet),result=$('.results',sheet);
  input.value=query;
  const category=addingSpice?spices:food.map(i=>i.name);
  const options=[...new Set([...category,...group(addingSpice).map(i=>i.name)])];
  options.sort((a,b)=>Number(!!match(a))-Number(!!match(b)));
  input.oninput=()=>{
    const q=input.value.trim(),exact=match(q);
    let list=options.filter(name=>key(name).includes(key(q)));
    if(q&&exact&&!list.includes(exact.name))list.unshift(exact.name);
    if(q&&!exact&&!list.some(name=>key(name)===key(q)))list.push(q);
    const custom=q&&!exact&&!options.some(name=>key(name)===key(q));
    const draw=name=>{
      const entry=newEntry(name),has=entry.id!=null;
      return `<button data-choose="${esc(name)}" class="choice" aria-label="${esc(name)}${has?' 재고 수정':''}">
        ${photo(entry)}${entry.spice?'':`<span>${short(name,6)}</span>`}${has?'<small>수정</small>':''}${check}</button>`;
    };
    const existing=list.filter(name=>match(name));
    const fresh=list.filter(name=>!match(name)&&(!custom||q!==name));
    result.innerHTML=(fresh.length?`<p class="hint">여러 가지를 골라 담을 수 있어요.</p>
      <div class="catalog">${fresh.map(draw).join('')}</div>`:'')+
      (custom?`<button class="direct" data-choose="${esc(q)}">${icon('plus')}<span>‘${esc(q)}’ 직접 추가</span>${check}</button>`:'')+
      (existing.length?`<p class="hint">이미 있어요. 누르면 재고를 수정해요.</p><div class="catalog">${existing.map(draw).join('')}</div>`:'');
    result.scrollTop=0;
    updateCart();
  };
  input.oninput();
}
function updateCart(){
  if(anchor!=='door')return;
  for(const b of all('[data-choose]',sheet))b.setAttribute('aria-pressed',draft.some(i=>key(i.name)===key(b.dataset.choose)));
  $('.cart',sheet).innerHTML=draft.map((i,j)=>`<button data-remove="${j}">${esc(i.name)}${icon('close')}</button>`).join('');
  $('.cart',sheet).scrollLeft=$('.cart',sheet).scrollWidth;
  $('.actions',sheet).innerHTML=`<button class="primary" data-action="details" ${draft.length?'':'disabled'}>${draft.length?draft.length+'개 확인하기':'담을 항목을 골라 주세요'}</button>`;
}
function choose(name){
  if(anchor==='today'){
    draft=[newEntry(name)];
    if(draft[0].id!=null)return details();
    const selected=$('[data-choose][aria-pressed=true]',sheet);
    if(selected)selected.setAttribute('aria-pressed',false);
    all('[data-choose]',sheet).find(b=>b.dataset.choose===name)?.setAttribute('aria-pressed',true);
    $('.fast-footer',sheet).innerHTML=quickFooter();
    return;
  }
  const idx=draft.findIndex(i=>key(i.name)===key(name));
  const existing=match(name);
  if(existing&&idx<0){
    draft.push({...existing});
    details();
    return;
  }
  if(idx<0)draft.push(newEntry(name));
  else draft.splice(idx,1);
  updateCart();
}
function startAdd(){
  addingSpice=state[anchor].spice;
  editMode=false;
  draft=[];
  catalog(sheet.open?$('.query input',sheet)?.value||'':'');
}
function edit(i){
  addingSpice=i.spice;
  draft=[{...i}];
  editMode=true;
  details();
}
function details(){
  const only=draft.length===1,onlyEdit=only&&draft[0].id!=null;
  const fields=draft.map((i,n)=>{
    const controls=i.spice?levels.map((v,j)=>[j,v]):[[0,'냉장'],[2,'냉동'],[3,'실온']];
    const field=i.spice?'level':'slot';
    return `<fieldset data-idx="${n}">
      <div class="bar">${photo(i)}<div><b>${esc(i.name)}</b><small>${i.id!=null?'기존 재고 수정':i.spice?'남은 양':'보관 장소'}</small></div>
      ${only?'':`<button data-drop="${n}" class="tool" aria-label="목록에서 빼기">${icon('close')}</button>`}</div>
      <div class="options" role="group" aria-label="${i.spice?'남은 양':'보관 장소'}">${controls.map(([val,label])=>
        `<button data-field="${field}" data-value="${val}" aria-pressed="${i[field]===val||(val===0&&i.slot===1)}">${label}</button>`).join('')}</div>
      ${i.spice?'':`<div class="fields"><label>수량 <small>선택</small><input data-field="qty" value="${esc(i.qty)}" placeholder="예) 한 팩" maxlength="15"></label>
        <label>소비기한 <small>선택</small><input type="date" data-field="date" value="${i.date}"></label></div>`}
      </fieldset>`;
  }).join('');
  const title=onlyEdit?'재고 수정':only?(draft[0].spice?'양념 추가':'재료 추가'):`${draft.length}개 확인하기`;
  modal(title,`<div class="scroller editor">${fields}${onlyEdit?action('delete','목록에서 삭제','delete'):''}</div>
    <div class="actions">${editMode?'':action('back',anchor==='door'?'더 담기':'다시 선택','soft')}${action('save',onlyEdit?'변경 저장':only?'저장하기':`${draft.length}개 저장하기`)}</div>`);
}
function save(){
  let next=Math.max(120,...items.map(i=>i.id))+1;
  const entries=draft.map(i=>({...i,id:i.id??next++}));
  const added=entries.filter(i=>!byId(i.id));
  items=[...added,...items.map(i=>entries.find(d=>d.id===i.id)||i)];
  for(const d of entries){
    if(!available(d))panels.forEach(k=>state[k].picked.delete(d.id));
  }
  const first=entries[0];
  persist();
  showItem(first);
  notify(entries.length>1?`${entries.length}개를 저장했어요.`:`${first.name} 재고를 저장했어요.`);
}
function remove(){
  const i=draft[0];
  items=items.filter(x=>x.id!==i.id);
  panels.forEach(k=>state[k].picked.delete(i.id));
  persist();
  sheet.close();
  render();
  notify(`${i.name} 삭제 완료`);
}
function recipes(allItems=false){
  const chosen=allItems?[]:picked(anchor);
  const stocked=new Set(items.filter(available).map(i=>i.name));
  const results=ideas.filter(r=>chosen.length?chosen.every(i=>r.ingredients.includes(i.name)):r.ingredients.some(x=>stocked.has(x)&&food.some(f=>f.name===x)))
    .map(r=>({...r,missing:r.ingredients.filter(x=>!stocked.has(x))})).sort((a,b)=>a.missing.length-b.missing.length);
  const ingredients=chosen.map(i=>`<button data-unpick="${i.id}" ${anchor==='today'&&!i.spice?'disabled':''}>${photo(i)}${esc(i.name)}${anchor==='today'&&!i.spice?'':icon('close')}</button>`).join('');
  const recipes=results.map(({title,time,ingredients,missing,image,method})=>`<details>
    <summary>${image?`<img src="assets/meals/${image}" alt="">`:photo({name:ingredients[0]})}
      <span><b>${title}</b><small>${time}분 · ${missing.length?'더 필요한 재료 '+missing.length+'개':'집에 있는 재료로 가능'}</small></span>${icon('down')}</summary>
    <p>${ingredients.join(' · ')}</p>${missing.length?`<p class="missing">더 필요해요 · ${missing.join(', ')}</p>`:''}
    <p>${method}</p></details>`).join('');
  modal('요리 찾기',`${chosen.length?`<div class="chips">${ingredients}</div>`:''}
    <div class="results scroller recipes">${recipes?recipes+`<p class="credit">예시 요리 ${ideas.length}가지 · 사진은 AI 예시예요.</p>`:
      `<p class="empty">${chosen.length?'고른 항목을 모두 쓰는 예시 요리가 없어요.':'현재 재고로 보여 드릴 예시 요리가 없어요.'}</p>${chosen.length?action('all','전체 재고로 요리 찾기'):''}`}</div>`);
}
function cabinet(open){
  opened=open;
  const card=$('.door .screen');
  card.classList.toggle('opened',open);
  $('.inside',card).inert=!open;
  $('.cabinet',card).inert=open;
  $(open?'[data-action="shut"]':'.cabinet',card).focus({preventScroll:true});
}
sheet.addEventListener('input',({target})=>{
  if(target.dataset.field)draft[target.closest('fieldset').dataset.idx][target.dataset.field]=target.value;
});
document.addEventListener('click',e=>{
  $('#status').className='sr';
  const t=e.target.closest('button'),counter=$('.counter');
  if(t===counter){counter.setAttribute('aria-expanded',counter.getAttribute('aria-expanded')!=='true');return}
  counter.setAttribute('aria-expanded','false');
  if(e.target===sheet){
    const r=sheet.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close();
  }
  if(!t)return;
  anchor=t.closest('[data-panel]')?.dataset.panel||anchor;
  const d=t.dataset,s=state[anchor];
  if('count' in d){loadSample(+d.count);opened=true;route();return}
  if('kind' in d){if(s.spice!==!!+d.kind){Object.assign(s,{spice:!!+d.kind,page:0,filter:'전체'});render()}return}
  if('select' in d){
    const id=+d.select;
    if(!available(byId(id)))return edit(byId(id));
    if(s.picked.has(id))s.picked.delete(id);else s.picked.add(id);
    render();
    $(`[data-panel="${anchor}"] [data-select="${id}"]`).focus({preventScroll:true});
    return;
  }
  if('unpick' in d){s.picked.delete(+d.unpick);render();recipes();return}
  if('page' in d){s.page=+d.page;sheet.close();render();return}
  if('focus' in d){focusId=+d.focus;render();return}
  if('filter' in d){s.filter=filters()[+d.filter];s.page=0;sheet.close();render();return}
  if('look' in d)return showItem(byId(d.look));
  if('edit' in d)return edit(byId(d.edit));
  if('addkind' in d){if(addingSpice!==!!+d.addkind){addingSpice=!!+d.addkind;catalog()}return}
  if('choose' in d)return choose(d.choose);
  if('remove' in d){draft.splice(+d.remove,1);updateCart();return}
  if('drop' in d){draft.splice(+d.drop,1);details();return}
  if('field' in d){
    draft[t.closest('fieldset').dataset.idx][d.field]=+d.value;
    for(const b of all('button',t.parentElement))b.setAttribute('aria-pressed',b===t);
    return;
  }
  switch(d.action){
    case 'reset':modal('예시를 처음으로 되돌릴까요?',`<p class="confirm">이 탭의 ${sample}개 예시에서 추가하거나 수정한 재고가 사라져요.</p><div class="actions">${action('close','취소','soft')}${action('restore','초기화')}</div>`);break;
    case 'restore':sheet.close();loadSample(sample,true);opened=true;route();break;
    case 'expand':location.hash=solo?'compare':anchor;break;
    case 'open':cabinet(true);break;
    case 'shut':cabinet(false);break;
    case 'search':browse();break;
    case 'add':startAdd();break;
    case 'include':s.include=s.include===false;render();break;
    case 'close':sheet.close();break;
    case 'filter':optionList(s.spice?'남은 양':'보관 장소',filters(),filters().indexOf(s.filter),'filter');break;
    case 'clear-filter':s.filter='전체';s.page=0;render();break;
    case 'pages':{
      const list=current(anchor);
      const labels=Array.from({length:Math.ceil(list.length/9)},(_,n)=>`${n+1}쪽　`+list.slice(n*9,(n+1)*9).map(i=>i.name).join(' · '));
      optionList('쪽 선택',labels,s.page,'page');break;
    }
    case 'details':details();break;
    case 'back':if(anchor==='today')draft=[];catalog();break;
    case 'save':save();break;
    case 'delete':modal('재고를 삭제할까요?',`<p class="confirm">${esc(draft[0].name)} 항목을 두 시안에서 함께 지워요.</p>
        <div class="actions">${action('details','취소','soft')}${action('confirm','삭제하기')}</div>`);break;
    case 'confirm':remove();break;
    case 'cook':if(anchor==='today'&&!s.spice&&focusItem()&&!available(focusItem()))edit(focusItem());else recipes();break;
    case 'all':recipes(true);break;
  }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('.counter').setAttribute('aria-expanded','false')});

loadSample(13);
route();
window.addEventListener('hashchange',route);
mobile.addEventListener('change',render);
