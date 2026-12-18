'use strict'
const paths={
  home:'<path d="M3 12h18c-.4 5-3.7 8-9 8s-8.6-3-9-8Zm4 9h10M5 12c0-2 1-4 3-4 1-3 6-3 7-1 3-.5 4 2 4 5"/><circle cx="13.8" cy="9" r="2.1" fill="#f9ce43" stroke="none"/>',
  fridge:'<rect x="5" y="2" width="14" height="19" rx="2"/><path d="M5 10h14M8 6v1.6M8 13v3M8 21v1M16 21v1"/>',
  book:'<path d="M5 20V5a2 2 0 0 1 2-2h12v15H7a2 2 0 0 0 0 4h12v-4M9 3v9l2.5-2 2.5 2V3"/>',
  history:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4m-8 7h2m4 0h2m-8 3h2"/>',
  family:'<circle cx="12" cy="8" r="3.4"/><path d="M6 21v-1a6 6 0 0 1 12 0v1M5.6 6.3a3.1 3.1 0 0 0 0 6m12.8 0a3.1 3.1 0 0 0 0-6M1 19q0-4 4-4m18 4q0-4-4-4"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.2"/><path d="m16 16 5 5"/>',
  bag:'<path d="M4.5 7.5h15l1.4 12.4a1.2 1.2 0 0 1-1.2 1.3H4.3a1.2 1.2 0 0 1-1.2-1.3L4.5 7.5ZM8 10V6a4 4 0 0 1 8 0v4"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6.6V12l3.5 2"/>',
  people:'<circle cx="9" cy="7.5" r="3.6"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M15.5 4.2a3.5 3.5 0 0 1 0 6.8M17 14.2c3 1 4.5 3 4.5 5.8"/>',
  pan:'<path d="M2 13h14c0 4-2 6-7 6s-7-2-7-6Zm14 0 6-5M6 9c1.7-2-1.6-2 0-4m4 4c1.7-2-1.6-2 0-4"/>',
  pot:'<path d="M4 9h16v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Zm-3 3h3m16 0h3M3 6h18M10 3h4"/>',
  save:'<path d="M5.2 4.5A1.5 1.5 0 0 1 6.7 3h10.6a1.5 1.5 0 0 1 1.5 1.5V21L12 16.8 5.2 21Z"/>',
  pen:'<path d="m4 15 11.6-11.6a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L9 20l-6 1 1-6Zm9.6-9.6 5 5M4 15l5 5"/>',
  close:'<path d="M5 5l14 14M5 19 19 5"/>', check:'<path d="m4.5 12 5 5 10-11"/>',
  plus:'<path d="M5 12h14M12 5v14"/>', minus:'<path d="M5 12h14"/>',
  more:'<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.75"/><circle cx="12" cy="12" r="1.75"/><circle cx="19" cy="12" r="1.75"/></g>',
  sprig:'<path d="M4 21c5-5 7-8 10-12M9 15C6 14 3 11 4 6c5 1 7 4 5 9Zm2-2c1-6 5-10 11-10-1 6-4 10-11 10Z"/>'
}
const sunset = `<svg class="daylight" aria-hidden="true" viewBox="0 0 46 34" fill="none">
  <path fill="#f7cc41" d="M9 24C9 6 35 5 37 23L21 25Z"/>
  <g stroke="#302d21" stroke-width="1.9" stroke-linecap="round">
    <path d="M9 23C11 8 33 5 36 23M3 24q20-2 39-1m-33 5q13-1 26-1m-18 5 11-1M5 15l-3-1m10-5L9 5m13 1 .1-4m10 7 3-4m5 10 4-2"/>
  </g></svg>`
const icon=(name,n=22)=>`<svg class="icon ${name}" aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
const $=s=>document.querySelector(s)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const inGallery=new URLSearchParams(location.search).get('sample')==='1'&&edition!==''
const key='hankki-'+(edition||'tonight')+'-v1'
let state=structuredClone(initial)
try {const saved=!inGallery&&JSON.parse(localStorage.getItem(key));if(saved)state={...state,...saved}} catch {}
let locked=false
function persist(){
  if(inGallery)return
  try {localStorage.setItem(key,JSON.stringify(state))}
  catch {locked=true}
}
const missing=m=>m.items.map(([x])=>x).filter(x=>!available(x))
const recordFor=m=>state.history.find(r=>r.id===m.id)
const boosted=m=>recordFor(m)?.score==='또 해요'
const ranked=m=>boosted(m)?1:recordFor(m)?.score==='다음엔 빼요'?-1:0
const nav=[['home',edition==='album'?'우리집 식탁':'오늘 한끼'],['fridge','냉장고'],['history','먹은 기록'],['book','우리집 손맛'],['family','우리 가족']]
const dialog=$('dialog')
let timer, panel='', detailId, previous, feedback='', focusTarget
function toast(message,undo=''){
  const notice=$('#notice')
  clearTimeout(timer)
  notice.innerHTML=esc(locked?'이 탭에서만 변경돼요.':message)+(undo?`<button data-act="${undo}">실행 취소</button>`:'')
  notice.classList.add('show')
  timer=setTimeout(clearToast,undo?6500:2600)
}
function clearToast(){$('#notice').classList.remove('show');$('#notice').replaceChildren()}
function meta(m){
  const item=(i,t)=>`<span>${icon(i,19)}${t}</span>`
  return `<div class="meta">${item('clock',m.time+'분')}${item('people',state.people+'인분')}${item(m.tool==='프라이팬'?'pan':'pot',m.tool)}</div>`
}
function saveButton(m){
  const saved=state.saved.includes(m.id)
  return `<button class="bookmark" data-act="save" data-id="${m.id}" aria-pressed="${saved}" aria-label="${m.name} ${saved?'저장 취소':'저장'}">${icon('save',20)}${saved?'저장됨':'저장'}</button>`
}
function photo(m,showSource=true){
  if(!m.file&&!trialPhotos.has(m.id))return '<span class="photo">완성 사진 준비 중</span>'
  const src=trialPhotos.get(m.id)||'assets/'+m.file+'.jpg'
  return `<span class="photo ${trialPhotos.has(m.id)?'trial':m.id}"><img src="${src}"  alt="${m.name}" draggable="false">${showSource?`<small>${m.source&&!trialPhotos.has(m.id)?'식품의약품안전처':'AI 예시'}</small>`:''}</span>`
}
function choices(){
  const m=byId[state.current]
  if(!m)return []
  return candidates(!m.season).slice(0,1)
}
function shortReason(m){
  const list=missing(m)
  if(list.length)return list.join('·')+' 필요'
  return '장보기 없이'
}
function mainActions(m) {
  const selected=state.chosen===m.id
  if(selected)return `<div class="actions">${action('recipe','레시피 보기',m.id)}${action('feedback','먹었어요',m.id,'secondary')}</div>`
  return `<div class="actions"><button class="primary" data-act="choose" data-id="${m.id}">${state.chosen?'이걸로 바꿀게요':'이걸로 할게요'}</button>${saveButton(m)}</div>`
}
function render(){
  const m=byId[state.current]
  $('nav').innerHTML=nav.map(([id,title])=>`<button data-act="${id}" ${id==='home'?'aria-current="page"':''}>${icon(id,23)}<span>${title}</span></button>`).join('')
  $('.tools').innerHTML=`<button class="tool" data-act="search" aria-label="요리 검색">${icon('search',24)}</button><button class="tool" data-act="bag" aria-label="장보기">${icon('bag',24)}${state.shopping.length?`<b>${state.shopping.length}</b>`:''}</button>`
  if(!m){$('#stage').innerHTML=emptyView();headerState();return}
  const note=recordFor(m), selected=state.chosen===m.id, need=missing(m)
  const latest=state.history.find(r=>r.day>=0)
  const confirmed=state.chosen && state.chosen!==m.id ? byId[state.chosen] : null
  $('#stage').innerHTML=`
    ${latest?`<button class="confirmed" data-act="history">${icon('check',17)}${latest.date} ${esc(latest.name||byId[latest.id]?.name)} · ${esc(latest.score)}</button>`:''}
    ${confirmed?`<button class="confirmed" data-act="pick" data-id="${confirmed.id}">${icon('check',17)} 정한 저녁 · ${confirmed.name} 다시 보기</button>`:''}
    <article class="lead" aria-label="대표 메뉴">
      <div class="day">${sunset}<strong>${state.day?when(state.day)+' 저녁':'오늘 저녁'}</strong><span>·　${m.season?'제철 한끼':'냉장고 털기'}</span>
        <button class="tool dots" data-act="more" aria-label="${m.name} 추천 설정">${icon('more')}</button>
      </div>
      <button class="cover" data-act="recipe" data-id="${m.id}" aria-label="${m.name} 레시피 미리 보기">${photo(m)}</button>
      <div class="story">
        <h2 aria-live="polite">${m.name}</h2>
        ${meta(m)}
        <div class="why">${selected?`<strong>${icon('check',18)}저녁으로 정했어요</strong> <button class="text" data-act="unchoose">다시 고르기</button>`:
          `${esc(reasonFor(m))} ${need.length?`<button class="text buy" data-act="add" data-id="${m.id}">${need.every(x=>state.shopping.includes(x))?'장보기 목록':need.join('·')+' 담기'}</button>`:'<span>장 볼 건 없어요.</span>'}`}</div>
        ${note?.note?`<button class="memo" data-act="history"><span>${icon('pen',15)}${esc(note.date)} 메모</span><em>${esc(note.note)}</em></button>`:`<div class="simple">${m.season?icon('sprig',19)+'12월 제철 · ':''}${m.items.slice(0,3).map(([name,n,u])=>name+' '+amount(n,u)).join('  ·  ')}</div>`}
        ${mainActions(m)}
      </div>
    </article>
    <div class="below">${otherMeal()}${overview()}</div>
    ${state.skip.length?action('restore','넘긴 메뉴 다시 보기','','text'):''}`
  decorate()
  if(edition&&$('.lead'))arrangeEdition(m)
}
function amount(n,unit){
  const value=Math.round(n*state.people/4*1000)/1000
  const whole=Math.floor(value)
  const frac={0.25:'¼',0.5:'½',0.75:'¾'}[value-whole]
  return (frac?String(whole||'')+frac:value)+unit
}
function show(view,title,body,foot=''){
  if(view in routes)return openPage(view,title,body,foot)
  clearToast()
  panel=view
  dialog.innerHTML=`<div class="sheetbar flex"><h3 id="dialogTitle">${title}</h3><button class="tool" aria-label="닫기" data-act="close">${icon('close')}</button></div>
    <div class="sheet">${body}</div>${foot?`<div class="foot">${foot}</div>`:''}`
  if(!dialog.open){focusTarget=document.activeElement;dialog.showModal()}
  noticeElement.remove()
  dialog.append(noticeElement)
  $('dialog .sheet').scrollTop=0
  $('.sheetbar button').focus({preventScroll:true})
}
const noticeElement=$('#notice')
function closePanel(){
  if(!dialog.open)return
  clearToast()
  releaseReceipt()
  document.body.append(noticeElement)
  dialog.close()
  panel=''
  if(screen==='book'){book();return}
  if(screen==='fridge'){fridge();return}
  if(focusTarget?.isConnected)focusTarget.focus({preventScroll:true})
  else restoreAnchor('.cover')
}
dialog.addEventListener('cancel',ev=>{ev.preventDefault();closePanel()})
dialog.addEventListener('click',ev=>{if(ev.target===dialog){
  const r=dialog.getBoundingClientRect()
  if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)closePanel()
}})
const action=(act,label,id='',style='primary')=>`<button class="${style}" data-act="${act}" data-id="${id}">${label}</button>`
function rows(list,saved=false){
  return list.map(m=>`<div class="recipeRow">
    <button class="row" data-act="recipe" data-id="${m.id}">${photo(m,false)}
    <span><strong>${m.name}</strong><span class="sub">${m.time}분 · ${shortReason(m)}</span></span></button>
    ${saved?`<button class="tool" data-act="remove" data-id="${m.id}" aria-label="${m.name} 저장 취소">${icon('close',18)}</button>`:''}</div>`).join('')
}
function book(){
  show('book','우리집 손맛',`<h4>저장한 요리 ${state.saved.length}</h4>
    ${state.saved.length?rows(state.saved.map(id=>byId[id]),true):'<p class="empty">요리 옆 책갈피를 누르면 여기에 모여요.</p>'}
    <h4>다른 요리</h4>${rows(meals.filter(m=>!state.saved.includes(m.id)))||'<p>모든 요리를 저장했어요.</p>'}`)
}
function historyView(){diary()}
function search(){
  show('search','요리 검색',`<input type="search" aria-label="요리나 재료" placeholder="요리나 재료 이름" maxlength="40"><div id="results">${rows(meals)}</div>`)
  const field=dialog.querySelector('input')
  field.focus()
  field.addEventListener('input',()=>{
    const q=field.value.replace(/\s/g,'')
    $('#results').innerHTML=rows(meals.filter(m=>(m.name+m.items.map(i=>i[0]).join(' ')).replace(/\s/g,'').includes(q)))||'<p class="empty">이 재료로 만든 요리가 아직 없어요.</p>'
  })
}
function stepper(){
  return `<div class="stepper">
    <button class="tool" data-act="less" aria-label="인분 줄이기" ${state.people===1?'disabled':''}>${icon('minus',18)}</button>
    <b>${state.people}인분</b><button class="tool" data-act="morePeople" aria-label="인분 늘리기" ${state.people>=8?'disabled':''}>${icon('plus',18)}</button></div>`
}
function bag(){
  show('bag','장보기',`<h4>살 것 ${state.shopping.length}</h4>${state.shopping.map((x,i)=>`<div class="line"><b>${esc(x)}</b>
    <div class="inline">${action('bought','샀어요',i,'text')}<button class="tool" data-act="drop" data-id="${i}" aria-label="${esc(x)} 빼기">${icon('close',18)}</button></div></div>`).join('')||'<p class="empty">아직 담은 재료가 없어요.</p>'}
    ${state.purchased.length?`<h4>냉장고에 넣었어요</h4>${state.purchased.map((x,i)=>`<div class="line"><b>${esc(x)}</b>${action('unbuy','되돌리기',i,'text')}</div>`).join('')}`:''}
    ${meals.some(m=>!conflicts(m).length&&missing(m).some(x=>!state.shopping.includes(x)))?`<h4>더 필요한 재료</h4>${meals.filter(m=>!conflicts(m).length&&missing(m).some(x=>!state.shopping.includes(x))).map(m=>`<div class="line">${m.name}${action('add',missing(m).join('·')+' 담기',m.id,'text')}</div>`).join('')}`:''}`)
}
function recipe(id,keep=false){
  const m=byId[id],note=recordFor(m),need=missing(m),chosen=state.chosen===id
  if(conflicts(m).length){
    show('conflict',m.name,'<p>가족이 피하는 재료가 있어요. '+esc(conflicts(m).join(' · '))+'</p>',action('family','가족 입맛 보기'));return
  }
  const scroll=keep?$('dialog .sheet').scrollTop:0
  detailId=id
  const adapt=m.id==='chicken'&&note?.note.includes('대파는 두 배로')
  const doubling=adapt&&state.extra
  const needAct=need.every(x=>state.shopping.includes(x))?'장보기 목록 보기':need.join('·')+' 담기'
  show('recipe',chosen?(state.day?when(state.day)+' 저녁으로 정했어요':'오늘 저녁으로 정했어요'):'레시피',`
    <div class="mini">${photo(m)}<div><h4 class="title-serif">${m.name}</h4><p class="sub">${m.time}분 · ${m.tool}</p></div></div>
    ${note?.note?`<div class="reminder"><span class="sub">${esc(note.date)} 메모</span><em>${esc(note.note)}</em>
     ${adapt?`<button role="switch" aria-checked="${!!doubling}" class="filter" data-act="adapt">대파 두 배 넣기<i></i></button>`:''}</div>`:''}
    <div class="flex"><h4>재료</h4>${stepper()}</div>
    <div class="ingredients">${m.items.map(([x,n,u])=>`<div class="${need.includes(x)?'need':''}"><span>${x}</span><b>${amount(doubling&&x==='대파'?n*2:n,u)}</b></div>`).join('')}</div>
    ${need.length?action('add',icon('bag',19)+needAct,m.id,'secondary'):''}
    <h4>만드는 법</h4><ol>${m.steps.map((step,i)=>`<li>${doubling&&i===0?step.replace('대파는','대파 '+amount(2,'대')+'는'):step}</li>`).join('')}</ol>
    ${m.source?`<p class="sub">식품의약품안전처 ‘시금치들깨무침’을 참고했어요. <a href="${m.source}" target="_blank" rel="noopener">원본 사진</a></p>`:'<p class="sub">시안용 레시피 · 사진은 AI 예시예요.</p>'}`,
    `<div class="actions">${chosen?action('feedback',recordFor(m)?.date==='오늘'?'식사 기록 수정':'먹은 기록 남기기',id):action('choose',state.chosen?'이걸로 바꿀게요':'이걸로 할게요',id)}${saveButton(m)}</div>`)
  $('dialog .sheet').scrollTop=scroll
}
function logMeal(id){
  const m=byId[id]||{name:esc(manualName)}
  feedback=''
  show('log',m.name,`<h4>다음에도 해 먹을까요?</h4>
    <div class="tastes">${['또 해요','그저 그래요','다음엔 빼요'].map(score=>`<button aria-pressed="${feedback===score}" data-act="score">${score}</button>`).join('')}</div>
    <label for="memo">다음에 볼 메모 <small>선택</small></label>
    <textarea id="memo" rows="3" maxlength="90" placeholder="다음엔 대파를 더 넣자."></textarea>
    <p class="sub">‘또 해요’를 누르면 비슷한 재료를 쓴 요리를 먼저 보여줘요.</p>`,action('finish','식사 기록 남기기',id))
  $('[data-act="finish"]').disabled=!feedback
}
function selectDish(id){
  if(!byId[id]){settle();render();return}
  if(conflicts(byId[id]).length){recipe(id);return}
  state.current=id
  state.skip=state.skip.filter(x=>x!==id)
  persist()
  render()
  window.scrollTo(0,0)
}
function swap(list,x){
  return list.includes(x)?list.filter(item=>item!==x):[x,...list]
}
function restoreAnchor(selector){$(selector)?.focus({preventScroll:true})}
function toggleSave(id){
  state.saved=swap(state.saved,id)
  persist()
  const kept=state.saved.includes(id)
  if(screen==='book'&&!dialog.open){book();return}
  const inDialog=dialog.open
  document.querySelectorAll('.bookmark[data-id="'+id+'"]').forEach(el=>{el.outerHTML=saveButton(byId[id])})
  restoreAnchor(inDialog?'dialog .bookmark':'main .bookmark')
  toast(kept?'우리집 손맛에 저장했어요.':'우리집 손맛에서 뺐어요.')
}
function skip(){
  const id=state.current
  closePanel()
  previous=structuredClone(state)
  state.skip.push(id)
  if(state.chosen===id)state.chosen=null
  settle();render();window.scrollTo(0,0)
  toast('이번 추천에서 뺐어요.','undo')
}
function add(id){
  state.shopping=[...new Set([...state.shopping,...missing(byId[id])])]
  persist();render();bag()
}
function handle(btn){
  const {act,id}=btn.dataset
  const m=byId[state.current]
  if(act!=='undo')clearToast()
  switch(act){
    case 'home':toHome();if(state.current)selectDish(state.chosen||state.current);else render();break
    case 'both':closePanel();comparing=true;syncHash();render();window.scrollTo(0,0);break
    case 'layout':comparing=!comparing;syncHash();render();window.scrollTo(0,0);break
    case 'art':galleryArt(id);break
    case 'memory':openMemory(Number(id));break
    case 'stockTab':stapleTab=id==='true';fridge();break
    case 'close':closePanel();break
    case 'pick':selectDish(id);restoreAnchor('.cover');break
    case 'recipe':recipe(id);break
    case 'save':case 'remove':toggleSave(id);break
    case 'choose':
      if(conflicts(byId[id]).length){recipe(id);break}
      toHome();state.chosen=id
      selectDish(id)
      recipe(id)
      break
    case 'unchoose':state.chosen=null;persist();render();break
    case 'more':
      show('more',m.name,action('recipe','레시피 미리 보기',m.id,'line')+action('pictures','메뉴 사진 바꿔 보기',m.id,'line')+
        (edition==='supper'&&choices().length?action('both','두 메뉴 나란히 보기','','line'):'')+
        action('skip','이번 추천에서 빼기',m.id,'line')+
        (state.skip.length?action('restore','오늘 뺀 메뉴 다시 보기','','line'):''))
      break
    case 'skip':skip();break
    case 'undo':if(previous){state=previous;previous=null;persist();render();if(screen==='fridge')fridge()}clearToast();break
    case 'restore':closePanel();state.skip=[];settle();render();break
    case 'search':search();break
    case 'fridge':fridge();break
    case 'family':family();break
    case 'book':book();break
    case 'history':historyView();break
    case 'bag':bag();break
    case 'add':add(id);break
    case 'drop':case 'bought':case 'unbuy':
      if(act==='unbuy'){
        const [x]=state.purchased.splice(Number(id),1)
        state.stock=state.stock.filter(item=>item.name!==x)
        state.shopping.push(x)
      }else{
        const [x]=state.shopping.splice(Number(id),1)
        if(act==='bought'){
          state.purchased.push(x)
          upsert(x,'',null,false)
        }
      }
      settle();render();bag();break
    case 'extraOnTable':
      state.extra=!state.extra
      persist();render();restoreAnchor('.familyLine [role=switch]');break
    case 'less':case 'morePeople':case 'adapt':
      if(act==='adapt')state.extra=!state.extra
      else state.people=Math.min(8,Math.max(1,state.people+(act==='less'?-1:1)))
      persist();render()
      if(panel==='recipe')recipe(detailId,true)
      else family()
      restoreAnchor('dialog [data-act="'+act+'"]')
      break
    case 'feedback':logMeal(id);break
    case 'score':
      feedback=btn.textContent
      dialog.querySelectorAll('.tastes button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
      $('[data-act="finish"]').disabled=false
      break
    case 'finish':
      state.history.unshift({id,name:byId[id]?.name||manualName,day:state.day,date:when(state.day),score:feedback,note:$('#memo').value.trim()})
      state.day++
      state.chosen=null
      state.skip=[]
      toHome();settle();render();window.scrollTo(0,0);break
    case 'pictures':case 'photoMenu':openPhotos(id||state.current);break
    case 'copyBrief':copyBrief(id);break
    case 'loadPhoto':$('#pictureInput').click();break
    case 'discardPhoto':clearTrial(id);render();openPhotos(id);break
    case 'tryPhoto':comparing=false;toHome();selectDish(id);break
    default:kitchenAct(act,id,btn);break
    case 'reset':
      show('reset','처음부터 볼까요?','<p>이 시안에서 바꾼 메뉴, 저장한 요리, 장보기와 식사 기록이 처음 예시로 돌아가요.</p>',action('resetOK','처음 예시로 돌리기'))
      break
    case 'resetOK':
      previous=structuredClone(state)
      for(const id of trialPhotos.keys())clearTrial(id)
      state=structuredClone(initial)
      persist();comparing=false;toHome();render();window.scrollTo(0,0);toast('처음 예시로 돌아왔어요.','undo');break
  }
}
document.addEventListener('click',ev=>{
  const btn=ev.target.closest('button[data-act]')
  if(btn&&!btn.disabled)handle(btn)
})
function cycle(dir){
  if(!state.current||!choices().length)return
  const visible=[...choices(),byId[state.current]]
  const ring=meals.filter(m=>visible.includes(m))
  const index=ring.findIndex(m=>m.id===state.current)
  selectDish(ring[(index+dir+ring.length)%ring.length].id)
}
let origin
$('#stage').addEventListener('touchstart',e=>{
  origin=e.target.closest('.cover')&&e.touches.length===1?e.touches[0]:null
},{passive:true})
$('#stage').addEventListener('touchend',e=>{
  if(!origin)return
  const dx=e.changedTouches[0].clientX-origin.clientX,dy=e.changedTouches[0].clientY-origin.clientY
  origin=null
  if(Math.abs(dx)>46&&Math.abs(dx)>1.4*Math.abs(dy)){
    if(e.cancelable)e.preventDefault()
    cycle(dx<0?1:-1)
  }
},{passive:false})
document.addEventListener('keydown',ev=>{
  if(!dialog.open&&screen==='home'&&!comparing&&['ArrowLeft','ArrowRight'].includes(ev.key)&&!ev.metaKey&&!ev.altKey){
    ev.preventDefault();cycle(ev.key==='ArrowRight'?1:-1);restoreAnchor('.cover')
  }
})
document.addEventListener('error',ev=>{
  const parent=ev.target.closest?.('.photo')
  if(!parent)return
  parent.hidden=true
  if(parent.closest('.cover')){
    parent.closest('.cover').hidden=true
    $('.lead').classList.add('no-photo')
  }
},true)

if(edition==='light'||edition==='album')drawHankki()
else if(edition) $('.logo img').src='assets/mark.svg'
if(!byId[state.current]||conflicts(byId[state.current]).length)settle()
render()
window.addEventListener('hashchange',route)
route()
