const routes={home:'home',fridge:'cabinet',history:'notes',book:'shelf',family:'family'}
let screen='home', comparing=location.hash==='#compare'||location.search.includes('view=compare')
function syncHash(){
  const fragment='#'+(screen==='home'&&comparing?'compare':routes[screen])
  if(location.hash!==fragment)history.replaceState(null,'',location.pathname+location.search+fragment)
  if(parent!==window)parent.postMessage(fragment,location.origin)
}
function headerState(){
  document.querySelectorAll('nav button').forEach(b=>{
    if(b.dataset.act===screen)b.setAttribute('aria-current','page')
    else b.removeAttribute('aria-current')
  })
}
function openPage(view,title,body,foot=''){
  const target=$('.tab-screen')
  const stay=screen===view&&!dialog.open
  const y=window.scrollY
  closePanel()
  clearToast()
  screen=view
  $('#stage').hidden=true
  target.hidden=false
  const labels={fridge:'냉장고',book:'우리집 손맛',history:'먹은 기록',family:'우리 가족'}
  const subtitle={
    fridge:`${state.stock.length}가지 보관 중 · 사흘 안에 ${soon().filter(i=>last(i)>=0).length}가지`,
    book:'나중에 또 만들 요리',
    history:`${when(state.day)} 기준 · ${state.history.length}끼`,
    family:`같이 먹는 식구 ${state.people}명`
  }[view]
  target.dataset.tab=view
  target.innerHTML=`<div class="pageTitle"><div><h2>${labels[view]}</h2><p>${subtitle}</p></div><span class="drawing ${view}" aria-hidden="true"></span></div>
    <div class="sheet">${body}</div>
    ${foot?`<div class="pageFoot">${foot}</div>`:''}
    ${view==='family'?`<div class="demo"><span>${inGallery?'비교용 예시 · 새로 열면 초기화':'예시 가족 · 이 브라우저에만 저장'}</span>${action('reset','처음부터 보기','','text')}</div>`:''}`
  target.querySelectorAll('[data-act=close]').forEach(b=>b.dataset.act='home')
  headerState();syncHash()
  window.scrollTo(0,stay?y:0)
}
function toHome(){
  closePanel()
  $('.tab-screen').hidden=true
  $('.tab-screen').replaceChildren()
  $('#stage').hidden=false
  screen='home'
  headerState();syncHash()
  window.scrollTo(0,0)
}
function route(){
  const hash=location.hash.slice(1)
  closePanel()
  if(hash==='compare'||hash==='home')comparing=hash==='compare'||(hash==='home'&&location.search.includes('view=compare'))
  if(hash==='photos'){toHome();openPhotos();return}
  const fn={cabinet:fridge,notes:historyView,shelf:book,family}[hash]
  if(fn)fn()
  else {toHome();render()}
}
function viewToggle(){
  return `<button class="layout" data-act="layout" aria-label="${comparing?'한 장씩 보기':'나란히 보기'}"><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><rect x="2" y="3" width="16" height="14" rx="2"/>${comparing?'':'<path d="M10 3v14"/>'}</svg>${comparing?'한 장씩':'나란히'}</button>`
}
function decorate(){
  headerState()
  const lead=$('.lead')
  if(!lead)return
  const m=byId[state.current],alt=choices()[0]
  const day=$('.day'),headline=$('.story h2')
  const actionsMenu=$('.day .dots')
  if(alt)actionsMenu.before(document.createRange().createContextualFragment(viewToggle()))
  if(!comparing||!alt){
    const name=document.createElement('div')
    name.className='dishTitle'
    name.append(headline)
    if(alt){
      const idx=m.season?2:1
      name.insertAdjacentHTML('beforeend',`<button data-act="pick" data-id="${alt.id}" class="progress" aria-label="다음 메뉴 · ${alt.name}"><i class="${idx===1?'on':''}"></i><i class="${idx===2?'on':''}"></i>${idx} / 2</button>`)
    }
    day.after(name)
    return
  }
  const dishes=m.season?[alt,m]:[m,alt]
  const summary=$('.below')
  const cell=dish=>{
    const due=urgentIn(dish)
    return `<article>
      <span class="origin">${icon(dish.season?'sprig':'fridge',17)}${dish.season?'제철 한끼':'냉장고 털기'}</span>
      <button class="peek" data-act="recipe" data-id="${dish.id}">${photo(dish)}<strong>${dish.name}</strong>
      <span class="sub">${dish.time}분 · ${shortReason(dish)}</span>
      <span class="hint">${dish.season?dish.season+'가 제철이에요.':due?esc(due.name)+' '+deadline(due):'집에 있는 재료로'}</span></button>
      ${dish.id===state.chosen?action('recipe','정한 메뉴 보기',dish.id):action('choose',state.chosen?'이걸로 바꾸기':'이걸로 할게요',dish.id)}
    </article>`
  }
  lead.outerHTML=`<section class="compare"><div class="day">${sunset}<strong>${state.day?when(state.day)+' 저녁':'오늘 저녁'}</strong>${viewToggle()}</div>
    <div class="compareGrid">${dishes.map(cell).join('')}</div></section>`
  summary.querySelector('.sideChoice')?.remove()
}
function galleryArt(which='moon'){
  show('art',which==='moon'?'달밤의 학':'모란',`<button class="cabinetArt" data-act="fridge"><img src="assets/${which}.webp" alt="${which==='moon'?'달빛 아래 학과 소나무가 있는 자개문':'모란을 수놓은 자개문'}"></button><p class="sub">${which==='moon'?'식재료':'양념'} 찬장 · AI 예시</p>`,action('fridge','찬장 열기'))
}
const thumbnails=['tofu','eggs','scallions','chicken','cabbage','onion','beef','sprouts']
let stapleTab=false
function pantryPane(){
  const stapleSet=new Set(pantry.slice(10))
  const ingredients=state.stock.filter(i=>stapleSet.has(i.name)===stapleTab).sort((a,b)=>last(a)-last(b))
  const section=(val,name)=>`<button data-act="stockTab" data-id="${val}" aria-pressed="${stapleTab===val}">${name} ${state.stock.filter(i=>stapleSet.has(i.name)===val).length}</button>`
  const items=standard.slice(0,8).map(([name,n,u],idx)=>`<button data-act="quick" data-id="${idx}" aria-label="${name} ${n}${u} 추가"><span><img src="assets/${thumbnails[idx]}.jpg" alt="">${icon('plus',16)}</span>${name}</button>`).join('')
  const jar=stapleTab?'peony':'moon'
  return `<div class="stockTabs">${section(false,'식재료')}${section(true,'양념')}<button class="door" data-act="art" data-id="${jar}"><img src="assets/${jar}.webp" alt="">자개문</button></div>
    ${stapleTab?'':`<div class="flex fast"><h4>자주 쓰는 재료</h4><span>누르면 바로 추가</span></div><div class="produce">${items}</div>`}
    <div class="pair">${action('receipt','영수증 · 주문 내역','','secondary')}${action('newStock',icon('plus',16)+'직접 쓰기','','secondary')}</div>
    <div class="sectionhead"><h4>${stapleTab?'우리집 양념':'기한이 가까운 순'}</h4>${action('bag','장보기 목록','','text')}</div>
    ${ingredients.map(i=>`<button class="line" data-act="editStock" data-id="${state.stock.indexOf(i)}"><span><b>${esc(i.name)}</b> <small>${esc(i.qty)}</small></span><span class="${last(i)<=0?'urgent':''}">${i.day==null?'수정':deadline(i)}</span></button>`).join('')||'<p>아직 재료가 없어요.</p>'}`
}
function diary(){
  const entries=state.history.map(r=>{
    const m=byId[r.id]
    const attrs=m?`data-act="recipe" data-id="${r.id}"`:'disabled'
    return `<button class="journal" ${attrs}><span class="sub">${esc(r.date)} 저녁</span><span class="score">${esc(r.score)}</span>
      <span class="entry">${m?photo(m):''}<span><strong>${esc(r.name||m?.name)}</strong>${r.note?`<em>${esc(r.note)}</em>`:''}</span></span></button>`
  }).join('')
  show('history','먹은 기록',action('logPick',icon('pen',18)+'한 줄 남기기')+entries)
}

// A separate, opt-in layout. The existing controls keep their keyboard and touch handlers.
function arrangeEdition(m){
  const lead=$('.lead')
  if(!lead)return
  const day=lead.querySelector('.day'), title=lead.querySelector('.dishTitle')
  const cover=lead.querySelector('.cover'), actions=lead.querySelector('.actions')
  const spread=document.createElement('div')
  spread.className='spread'
  lead.prepend(spread)
  spread.append(cover)
  const mark=actions.querySelector('.bookmark')
  if(mark){
    spread.append(mark)
    actions.insertAdjacentHTML('afterbegin',action('recipe','레시피',m.id,'secondary'))
  }else{
    spread.insertAdjacentHTML('beforeend',saveButton(m))
  }
  const origin=day.querySelector('span')
  origin.innerHTML=icon(m.season?'sprig':'fridge',17)+(m.season?'제철 한끼':'냉장고 털기')
  day.querySelector('.daylight').remove()
  day.querySelector('strong').remove()
  const next=title.querySelector('.progress')
  if(next){
    next.innerHTML=origin.innerHTML+'<i></i><i></i>'
    next.classList.toggle('season',Boolean(m.season))
    next.setAttribute('aria-label',origin.textContent+' · '+next.getAttribute('aria-label'))
    origin.replaceWith(next)
  }
  const memo=lead.querySelector('.memo')
  if(['table','light'].includes(edition)&&memo&&m.id==='chicken'&&memo.textContent.includes('대파'))memo.classList.add('scallion')
  const due=urgentIn(m)
  const line=lead.querySelector('.why')
  if(due&&last(due)===0&&line.firstChild.nodeType===3&&line.firstChild.data.includes('오늘까지')){
    const [pre,post]=line.firstChild.data.split('오늘까지')
    const tag=document.createElement('b')
    tag.textContent='오늘까지'
    line.firstChild.replaceWith(pre,tag,post)
  }
  if(edition==='album')albumHome(m,lead,memo)
  if(edition==='supper'){
    dinnerPage(m,{lead,day,title,spread,actions,memo,line,due})
    return
  }
  if(edition==='press'){
    const metaLine=lead.querySelector('.meta')
    title.after(metaLine,spread)
    const today=new Date(baseDate+state.day*dayMs)
    day.insertAdjacentHTML('afterbegin','<time datetime="'+ymd(state.day)+'">'+when(state.day)+' '+('일월화수목금토'[today.getUTCDay()])+'요일</time>')
  }
  if(edition==='market'){
    const urgent=soon().filter(i=>last(i)>=0).slice(0,3)
    if(urgent.length){
      const shelf=document.createElement('section')
      shelf.className='produceToday'
      shelf.innerHTML='<div class="flex"><h3>먼저 쓸 재료</h3>'+action('fridge',icon('plus',16)+'재료 추가','','inline text')+'</div>'+
        '<div class="bins">'+urgent.map(item=>{
          const n=standard.findIndex(s=>s[0]===item.name)
          const thumb=thumbnails[n]?`<img src="assets/${thumbnails[n]}.jpg" alt="">`:icon('fridge',28)
          return `<button data-act="editStock" data-id="${state.stock.indexOf(item)}">${thumb}<strong>${esc(item.name)}</strong><span class="${last(item)===0?'urgent':''}">${deadline(item)}</span></button>`
        }).join('')+'</div>'
      lead.before(shelf)
      $('.below .use-first')?.remove()
    }
    const group=document.createElement('div')
    group.className='marketDish'
    day.after(group)
    group.append(spread)
    const details=document.createElement('div')
    group.append(details)
    details.append(title,lead.querySelector('.meta'))
    details.append(spread.querySelector('.bookmark'))
  }
  if(edition==='diary'){
    const top=document.createElement('div')
    top.className='entryHead'
    const today=new Date(baseDate+state.day*dayMs)
    top.innerHTML=`<time datetime="${ymd(state.day)}"><b>${today.getUTCMonth()+1}.${String(today.getUTCDate()).padStart(2,'0')}</b> ${'일월화수목금토'[today.getUTCDay()]}요일 저녁</time>`
    day.prepend(top)
    day.after(spread)
    if(memo)day.after(memo)
    const entry=recordFor(m)
    if(memo&&entry?.score) memo.querySelector('span').innerHTML=icon('pen',15)+esc(entry.date)+' · '+esc(entry.score)
    title.append(spread.querySelector('.bookmark'))
  }
}

// Compact single-dish page. Keep secondary functions available from the tabs and overflow menu.
function dinnerPage(m,{lead,day,title,spread,actions,memo,line,due}){
  title.append(spread.querySelector('.bookmark'),day.querySelector('.dots'))
  day.remove()
  const current=state.chosen===m.id
  const next=choices()[0]
  const need=missing(m)
  const details=lead.querySelector('.meta')
  const type=m.season?'제철 한끼':'냉장고 털기'
  details.textContent=[type,m.time+'분',state.people+'인분',need.length?'':'장보기 없이'].filter(Boolean).join('  ·  ')
  if(!current){
    if(!need.length){
      line.textContent=reasonFor(m)
      if(due&&last(due)===0&&!favorite(m)&&!affinity(m)){
        const amount=due.qty?' '+esc(due.qty):''
        line.innerHTML=esc(due.name)+amount+' <b>오늘까지</b>'
      }
    }
    if(!state.chosen)actions.querySelector('[data-act=choose]').textContent='오늘은 이걸로'
  }
  if(memo){
    const prev=recordFor(m)
    const adjust=m.id==='chicken'&&prev.note.includes('대파는 두 배로')
    const row=document.createElement('div')
    row.className='familyLine'
    const quote=adjust?prev.note.replace(/^대파는 두 배로\.\s*/,'')||prev.note:prev.note
    memo.innerHTML='<span>'+esc(prev.date)+' 메모</span><em>“'+esc(quote)+'”</em>'
    memo.replaceWith(row)
    row.append(memo)
    if(adjust)row.insertAdjacentHTML('beforeend',
      '<button data-act="extraOnTable" role="switch" aria-checked="'+!!state.extra+'" class="filter" aria-label="대파 두 배 넣기">대파 두 배<i></i></button>')
  }
  lead.querySelector('.simple')?.remove()
  const below=$('.below')
  if(next){
    const alternative=below.querySelector('.option')
    const label=next.season?'제철 한끼':'냉장고 털기'
    alternative.innerHTML='<span><span class="origin">'+label+'</span><span class="otitle">'+esc(next.name)+'<small>'+next.time+'분</small></span></span>'+photo(next)
    below.replaceChildren(alternative)
  }else below.remove()
}

// The mark and word are a single home button, announced with the Korean product name.
function drawHankki(){
  $('.logo').innerHTML=`<svg class="tomato" aria-hidden="true" viewBox="0 0 40 36" width="35" height="32">
    <g transform="rotate(-12 20 18)">
      <path d="M17 8C7.3 5.4 1.1 11.9 1.6 20.5 2 28.7 9.6 34 17.8 33.6c3-.2 4.9-1.1 7.5-1.1 8.3-.2 13-7.7 12.1-15C36.5 10 29.6 5.6 22.1 8.1Z" fill="var(--fruit)"/>
      <path d="M19.6 8Q16 4.4 11.7 5.8l5.2 3.1-5.1 3.1c3.7.7 6.6-.8 8.2-1.8 1.1 1.8 4.3 2.6 6.8 2.1l-3.7-3.5L29 5.4c-4.1-.6-6.7.4-8.1 2L21 2l-2.8-.3Z" fill="#334632"/>
      <g stroke="#fff" stroke-width="1.85" fill="none" stroke-linecap="round">
        <path d="M13.8 17.4v2.4M24.2 17.1l.1 2.1M16 23.1q3.4 3.7 6.9-.5"/>
      </g>
    </g>
  </svg><em class="hankkiWord" lang="en" aria-hidden="true">hankki</em>`
}

// B-45. The prints use the recipe artwork as a thumbnail, including for example meals.
// A typed dish has no linked recipe, so keep the note and never guess a photo.
function albumHome(m,lead,memo){
  const prints=state.history.slice(0,3).map((r,i)=>{
    const dish=byId[r.id]
    const date=r.date.replace(/(\d+)월 (\d+)일/,(_,mo,d)=>mo+'.'+d.padStart(2,'0'))
    return `<button class="print" data-act="memory" data-id="${i}" aria-label="${esc(r.date)} ${esc(r.name||dish?.name)} 기록 보기">
      <span class="printPaper">${dish?photo(dish,false):''}${icon('pen',24)}<time>${esc(date)}</time></span>
    </button>`
  }).join('')
  const rice=`<svg viewBox="0 0 70 56" aria-hidden="true" fill="none" stroke="#38242b" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <g transform="rotate(-7 33 27)">
      <path fill="white" d="M10 27c-2-5 .6-10 5-11 1-6 5-7 9-6 4-8 12-6 15-2 6-3 12 2 12 7 4 0 8 6 5 11Z"/>
      <path fill="#ff98a2" d="M23 43v6q10 3 21 0l-1-6M6 24q24 2 54 0c-3 14-13 22-26 22C19 46 9 38 6 24Z"/>
      <path d="M27 14v2m12-2v2m-9 2q3 4 6-.3M19 35q2 2 5 3"/>
      <path stroke="#ff98a2" stroke-width="3" d="M21 18h2m20 0h2"/>
    </g>
    <circle fill="#302126" stroke="none" cx="56" cy="40" r="11"/>
    <path stroke="white" d="M51.7 40h8.6M56 35.7v8.6"/>
  </svg>`
  lead.insertAdjacentHTML('afterbegin',`<section class="prints" aria-label="우리집 식탁 · 최근 기록">
    <button class="newMeal" ${state.chosen?'data-act="feedback" data-id="'+state.chosen+'"':'data-act="logPick"'}>${rice}한 줄 쓰기</button>${prints}
  </section>`)
  // The newest meal is already the first photo. Don't repeat the banner above it.
  $('#stage > .confirmed[data-act=history]')?.remove()
  if(memo){
    const r=recordFor(m)
    memo.dataset.act='memory'
    memo.dataset.id=String(state.history.indexOf(r))
    memo.querySelector('span').textContent=r.date+' · '+r.score
    if(m.id==='chicken'&&r.note.includes('대파'))memo.classList.add('scallion')
  }
}
function openMemory(index){
  const r=state.history[index]
  if(!r)return
  const dish=byId[r.id], avoid=dish?conflicts(dish):[]
  let foot=''
  if(avoid.length)foot=action('family','우리 가족 설정 보기')
  else if(dish)foot=dish.id===state.chosen?action('recipe','레시피 보기',dish.id):
    action('choose',state.chosen?'이 메뉴로 바꿀게요':'오늘도 이걸로',dish.id)
  const hint=avoid.length?'우리 가족이 피하는 재료 · '+avoid.join('·'):dish?shortReason(dish):''
  show('memory',esc(r.date)+' 식탁',`<article class="memory">
    ${dish?photo(dish):''}<h4>${esc(r.name||dish?.name)}</h4>
    <p class="reaction">${esc(r.score)}</p>
    ${r.note?`<p class="words">${esc(r.note)}</p>`:''}
    ${hint?`<p class="sub">${esc(hint)}</p>`:''}
  </article>`,foot)
}
