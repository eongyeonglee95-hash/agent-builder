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
  order:'<path d="M4 6h16M4 12h11M4 18h6"/>'
};
const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;
const tool=(action,glyph,label)=>`<button class="tool" data-action="${action}" aria-label="${label}" title="${label}">${icon(glyph)}</button>`;
const views=[
  ['door','자개문','문을 열면 재료가 아홉 가지씩 보여요.'],
  ['pearl','자개 포인트','남은 양과 기한을 한 줄씩 살펴봐요.'],
  ['today','오늘의 재료','먼저 쓸 재료를 골라 요리를 찾아요.']
];
const narrow=matchMedia('(max-width:999px)');
const sheet=$('#sheet'),stage=$('#stage');
const locations=['냉장','냉장','냉동','실온'];
const byDate=(a,b)=>(a.days??Infinity)-(b.days??Infinity)||a.id-b.id;
const deadline=item=>item.days==null?'':item.days===1?'내일까지':`${item.days}일 남음`;
const soon=item=>item.days!=null&&item.days<=3;
const reading=i=>[i.name,locations[i.slot],i.qty,deadline(i)].filter(Boolean).join(' ');
const photo=i=>`<span class="photo" aria-hidden="true">${cutout(i.name)}</span>`;
const mark=`<span class="tick">${icon('check')}</span>`;
const getRoute=()=>location.hash.slice(1);
let count=13,opened=false,locationFilter='전체',daysFilter=0,alphabetical=false,page=0,spot=0,active;
const picked=new Set();
const stock=()=>food.slice(0,count);
const stored=()=>stock().filter(i=>locationFilter==='전체'||locations[i.slot]===locationFilter);
const focusItems=()=>stock().sort(byDate).slice(0,4);
const chosen=()=>[...picked].map(id=>food[id]);
function ingredientsLabel(){
  return picked.size?`${picked.size}가지로 요리 찾기`:'요리 찾기';
}
function footer(){
  return `<div class="actions"><button class="primary" data-action="find">${icon('pot')}${ingredientsLabel()}</button>${tool('clear','close','선택 해제')}</div>`;
}
function row(i,action='select'){
  const date=deadline(i);
  return `<button class="row" data-action="${action}" data-item="${i.id}" aria-label="${reading(i)}" aria-pressed="${action==='focus'?spot===i.id:picked.has(i.id)}">
    ${photo(i)}<span class="desc"><b>${i.name}</b><span>${i.qty} · ${locations[i.slot]}</span></span>
    <span class="due ${soon(i)?'soon':''}">${date}</span>${mark}</button>`;
}
function filters(options,selected,kind){
  return options.map(([id,name])=>`<button data-${kind}="${id}" aria-pressed="${id===selected}">${name}</button>`).join('');
}
function tile(i){
  return `<button class="tile" aria-pressed="${picked.has(i.id)}" data-action="select" data-item="${i.id}" title="${reading(i)}" aria-label="${reading(i)}">
    ${photo(i)}<b class="${i.name.length>4?'long':''}">${i.name}</b><span class="portion">${[i.qty,deadline(i)].filter(Boolean).join(' · ')}</span>${mark}</button>`;
}
function doorContent(){
  const items=stored(),chunks=[];
  for(let n=0;n<items.length;n+=9)chunks.push(items.slice(n,n+9));
  return `<div class="ivory" ${opened?'':'inert'}>
    <div class="heading"><h3>우리집 냉장고</h3>${tool('search','search','재료 검색')}${tool('shut','door','자개문 닫기')}</div>
    <div class="filters" role="group" aria-label="보관 위치">${filters(['전체','냉장','냉동','실온'].map(x=>[x,x]),locationFilter,'place')}</div>
    <div class="rail">${chunks.map((group,index)=>`<div class="page" role="group" aria-label="${index+1} / ${chunks.length}">${group.map(tile).join('')}</div>`).join('')||
      '<p class="empty">이곳에 보관 중인 재료가 없어요.</p>'}</div>
    <div class="pages">${chunks.length<=1?'':chunks.length<=5?chunks.map((_,n)=>`<button aria-label="${n+1}쪽" data-page="${n}" aria-pressed="${n===page}"><span></span></button>`).join(''):
      `<button data-action="pages" aria-label="쪽 선택"><span>${page+1} / ${chunks.length}</span>${icon('down')}</button>`}</div>
    ${footer()}
  </div>`;
}
function door(){
  return `${doorContent()}<button class="cabinet" data-action="open" ${opened?'inert':''} aria-label="자개문 열기">
    <span class="leaf"></span><span class="leaf"></span>
    <span class="calligraphy">우리집 냉장고</span><span class="open-label">${icon('door')} 문 열기</span>
  </button>`;
}
function pearl(){
  const list=stock().filter(i=>!daysFilter||(i.days!=null&&i.days<=daysFilter))
    .sort(alphabetical?(a,b)=>a.name.localeCompare(b.name,'ko'):byDate);
  return `<div class="heading"><h3><span class="inlay" aria-hidden="true"></span>냉장고</h3>${tool('search','search','재료 검색')}</div>
  <div class="switches"><div class="filters" role="group" aria-label="남은 기한">${filters([[0,'전체'],[3,'3일 이내'],[7,'7일 이내']],daysFilter,'limit')}</div>
    <button data-action="sort" title="정렬 바꾸기" aria-label="${alphabetical?'기한순으로 정렬':'이름순으로 정렬'}">${icon('order')}${alphabetical?'이름순':'기한순'}</button></div>
  <div class="stock scroller">${list.map(i=>row(i)).join('')}</div>${footer()}`;
}
function withParticle(name){
  const final=(name.charCodeAt(name.length-1)-0xac00)%28;
  return name+(final===0||final===8?'로':'으로');
}
function hero(){
  const item=food[spot],group=focusItems(),isFeatured=group.some(i=>i.id===spot);
  return `<div class="heading"><h3>${isFeatured?'먼저 쓸 재료':'고른 재료'}</h3><button class="all-stock" data-action="browse">${icon('grid')}전체 ${count}</button></div>
    <div class="feature">
      <div class="portrait ${isFeatured?'':'regular'}" aria-label="${reading(item)}" role="img">${photo(item)}</div>
      <div class="feature-title" aria-live="polite"><h4>${item.name}</h4>
        <span>${item.qty}${item.days==null?' · '+locations[item.slot]:`<i>·</i><strong class="${soon(item)?'soon':''}">${deadline(item)}</strong>`}</span>
      </div>
    </div>
    <div class="picks" role="group" aria-label="기한이 가까운 재료">${group.map(i=>`<button data-action="focus" data-item="${i.id}" aria-label="${reading(i)}" aria-pressed="${spot===i.id}">${photo(i)}</button>`).join('')}</div>
    <div class="actions"><button data-action="cook" class="primary">${withParticle(item.name)} 요리 찾기</button></div>`;
}
const panel=(id,title,caption)=>`<article class="concept ${id}" data-view="${id}" aria-label="${title}">
  <header class="intro"><div><h2>${title}</h2><p>${caption}</p></div>${tool('expand','expand','크게 보기')}</header>
  <section class="screen ${id==='door'&&opened?'opened':''}">${({door,pearl,today:hero})[id]()}</section>
</article>`;
function show(){
  const route=getRoute(), key=route==='ivory'?'door':route;
  const individual=views.some(([id])=>key===id);
  active=individual?key:'door';
  const one=narrow.matches||individual;
  stage.classList.toggle('solo',one);
  for(const concept of all('.concept')){
    const id=concept.dataset.view;
    concept.hidden=one&&id!==active;
    const button=$('[data-action="expand"]',concept);
    button.innerHTML=icon(individual?'grid':'expand');
    button.title=individual?'나란히 비교':concept.getAttribute('aria-label')+' 크게 보기';
    button.setAttribute('aria-label',button.title);
  }
  for(const a of all('#tabs a')){
    if(a.dataset.tab===active)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  reposition();
}
function reposition(){
  const rail=$('.rail');
  if(rail?.clientWidth)rail.scrollLeft=page*rail.clientWidth;
}
function render(){
  stage.innerHTML=views.map(v=>panel(...v)).join('');
  $('.counter').innerHTML=count+'개'+icon('down');
  $('.counter').setAttribute('aria-label',`예시 재료 ${count}개, 개수 변경`);
  for(const btn of all('[data-count]'))btn.setAttribute('aria-pressed',Number(btn.dataset.count)===count);
  show();
  syncSelection();
}
function syncSelection(){
  for(const el of all('[data-action="select"]'))el.setAttribute('aria-pressed',picked.has(+el.dataset.item));
  for(const button of all('[data-action="find"]'))button.innerHTML=icon('pot')+ingredientsLabel();
  for(const button of all('[data-action="clear"]'))button.hidden=!picked.size;
  $('#status').textContent=picked.size?`${picked.size}가지 선택`:'선택한 재료 없음';
}
function toggleDoor(open){
  opened=open;
  $('.door .screen').classList.toggle('opened',opened);
  $('.ivory').inert=!open;
  $('.cabinet').inert=open;
  $(open?'[data-action="shut"]':'.cabinet').focus({preventScroll:true});
}
function focusFood(id,returnFocus){
  spot=id;
  $('.today .screen').innerHTML=hero();
  if(returnFocus)$(`.today [data-item="${spot}"]`)?.focus({preventScroll:true});
}
function reset(amount){
  count=amount;locationFilter='전체';daysFilter=0;alphabetical=false;page=0;spot=0;picked.clear();
  render();
}
function modal(title,body){
  sheet.innerHTML=`<header><h2 id="sheet-title">${title}</h2>${tool('dismiss','close','닫기')}</header>${body}`;
  if(!sheet.open)sheet.showModal();
  else $('[data-action="dismiss"]',sheet).focus({preventScroll:true});
}
function browse(single){
  modal(single?'전체 재료':'재료 검색',`<label class="query">${icon('search')}<input type="search" aria-label="재료 이름" placeholder="재료 이름" autocomplete="off"></label>
    <div class="results scroller"></div>${single?'':footer()}`);
  const input=$('input',sheet);
  input.oninput=()=>{
    const results=stock().filter(i=>i.name.includes(input.value.trim())).sort(byDate);
    $('.results',sheet).innerHTML=results.map(i=>row(i,single?'focus':'select')).join('')||'<p class="empty">일치하는 재료가 없어요.</p>';
    $('.results',sheet).scrollTop=0;
  };
  input.oninput();syncSelection();
  if(!single)input.focus();
}
function recipes(items){
  const names=new Set(items.map(i=>i.name)),available=new Set(stock().map(i=>i.name));
  const results=ideas.map(idea=>({...idea,matches:idea.ingredients.filter(x=>names.has(x))}))
    .filter(r=>r.matches.length).sort((a,b)=>b.matches.length-a.matches.length);
  const used=items.length<count&&items.length>1;
  const markup=results.map(({title,time,ingredients,matches,image,method})=>{
    const first=food.find(i=>i.name===matches[0]);
    const missing=ingredients.filter(x=>!available.has(x));
    return `<details><summary>${image?`<img src="assets/meals/${image}" alt="">`:photo(first)}
      <span><b>${title}</b><small>${time}분 · ${matches.join(' · ')}</small></span>${icon('down')}</summary>
      <p>${ingredients.join(' · ')}</p>${missing.length?`<p class="missing">추가 재료 · ${missing.join(', ')}</p>`:''}
      <p>${method}</p></details>`;
  }).join('');
  modal('요리 찾기',`<div class="results scroller recipes">${results.length?
    `${used?'<p class="explain">고른 재료가 많이 들어가는 순서예요.</p>':''}${markup}<p class="credit">예시 메뉴 ${ideas.length}개 중에서 골랐어요. 사진은 AI 예시예요.</p>`:
    `<p class="empty">고른 재료가 들어가는 예시 요리가 없어요.</p><button class="primary" data-action="show-all">전체 재료로 요리 찾기</button>`}</div>`);
}
function pageChooser(){
  let html='';
  const items=stored();
  for(let n=0;n<items.length;n+=9){
    html+=`<button class="jump" aria-pressed="${page===n/9}" data-page="${n/9}"><b>${n/9+1}</b><span>${items.slice(n,n+9).map(i=>i.name).join(' · ')}</span></button>`;
  }
  modal(`${locationFilter} ${items.length}개`,`<div class="results scroller">${html}</div>`);
}
function closeCounts(){
  $('.counter').setAttribute('aria-expanded','false');
}
document.addEventListener('click',e=>{
  if(e.target===sheet){
    const r=sheet.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close();
    return;
  }
  const b=e.target.closest('button');
  if(b?.matches('.counter')){
    b.setAttribute('aria-expanded',b.getAttribute('aria-expanded')!=='true');return;
  }
  closeCounts();
  if(!b)return;
  const d=b.dataset;
  if(b.closest('#choices')&&narrow.matches)$('.counter').focus({preventScroll:true});
  if(d.count){reset(+d.count);return}
  if(d.place){
    locationFilter=d.place;page=0;
    $('.ivory').outerHTML=doorContent();
    syncSelection();
    $(`[data-place="${d.place}"]`).focus({preventScroll:true});return;
  }
  if(d.limit!=null||d.action==='sort'){
    if(d.limit!=null)daysFilter=+d.limit;
    else alphabetical=!alphabetical;
    $('.pearl .screen').innerHTML=pearl();
    syncSelection();
    $(d.limit!=null?`[data-limit="${d.limit}"]`:'[data-action="sort"]').focus({preventScroll:true});
    return;
  }
  if(d.page!=null){
    if(sheet.open)sheet.close();
    page=+d.page;reposition();return;
  }
  switch(d.action){
    case 'expand':
      location.hash=stage.classList.contains('solo')?'compare':b.closest('article').dataset.view;break;
    case 'open':toggleDoor(true);break;
    case 'shut':toggleDoor(false);break;
    case 'reset':opened=false;reset(13);break;
    case 'pages':pageChooser();break;
    case 'search':browse(false);break;
    case 'browse':browse(true);break;
    case 'focus':
      if(sheet.open){sheet.close();focusFood(+d.item,false);$('[data-action="browse"]').focus({preventScroll:true})}
      else focusFood(+d.item,true);
      break;
    case 'select':{
      const id=+d.item;
      if(picked.has(id))picked.delete(id);else picked.add(id);
      syncSelection();break;
    }
    case 'clear':picked.clear();syncSelection();break;
    case 'cook':recipes([food[spot]]);break;
    case 'find':recipes(picked.size?chosen():stock());break;
    case 'show-all':recipes(stock());break;
    case 'dismiss':sheet.close();break;
  }
});
document.addEventListener('scroll',e=>{
  const rail=e.target;
  if(!rail.matches?.('.rail')||!rail.isConnected||!rail.clientWidth)return;
  const total=rail.childElementCount;
  page=Math.max(0,Math.min(total-1,Math.round(rail.scrollLeft/rail.clientWidth)));
  for(const button of all('.pages [data-page]'))button.setAttribute('aria-pressed',+button.dataset.page===page);
  const status=$('[data-action="pages"] span');
  if(status)status.textContent=`${page+1} / ${total}`;
},true);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('.counter').getAttribute('aria-expanded')==='true'){
    closeCounts();$('.counter').focus();
  }
  if(!sheet.open&&e.target.closest('.today')&&['ArrowLeft','ArrowRight'].includes(e.key))advance(e.key==='ArrowRight'?1:-1,true);
});
document.addEventListener('focusin',e=>{if(!e.target.closest('.samples'))closeCounts()});
function advance(step,focus=false){
  const choices=focusItems();
  const current=choices.findIndex(i=>i.id===spot);
  const next=current<0?0:(current+step+choices.length)%choices.length;
  focusFood(choices[next].id,focus);
}
let drag;
stage.addEventListener('pointerdown',e=>{
  const target=e.target.closest('.feature');
  if(!target)return;
  target.setPointerCapture(e.pointerId);
  drag=[e.clientX,e.clientY,e.pointerId];
});
stage.addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag[2])return;
  const dx=e.clientX-drag[0],dy=e.clientY-drag[1];
  if(Math.abs(dx)>Math.max(36,Math.abs(dy)*1.4))advance(dx<0?1:-1);
  drag=null;
});
stage.addEventListener('pointercancel',()=>drag=null);
$('#tabs').innerHTML=views.map(([id,title])=>`<a data-tab="${id}" href="#${id}">${title}</a>`).join('');
$('[data-action="reset"]').innerHTML=icon('reset');
window.addEventListener('hashchange',()=>{
  if(sheet.open)sheet.close();
  if(['ivory','inside'].includes(getRoute()))toggleDoor(true);
  show();
});
window.addEventListener('resize',()=>requestAnimationFrame(show));
opened=['ivory','inside'].includes(getRoute());
render();
