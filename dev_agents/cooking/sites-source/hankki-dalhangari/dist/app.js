'use strict'
const $=(s,el=document)=>el.querySelector(s)
const $$=(s,el=document)=>Array.from(el.querySelectorAll(s))
const clean=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const norm=s=>String(s).toLowerCase().replace(/\s/g,'').replaceAll('쇠고기','소고기').replaceAll('계란','달걀').replaceAll('표고버섯','표고')
const key='hankki-moon-shelf-2'
const day=(n=0)=>new Date(Date.now()+9*3600e3+n*864e5).toISOString().slice(0,10)
const nice=d=>d?Number(d.slice(5,7))+'월 '+Number(d.slice(8))+'일':''
const seed={
 stock:[0,1,3,2,8,4,6,7,9,5,10,11].map(n=>({name:ingredients[n],date:({0:day(1),1:day(2),3:day(3),7:day(5),8:day(10),5:day(2)})[n]||'',place:[11,13].includes(n)?'냉동':[12,10].includes(n)?'실온':'냉장'})),
 members:['나','배우자','첫째','둘째'],exclude:[],saved:[],own:[],refs:[],
 jars:[...seasonings.slice(0,11),'멸치 육수'].map((name,i)=>({name,level:i===0?1:0})),bag:[],
 log:[
 {dish:2,date:day(-2),name:'소고기 미역국',note:'미역을 조금 더 불리기',rating:1,n:3,example:true},
 {dish:1,date:day(-6),name:'간장 두부조림',note:'',rating:2,n:2,example:true},
 {dish:0,date:day(-11),name:'소고기 콩나물밥',note:'양념장은 따로 두니 아이도 잘 먹었어요.',rating:2,n:4,example:true}
 ]}
let S=seed
try { S={...seed,...JSON.parse(localStorage.getItem(key)||'{}')} }catch{}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(S))}catch{toast('이 브라우저에 저장할 수 없어요.')}}
const names=['다음엔 빼요','보통이에요','또 해요']
const sections={home:'오늘의 한끼',fridge:'냉장고',book:'레시피북',diary:'식사 기록',family:'우리 가족'}
const pages=Object.keys(sections)
const state={page:'home',slide:0,filter:0,ingredient:'',stock:0,tab:0,search:'',month:day().slice(0,7),date:'',serves:0,detail:null}
const dialog=$('#modal')
let toaster
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toaster);toaster=setTimeout(()=>t.classList.remove('show'),2100)}
const list=()=>[...meals,...S.own]
const get=id=>list().find(m=>m.id===+id)
const has=n=>S.stock.some(x=>norm(x.name)===norm(n)&&(!x.date||x.date>=day()))
const hits=m=>m.core.filter(has)
const missing=m=>m.core.filter(n=>!has(n)&&!seasonings.includes(n))
const expiredSoon=x=>x.date&&x.date>=day()&&x.date<=day(3)
const relevant=m=>refList.map((r,i)=>({...r,i})).filter(r=>r.dish===m.id).map(r=>({...r,priority:(S.refs.includes(r.i)?10:0)+r.keys.split(' ').filter(has).length})).sort((a,b)=>b.priority-a.priority)
const last=m=>S.log.find(x=>x.dish===m.id||norm(x.name)===norm(m.name))
function memory(m){
 const exact=last(m)
 if(exact)return exact
 return S.log.find(x=>x.rating===2&&x.note&&get(x.dish)?.kind===m.kind&&get(x.dish)?.core.some(n=>m.core.includes(n)))
}
function excluded(m){return S.exclude.some(n=>norm(m.amounts+' '+m.name+' '+m.core.join(' ')).includes(norm(n)))}
// Stock matching dominates the shortlist. Recent meals, feedback and collected sources break ties.
function score(m){
 const n=hits(m).length,rec=last(m),src=relevant(m)
 const fresh=hits(m).filter(name=>S.stock.some(x=>x.name===name&&expiredSoon(x))).length
 return n/m.core.length*100-spiceMissing(m).length*24+n*1.3+fresh*2+([0,9,0,8,2,7,0,10,7,2,0][m.id]||0)
  +(src.some(x=>S.refs.includes(x.i))?9:0)+(S.saved.includes(m.id)?2:0)
  +(rec?[-80,-4,5][rec.rating]-(rec.date>=day(-3)?22:0):memory(m)?3:0)
}
function ranked(){
 return list().filter(m=>!excluded(m)&&last(m)?.rating!==0&&(!state.ingredient||m.core.includes(state.ingredient)))
 .map(m=>({m,s:score(m)})).sort((a,b)=>b.s-a.s).map(o=>o.m)
}
const batch=()=>ranked().slice(0,5)
function recommendation(m){
 const items=hits(m),miss=lacks(m),mem=memory(m)
 let line=miss.length?('재료는 '+miss.slice(0,2).join(' · ')+(miss.length>2?' 외 '+(miss.length-2)+'가지':'')+'만 더 준비하면 돼요.'):
  m.id===7?'냉장고에 있는 소고기와 표고버섯으로 지어요.':'주재료 '+items.length+'가지가 모두 준비돼 있어요.'
 let sub=m.intro
 if(mem?.rating===2&&mem.note.includes('따로')&&[0,7].includes(m.id))sub=mem.note.includes('아이')?'아이들이 잘 먹던 대로 양념장은 따로 낼까요?':'지난번처럼 양념장은 따로 내볼까요?'
 else if(mem?.rating===2&&mem.dish===m.id)sub='지난 '+nice(mem.date)+'에 ‘또 해요’를 남긴 메뉴예요.'
 else if(mem?.rating===2&&get(mem.dish))sub='지난번에 좋아한 '+get(mem.dish).name+'에 쓰인 재료를 활용해요.'
 else if(mem?.rating===1&&mem.note)sub='지난 메모 · '+mem.note.slice(0,26)+(mem.note.length>26?'…':'')
 if(!items.length)line='필요한 재료를 냉장고에 추가해 보세요.'
 return clean(line)+'<br>'+clean(sub)
}
const saveBtn=(m,cls='')=>'<button type="button" class="save round '+cls+'" data-do="save" data-v="'+m.id+'" aria-pressed="'+S.saved.includes(m.id)+'" aria-label="'+clean(m.name)+' 저장">'+ic('save',22)+'</button>'
const portrait=(m,cls='')=>'<img class="dishpic '+(m.id===7?'sot ':'')+cls+'" src="'+(m.image||'assets/jar.svg')+'" alt="'+clean(m.name)+'">'
const meta=(m,show=true)=>'<div class="meta"><span>'+ic('clock',18)+m.min+'분</span><span>'+ic('hat',19)+m.level+'</span>'+(show?'<span>'+ic('people',19)+m.serves+'인분</span>':'')+'</div>'
function veg(n){
 const i=ingredients.indexOf(n)
 return i<0?'<span class="fallback">'+ic('leaf',29)+'</span>':'<img src="assets/pantry-'+i+'.webp" alt="">'
}
const nav=(n,cls='',content='')=>'<a href="#'+n+'" class="'+cls+'" '+(state.page===n?'aria-current="page"':'')+'>'+(content||sections[n])+'</a>'
const btn=(what,v,label,cls='',aria='')=>'<button type="button" class="'+cls+'" data-do="'+what+'" data-v="'+clean(v)+'"'+(aria?' aria-label="'+clean(aria)+'"':'')+'>'+label+'</button>'
const empty=(title,text='',cta='')=>'<div class="empty"><img src="assets/jar.svg" alt=""><h3>'+title+'</h3><p>'+text+'</p>'+cta+'</div>'
const tags=(arr,action,n)=>'<div class="tags">'+arr.map((s,i)=>'<button class="tag" data-do="'+action+'" data-v="'+i+'" aria-pressed="'+(i===n)+'">'+s+'</button>').join('')+'</div>'
function topBar(){
 $('#top').innerHTML='<div class="wrap bar">'+nav('home','brand','<img src="assets/jar.svg" alt="">우리집 한끼')+'<nav class="desktop">'+pages.slice(0,4).map(n=>nav(n)).join('')+'</nav><div class="tools">'+btn('search','',ic('search',25),'round','요리 검색')+btn('saved','',ic('save',24),'round','저장한 레시피')+nav('family','avatar','<img src="assets/profile.svg" alt="우리 가족">')+'</div></div>'
 $('#dock').innerHTML=pages.map((n,i)=>nav(n,'',ic(['home','fridge','book','diary','family'][i],22)+'<span>'+['오늘의 한끼','냉장고','레시피북','식사 기록','우리 가족'][i]+'</span>')).join('')
 $('footer').innerHTML='<div class="wrap"><span>우리집 한끼</span>'+btn('info',0,'시안 안내 · 추천 기준 '+ic('info',15),'subtle')+'</div>'
}
function hero(){
 const picks=batch();if(state.slide>=picks.length)state.slide=0
 const m=picks[state.slide]
 if(!m)return empty(state.ingredient?clean(state.ingredient)+' 요리가 아직 없어요.':'추천할 요리가 없어요.','다른 재료를 고르거나 우리집 레시피를 추가해 보세요.',state.ingredient?btn('choose','','전체 추천 보기','primary'):btn('new',0,'레시피 추가','primary'))
 const alternate=m.id!==7
 return '<div class="hero'+(alternate?' alt':'')+'">'+(m.image?portrait(m,'cover'):'<img class="cover custom" alt="" src="assets/jar.svg">')+'<div class="wrap hero-inner"><div class="intro"><div class="eyeline">'+butterfly+'<span>오늘의 AI 추천</span></div><h1 class="'+(m.name.length>10?'long':'')+'">'+clean(m.name)+'</h1><p>'+recommendation(m)+'</p>'+meta(m)+'<div class="actions">'+btn('detail',m.id,'레시피 보기','primary mainbtn')+saveBtn(m,'main-save')+'</div></div>'+
 (picks.length>1?'<div class="pager">'+btn('slide',-1,ic('prev',18),'','이전 추천')+'<span aria-live="polite">'+(state.slide+1)+'<em>/</em><span>'+picks.length+'</span></span>'+btn('slide',1,ic('next',18),'','다음 추천')+'</div>':'')+'</div></div>'
}
function cards(arr){
 return '<div class="cards">'+arr.map(m=>'<article class="tile">'+btn('detail',m.id,'<div class="photo">'+portrait(m)+'</div><h3>'+clean(m.name)+'</h3><div class="caption">'+ic('clock',16)+m.min+'분<i></i>'+(lacks(m).length?'재료 '+lacks(m).length+'개 부족':'재료 모두 있음')+'</div>','card')+saveBtn(m)+'</article>').join('')+'</div>'
}
function suggested(){
 const pick=batch()[state.slide],all=ranked(),filtered=all.filter(m=>(state.filter!==0||m!==pick)&&[true,lacks(m).length===0,m.min<=30,m.kind==='밥',m.kind==='반찬',['국','찌개'].includes(m.kind)][state.filter])
 const shown=state.filter?filtered:filtered.filter(m=>hits(m).length>0||!all.some(y=>hits(y).length))
 const title=state.ingredient?clean(state.ingredient)+' 요리':state.filter?'조건에 맞는 요리':'이런 요리는 어때요?'
 return '<div class="heading"><h2>'+title+(state.ingredient?btn('choose','',ic('close',16),'round clear','재료 선택 해제'):'')+'</h2>'+tags(['전체','재료 충분','30분 이내','한 그릇','반찬','국·찌개'],'filter',state.filter)+'</div>'+(shown.length?cards(shown):empty('조건에 맞는 다른 요리가 없어요.','',btn('choose','','전체 요리 보기','primary')))
}
const home=()=>'<section id="feature" aria-label="오늘의 추천">'+hero()+'</section>'+rail()+'<section id="rec" class="wrap">'+suggested()+'</section>'


function pageHead(title,cta='',desc=''){
 return '<div class="pageTitle"><h1>'+title+'</h1>'+cta+'</div>'+(desc?'<p class="desc">'+desc+'</p>':'')
}
function status(x){
 if(!x.date)return x.place
 const d=Math.round((Date.parse(x.date)-Date.parse(day()))/864e5)
 return x.place+' · '+(d===0?'오늘까지':d<0?'기한 지남':d+'일 남음')
}
function reference(r){
 const i=refList.indexOf(r)>=0?refList.indexOf(r):r.i
 return '<article class="refrow"><div><span>'+clean(r.via)+' · '+clean(r.author)+'</span><h3><a href="'+r.url+'" target="_blank" rel="noopener noreferrer">'+clean(r.title)+'</a></h3>'+(r.tip?'<p>'+r.tip+'</p>':'')+'</div>'+btn('pin',i,S.refs.includes(i)?ic('check',16)+' 담음':ic('plus',16)+' 담기','mini pin'+(S.refs.includes(i)?' active':''),r.author+' 레시피 '+(S.refs.includes(i)?'담기 취소':'담기'))+'</article>'
}
function book(){
 let arr=[ranked().concat(list().filter(m=>excluded(m)||last(m)?.rating===0)),S.saved.map(get).filter(Boolean),S.own,[]][state.tab]
 const refs=state.tab===3?refList:S.refs.map(n=>refList[n]).filter(Boolean)
 return '<section class="inside wrap">'+pageHead('레시피북',btn('new',0,ic('plus')+'레시피 쓰기','primary'))+tags(['전체','저장한 레시피','내 레시피','참고 레시피'],'tab',state.tab)+
 (arr.length?cards(arr):state.tab!==3&&!(state.tab===1&&refs.length)?empty(state.tab===2?'아직 작성한 레시피가 없어요.':'아직 저장한 레시피가 없어요.','요리 사진의 북마크나 참고 레시피의 담기를 눌러 보세요.',btn('tab',0,'모든 레시피 보기','primary')):'')+
 ([1,3].includes(state.tab)&&refs.length?'<div class="refbox">'+(state.tab===1?'<h2>담아둔 참고 레시피</h2>':'<p class="desc">자주 보는 요리법을 담아두면 다음 추천에서 먼저 고려해요.</p>')+refs.map(reference).join('')+'</div>':'')+'</section>'
}
function diary(){
 const month=state.month
 const logs=S.log.map((r,i)=>({...r,i})).filter(x=>x.date.startsWith(month))
 const shown=logs.filter(x=>!state.date||x.date===state.date)
 const y=+month.slice(0,4),mm=+month.slice(-2)
 const days=Array.from({length:new Date(y,mm,0).getDate()},(_,i)=>{
  const dayStr=month+'-'+String(i+1).padStart(2,'0')
  return btn('date',dayStr,i+1,(logs.some(x=>x.date===dayStr)?'marked ':'')+(state.date===dayStr?'selected':day()===dayStr?'today':''),dayStr)
 }).join('')
 return '<section class="inside wrap">'+pageHead('식사 기록',btn('log','',ic('plus')+'기록하기','primary'))+
 '<div class="loglayout"><section class="calendar"><div class="month">'+btn('month',-1,ic('prev'),'round','이전 달')+'<h2>'+y+'년 '+mm+'월</h2>'+btn('month',1,ic('next'),'round','다음 달')+'</div><div class="days">'+'일월화수목금토'.split('').map(x=>'<span>'+x+'</span>').join('')+'<b style="display:contents"></b>'+'<i></i>'.repeat(new Date(y,mm-1,1).getDay())+days+'</div>'+btn('today','','이번 달 전체','subtle')+'</section><div class="entries"><div class="heading"><h2>'+(nice(state.date)||mm+'월의 식탁')+'</h2>'+(state.date?btn('date','','월 전체 보기','subtle'):'<span>'+logs.length+'끼</span>')+'</div>'+
 (shown.map(x=>'<article class="entry">'+(get(x.dish)?btn('detail',x.dish,portrait(get(x.dish)),'thumb'):'')+'<div><small>'+nice(x.date)+' · '+x.n+'명'+(x.example?' · 예시':'')+'</small><h3>'+clean(x.name)+'</h3><strong>'+names[x.rating]+'</strong>'+(x.note?'<p>'+clean(x.note)+'</p>':'')+(x.source?'<p>'+clean(x.source)+'</p>':'')+'</div>'+btn('editlog',x.i,ic('edit',18),'round','식사 기록 수정')+'</article>').join('')||empty('식사 기록이 없어요.','맛있게 먹은 메뉴와 다음에 바꿀 점을 남겨보세요.'))+'</div></div></section>'
}
function family(){
 return '<section class="inside wrap slim">'+pageHead('우리 가족')+
 '<div class="familyInfo"><img src="assets/profile.svg" alt=""><div><h2>식구 '+S.members.length+'명</h2><p>식사 기록을 쓸 때 기본 인원으로 사용해요.</p></div></div>'+
 S.members.map((x,i)=>'<div class="line"><span>'+clean(x)+'</span>'+btn('member',i,'수정','subtle')+'</div>').join('')+
 btn('member',-1,ic('plus',18)+'가족 추가','mini')+
 '<h2>추천에서 뺄 재료</h2><p>입력한 단어가 들어간 요리를 추천에서 제외해요.</p><div class="pills">'+S.exclude.map((x,i)=>btn('include',i,clean(x)+ic('close',16),'mini')).join('')+'</div><form id="exclude" class="inline"><input name="name" placeholder="예를 들어 고추장" required maxlength="20" aria-label="제외할 재료"><button class="primary">추가</button></form><p class="footnote">기록은 이 브라우저에만 저장돼요. 처음 제공한 재료와 식사 기록은 예시예요.</p></section>'
}
const body={home,fridge,book,diary,family}
function render(){
 document.title=sections[state.page]+' · 우리집 한끼'
 topBar()
 $('#main').innerHTML=body[state.page]()
 if(state.page==='home')updateRail()
}
function updateRail(){
 const el=$('.items');if(!el)return
 const more=$('.morestock');more.hidden=el.scrollWidth<=el.clientWidth+1
 more.classList.toggle('start',el.scrollLeft>=el.scrollWidth-el.clientWidth-2)
 el.onscroll=()=>more.classList.toggle('start',el.scrollLeft>=el.scrollWidth-el.clientWidth-2)
}
function go(p,reset=true){
 if(dialog.open)dialog.close()
 cabinet.side=p==='spice'?'spice':'food'
 const route=p==='spice'?'spice':pages.includes(p)?p:'home'
 p=route==='spice'?'fridge':route
 if(reset)Object.assign(state,{filter:0,ingredient:'',slide:0,tab:0,stock:0})
 state.page=p
 if(location.hash!=='#'+route)history.pushState({},'',location.pathname+location.search+'#'+route)
 render(); window.scrollTo(0,0)
}
function modal(title,body,cls=''){
 if($('#toast',dialog))document.body.append($('#toast'))
 dialog.className=cls
 dialog.innerHTML='<div class="sheetbar"><h2 id="modalTitle">'+title+'</h2>'+btn('close',0,ic('close',21),'round','닫기')+'</div>'+body
 dialog.append($('#toast'))
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
 document.body.classList.add('locked')
}
dialog.addEventListener('close',()=>{if(!dialog.open){document.body.classList.remove('locked');document.body.append($('#toast'))}})
dialog.addEventListener('click',e=>{
 if(e.target!==dialog)return
 const r=dialog.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
})
function familyEdit(m){
 const mem=memory(m)
 if(!mem||mem.rating===0||m.own)return
 const note=mem.note
 if([0,7].includes(m.id)&&mem.rating===2&&/(양념|간장).{0,8}따로/.test(note)){
  return {summary:'양념장을 밥에 섞지 않고 따로 내요.',index:m.steps.length-1,personal:m.steps.at(-1),base:m.id===7?'밥 위에 볶은 고기와 채소, 대파를 올려요. 남은 간장과 참기름에 물 2큰술과 깨를 섞어 밥에 조금씩 넣고 비벼요.':'다진 대파에 간장, 남은 참기름, 깨를 섞어 밥에 조금씩 넣고 비벼요.'}
 }
 if(/덜 짜게|간이 짰|너무 짜|너무 짰|싱겁게/.test(note)){
  const index=m.steps.findIndex(t=>/간장|소금|된장/.test(t))
  if(index>=0)return {summary:'간을 약하게 시작해요.',index,base:m.steps[index],personal:'간장이나 소금, 된장은 정량의 절반만 먼저 쓰고 마지막에 간을 맞춰요. '+m.steps[index].replace('간장 1큰술','간장 반 큰술')}
 }
 if(/잘게 썰|잘게 다/.test(note)&&m.core.some(n=>['당근','애호박','표고버섯','양파'].includes(n))){
  const index=m.steps.findIndex(t=>/당근|애호박|표고버섯|양파/.test(t))
  if(index>=0&&m.id!==9)return {summary:'채소를 잘게 썰어 넣어요.',index,base:m.steps[index],personal:m.steps[index]+' 채소는 한 번 더 잘게 썰어 주세요.'}
 }
}
function cookingSteps(m){
 const edit=familyEdit(m)
 return '<h2>만드는 법</h2><ol>'+m.steps.map((s,i)=>'<li>'+(edit&&edit.index===i?'<div class="myway"><b>우리집 방식</b><p>'+clean(edit.personal)+'</p><details><summary>기본 조리법과 비교</summary><p>'+clean(edit.base)+'</p></details></div>':clean(s))+'</li>').join('')+'</ol>'
}
function reason(m){
 const mem=memory(m),refs=relevant(m)
 const present=hits(m),absent=missing(m)
 return '<div class="reason"><h3>'+ic('fridge',19)+'우리집 냉장고</h3><p>'+(present.length?'보유 중 · '+present.map(clean).join(', ')+'<br>':'냉장고에 등록된 주재료가 없어요.')+(absent.length?' '+absent.map(clean).join(', ')+' 재료가 더 필요해요.':' 주재료가 모두 있어요.')+'</p>'+
 (mem?'<h3>'+ic('diary',19)+'지난 식사 기록'+(mem.example?' · 예시':'')+'</h3><p>'+nice(mem.date)+' '+clean(mem.name)+' · '+names[mem.rating]+'</p>'+(mem.note?'<blockquote>“'+clean(mem.note)+'”</blockquote>':'')+
 (familyEdit(m)?'<p>'+familyEdit(m).summary+' '+btn('seeStep',0,'달라진 단계 보기','viewStep')+'</p>':''):'')+
 (refs.length?'<h3>'+ic('book',19)+'참고한 요리법</h3>'+refs.map(reference).join(''):'')+'</div>'
}
function detail(id,fromSearch=false){
 const m=get(id);if(!m)return
 state.detail=id;state.fromSearch=fromSearch
 const items=m.amounts.split(/,\s*|\n/).filter(Boolean)
 modal('레시피', '<div class="recipeHero">'+portrait(m)+'</div><div class="sheetContent"><div class="pageTitle"><h1>'+clean(m.name)+'</h1>'+saveBtn(m)+'</div>'+meta(m)+
 '<details class="why" open><summary>'+butterfly+'추천에 반영한 내용'+ic('down',18)+'</summary>'+reason(m)+'</details>'+
 '<h2>재료 <small>'+m.serves+'인분</small></h2>'+spiceCheck(m)+'<div class="ingredients">'+items.map(s=>{
 const found=m.core.find(n=>s.startsWith(n)||n==='쌀'&&s.startsWith('밥')||n==='미역'&&s.startsWith('건미역'))
 return '<div class="'+(found?(has(found)?'yes':'no'):'')+'">'+(found&&has(found)?ic('check',16):'')+clean(s)+(found&&!has(found)?' <small>필요</small>':'')+'</div>'}).join('')+'</div>'+
 cookingSteps(m)+(m.tip?'<div class="tip"><strong>요리 팁</strong>'+clean(m.tip)+'</div>':'')+
 (m.own?btn('editRecipe',m.id,'내 레시피 수정','mini'):'')+'</div><div class="sheetfoot">'+(fromSearch?btn('searchBack',0,'검색 결과','mini'):'')+btn('log',m.id,ic('diary',19)+'이 요리 기록하기','primary')+'</div>','detail')
}
function searchResults(){
 const q=norm(state.search)
 const match=list().filter(m=>norm([m.name,m.kind,...m.core,m.amounts,...spiceNames(m),...relevant(m).flatMap(r=>[r.author,r.title])].join(' ')).includes(q))
 return '<div class="heading"><h3>'+(q?'검색 결과 '+match.length+'개':'모든 요리')+'</h3></div>'+(match.length?cards(match):empty('찾는 요리가 없어요.','다른 메뉴나 재료 이름으로 검색해 보세요.'))
}
function searchBox(){
 modal('요리 검색','<div class="sheetContent"><label class="lookup">'+ic('search',22)+'<input type="search" id="query" autocomplete="off" placeholder="메뉴, 재료, 요리 전문가 검색" aria-label="요리 검색" value="'+clean(state.search)+'"></label><div id="results">'+searchResults()+'</div></div>','search')
 $('#query').focus()
 $('#query').oninput=e=>{state.search=e.target.value;$('#results').innerHTML=searchResults()}
}


const field=(title,n,val='',placeholder='',attr='')=>'<label class="field">'+title+'<input name="'+n+'" value="'+clean(val)+'" placeholder="'+placeholder+'" '+attr+'></label>'
const area=(title,n,val='',placeholder='',attr='')=>'<label class="field">'+title+'<textarea rows="3" name="'+n+'" placeholder="'+placeholder+'" '+attr+'>'+clean(val)+'</textarea></label>'
const formButtons=(index,word='저장하기',type='')=>'<div class="formActions">'+(index>=0?btn('remove',type,'삭제','delete'):'')+'<button class="primary">'+word+'</button></div>'
function editStock(i){
 const x=S.stock[i],opts=['냉장','냉동','실온']
 modal(x?'재료 수정':'재료 추가','<form id="ingredientForm" class="sheetContent" data-index="'+i+'">'+
 field('재료 이름','name',x?.name,'예를 들어 두부','required maxlength="18" autocomplete="off"')+
 (x?'':'<div class="pills">'+ingredients.slice(0,14).filter(n=>!S.stock.some(x=>norm(x.name)===norm(n))).map(n=>btn('fill',n,veg(n)+n,'mini')).join('')+'</div>')+
 '<fieldset><legend>보관 장소</legend><div class="switch">'+opts.map((n,k)=>'<label><input type="radio" name="place" value="'+n+'" '+((x?x.place===n:!k)?'checked':'')+'><span>'+n+'</span></label>').join('')+'</div></fieldset>'+
 field('소비기한 (선택)','date',x?.date,'','type="date"')+formButtons(i,x?'변경사항 저장':'냉장고에 추가','stock')+'</form>')
 if(!x)$('input[name=name]',dialog).focus()
}
function logForm(m,i=-1){
 const x=S.log[i],dish=x?get(x.dish):m,refs=dish?relevant(dish):[]
 modal(x?'식사 기록 수정':'식사 기록하기','<form class="sheetContent" id="log" data-index="'+i+'" data-dish="'+(dish?.id??'')+'">'+
 field('함께 먹은 메뉴','name',x?.name||dish?.name,'오늘 먹은 요리','required maxlength="40" list="dishList"')+
 '<datalist id="dishList">'+list().map(y=>'<option value="'+clean(y.name)+'">').join('')+'</datalist>'+
 '<div class="split">'+field('먹은 날','date',x?.date||(state.date&&state.date<=day()?state.date:day()),'','type="date" required max="'+day()+'"')+field('식사 인원','n',x?.n||S.members.length,'','type="number" min="1" max="99" required')+'</div>'+
 '<fieldset><legend>또 먹고 싶나요?</legend><div class="switch">'+names.map((s,j)=>'<label><input type="radio" name="rating" value="'+j+'" '+((x?.rating??2)===j?'checked':'')+'><span>'+s+'</span></label>').join('')+'</div></fieldset>'+
 (refs.length?'<label class="field">참고한 레시피<select name="source"><option value="">우리집 한끼</option>'+refs.map(r=>'<option '+(x?.source===r.author+' · '+r.title?'selected':'')+'>'+clean(r.author+' · '+r.title)+'</option>').join('')+'</select></label>':'')+
 area('다음에 기억할 점 (선택)','note',x?.note,'예를 들어 양념장을 따로 주니 아이들이 잘 먹었어요.','maxlength="350"')+'<div class="pills">'+['양념장 따로','덜 짜게','채소 잘게 썰기'].map(word=>btn('quickNote',word,word,'mini')).join('')+'</div>'+formButtons(i,'기록 저장','log')+'</form>')
}
function recipeForm(id=-1){
 const m=get(id)
 modal(m?'내 레시피 수정':'내 레시피 쓰기','<form class="sheetContent" id="recipe" data-index="'+id+'">'+
 field('요리 이름','name',m?.name,'예를 들어 우리집 감자전','required maxlength="24"')+
 '<div class="split">'+field('조리 시간 (분)','min',m?.min||30,'','type="number" min="1" max="999" required')+field('기준 인원','serves',m?.serves||S.members.length,'','type="number" min="1" max="99" required')+'</div>'+
 area('주재료와 분량','amounts',m?.amounts,'감자 3개, 양파 1개처럼 쉼표로 나눠주세요.','required maxlength="600"')+area('만드는 법','steps',m?.steps.join('\n'),'순서마다 한 줄씩 적어주세요.','required maxlength="3000"')+formButtons(id,'레시피 저장','recipe')+'</form>')
}
function editMember(i){
 modal(i<0?'가족 추가':'가족 수정','<form id="member" class="sheetContent" data-index="'+i+'">'+field('이름 또는 별명','name',S.members[i],'','required maxlength="12"')+formButtons(S.members.length>1?i:-1,'저장','member')+'</form>')
}
function removeItem(el,type){
 if(!el.classList.contains('confirm')){el.classList.add('confirm');el.textContent='삭제할까요?';return}
 const i=+el.closest('form').dataset.index
 if(type==='stock'){if(state.ingredient===S.stock[i].name)state.ingredient='';S.stock.splice(i,1)}
 if(type==='member'&&S.members.length>1)S.members.splice(i,1)
 if(type==='log')S.log.splice(i,1)
 if(type==='recipe'){S.own=S.own.filter(m=>m.id!==i);S.saved=S.saved.filter(n=>n!==i)}
 finish('삭제했어요.')
}
function finish(msg){
 state.slide=0
 save();if($('#toast',dialog))document.body.append($('#toast'));dialog.close();render();toast(msg)
}
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target, data=Object.fromEntries(new FormData(f)), k=+f.dataset.index,name=data.name?.trim()
 if(!name)return toast('이름을 적어주세요.')
 if(f.id==='jarForm')return jarSave(data,name)
 if(f.id==='ingredientForm'){
  if(S.stock.some((x,i)=>i!==k&&norm(x.name)===norm(name)))return toast('이미 등록한 재료예요.')
  const x={...data,name}
  if(k<0)S.stock.unshift(x);else{if(state.ingredient===S.stock[k].name)state.ingredient=name;S.stock[k]=x}
  state.stock=0;finish('냉장고에 반영했어요.')
 }else if(f.id==='recipe'){
  const steps=data.steps.split('\n').map(x=>x.trim()).filter(Boolean),core=data.amounts.split(/[,\n]/).map(x=>x.trim().split(/\s/)[0]).filter(Boolean)
  if(!steps.length||!core.length)return toast('주재료와 만드는 법을 적어주세요.')
  const m={...data,steps,core:[...new Set(core)],name,id:k<0?Date.now():k,level:'우리집',kind:'직접 쓴 요리',intro:'직접 기록한 우리집 레시피예요.',own:true}
  S.own=[m,...S.own.filter(y=>y.id!==k)]
  state.tab=2;finish('레시피북에 저장했어요.');if(state.page!=='book')go('book',false)
 }else if(f.id==='log'){
  const dish=list().find(m=>norm(m.name)===norm(name))
  const x={...data,name,dish:dish?.id??-1,rating:+data.rating,n:+data.n,note:data.note.trim(),source:dish?.id===+f.dataset.dish?data.source||'':''}
  if(k<0)S.log.unshift(x);else S.log[k]=x
  S.log.sort((a,b)=>b.date.localeCompare(a.date))
  state.month=x.date.slice(0,7);state.date='';finish('식사 기록을 다음 추천에 반영했어요.')
 }else if(f.id==='member'){
  if(k<0)S.members.push(name);else S.members[k]=name
  finish('가족 정보를 저장했어요.')
 }else if(f.id==='exclude'){
  if(S.exclude.includes(name))return toast('이미 제외한 재료예요.')
  S.exclude.push(name);finish('추천에 반영했어요.')
 }
})
function toggleSaved(id){
 const now=!S.saved.includes(id)
 S.saved=now?[id,...S.saved]:S.saved.filter(x=>x!==id)
 save()
 $$('[data-do="save"][data-v="'+id+'"]').forEach(b=>b.setAttribute('aria-pressed',now))
 if(state.page==='book')render()
 toast(now?'레시피북에 저장했어요.':'저장을 취소했어요.')
}
function refreshHero(){
 $('#feature').innerHTML=hero()
 $('#rec').innerHTML=suggested()
}
function choose(n){
 state.ingredient=n===state.ingredient?'':n
 state.slide=0;state.filter=0
 if(state.page!=='home'){state.ingredient=n;go('home',false);return}
 $$('.veg').forEach(el=>el.classList.toggle('chosen',el.dataset.v===state.ingredient))
 refreshHero();window.scrollTo({top:0,behavior:'smooth'})
}
function shift(d){
 const l=batch().length
 if(!l)return
 state.slide=(state.slide+d+l)%l
 refreshHero()
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]')
 if(a){e.preventDefault();go(a.hash.slice(1));return}
 const el=e.target.closest('button[data-do]');if(!el)return
 const {do:action,v}=el.dataset,n=+v
 switch(action){
  case 'seeStep':$('.myway',dialog)?.scrollIntoView({block:'center',behavior:'smooth'});break
  case 'quickNote':{const area=$('textarea[name=note]',dialog);area.value=area.value.trim()?area.value.trim()+' · '+v:v;break}
  case 'close':dialog.close();break
  case 'slide':shift(n);break
  case 'save':toggleSaved(n);break
  case 'detail':detail(n,!!el.closest('#results'));break
  case 'search':state.search='';searchBox();break
  case 'searchBack':searchBox();break
  case 'saved':state.ingredient='';state.tab=1;go('book',false);break
  case 'choose':case 'cook':choose(v);break
  case 'morestock':{const x=$('.items');x.scrollTo({left:el.classList.contains('start')?0:x.scrollLeft+x.clientWidth*.9,behavior:'smooth'});break}
  case 'filter':state.filter=n;$('#rec').innerHTML=suggested();$('.tags .tag[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'});break
  case 'tab':case 'stock':state[action]=n;render();break
  case 'add':editStock(n);break
  case 'fill':$('input[name="name"]',dialog).value=v;break
  case 'member':editMember(n);break
  case 'include':S.exclude.splice(n,1);finish('추천에 반영했어요.');break
  case 'new':recipeForm();break
  case 'editRecipe':recipeForm(n);break
  case 'log':logForm(v===''?null:get(n));break
  case 'editlog':logForm(null,n);break
  case 'remove':removeItem(el,v);break
  case 'month':{const [y,m]=state.month.split('-').map(Number);state.month=new Date(Date.UTC(y,m-1+n,1)).toISOString().slice(0,7);state.date='';render();break}
  case 'today':state.month=day().slice(0,7);state.date='';render();break
  case 'date':state.date=v===state.date?'':v;render();break
  case 'pin':{
   const add=!S.refs.includes(n)
   S.refs=add?[n,...S.refs]:S.refs.filter(i=>i!==n);save()
   el.classList.toggle('active',add);el.innerHTML=add?ic('check',16)+' 담음':ic('plus',16)+' 담기'
   el.setAttribute('aria-label',refList[n].author+' 레시피 '+(add?'담기 취소':'담기'))
   if(state.page==='book')render()
   toast(add?'참고 레시피를 담았어요.':'담기를 취소했어요.');break}
  default:pantryAction(action,v,n,el);break
  case 'info':modal('이 시안의 추천 기준','<div class="sheetContent about"><h3>냉장고부터 살펴봐요</h3><p>주재료와 양념 이름을 비교해요. 분량은 따로 계산하지 않아요. 재료가 많이 맞거나 등록한 소비기한이 3일 이내인 재료를 쓸 수 있으면 앞에 보여줘요.</p><h3>가족의 입맛을 기억해요</h3><p>좋았던 메뉴와 담은 요리법을 우선하고, 최근에 먹은 메뉴는 잠시 뒤로 미뤄요. ‘다음엔 빼요’로 기록한 요리는 추천 목록에서 제외해요.</p><h3>추천 화면 시안</h3><p>예시 재료와 식사 기록으로 시작해요. AI 추천 문구는 기기에 저장한 기록과 참고 레시피를 검색해 정해진 규칙으로 구성해요. 외부 생성 AI는 연결하지 않았어요.</p><p>수정한 내용은 현재 브라우저에만 저장돼요.</p></div>');break
 }
})
let startPoint
document.addEventListener('touchstart',e=>{startPoint=e.target.closest('.hero')?e.touches[0]:null},{passive:true})
document.addEventListener('touchend',e=>{
 if(!startPoint)return
 const dx=startPoint.clientX-e.changedTouches[0].clientX,dy=startPoint.clientY-e.changedTouches[0].clientY
 if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)shift(Math.sign(dx))
 startPoint=null
},{passive:true})
window.addEventListener('popstate',()=>go(location.hash.slice(1)||'home'))
window.addEventListener('resize',updateRail)
go(location.hash.slice(1)||'home')

