(() => {
  'use strict';
  const {esc, icon, action, $, day, food} = UI;
  const {data, save, all, stock, recipes, picture, stamp, due} = Kitchen;
  const screen = $('#screen');
  const drawer = $('#drawer');
  const tabs = [
    ['home','오늘 한끼','bowl'], ['pantry','냉장고','pantry'], ['notes','먹은 기록','notes'],
    ['shelf','우리집 손맛','recipes'], ['family','우리 가족','family']
  ];
  const places={upper:'상부칸',lower:'하부칸',freezer:'냉동실',pantry:'찬장'};
  const state={view:'home',limit:0,closed:new Set(),slide:0,month:day().slice(0,7),chosenDay:'',tab:'saved'};
  const recipe=id=>all().find(r=>r.id===id);
  const byName=name=>all().find(r=>r.name===name);
  const duo=(title,aside='')=>`<div class="row between section-head"><h2>${title}</h2>${aside}</div>`;
  const pageTitle=(title,buttons='')=>`<header class="row between page-top"><h1>${title}</h1><div class="row actions">${buttons}</div></header>`;
  const link=(label,op)=>`<button type="button" class="link" data-op="${op}">${label}${icon('right')}</button>`;
  const info=r=>`<span class="recipe-info">${r.time?icon('clock')+r.time+'분':''}${r.people?`<span>${r.people}인분</span>`:''}</span>`;
  const bookmark=r=>action('bookmark',r.name+' 저장','bookmark',`data-id="${r.id}" aria-pressed="${data.saved.includes(r.id)}"`);
  const heroList=()=>[recipes[0],recipes[2],recipes[1]];
  const available=name=>stock().some(item=>TablePantry.key(name)===TablePantry.key(item.name) && (item.left==null||item.left>=0));
  let toastTimer;
  function toast(text,undo){
    const bar=$('#message');
    bar.textContent=text;
    if(undo){
      const button=document.createElement('button');
      button.textContent='되돌리기';
      button.onclick=()=>{undo();save();bar.hidden=true;render(true)};
      bar.append(button);
    }
    bar.hidden=false;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>bar.hidden=true,undo?5000:2000);
  }
  function commit(text,undo){
    const persisted=save();
    if(drawer.open)drawer.close();
    render(true);
    if(!persisted||text)toast(persisted?text:'현재 창에서만 저장됩니다',undo);
  }
  function cards(list) {
    return `<div class="mini-grid">${list.map(r=>`<article class="mini">
      <button class="mini-photo" data-op="recipe" data-id="${r.id}" aria-label="${esc(r.name)} 레시피">${food(r.photo)}${r.photo?'<span class="credit">AI 예시</span>':''}</button>
      <div class="mini-foot"><button class="mini-title" data-op="recipe" data-id="${r.id}"><h3 class="dish">${esc(r.name)}</h3>${info(r)}</button>${bookmark(r)}</div>
    </article>`).join('')}</div>`;
  }
  function home(){
    const soon=stock().filter(item=>due(item,3));
    const featured=heroList(), r=featured[state.slide];
    return `<header class="row between masthead">
      <h1 class="wordmark"><span class="brand-icon" aria-hidden="true"></span>우리집 한끼</h1>
      <div class="row actions">${action('search','레시피 검색','search')}${action('shopping','장볼 것','bag',data.shopping.some(i=>!i.done)?'data-filled="true"':'')}</div>
    </header>
    <section aria-label="오늘의 추천" class="feature">
      <div class="feature-track">${featured.map((meal,i)=>`<button type="button" data-op="recipe" data-id="${meal.id}" aria-label="${meal.name} 레시피, ${i+1} / ${featured.length}">${food(meal.photo)}<span class="credit">AI 예시</span></button>`).join('')}</div>
      <div class="feature-index">${featured.map((m,i)=>`<button data-op="slide" data-index="${i}" aria-label="${m.name} 보기" aria-pressed="${i===state.slide}"></button>`).join('')}</div>
      <div class="feature-details">${featureDetails(r)}</div>
    </section>
    ${soon.length?`<section class="block priority">${duo('먼저 쓸 재료',link('냉장고','due'))}
      <div class="priority-list">${soon.map(item=>`<button data-op="ingredient" data-index="${item.i}" aria-label="${esc(item.name)} · ${TablePantry.remainingLabel(item)} · 레시피">
        ${picture(item.name)}<span class="food-name">${esc(item.name)}</span>${stamp(item)}</button>`).join('')}</div>
    </section>`:''}
    <section class="block quick">${duo('30분 이내',link('전체 보기','quick'))}
      ${cards([recipes[1],recipes[3],recipes[4],recipes[5]])}
    </section>`;
  }
  function featureDetails(r){
    const first=stock().find(item=>r.ingredients.includes(item.name)&&due(item,7));
    return `<button class="lead" data-op="recipe" data-id="${r.id}"><h2 class="display dish">${esc(r.name)}</h2>
      <span class="lead-info">${info(r)}${first?stamp(first,true):''}</span></button>${bookmark(r)}`;
  }
  function connectCarousel(){
    const el=$('.feature-track');
    if(!el)return;
    el.scrollLeft=el.clientWidth*state.slide;
    el.addEventListener('scroll',()=>{
      if(!el.clientWidth)return;
      const next=Math.min(heroList().length-1,Math.max(0,Math.round(el.scrollLeft/el.clientWidth)));
      if(next===state.slide)return;
      state.slide=next;
      $('.feature-details').innerHTML=featureDetails(heroList()[next]);
      document.querySelectorAll('[data-op=slide]').forEach((btn,i)=>btn.setAttribute('aria-pressed',i===next));
    },{passive:true});
  }
  function pantry(){
    const items=stock();
    const count=n=>n?items.filter(i=>due(i,n)).length:items.length;
    const list=state.limit?items.filter(i=>due(i,state.limit)):items;
    const bin=place=>{
      const rows=list.filter(i=>i.place===place);
      if(!rows.length && (state.limit||place==='freezer'))return '';
      const closed=state.closed.has(place);
      const shelves=[];
      for(let start=0;start<rows.length;start+=4){
        const cells=rows.slice(start,start+4).map(item=>`<button class="item" data-op="edit-stock" data-index="${item.i}"
          aria-label="${esc([item.name,item.quantity,TablePantry.remainingLabel(item)].filter(Boolean).join(' · '))}">${picture(item.name)}${stamp(item)}</button>`);
        if(!state.limit && cells.length<4)cells.push(`<button class="item" data-place="${place}" data-op="add-stock" aria-label="${places[place]}에 추가"><span class="slot">${icon('plus')}</span><span class="stamp">추가</span></button>`);
        shelves.push(`<div class="shelf">${cells.join('')}</div>`);
      }
      return `<section class="bin${place==='pantry'?' room':''}${closed?' closed':''}">
        <h2><button data-op="bin" data-place="${place}" class="bin-toggle" aria-expanded="${!closed}" aria-controls="items-${place}">
          ${icon(place==='pantry'?'cupboard':place,'where')}${places[place]}<small>${rows.length}</small>${icon('up')}
        </button></h2>
        <div id="items-${place}" ${closed?'hidden':''}>${shelves.join('')||`<button data-op="add-stock" data-place="${place}" class="empty">＋ 재료 추가</button>`}</div>
      </section>`;
    };
    const cold=bin('upper')+bin('lower')+bin('freezer');
    return `${pageTitle('우리집 냉장고',`<button class="btn small" data-op="sample">${icon('camera')}사진 넣기</button>${action('add-stock','직접 추가','plus')}`)}
      <div class="periods" role="group" aria-label="기한 필터">${[0,3,7].map(n=>`<button data-op="filter" data-limit="${n}" aria-pressed="${n===state.limit}">${n?n+'일 이내':'전체'}<b>${count(n)}</b></button>`).join('')}</div>
      <div id="shelves">${cold?`<div class="cabinet">${cold}</div>`:''}${bin('pantry')}${list.length||!state.limit?'':'<p class="blank">해당 재료가 없어요.</p>'}</div>`;
  }

  function go(view) {
    if(drawer.open) drawer.close();
    if(location.hash==='#'+view) { state.view=view; render(); return; }
    location.hash=view;
  }
  function render(keepScroll=false){
    const scroll=keepScroll?screen.scrollTop:0;
    const active=tabs.find(t=>t[0]===state.view)||tabs[0];
    document.title=active[1]+' · 우리집 한끼';
    screen.dataset.page=active[0];
    screen.innerHTML=({home,pantry,notes,shelf,family})[active[0]]();
    $('.tabbar').innerHTML=tabs.map(([key,title,glyph])=>`<a href="#${key}" ${active[0]===key?'aria-current="page"':''}>${icon(glyph)}<span>${title}</span></a>`).join('');
    screen.scrollTop=scroll;
    if(active[0]==='home')connectCarousel();
  }
  function route(){
    if(drawer.open) drawer.close();
    state.view=tabs.find(t=>location.hash==='#'+t[0])?.[0]||'home';
    if(location.protocol==='file:'&&parent!==window)parent.postMessage({type:'hankki-page',view:state.view},'*');
    render();
  }


  function notes(){
    const [y,m]=state.month.split('-').map(Number);
    const entries=data.records.map((entry,i)=>({...entry,i}))
      .filter(e=>e.date.startsWith(state.month)).sort((a,b)=>b.date.localeCompare(a.date));
    const days=new Set(entries.map(e=>e.date));
    const chosen=state.chosenDay;
    const list=chosen?entries.filter(r=>r.date===chosen):entries;
    const first=new Date(y,m-1,1).getDay();
    const cells=Array.from({length:new Date(y,m,0).getDate()},(_,i)=>{
      const d=state.month+'-'+String(i+1).padStart(2,'0');
      return `<button data-op="day" data-date="${d}" aria-pressed="${d===chosen}" aria-label="${m}월 ${i+1}일${days.has(d)?', 식사 기록 있음':''}" class="${days.has(d)?'has-entry':''}" ${d>day()?'disabled':''} ${d===day()?'aria-current="date"':''}>
        <span>${i+1}</span></button>`;
    }).join('');
    const recordRow=r=>`<button class="entry" data-op="record" data-index="${r.i}">
      <span class="entry-photo">${food(byName(r.dish)?.photo)}</span>
      <span class="entry-content"><span class="caption muted">${Number(r.date.slice(5,7))}월 ${Number(r.date.slice(8))}일 · ${esc(r.rating)}</span>
      <b class="label dish">${esc(r.dish)}</b>${r.memo?`<span class="info muted">${esc(r.memo)}</span>`:''}</span>
      ${icon('right')}</button>`;
    return `${pageTitle('먹은 기록',action('record','식사 기록 추가','plus'))}
      <div class="row between month">${action('prev','이전 달','left')}<h2>${y}년 ${m}월</h2>${action('next','다음 달','right',state.month>=day().slice(0,7)?'disabled':'')}</div>
      <div class="calendar numbers">${[...'일월화수목금토'].map(s=>`<b>${s}</b>`).join('')}${'<span></span>'.repeat(first)}${cells}</div>
      <section class="block history">
        ${duo(chosen?Number(chosen.slice(8))+'일 식사':'함께 먹은 날 '+days.size+'일',chosen?link('한 달 보기','all-days'):'')}
        ${list.map(recordRow).join('')||'<p class="blank">식사 기록이 없어요.</p>'}
        <button class="btn soft full" data-op="record">${icon('plus')}식사 기록하기</button>
      </section>`;
  }
  function shelf(){
    const saved=data.saved.map(recipe).filter(Boolean);
    const list=state.tab==='saved'?saved:data.own;
    return `${pageTitle('우리집 손맛',action('create','레시피 등록','plus'))}
      <div class="switcher" role="group" aria-label="레시피 보기">
        <button data-op="saved" aria-pressed="${state.tab==='saved'}">저장한 레시피 <span>${saved.length}</span></button>
        <button data-op="own" aria-pressed="${state.tab==='own'}">내 레시피 <span>${data.own.length}</span></button>
      </div>
      ${list.length?cards(list):`<p class="blank">${state.tab==='saved'?'저장한 레시피가 없어요.':'아직 등록한 레시피가 없어요.'}</p>`}
      <button class="btn soft full" data-op="create">${icon('plus')}레시피 등록</button>`;
  }
  function portrait(i){
    const faces=[
      '<path d="M8 12v1m8-1v1m-8 3q4 5 8 0M5 8q3-1 5-4 1 3 8 4"/>',
      '<circle cx="7.5" cy="12" r="3.2"/><circle cx="16.5" cy="12" r="3.2"/><path d="M10.7 12h2.6M10 18q2 2 4 0"/>',
      '<path d="M6 12q1.8-2.6 3.6 0m4.8 0q1.8-2.6 3.6 0M8 16q4 5 8 0M9 6c1 2 6 1 5-2-1-3-6-.8-6 1"/>'
    ];
    return `<span class="avatar" aria-hidden="true"><svg viewBox="0 0 24 24">${faces[i%faces.length]}</svg></span>`;
  }
  function family(){
    return `${pageTitle('우리 가족',action('member','가족 추가','plus'))}
      <section class="household">
        ${data.family.map((person,i)=>`<button class="entry" data-op="member" data-index="${i}">
        ${portrait(i)}
        <span class="entry-content"><b class="label">${esc(person.name)}</b><span class="info muted">${esc(person.note||'입맛 추가')}</span></span>
        ${icon('right')}</button>`).join('')}
      </section>
      <section class="block">${duo('함께 쓰는 목록')}
        <button class="entry jump" data-op="shopping">${icon('bag')} 장볼 것 <small>${data.shopping.filter(i=>!i.done).length}개</small>${icon('right')}</button>
        <button class="entry jump" data-op="all-stock">${icon('pantry')} 냉장고 <small>${data.items.length}개</small>${icon('right')}</button>
        <button class="entry jump" data-op="about">${icon('bowl')} 시안 정보 ${icon('right')}</button>
      </section>`;
  }
  function panel(title,html,footer='',mode=''){
    drawer.dataset.mode=mode;
    drawer.innerHTML=`<div class="drawer-body">
      <header class="row between"><h2 id="drawer-title">${esc(title)}</h2>${action('close','닫기','close')}</header>
      <div class="drawer-scroll">${html}</div>${footer?`<footer class="row">${footer}</footer>`:''}</div>`;
    if(!drawer.open)drawer.showModal();
    $('.drawer-scroll',drawer).scrollTop=0;
  }
  const field=(label,name,value='',attrs='',type='text')=>`<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" ${attrs}></label>`;
  const multiline=(label,name,value,attrs='')=>`<label>${label}<textarea name="${name}" rows="3" maxlength="1800" ${attrs}>${esc(value)}</textarea></label>`;
  function formPanel(title,content,submitLabel,onSave,onRemove){
    panel(title,`<form id="edit" class="editor">${content}</form>`,
      `${onRemove?'<button class="btn soft" data-remove>삭제</button>':''}<button class="btn" type="submit" form="edit">${submitLabel}</button>`,'edit');
    const form=$('#edit');
    form.onsubmit=e=>{
      e.preventDefault();
      for(const input of form.querySelectorAll('[required]')){
        if(!input.value.trim()){
          input.setCustomValidity('내용을 입력해 주세요.');
          input.reportValidity();
          input.oninput=()=>input.setCustomValidity('');
          return;
        }
      }
      onSave(Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()])),form);
    };
    if(onRemove)$('[data-remove]',drawer).onclick=onRemove;
  }
  function removeAt(list,i,msg){
    const [removed]=list.splice(i,1);
    commit(msg,()=>list.splice(i,0,removed));
  }
  function member(i){
    const person=data.family[i];
    formPanel(person?'가족 수정':'가족 추가',
      field('이름','name',person?.name,'required maxlength="24"')+field('입맛','note',person?.note,'maxlength="70" placeholder="좋아하는 음식, 맵기 등"'),
      person?'저장':'추가',values=>{if(person)data.family[i]=values;else data.family.push(values);commit('가족 저장 완료')},
      person?()=>removeAt(data.family,i,person.name+' 삭제'):null);
  }
  function record(i,r){
    const entry=data.records[i];
    const date=entry?.date||state.chosenDay||(state.view==='notes'&&state.month<day().slice(0,7)?state.month+'-01':day());
    formPanel(entry?'기록 수정':'식사 기록',
      field('날짜','date',date,`required min="1900-01-01" max="${day()}"`,'date')+
      field('메뉴','dish',entry?.dish||r?.name,'required maxlength="60" placeholder="메뉴 이름"')+
      `<label>반응<select name="rating">${['또 해요','그럭저럭','다신 안 해요'].map(v=>`<option ${v===entry?.rating?'selected':''}>${v}</option>`).join('')}</select></label>`+
      multiline('메모','memo',entry?.memo,'placeholder="다음에 기억할 점"'),
      '저장',values=>{
        if(entry)data.records[i]=values;else data.records.unshift(values);
        state.month=values.date.slice(0,7);state.chosenDay=values.date;
        commit('먹은 기록에 저장했어요');
        if(state.view!=='notes')go('notes');
      },entry?()=>removeAt(data.records,i,'기록 삭제'):null);
  }
  function create(r){
    formPanel(r?'레시피 수정':'레시피 등록',
      field('요리 이름','name',r?.name,'required maxlength="60"')+
      `<div class="fields">${field('시간 (분, 선택)','time',r?.time||'','min="1" max="1440"','number')}${field('인분','people',r?.people||2,'required min="1" max="30"','number')}</div>`+
      multiline('재료','ingredients',r?.ingredients.join(', '),'required placeholder="두부, 대파, 간장"')+
      multiline('만드는 법','steps',r?.steps.join('\n'),'required placeholder="한 줄에 한 단계씩"'),
      '저장',(v,form)=>{
        const ingredients=v.ingredients.split(/[,\n]/).map(s=>s.trim()).filter(Boolean);
        if(!ingredients.length){form.elements.ingredients.value='';form.reportValidity();return;}
        const item={...v,id:r?.id||'own-'+Date.now(),time:Number(v.time),people:Number(v.people),ingredients,
          steps:v.steps.split('\n').map(s=>s.trim()).filter(Boolean)};
        if(r)data.own[data.own.indexOf(r)]=item;else data.own.unshift(item);
        state.tab='own';
        commit('레시피 저장 완료');
        if(state.view!=='shelf')go('shelf');
      },r?()=>{
        const wasSaved=data.saved.includes(r.id);
        data.own.splice(data.own.indexOf(r),1);data.saved=data.saved.filter(id=>id!==r.id);
        commit('레시피 삭제',()=>{data.own.unshift(r);if(wasSaved)data.saved.unshift(r.id)});
      }:null);
  }
  function ingredientRow(item){
    return `<fieldset class="batch">
      <div class="batch-head">
        <span class="preview">${picture(item.name)}</span>
        <input aria-label="재료명" name="name" required maxlength="30" value="${esc(item.name)}" placeholder="재료명">
        <input aria-label="수량" name="quantity" maxlength="20" value="${esc(item.quantity)}" placeholder="수량">
        ${action('omit','이 재료 제외','close')}
      </div>
      <div class="fields"><label>위치<select name="place">${Object.entries(places).map(([k,v])=>`<option value="${k}" ${k===item.place?'selected':''}>${v}</option>`).join('')}</select></label>
      ${field('기한','useBy',item.useBy,'min="1900-01-01" max="9999-12-31"','date')}</div></fieldset>`;
  }
  function stockForm(i,place='upper',sample=false){
    const existing=data.items[i];
    const rows=sample?[
      {name:'소고기',quantity:'300g',place:'upper',useBy:day(2)},{name:'토마토',quantity:'1팩',place:'lower',useBy:day(5)},
      {name:'사과',quantity:'3개',place:'lower',useBy:day(10)},{name:'마늘',quantity:'1봉',place:'lower'}
    ]:[existing||{name:'',place}];
    formPanel(existing?'재료 수정':sample?'사진 등록 예시':'재료 추가',
      `<div id="batch">${rows.map(ingredientRow).join('')}</div>${existing?'':'<button type="button" class="btn soft" data-op="append">＋ 재료 추가</button>'}`,
      existing?'저장':rows.length+'개 넣기',(_,form)=>{
        const edited=Array.from(form.querySelectorAll('.batch'),f=>{
          const {name,quantity,place,useBy}=f.elements;
          return {name:name.value.trim(),quantity:quantity.value.trim(),place:place.value,useBy:useBy.value};
        });
        if(!edited.length)return;
        if(existing)data.items[i]=edited[0];else data.items.push(...edited);
        edited.forEach(row=>state.closed.delete(row.place));
        state.limit=0;
        commit(existing?'재료 수정 완료':edited.length+'개 추가');
      },existing?()=>removeAt(data.items,i,existing.name+' 삭제'):null);
    if(existing)$('[data-remove]').textContent='다 썼어요';
    const list=$('#batch');
    const update=()=>{
      list.querySelectorAll('[data-op=omit]').forEach(b=>b.hidden=list.children.length<=1);
      if(!existing)$('button[form=edit]').textContent=list.children.length+'개 넣기';
    };
    list.oninput=e=>{
      if(e.target.name==='name')$('.preview',e.target.closest('.batch')).innerHTML=picture(e.target.value.trim());
    };
    list.onchange=e=>{
      // WebKit can keep a cleared optional date :invalid even when validity.valid is true.
      const input=e.target;
      if(input.name==='useBy'&&!input.value&&input.validity.valid&&input.matches(':invalid'))input.value='';
    };
    list.onclick=e=>{
      if(e.target.closest('[data-op=omit]')) {e.target.closest('.batch').remove();update()}
    };
    if(!existing)$('[data-op=append]').onclick=()=>{
      list.insertAdjacentHTML('beforeend',ingredientRow({name:'',place}));
      update();$('input',list.lastElementChild).focus();
    };
    update();
  }

  function detail(r){
    if(!r)return;
    const missing=r.ingredients.filter(name=>!available(name)&&!TablePantry.STAPLES.includes(name));
    const ingredients=r.ingredients.map(name=>`<li>${esc(name)}
      <span class="info muted">${available(name)?'냉장고':TablePantry.STAPLES.includes(name)?'기본 양념':'장보기'}</span></li>`).join('');
    panel('레시피',`<article class="recipe">
      ${r.photo?`<div class="wide">${food(r.photo)}<span class="credit">AI 예시</span></div>`:''}
      <div class="row between"><h2 class="display dish">${esc(r.name)}</h2>${bookmark(r)}</div>${info(r)}
      <section>${duo('재료',missing.length?`<button data-op="missing" class="link" data-id="${r.id}">없는 재료 담기 ${icon('bag')}</button>`:'')}<ul>${ingredients}</ul></section>
      <section>${duo('만드는 법')}<ol>${r.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></section>
      </article>`,`${data.own.includes(r)?`<button class="btn soft" data-op="create" data-id="${r.id}">수정</button>`:''}
      <button class="btn" data-op="record" data-id="${r.id}">${icon('notes')}먹은 기록 남기기</button>`,'detail');
  }
  function shopping(){
    panel('장볼 것',`<form id="shopping-form" class="row">${field('','name','','required maxlength="50" placeholder="재료명" aria-label="살 재료"')}
      <button class="btn small">추가</button></form><div id="shopping-list"></div>`);
    $('#shopping-form').onsubmit=e=>{
      e.preventDefault();
      const input=e.target.elements.name;
      if(!input.value.trim())return;
      addShopping([input.value.trim()]);input.value='';input.focus();shoppingList();
    };
    shoppingList();
  }
  function addShopping(names){
    for(const name of names){
      const found=data.shopping.find(i=>i.name===name);
      if(!found)data.shopping.unshift({name,done:false});else found.done=false;
    }
    save();render(true);
  }
  function shoppingList(){
    $('#shopping-list').innerHTML=data.shopping.length?data.shopping.map((item,i)=>`<div class="row shopping-item">
      <button data-op="bought" data-index="${i}" aria-pressed="${item.done}"><span>${item.done?icon('check'):''}</span>${esc(item.name)}</button>
      ${action('remove-shopping',item.name+' 삭제','close',`data-index="${i}"`)}</div>`).join(''):'<p class="blank">목록이 비어 있어요.</p>';
  }
  function lookup(mode,item){
    const title=item?item.name:mode==='quick'?'30분 이내':'레시피 검색';
    const list=all().filter(r=>item?r.ingredients.some(v=>v===item.name):mode!=='quick'||(r.time>0 && r.time<=30));
    panel(title,`${item?`<button class="row between stock-summary" data-op="edit-stock" data-index="${item.i}">
        <span class="row">${picture(item.name)}${esc(item.quantity)} ${stamp(item)}</span>수정 ${icon('edit')}</button>`:''}
      ${mode==='search'?'<input id="lookup" type="search" placeholder="요리명이나 재료" aria-label="요리명이나 재료">':''}<div id="results"></div>`);
    const paint=q=>{
      const matches=list.filter(r=>[r.name,...r.ingredients].some(s=>s.replaceAll(' ','').includes(q)));
      $('#results').innerHTML=matches.length?cards(matches):'<p class="blank">해당하는 레시피가 없어요.</p>';
    };
    paint('');
    if(mode==='search'){$('#lookup').oninput=e=>paint(e.target.value.replaceAll(' ',''));$('#lookup').focus();}
  }
  function toggleSaved(id){
    const saved=data.saved.includes(id);
    if(saved)data.saved=data.saved.filter(v=>v!==id);
    else data.saved.unshift(id);
    document.querySelectorAll('[data-op=bookmark]').forEach(b=>{if(b.dataset.id===id)b.setAttribute('aria-pressed',!saved)});
    if(state.view==='shelf'&&state.tab==='saved')render(true);
    if(!save())toast('현재 창에서만 저장됩니다');
    else if(!drawer.open)toast(saved?'저장 목록에서 뺐어요':'우리집 손맛에 저장했어요');
  }
  function press(e){
    const button=e.target.closest('button[data-op]');
    if(!button)return;
    const {op,id,index,place,limit,date}=button.dataset;
    const i=Number(index);
    switch(op){
      case 'close': drawer.close();break;
      case 'search': case 'quick': lookup(op);break;
      case 'ingredient': lookup(op,stock().find(it=>it.i===i));break;
      case 'recipe':detail(recipe(id));break;
      case 'slide': {
        const track=$('.feature-track');
        track.scrollTo({left:track.clientWidth*i,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
        break;
      }
      case 'bookmark':toggleSaved(id);break;
      case 'shopping':shopping();break;
      case 'missing': {
        const names=recipe(id).ingredients.filter(n=>!available(n)&&!TablePantry.STAPLES.includes(n));
        addShopping(names);shopping();break;
      }
      case 'bought':data.shopping[i].done=!data.shopping[i].done;save();shoppingList();render(true);break;
      case 'remove-shopping':data.shopping.splice(i,1);save();shoppingList();render(true);break;
      case 'due':case 'all-stock':state.limit=op==='due'?3:0;state.closed.clear();go('pantry');break;
      case 'bin':
        if(state.closed.has(place))state.closed.delete(place);else state.closed.add(place);
        render(true);$(`[data-op=bin][data-place=${place}]`).focus({preventScroll:true});break;
      case 'filter':
        state.limit=Number(limit);state.closed.clear();render(true);
        $(`[data-limit="${limit}"]`).focus({preventScroll:true});break;
      case 'add-stock':case 'edit-stock':case 'sample': stockForm(i,place,op==='sample');break;
      case 'saved':case 'own':state.tab=op;render(true);break;
      case 'prev':case 'next':{
        const [y,m]=state.month.split('-').map(Number);
        state.month=TablePantry.today(new Date(y,m-1+(op==='next'?1:-1),1)).slice(0,7);
        state.chosenDay='';render(true);break;
      }
      case 'day':state.chosenDay=state.chosenDay===date?'':date;render(true);break;
      case 'all-days':state.chosenDay='';render(true);break;
      case 'record':record(i,recipe(id));break;
      case 'create':create(recipe(id));break;
      case 'member':member(i);break;
      case 'about':panel('시안 정보','<div class="stack"><h3>우리집 한끼</h3><p>이 창의 메뉴와 재료, 가족은 예시입니다. 변경 사항은 이 브라우저에만 저장됩니다.</p><p>음식과 재료 이미지는 AI로 만든 예시입니다. 사진 넣기는 미리 준비한 재료 네 개로 동작합니다.</p></div>');break;
    }
  }
  document.addEventListener('click',press);
  drawer.addEventListener('click',e=>{if(e.target===drawer)drawer.close()});
  drawer.addEventListener('close',()=>{if(!drawer.open)drawer.replaceChildren()});
  window.addEventListener('hashchange',route);
  // Refresh at local midnight, including a tab returning from sleep. Leave open forms intact.
  let displayedDay=day(), midnightTimer;
  function refreshDay(){
    clearTimeout(midnightTimer);
    const now=new Date();
    const midnight=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
    midnightTimer=setTimeout(refreshDay,midnight-now+50);
    if(displayedDay===day())return;
    displayedDay=day();
    render(true);
    const summary=$('.stock-summary',drawer);
    if(summary){
      const item=stock().find(i=>i.i===Number(summary.dataset.index));
      if(item) $('.stamp',summary).outerHTML=stamp(item);
    }
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDay()});
  window.addEventListener('pageshow',refreshDay);
  route();
  refreshDay();
})();
