// The demo calendar advances only when a dinner is recorded.
const baseDate=Date.UTC(2026,11,15), dayMs=86400000
const ymd=n=>new Date(baseDate+dayMs*n).toISOString().slice(0,10)
const when=n=>{const d=new Date(baseDate+dayMs*n);return (d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일'}
const lots=pantry.map(name=>{
  const i=urgent.findIndex(([x])=>x===name)
  return {name,qty:urgent[i]?.[2]||'',day:i>=0?i:null}
})
Object.assign(initial,{stock:lots,day:0,avoid:[],prefer:[]})
const standard=[
  ['두부',1,'모'],['달걀',1,'개'],['대파',1,'대'],['닭다리살',300,'g'],['배추',1,'포기'],
  ['양파',1,'개'],['소고기',200,'g'],['콩나물',1,'봉'],['시금치',1,'단'],['우유',1,'팩']
]
const clean=s=>s.trim().replace(/^계란$/,'달걀').replace(/^닭다리살 정육$/,'닭다리살')
const last=(item)=>item?.day==null?Infinity:item.day-state.day
const soon=()=>state.stock.filter(x=>last(x)<=3).sort((a,b)=>last(a)-last(b))
const available=x=>state.stock.some(i=>i.name===x&&last(i)>=0)
const deadline=i=>last(i)<0?'기한 지남':(['오늘까지','내일까지','모레까지','3일 남음'][last(i)]||(i.day==null?'기한 입력':when(i.day)))
const avoidList=['달걀','닭고기','돼지고기','소고기','대두','밀','우유','새우','땅콩','깨']
const preferList=['닭다리살','두부','달걀','시금치','배추','소고기','콩나물']
const aliases=new Map([['대두',['두부','간장','국간장','된장']],['밀',['간장','국간장','된장']],['닭고기',['닭다리살']],['돼지고기',['햄']],['깨',['깨','참기름']]])
const matches=(m,name)=>m.items.some(([x])=>x.includes(name)||aliases.get(name)?.includes(x))
const conflicts=m=>state.avoid.filter(x=>matches(m,x))
const recent=m=>state.history.some(r=>m.id===r.id&&r.day!=null&&state.day-r.day<=2)
const urgentIn=m=>soon().filter(i=>last(i)>=0&&m.items.some(([x])=>x===i.name))[0]
const favorite=m=>state.prefer.find(x=>matches(m,x))
const affinity=m=>{
  const r=state.history.find(x=>x.day!=null&&x.day>=0)
  if(!r||!byId[r.id]||r.score!=='또 해요'||r.id===m.id)return ''
  if(m.name.includes('간장')&&byId[r.id].name.includes('간장'))return '간장 양념'
  const common=byId[r.id].items.slice(0,3).map(([x])=>x).filter(x=>m.items.slice(0,4).some(([v])=>x===v))
  return common[0]||''
}
function rankMeal(m){
  const ingredient=urgentIn(m)
  return (ingredient?(4-last(ingredient))*12:0)+Number(!!favorite(m))*62+
    (affinity(m)==='간장 양념'?28:Number(!!affinity(m))*12)+ranked(m)*4-missing(m).length*20
}
function candidates(season){
  return meals.filter(m=>!!m.season===season&&
    !state.skip.includes(m.id)&&!conflicts(m).length&&ranked(m)>=0&&!recent(m)&&
    (season||available(m.items[0][0])&&missing(m).length<=2))
    .sort((a,b)=>rankMeal(b)-rankMeal(a))
}
function settle(){
  const a=candidates(false)[0],b=candidates(true)[0]
  if(state.chosen&&conflicts(byId[state.chosen]).length)state.chosen=null
  state.current=state.chosen||[a,b].filter(Boolean).sort((x,y)=>Number(!!favorite(y))-Number(!!favorite(x)))[0]?.id||''
  persist()
}
function reasonFor(m){
  const product=urgentIn(m)
  if(favorite(m))return '우리 가족이 좋아하는 '+favorite(m)+' 요리예요.'
  if(affinity(m))return affinity(m)==='간장 양념'?'지난번에 잘 먹은 간장 양념이에요.':'지난번에 잘 먹은 '+affinity(m)+'도 들어가요.'
  if(product)return (product.name==='닭다리살'?'닭다리살은 ':product.name+' ')+(last(product)===3?'기한이 3일 남았어요.':deadline(product)+'예요.')
  return m.id==='chicken'?'팬 하나로 닭고기와 대파를 함께 구워요.':m.reason
}
function overview(){
  const section=soon().filter(i=>last(i)>=0).slice(0,3)
  const lastDinner=state.history.find(x=>x.day>=0)
  return `<section class="use-first">
    <div class="sectionhead"><h3>먼저 쓸 재료</h3><button class="text inline" data-act="fridge">${icon('plus',16)} 재료 추가</button></div>
    <div class="stock">${section.map(i=>`<button data-act="editStock" data-id="${state.stock.indexOf(i)}"><span>${esc(i.name)} <small>${esc(i.qty)}</small></span><span class="${last(i)<=0?'urgent':''}">${deadline(i)}</span></button>`).join('')||'<p class="sub">사흘 안에 기한이 오는 재료가 없어요.</p>'}</div>
  </section>
  <section class="lastDinner"><div class="sectionhead"><h3>먹은 기록</h3>${action('logPick','한 줄 남기기','','text')}</div>
  ${lastDinner?`<button class="journal" data-act="history"><span class="sub">${lastDinner.date} · ${esc(lastDinner.score)}</span><strong>${esc(lastDinner.name||byId[lastDinner.id]?.name)}</strong>${lastDinner.note?`<em>${esc(lastDinner.note)}</em>`:''}</button>`:`<button class="journal" data-act="history"><span class="sub">12월 13일 · 또 해요</span><strong>콩나물밥</strong><em>양념장은 따로 내기. 각자 비벼 먹으니까 편했다.</em></button>`}</section>`
}
function otherMeal(){
  const alt=choices()[0]
  if(!alt)return ''
  return `<section class="sideChoice">
      <button class="option" data-act="pick" data-id="${alt.id}">${photo(alt)}
      <span><span class="origin">${icon(alt.season?'sprig':'fridge',18)}${alt.season?'제철 한끼':'냉장고 털기'}</span>
      <span class="otitle">${alt.name}</span><span class="sub">${alt.time}분 · ${shortReason(alt)}</span></span></button>
      ${action('choose',state.chosen?'바꾸기':'이걸로',alt.id,'altChoose')}
    </section>`
}
function emptyView(){
  return `<section class="emptyHome"><h3>${state.skip.length?'오늘 추천을 모두 넘겼어요.':'지금 재료와 가족 입맛에 맞는 메뉴가 없어요.'}</h3><div class="actions">${action('fridge','재료 추가')+action('family','가족 입맛','','secondary')}</div>${state.skip.length?action('restore','넘긴 메뉴 다시 보기','','text'):''}</section>${overview()}`
}
function logPick(){
  show('logPick','무엇을 먹었나요?',`<input type="text" id="dishName" placeholder="메뉴 이름" maxlength="30" aria-label="먹은 메뉴"><div class="pills">${meals.map(m=>action('feedback',m.name,m.id,'chip')).join('')}</div>`,action('manualLog','이 이름으로 기록'))
  $('[data-act="manualLog"]').disabled=true
  $('#dishName').oninput=e=>{$('[data-act="manualLog"]').disabled=!e.target.value.trim()}
}
function family(){
  const pills=(type,names)=>`<div class="pills">${[...new Set([...names,...state[type]])].map(x=>`<button class="chip" data-act="taste" data-kind="${type}" data-id="${esc(x)}" aria-pressed="${state[type].includes(x)}">${esc(x)}</button>`).join('')}</div>`
  show('family','우리 가족',`<div class="flex"><h4>몇 인분 만들까요?</h4>${stepper()}</div>
    <h4>알레르기 등으로 피할 재료</h4>${pills('avoid',avoidList)}
    <div class="newAllergy"><input id="avoidExtra" maxlength="20" placeholder="다른 재료 이름" aria-label="피할 재료 추가">${action('addAvoid','추가','','text')}</div>
    <p class="sub">등록된 재료와 일치하는 요리는 추천에서 빼요. 가공식품의 세부 원료와 교차접촉은 확인하지 못해요.</p>
    <h4>좋아하는 재료</h4>${pills('prefer',preferList)}
    <p class="sub">피할 재료가 우선이에요. 예시 가족의 설정만 이 브라우저에 남아요.</p>`,action('close','추천 보기'))
}
function saveTaste(kind,x){
  if(!x)return
  state[kind]=swap(state[kind],x)
  if(state[kind].includes(x)){
    const other=kind==='avoid'?'prefer':'avoid'
    if(kind==='avoid')state[other]=state[other].filter(v=>v!==x)
    else if(state.avoid.includes(x)){state.prefer=state.prefer.filter(v=>v!==x);toast('피할 재료에 등록돼 있어요.');return}
  }
  const y=window.scrollY
  settle();render();family();window.scrollTo(0,y)
}

let receiptURL='',manualName=''
function releaseReceipt(){
  if(receiptURL)URL.revokeObjectURL(receiptURL)
  receiptURL=''
}
function fridge(){
  releaseReceipt()
  show('fridge','냉장고',pantryPane(),action('home','오늘 한끼 보기'))
}
function upsert(name,qty,day,merge=true){
  const idx=state.stock.findIndex(i=>i.name===name)
  const prev=state.stock[idx]
  let value=qty
  if(prev&&merge&&last(prev)>=0){
    const a=prev.qty.match(/^([\d.]+)(.*)$/),b=qty.match(/^([\d.]+)(.*)$/)
    if(a&&b&&a[2]===b[2]&&Number.isFinite(+a[1]+ +b[1]))value=+(+a[1]+ +b[1]).toFixed(2)+a[2]
    else value=[prev.qty,qty].filter(Boolean).join(' + ')
    if(prev.day!=null)day=day==null?prev.day:Math.min(prev.day,day)
  }
  const item={name,qty:value,day}
  if(idx<0)state.stock.unshift(item)
  else state.stock[idx]=item
  state.shopping=state.shopping.filter(x=>x!==name)
  return item
}
function editStock(idx){
  const i=state.stock[idx]
  const current=i?.day==null?'':ymd(i.day)
  show('edit','재료 '+(i?'수정':'추가'),`<label for="product">재료 이름</label>
    <input id="product" maxlength="24" placeholder="예) 두부" value="${esc(i?.name||'')}">
    <label for="qty">남은 양</label><input id="qty" maxlength="50" placeholder="예) 반 모" value="${esc(i?.qty||'')}">
    <label for="date">소비기한 <small>선택</small></label>
    <input type="date" id="date" value="${current}">
    <div class="pills">${['오늘','내일','3일 뒤','날짜 지우기'].map((t,n)=>action('day',t,[0,1,3,'none'][n],'chip')).join('')}</div>
    <p class="sub">시안의 기준일은 ${when(state.day)}이에요. 날짜는 포장을 보고 적어 주세요.</p>
    ${i?action('used','다 썼어요',idx,'text'):''}`,action('storeStock',i?'수정하기':'추가하기',idx))
}
function saveStock(idx){
  const name=clean($('#product').value),qty=$('#qty').value.trim(),iso=$('#date').value
  if(!name){$('#product').focus();toast('재료 이름을 적어 주세요.');return}
  if(state.stock.some((x,i)=>x.name===name&&String(i)!==idx)){
    toast('같은 재료가 있어요. 목록에서 양을 고쳐 주세요.');return
  }
  const day=iso?Math.round((Date.parse(iso)-baseDate)/dayMs):null
  if(idx!=='')state.stock.splice(+idx,1)
  upsert(name,qty,day,false)
  settle();render();fridge();toast(name+' 저장했어요.')
}
function receipt(){
  show('receipt','영수증 · 주문 내역',`<p class="sub">사진을 보며 적거나 주문 내역을 붙여 넣으세요. 이 시안에서는 사진을 자동으로 읽지 않아요.</p>
    <div class="pair">${action('camera','촬영','','secondary')}${action('album','사진 선택','','secondary')}</div>
    <input type="file" id="receiptFile" accept="image/*" hidden>
    <img id="receiptPic" hidden alt="선택한 영수증">
    <div class="flex"><label for="order">재료와 양</label>${action('example','예시 넣기','','text')}</div>
    <textarea id="order" rows="5" maxlength="1500" placeholder="시금치 1단&#10;두부 1모&#10;달걀 6개"></textarea>
    <p class="sub">쉼표나 줄바꿈으로 나눠 주세요. 사진은 이 창을 닫으면 사라져요.</p>`,action('import','목록 확인'))
  $('#receiptFile').onchange=e=>{
    const file=e.target.files[0];if(!file)return
    releaseReceipt();receiptURL=URL.createObjectURL(file)
    const pic=$('#receiptPic')
    pic.onerror=()=>{pic.hidden=true;toast('사진을 열 수 없어요.')}
    pic.src=receiptURL;pic.hidden=false
  }
}
function checkOrder(){
  const values=$('#order').value.split(/[,\n]/).map(t=>t.trim()).filter(Boolean)
  if(!values.length){toast('재료 이름을 적어 주세요.');return}
  if(values.length>40){toast('한 번에 40줄까지 확인할 수 있어요.');return}
  releaseReceipt()
  show('order','담을 재료 확인',`<p class="sub">같은 재료는 양을 합치고, 기한은 가까운 날짜를 남겨요.</p>
    ${values.map(t=>{
      const parts=t.match(/^(.+?)\s*([0-9½¼]+(?:\.[0-9]+)?\s*[^\s]*)$/)
      return `<div class="orderRow"><input aria-label="재료 이름" maxlength="24" value="${esc(parts?parts[1]:t)}"><input aria-label="양" maxlength="24" placeholder="양" value="${esc(parts?parts[2]:'')}"><button data-act="omit" class="tool" aria-label="이 줄 빼기">${icon('close',18)}</button></div>`
    }).join('')}`,action('confirmOrder','냉장고에 넣기'))
}
function kitchenAct(act,id,btn){
  switch(act){
    case 'quick':{
      const [name,n,u]=standard[id]
      const result=upsert(name,n+u,null)
      settle();render();fridge();toast(name+' '+result.qty+' 있어요.');break
    }
    case 'newStock':editStock('');break
    case 'editStock':editStock(id);break
    case 'storeStock':saveStock(id);break
    case 'day':$('#date').value=id==='none'?'':ymd(state.day+Number(id));break
    case 'used':{
      previous=structuredClone(state)
      const [old]=state.stock.splice(+id,1)
      state.purchased=state.purchased.filter(x=>x!==old.name)
      settle();render();fridge();toast(old.name+' 뺐어요.','undo');break
    }
    case 'receipt':receipt();break
    case 'camera':case 'album':{
      const field=$('#receiptFile')
      if(act==='camera')field.setAttribute('capture','environment')
      else field.removeAttribute('capture')
      field.click();break
    }
    case 'example':$('#order').value='시금치 1단\n두부 1모\n달걀 6개';break
    case 'import':checkOrder();break
    case 'omit':btn.closest('.orderRow').remove();break
    case 'confirmOrder':{
      const items=[...dialog.querySelectorAll('.orderRow')].map(r=>[...r.querySelectorAll('input')].map(x=>x.value.trim())).filter(([n])=>n)
      if(!items.length){receipt();break}
      for(const [name,qty] of items)upsert(clean(name),qty,null)
      settle();render();fridge();toast(items.length+'개를 넣었어요.');break
    }
    case 'taste':saveTaste(btn.dataset.kind,id);break
    case 'addAvoid':{
      const x=clean($('#avoidExtra').value)
      if(state.avoid.includes(x)){toast('이미 등록한 재료예요.');break}
      saveTaste('avoid',x);break
    }
    case 'logPick':logPick();break
    case 'manualLog':{
      manualName=$('#dishName').value.trim()
      logMeal(meals.find(m=>m.name.replace(/\s/g,'')===manualName.replace(/\s/g,''))?.id||'custom');break
    }
    case 'nextPick':skip();break
  }
}
