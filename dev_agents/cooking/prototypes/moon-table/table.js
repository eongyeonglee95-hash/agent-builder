const q = (s, root=document) => root.querySelector(s);
const names = {a:'한 모로 두 끼',b:'재료 담기',c:'우리집 손맛',d:'자개 찬장',use:'두부 한 모로 시작하기'};
const paths = {
  back:'M19 12H4m7-7-7 7 7 7',
  next:'M5 12h14m-7-7 7 7-7 7',
  expand:'M5 19 19 5M7 5h12v12',
  check:'m4 12 5 5 11-11',
  right:'m9 5 7 7-7 7',
  plus:'M5 12h14M12 5v14',
  close:'m5 5 14 14M19 5 5 19',
  time:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M12 7v5l3 2',
  repeat:'M4 10a8 8 0 1 1 0 5m0-11v6h6'
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true" class="icon" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="${paths[name]}"/></svg>`;
const asset = '../../mobile/assets/';
const photo = (src,cls='') => !src ? `<figure class="photo ${cls}">사진 준비 중</figure>` : `<figure class="photo ${cls}"><img alt="" src="${asset}${src}.jpg"><figcaption>AI 예시</figcaption></figure>`;
const dish = (name,img,time,ingredients,pantry,steps) => ({name,img,time,ingredients,pantry,steps});
const book = {
  soy:dish('간장두부조림','soy-tofu',20,['tofu','leek'],'간장 2숟갈 · 물 4숟갈 · 식용유',[
    '두부 반 모를 도톰하게 잘라 물기를 닦고 대파를 송송 썬다.',
    '팬에 기름을 두르고 두부를 앞뒤로 노릇하게 굽는다.',
    '간장 2숟갈에 물 4숟갈을 섞어 붓는다. 대파를 넣고 약한 불로 졸인다.']),
  soup:dish('두부된장국','tableware/doenjang-soup',15,['tofu','leek'],'된장 1숟갈 · 물 2컵',[
    '두부 반 모는 깍둑썰기하고 대파는 어슷하게 썬다.',
    '냄비에 물을 붓고 된장을 풀어 끓인다.',
    '두부를 넣고 한소끔 끓인 뒤 대파를 더한다.']),
  stew:dish('배추두부찌개',null,25,['cabbage','tofu','leek'],'된장 1숟갈 · 물 2컵',[
    '배추와 두부 반 모를 한입 크기로 자른다.',
    '냄비에 물과 된장을 풀고 배추를 넣어 끓인다.',
    '두부와 송송 썬 대파를 넣고 한소끔 더 끓인다.']),
  egg:dish('달걀볶음밥','egg-rice',10,['egg','rice','leek'],'식용유 · 소금',[
    '대파는 잘게 썰고 달걀 두 개를 푼다.',
    '팬에 기름을 두르고 대파를 볶다가 달걀을 부어 익힌다.',
    '밥 한 공기를 넣고 고루 볶은 뒤 소금으로 간한다.']),
  rice:dish('콩나물밥','sprout-rice-thumb',15,['sprout','rice'],'간장 · 참기름',[
    '콩나물 한 줌을 씻어 냄비에 담고 물을 조금 붓는다.',
    '뚜껑을 덮고 콩나물을 푹 익힌다.',
    '따뜻한 밥 위에 콩나물을 얹고 간장과 참기름을 곁들인다.']),
  chicken:dish('간장 닭다리구이','soy-chicken-thumb',25,[],'간장 2숟갈 · 물 4숟갈 · 다진 마늘',[
    '닭다리살 300g의 물기를 닦는다.',
    '팬에 껍질 쪽부터 노릇하게 구워 뒤집는다.',
    '간장 2숟갈과 물 4숟갈, 다진 마늘을 섞어 붓는다. 타지 않게 뒤집어 가며 속까지 완전히 익힌다.'])
};
const action = (id,text,cls='primary',arrow='next') => `<button class="${cls}" data-act="${id}">${text}${arrow?icon(arrow):''}</button>`;
const mast = (right='')=>`<div class="mast"><div class="brand"><img src="../hankki/moon.svg" alt="">우리집 한끼</div>${right}</div>`;
const topBar = title=>`<div class="bar"><button data-act="back" aria-label="뒤로">${icon('back')}</button><b>${title}</b><button data-act="home" aria-label="첫 화면">${icon('close')}</button></div>`;
const minutes = meal=>`<span class="minutes">${icon('time')}${meal.time}분</span>`;
const label = keys=>keys.map(k=>foods[k][0]).join(' · ');
const seal = `<span class="seal"><img src="../hankki/moon.svg" alt=""></span>`;
const stores = [
  ['tofu','한 모','내일까지'],['sprout','한 봉','내일까지'],['cabbage','반 통','3일 남음'],
  ['leek','두 대','5일 남음'],['egg','여섯 알','12일 남음']
];
const storage = 'hankki.moon-table.demo.v1.';
function saved(key, fallback) {
  try {return JSON.parse(localStorage.getItem(storage+key)) ?? fallback} catch {return fallback}
}
function save(key,data) {
  try {localStorage.setItem(storage+key,JSON.stringify(data))} catch {}
}
function fresh(id) {
  return {id, view: id==='use'?'b':id, path:[], keys:[], meal:'soy', next:'soup', planned:false,
    open:false, spice:false, spices:saved('spices',['소금','간장','참기름']), shelf:saved('shelf',stores), pick:'rice', date:'미정', count:1,
    spoons:1, memory:saved('taste-'+id,null), remaining:true, focus:0};
}
const models=Object.fromEntries(Object.keys(names).map(id=>[id,fresh(id)]));
const gallery=q('#gallery');
const modelPanel=id=>q('#panel-'+id);

function pair(s) {
  const next=book[s.next];
  return `${mast('<span class="date">12월 14일 월요일</span>')}
    <div class="headline"><h2>두부 한 모로 <em>두 끼</em></h2>
    </div>
    <button data-act="cook:soy" class="hero" aria-label="간장두부조림 만드는 법">${photo('soy-tofu')}</button>
    <div class="meals">
     <button class="when" data-act="cook:soy"><i class="luna"></i><span>오늘 저녁 · 반 모<strong>간장두부조림</strong></span>${minutes(book.soy)}${icon('right')}</button>
     <button class="when" data-act="cook:${s.next}"><i class="luna late"></i><span>내일 저녁 · 반 모<strong>${next.name}</strong></span>${minutes(next)}${icon('right')}</button>
    </div>
    <div class="foot">${action('plan','두 끼 정하기')}${action('today','오늘만 정하기','plain','')}</div>`;
}
function plan(s) {
  return `${topBar('두 끼 정하기')}
    <div class="pad"><p class="eyebrow">두부 한 모</p><h2>반씩 나눠 쓸게요</h2>
    <div class="halves">${['soy',s.next].map((k,i)=>`<section>${photo(book[k].img)}<p><i class="luna ${i?'late':''}"></i>${i?'내일':'오늘'} · 반 모</p><h3>${book[k].name}</h3></section>`).join('')}</div>
    ${action('other','내일 메뉴 바꾸기','swap','repeat')}
    <h3>두 끼에 쓸 재료</h3>
    <p class="copy">두부 한 모 · 대파 한 대${s.next==='stew'?' · 배추 두 잎':''}<br>간장 · 된장 · 식용유</p>
    <p class="faint">오늘 먹고 남은 양을 확인한 뒤 내일 메뉴를 정해요.</p></div>
    <div class="foot">${action('both','오늘 두부조림 만들기')}</div>`;
}
function picker(s) {
  return `${mast(s.keys.length?action('empty','비우기','text',''):'')}
    <h2>뭐가 남았나요?</h2>
    <div class="landscape">${vessel(s.keys)}</div>
    <p class="picks" aria-live="polite">${s.keys.length?label(s.keys):s.id==='use'?'두부를 고르면 두 끼를 정할 수 있어요.':'먼저 쓸 재료를 세 가지까지 골라 보세요.'}</p>
    <div class="produce">${Object.keys(foods).map(k=>`<button data-act="item:${k}" aria-pressed="${s.keys.includes(k)}" ${s.keys.length===3&&!s.keys.includes(k)?'disabled':''}>${ingredient(k)}${foods[k][0]}</button>`).join('')}</div>
    <div class="foot">${s.keys.length?action('match','이걸로 뭐 해 먹지?'):'<button class="primary" disabled>재료를 골라 주세요</button>'}</div>`;
}
function matches(s) {
  const keys=s.keys;
  const result=Object.keys(book).filter(k=>book[k].ingredients.some(i=>keys.includes(i)));
  const points=k=>{
    const list=book[k].ingredients;
    const hit=list.filter(i=>keys.includes(i)).length;
    return hit*10 - (list.length-hit);
  };
  return result.sort((a,b)=>points(b)-points(a));
}
function found(s) {
  const list=matches(s);
  const k=list[s.focus], m=book[k];
  const stock=s.id==='d'?s.shelf.map(item=>item[0]):s.keys;
  const have=m.ingredients.filter(i=>stock.includes(i)), more=m.ingredients.filter(i=>!stock.includes(i));
  const unused=s.keys.filter(k=>!have.includes(k));
  const tofu=s.shelf.find(item=>item[0]==='tofu');
  const pairAvailable=k==='soy'&&(s.id!=='d'||tofu&&tofu[1]!=='0.5모');
  const onHand=more.length?'더 필요한 재료 · <b>'+label(more)+'</b>':s.id==='d'?'주재료는 찬장에 다 있어요.':'주재료는 다 담았어요.';
  return `${topBar('담은 재료로 한 끼')}
    <div class="pad"><p class="eyebrow">${label(have)}</p>
    <h2>${m.name}</h2>${photo(m.img,'match')}
    <div class="info">${minutes(m)}<span>${s.focus+1} / ${list.length}</span></div>
    <p class="copy">${onHand}<br>양념 · ${m.pantry}${unused.length?'<br>이번에 안 쓰는 재료 · '+label(unused):''}</p>
    ${list.length>1?action('alternate','다른 요리 보기','swap','repeat'):''}</div>
    <div class="foot">${pairAvailable?action('pair','두부가 한 모라면 두 끼 보기'):''}
    ${action('cook:'+k,'만드는 법',pairAvailable?'plain':'primary')}</div>`;
}
function notebook(s) {
  const prev=s.memory;
  return `${mast('<span class="date">우리집 손맛</span>')}
    <div class="album">${photo('soy-chicken-thumb')}
      <div class="tape"></div><span class="scribble">${prev?'오늘 저녁':'12. 07. 월'} </span>${seal}</div>
    <div class="pad diary"><h2>간장 닭다리구이</h2>
    <div class="info"><span>2인분</span>${minutes(book.chicken)}</div>
    <div class="writing">${prev?`${prev.used}숟갈 넣으니 ${prev.note}<br>다음엔 <em>${prev.next}숟갈</em>로.`:'두 숟갈은 좀 짜네.<br>다음엔 <em>한 숟갈만!</em>'}</div></div>
    <div class="foot">${action('note','간장 '+(prev?prev.next:'한')+' 숟갈로 만들기')}${action('original','원래 레시피 보기','plain','')}</div>`;
}
function cooking(s) {
  const m=book[s.meal], tune=['chicken','soy'].includes(s.meal), n=s.spoons;
  const amount=t=>tune?t.replace('간장 2숟갈',`간장 <mark>${n}숟갈</mark>`):t;
  return `${topBar('만드는 법')}<div class="pad">
    <div class="info"><h2>${m.name}</h2>${minutes(m)}</div>
    <p class="copy">${s.meal==='chicken'?'닭다리살 300g':label(m.ingredients).replace('두부', '두부 반 모')}<br>${amount(m.pantry)}</p>
    ${tune?`<div class="adjust"><div><b>간장 ${n}숟갈</b><small>${n===2?'원래 분량':'원래 2숟갈'}</small></div><div class="stepper"><button data-act="less" aria-label="반 숟갈 줄이기" ${n<=.5?'disabled':''}>−</button><button data-act="more" aria-label="반 숟갈 늘리기" ${n>=3?'disabled':''}>+</button></div></div>`:''}
    <ol>${m.steps.map(t=>`<li>${amount(t)}</li>`).join('')}</ol>
    </div><div class="foot">${action('ate',s.planned&&s.meal==='soy'?'다 먹었어요 · 남은 두부 확인':'다 먹었어요','primary','check')}</div>`;
}
function left(s) {
  return `${topBar('오늘 저녁')}<div class="pad"><h2>두부가 남았나요?</h2>
    <p class="copy">남은 만큼만 내일로 넘겨요.</p>
    <div class="big-tofu">${ingredient('tofu')}</div>
    ${[true,false].map(v=>`<button class="option" data-act="${v?'half':'none'}" aria-pressed="${v===s.remaining}">${v?'반 모 남았어요':'다 썼어요'}${v===s.remaining?icon('check'):''}</button>`).join('')}
    <p class="copy">${s.remaining?'내일은 남은 반 모로 '+book[s.next].name+'을 끓여요.':'내일 메뉴에서 '+book[s.next].name+'을 빼요.'}</p>
    </div><div class="foot">${action('after',s.id==='use'?'간은 어땠나요?':'내일 화면 미리 보기')}</div>`;
}
function taste(s) {
  return `${topBar('우리집 손맛')}<div class="pad">
    <h2>오늘 간은 어땠어요?</h2><p class="copy">${book[s.meal].name} · 간장 ${s.spoons}숟갈</p>
    ${photo(book[s.meal].img,'match')}
    ${['좀 짰어요','딱 좋았어요','싱거웠어요'].map((v,i)=>action('rate:'+i,v,'option','right')).join('')}
    </div><div class="foot">${action('skip','기록 안 하고 마치기','plain','')}</div>`;
}
function done(s) {
  const t=s.memory, nextDay=s.planned&&s.meal==='soy';
  return `${topBar(nextDay?'12월 15일 화요일':'먹은 기록')}<div class="pad">
    <p class="eyebrow">${nextDay?'내일 저녁 미리 보기':'오늘 저녁'}</p>
    <h2>${nextDay?(s.remaining?'어제 남긴 두부 반 모':'두부 한 모를 다 썼어요'):book[s.meal].name}</h2>
    ${nextDay&&s.remaining?`${photo(book[s.next].img,'match')}<h3>${book[s.next].name}</h3><p class="copy">${label(book[s.next].ingredients)} · ${book[s.next].time}분</p>`:nextDay?'<p class="copy">내일 두부 요리는 뺐어요.</p>':photo(book[s.meal].img,'match')}
    ${s.rated?`<div class="writing">${book[s.meal].name}<br>다음엔 간장 <em>${t.next}숟갈</em>로.</div>`:''}
    </div><div class="foot">${nextDay&&s.remaining?action('tomorrow',s.next==='stew'?'찌개 끓이기':'국 끓이기'):''}
    ${s.rated?action('repeat','다음번 분량으로 다시 보기',nextDay&&s.remaining?'plain':'primary'):action('home','처음으로','plain','')}</div>`;
}

function fronts(s) {
  return `<button class="doors" aria-label="${s.spice?'양념':'자개'} 찬장 열기" data-act="door" ${s.open?'inert':''}><span></span><span></span></button>`;
}
function cabinetHead(s){
  return `${mast(s.open?action('door','문 닫기','text',''):s.spice?'':action('add','재료 넣기','text','plus'))}
    <div class="wood-type">
      <button data-act="section:food" aria-pressed="${!s.spice}">식재료 <small>${s.shelf.length}</small></button>
      <button data-act="section:spice" aria-pressed="${s.spice}">양념 찬장 <small>${s.spices.length}</small></button>
    </div>`;
}
function seasonings(s){
  const portrait=name=>TableSeasoning.portrait({name});
  const items=s.spices.map(name=>`<div>${portrait(name)}<strong>${name}</strong></div>`).join('');
  const choices=TableSeasoning.ITEMS.map(({name},i)=>`<button data-act="season:${i}" aria-pressed="${s.spices.includes(name)}">${portrait(name)}<span>${name}</span></button>`).join('');
  return `${cabinetHead(s)}
  <div class="case peony ${s.open?'open':''}">
      <div class="shelves spice-line" ${s.open?'':'inert'}>${items||'아래에서 양념을 골라 주세요.'}</div>
      ${fronts(s)}
    </div>
    ${s.open?`<div class="pad spice-tools"><h3>집에 있는 양념</h3><p>다시 누르면 찬장에서 빠져요.</p>
      <div class="condiments">${choices}</div></div>`:`
      <div class="threshold"><small>모란과 나비 · AI 예시</small></div>
      <div class="pantry-below"><div class="info"><h3>먼저 쓸 재료</h3>${action('section:food','식재료','text','right')}</div>
      ${s.shelf.slice(0,4).map(([k,amount,date])=>`<button data-act="quick:${k}">${ingredient(k)}<b>${foods[k][0]}</b><span>${amount}</span><small>${date}</small>${icon('right')}</button>`).join('')||action('add','재료 넣기','plain','plus')}</div>
      <div class="foot">${action('door','양념 찬장 열기')}</div>`}
  `;
}
function cupboard(s) {
  if(s.spice)return seasonings(s);
  const row=([k,qty,deadline])=>`<button data-act="item:${k}" aria-pressed="${s.keys.includes(k)}" ${s.keys.length===3&&!s.keys.includes(k)?'disabled':''}>${ingredient(k)}<strong>${foods[k][0]}</strong><span>${qty}</span><small class="${deadline==='내일까지'?'soon':''}">${deadline}</small></button>`;
  const rush=s.shelf.filter(x=>x[2]==='내일까지');
  const first=(rush[0]||s.shelf[0])?.[0];
  const chosen=s.keys.length?s.keys:first?[first]:[];
  const suggestion=book[matches({keys:chosen})[0]];
  const shortcut=first?action('quick:'+first,suggestion.name+' 보기'):action('add','첫 재료 넣기','primary','plus');
  return `${cabinetHead(s)}
  <div class="case ${s.open?'open':''}">
    <div class="shelves" ${s.open?'':'inert'}>
      ${s.shelf.map(row).join('')}
      ${s.shelf.length<6?action('add','빈칸에 넣기','space','plus'):''}
    </div>
    ${fronts(s)}
  </div>
  <div class="threshold">${s.open?action('add','재료 넣기','text','plus'): '<small>달밤의 학 · AI 예시</small>'}
    ${s.open&&first?action('edit','수량과 기한 고치기','text','right'):''}</div>
  ${s.open?`<div class="picked" aria-live="polite">${suggestion?`
    ${photo(suggestion.img)}<div><span>${s.keys.length?label(s.keys):foods[first][0]+' 먼저 쓰기'}</span><h3>${suggestion.name}</h3>${minutes(suggestion)}</div>`:'빈칸을 눌러 재료를 넣어 보세요.'}</div>`:
   `<div class="urgent"><h3>${rush.length?'내일까지':'먼저 꺼내기'}</h3>${(rush.length?rush:s.shelf).slice(0,2).map(([k])=>`<button data-act="quick:${k}">${ingredient(k)}${foods[k][0]}${icon('right')}</button>`).join('')}</div>`}
  <div class="foot">${s.open?(s.keys.length?action('match','고른 재료로 요리 찾기'):shortcut):action('door','찬장 열기')}</div>`;
}
const unit={tofu:'모',leek:'대',cabbage:'통',egg:'알',rice:'공기',sprout:'봉'};
function fill(s) {
  const pick=s.pick, existing=s.shelf.find(i=>i[0]===pick);
  return `${topBar(s.edit?'수량과 기한 고치기':'찬장에 넣기')}
    <div class="pad"><h2>${s.edit?'어떤 재료를 고칠까요?':'무엇을 넣을까요?'}</h2>
    <div class="produce">${Object.keys(foods).filter(k=>!s.edit||s.shelf.some(i=>i[0]===k)).map(k=>`<button data-act="pick:${k}" aria-pressed="${k===pick}">${ingredient(k)}${foods[k][0]}</button>`).join('')}</div>
    <div class="adjust"><div><b>${foods[pick][0]} ${s.count}${unit[pick]}</b><small>${existing?'지금 '+existing[1]+' · 전체 수량을 고쳐요':'새로 담을 양'}</small></div>
    <div class="stepper"><button data-act="down" aria-label="수량 줄이기" ${s.count<=stepSize(pick)?'disabled':''}>−</button><button data-act="up" aria-label="수량 늘리기" ${s.count>=20?'disabled':''}>+</button></div></div>
    <label class="deadline">포장에 적힌 기한<select id="deadline">${[...new Set(['미정','내일까지','3일 남음','5일 남음',s.date])].map(d=>`<option ${s.date===d?'selected':''}>${d}</option>`).join('')}</select></label>
    ${s.edit?action('remove','다 썼어요','plain',''):''}</div>
    <div class="foot">${action('store',existing?'이대로 고치기':'찬장에 넣기','primary','check')}</div>`;
}
const stepSize=k=>['cabbage','tofu'].includes(k) ? .5 : 1;
function choose(s,k) {
  const item=s.shelf.find(i=>i[0]===k);
  s.pick=k;
  s.count=item?parseFloat(item[1])||({'두 대':2,'여섯 알':6,'반 통':.5}[item[1]]||1):1;
  s.date=item?.[2]||'미정';
}
const screens={a:pair,b:picker,c:notebook,d:cupboard,plan,found,cooking,left,taste,done,fill};
function draw(s,keep=false,door=false) {
  const panel=modelPanel(s.id), scroll=panel.scrollTop, focus=document.activeElement?.dataset.act;
  const theme=s.view==='a'||s.view==='plan'||s.view==='left'?'a':s.view==='b'?'b':s.view==='taste'?'c':s.view==='fill'?'d':s.id==='use'?(s.view==='found'?'b':'a'):s.id;
  panel.className='phone '+theme+' '+(s.view==='d'?'dark':'')+' view-'+s.view;
  const content=screens[s.view](s);
  // Scope SVG fragment identifiers when several samples share the gallery.
  panel.innerHTML=`<div class="screen">${content.replace(/(id="|href="#|url\(#)(stem|body|glaze|whiteware)\b/g,'$1'+s.id+'-$2')}</div>`;
  panel.scrollTop=keep?scroll:0;
  if(door){
    const element=q('.case',panel);
    element.classList.toggle('open',!s.open);
    element.getBoundingClientRect();
    element.classList.toggle('open',s.open);
  }
  const target=keep&&focus?q('[data-act="'+focus+'"]:not([inert])',panel):null;
  if(!panel.dataset.initial)panel.dataset.initial='true';
  else (target||panel).focus({preventScroll:true});
}
function act(s,verb,arg) {
  const {path,...snapshot}=s;
  function to(view) {
    path.push(snapshot);
    s.view=view;
    draw(s);
  }
  function cook(k,n=2){
    s.meal=k; s.spoons=n; s.rated=false;
    to('cooking');
  }
  switch(verb) {
    case 'home':return draw(models[s.id]=fresh(s.id));
    case 'back':
      if(s.path.length) Object.assign(s,s.path.pop());
      if(s.view==='d'){s.open=false;s.keys=[];}
      return draw(s);
    case 'cook':s.planned=false;return cook(arg);
    case 'today':s.planned=false;return cook('soy');
    case 'plan':return to('plan');
    case 'other':s.next=s.next==='soup'?'stew':'soup';break;
    case 'both':s.planned=true;return cook('soy');
    case 'item':s.keys=s.keys.includes(arg)?s.keys.filter(k=>k!==arg):[...s.keys,arg].slice(0,3);break;
    case 'empty':s.keys=[];break;
    case 'match':s.focus=0;return to('found');
    case 'quick':s.keys=[arg];s.focus=0;return to('found');
    case 'pair':return to('a');
    case 'alternate':s.focus=(s.focus+1)%matches(s).length;break;
    case 'note':return cook('chicken',s.memory?.next??1);
    case 'original':return cook('chicken');
    case 'more':s.spoons+=.5;break;
    case 'less':s.spoons-=.5;break;
    case 'ate':
      if(s.meal==='soy'&&s.planned)return to('left');
      return to(['soy','chicken'].includes(s.meal)?'taste':'done');
    case 'half':s.remaining=true;break;
    case 'none':s.remaining=false;break;
    case 'after':return to(s.id==='use'?'taste':'done');
    case 'rate':{
      const next=Math.max(.5,Math.min(3,s.spoons+[ -0.5,0,0.5 ][arg]));
      s.memory={used:s.spoons,next,note:['좀 짜다.','딱 좋다!','좀 싱겁다.'][arg]};
      s.rated=true;
      save('taste-'+s.id,s.memory);
      return to('done');
    }
    case 'skip':s.rated=false;return to('done');
    case 'tomorrow':s.planned=false;return cook(s.next);
    case 'repeat':s.planned=false;return cook(s.meal,s.memory.next);
    case 'section':
      s.spice=arg==='spice';s.open=false;s.keys=[];
      return draw(s);
    case 'season':{
      const name=TableSeasoning.ITEMS[Number(arg)].name;
      s.spices=s.spices.includes(name)?s.spices.filter(v=>v!==name):[name,...s.spices];
      save('spices',s.spices);
      break;
    }
    case 'door':s.open=!s.open;s.keys=[];return draw(s,true,true);
    case 'add':
    case 'edit':
      s.edit=verb==='edit';
      choose(s,s.edit?s.shelf[0][0]:Object.keys(foods).find(k=>!s.shelf.some(i=>i[0]===k))||s.shelf[0][0]);
      return to('fill');
    case 'pick':choose(s,arg);break;
    case 'down':s.count-=stepSize(s.pick);break;
    case 'up':s.count+=stepSize(s.pick);break;
    case 'remove':
    case 'store':{
      const entry=[s.pick,s.count+unit[s.pick],s.date];
      const index=s.shelf.findIndex(i=>i[0]===s.pick);
      if(verb==='remove')s.shelf.splice(index,1);
      else if(index>=0)s.shelf[index]=entry;
      else s.shelf.push(entry);
      s.keys=verb==='store'?[s.pick]:[];
      s.path=[];s.view='d';s.open=true;s.spice=false;
      save('shelf',s.shelf);
      return draw(s);
    }
  }
  draw(s,true);
}

const narrow=matchMedia('(max-width: 999px)');
const raw=new URLSearchParams(location.search).get('phone');
function render(){
  let view=raw||location.hash.slice(1);
  const spice=view==='spice';
  if(spice)view='d';
  if(!Object.hasOwn(names,view))view=narrow.matches?'a':'all';
  const all=view==='all';
  document.body.className=raw?'raw':all?'all':'single';
  document.querySelectorAll('nav a').forEach(a=>{
    if(a.hash==='#'+view)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  models.d=fresh('d');models.d.spice=spice;
  const ids=all?['a','b','c','d']:[view];
  gallery.innerHTML=ids.map(id=>`<section class="sample">
    <div class="cap"><a href="${all?'#'+id:'#all'}"><span>${id==='use'?'B → A → C':id.toUpperCase()}</span>${names[id]}${icon(all?'expand':'close')}</a></div>
    <div class="phone" aria-label="${names[id]}" role="region" tabindex="-1" id="panel-${id}" data-id="${id}"></div>
    </section>`).join('');
  ids.forEach(id=>draw(models[id]));
  window.scrollTo(0,0);
}
gallery.addEventListener('click',event=>{
  const btn=event.target.closest('[data-act]');
  if(btn&&!btn.disabled)act(models[btn.closest('.phone').dataset.id],...btn.dataset.act.split(':'));
});
// Modulate the light on the shell pieces. The polished black ground stays dark.
gallery.addEventListener('pointermove',event=>{
  const doors=event.target.closest('.doors');
  if(!doors||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const r=doors.getBoundingClientRect();
  doors.style.setProperty('--shine',100*(event.clientX-r.left)/r.width+'%');
  doors.style.setProperty('--tilt',100*(event.clientY-r.top)/r.height+'%');
});
gallery.addEventListener('change',e=>{
  if(e.target.id==='deadline')models.d.date=e.target.value;
});
window.addEventListener('hashchange',render);
window.addEventListener('pageshow',e=>{if(e.persisted)render()});
window.addEventListener('pagehide',()=>{
  if(modelPanel('d')&&models.d.open)draw(models.d=fresh('d'));
});
narrow.addEventListener('change',render);
q('#ideas').onclick=q('#read').onclick=()=>q('#notes').showModal();
q('#notes a').onclick=()=>q('#notes').close();
q('#restart').onclick=()=>{
  for(const id of Object.keys(models)){
    try {localStorage.removeItem(storage+'taste-'+id)} catch {}
  }
  try {localStorage.removeItem(storage+'open');localStorage.removeItem(storage+'shelf');localStorage.removeItem(storage+'spices')} catch {}
  for(const id of Object.keys(models))models[id]=fresh(id);
  render();
};
render();
