'use strict'
const seasonings=['간장','참기름','소금','설탕','고추장','된장','식용유','참깨','국간장','식초','올리고당','후추','들기름','고춧가루','밀가루','맛술','멸치 육수','굴소스']
const stockLevels=['넉넉함','조금 남음','다 씀']
const cabinet={side:'food',food:false,spice:false,origin:null}
const jarBy=name=>S.jars.find(j=>j.name===name)
const spiceNames=m=>m.amounts.split(/,\s*|\n/).map(s=>s.trim().replace(/^깨 /,'참깨 ')).map(s=>seasonings.find(n=>s===n||s.startsWith(n+' '))).filter(Boolean)
const spiceMissing=m=>spiceNames(m).filter(n=>!jarBy(n)||jarBy(n).level===2)
const lacks=m=>[...new Set([...missing(m),...spiceMissing(m)])]
const jarTotal=()=>S.jars.filter(j=>j.level!==2).length
function porcelain(name=''){
 const txt=name.length<=4?clean(name):clean(name.slice(0,3))+'<br>'+clean(name.slice(3))
 return '<span class="porcelain"><img alt="" draggable="false" src="assets/porcelain.webp"><b style="font-size:'+(name.length<=2?30:name.length===3?24:20)+'cqw">'+txt+'</b></span>'
}
function rail(){
 return '<div class="rail wrap"><div class="railTitle">'+nav('fridge','fridgeLink','<img src="assets/door-small.webp" class="tinyDoor" alt=""><div><h2>우리집 냉장고</h2><span class="manage">식재료 '+S.stock.length+'개 '+ic('next',14)+'</span></div>')+
 btn('spicePage',0,porcelain()+'양념 찬장'+ic('next',15),'phoneSpice')+'</div><div class="items">'+
 (S.stock.length?S.stock.map(x=>btn('choose',x.name,veg(x.name)+'<span>'+clean(x.name)+'</span>','veg'+(state.ingredient===x.name?' chosen':''),x.name+' 요리 추천')).join(''):'<p>재료를 추가해 보세요.</p>')+
 btn('add',-1,ic('plus',23)+'<span>추가</span>','veg addveg','재료 추가')+'</div><div class="railActions">'+btn('morestock',0,ic('next',20),'round morestock','다른 재료 보기')+btn('spicePage',0,porcelain('간장')+'<span>양념 찬장 '+ic('next',14)+'</span>','gotoSpice')+'</div></div>'
}
function stockedJar(j){
 const text=j.name+' · '+stockLevels[j.level]
 return btn('jar',j.name,porcelain(j.name)+(j.level?'<small>'+stockLevels[j.level]+'</small>':''),'pot level'+j.level,text)
}
function leafs(id){
 const open=cabinet[id]
 return '<button class="doors" data-do="door" data-v="'+id+'" aria-label="'+(id==='food'?'달밤의 학':'모란')+' 자개문 열기" '+(open?'inert':'')+'><i></i><i></i></button>'
}
function cupboardHeader(id){
 const food=id==='food'
 return '<div class="countertop"><h2>'+(food?'식재료 <small>'+S.stock.length+'</small>':'양념 찬장 <small>'+jarTotal()+'</small>')+'</h2><div>'+btn('door',id,ic('door',19)+(cabinet[id]?'문 닫기':'문 열기'),'subtle')+btn(food?'add':'newJar',-1,ic('plus',19),'round',food?'재료 추가':'양념 추가')+'</div></div>'
}
function fridge(){
 const all=S.stock.map((x,i)=>({...x,i}))
 const rows=all.filter(x=>[true,expiredSoon(x),x.place==='냉장',x.place==='냉동',x.place==='실온'][state.stock])
 const first=all.filter(x=>x.date&&x.date>=day()).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4)
 const front=S.jars.slice(0,8),upper=S.jars.slice(8)
 const stockChip=x=>btn('foodPanel',x.i,veg(x.name)+'<b>'+clean(x.name)+'</b><span class="'+(x.date&&x.date<=day(3)?'due':'')+'">'+status(x).split(' · ').pop()+'</span>','foodchip',x.name+' '+status(x))
 const jarLine=items=>'<div class="porcelainRow">'+items.map(stockedJar).join('')+(items.length<4?btn('newJar',0,ic('plus',23),'vacancy','빈자리에 양념 추가'):'')+'</div>'
 const kitchen='<div class="kitchen focus-'+cabinet.side+'"><section class="cold">'+cupboardHeader('food')+
  '<div class="furniture icebox '+(cabinet.food?'opened':'')+'"><div class="doorCavity" '+(cabinet.food?'':'inert')+'>'+
  tags(['전체','3일 이내','냉장','냉동','실온'],'stock',state.stock)+
  (rows.length?'<div class="iceGrid">'+rows.map(stockChip).join('')+'</div>':'<p>이 칸에 등록한 재료가 없어요.</p>')+'</div>'+leafs('food')+'</div>'+
  '<div class="below"><h3>먼저 쓸 재료</h3>'+btn('seeall','food','전체 보기 '+ic('next',14),'subtle')+'</div><div class="quickFoods">'+(first.length?first.map(stockChip).join(''):btn('add',-1,ic('plus',18)+'재료 추가','mini'))+'</div>'+
  '</section><section class="spices">'+cupboardHeader('spice')+
  '<div class="furniture cupboard"><div class="upper '+(cabinet.spice?'opened':'')+'"><div class="doorCavity" '+(cabinet.spice?'':'inert')+'>'+jarLine(upper)+'</div>'+leafs('spice')+'</div>'+jarLine(front.slice(0,4))+jarLine(front.slice(4))+'</div>'+
  '<div class="below"><h3>채워둘 양념</h3>'+btn('allJars',0,'전체 보기 '+ic('next',14),'subtle')+'</div>'+
  (S.jars.some(j=>j.level)?S.jars.filter(j=>j.level).map(j=>'<div class="restock">'+btn('jar',j.name,porcelain(j.name)+'<strong>'+clean(j.name)+'</strong><span>'+stockLevels[j.level]+'</span>')+bagButton(j.name)+'</div>').join(''):'<p class="desc">등록한 양념이 모두 넉넉해요.</p>')+
  '</section></div>'
 return '<section class="wrap inside pantryPage">'+pageHead('우리집 냉장고',btn('bag',0,ic('bag',19)+'장보기'+(S.bag.length?' '+S.bag.length:''),'primary'))+
 '<div class="cabTabs">'+tags(['식재료 '+S.stock.length,'양념 찬장 '+jarTotal()],'cabTab',cabinet.side==='spice'?1:0)+'</div>'+kitchen+'</section>'
}
function door(id,open=!cabinet[id]){
 const panel=$(id==='food'?'.icebox':'.upper')
 if(!panel)return
 cabinet[id]=open
 panel.classList.toggle('opened',open)
 $('.doorCavity',panel).inert=!open
 $('.doors',panel).inert=open
 const button=$('.countertop [data-v="'+id+'"]')
 button.innerHTML=ic('door',19)+(open?'문 닫기':'문 열기')
 button.setAttribute('aria-expanded',open)
}
function bagButton(n){
 const added=S.bag.includes(n)
 return btn('buy',n,ic(added?'check':'plus',16)+(added?'목록에 담음':'장보기'),'mini'+(added?' active':''),clean(n)+(added?' 장보기에서 빼기':' 장보기에 추가'))
}
function shopping(){
 modal('장보기','<div class="sheetContent bag">'+(S.bag.length?S.bag.map(n=>'<div class="restock"><strong>'+clean(n)+'</strong>'+btn('purchased',n,ic('check',16)+'구매 완료','mini')+btn('unbuy',n,ic('close',18),'round',n+' 빼기')+'</div>').join('')+'<p>구매 완료를 누르면 해당 재료나 양념을 채워요.</p>':empty('장보기 목록이 비었어요.','레시피에 부족한 재료나 다 쓴 양념을 담아보세요.'))+'</div>')
}
function foodPanel(i){
 const item=S.stock[i],arr=list().filter(m=>m.core.some(n=>norm(n)===norm(item.name))&&!excluded(m))
 modal(clean(item.name),'<div class="sheetContent">'+
 '<div class="chosenFood">'+veg(item.name)+'<div><h3>'+clean(item.name)+'</h3><p>'+status(item)+'</p></div>'+btn('add',i,ic('edit',16)+'수정','mini')+'</div><div class="inline">'+btn('consume',i,ic('check',17)+'다 썼어요','mini')+bagButton(item.name)+'</div>'+
 '<h2>이 재료로 만들 수 있어요</h2>'+(arr.length?cards(arr):'<p>아직 등록한 요리가 없어요.</p>')+'</div>','search')
}
function listJars(){
 modal('양념 찬장','<div class="sheetContent"><div class="jarsList">'+S.jars.map(stockedJar).join('')+'</div>'+btn('newJar',0,ic('plus',18)+'양념 추가','primary')+'</div>')
}
function jarPanel(n){
 const j=jarBy(n)
 const arr=list().filter(m=>spiceNames(m).includes(n)&&!excluded(m))
 const add=!j
 modal(add?'양념 추가':'양념 관리','<form class="sheetContent" id="jarForm">'+
 (j?'<div class="chosenFood">'+porcelain(n)+'<h3>'+clean(n)+'</h3>'+bagButton(n)+'</div><input type="hidden" name="name" value="'+clean(n)+'">':
 field('양념 이름','name',n,'예를 들어 들기름','required maxlength="6"')+'<div class="pills">'+seasonings.filter(n=>!jarBy(n)).slice(0,10).map(n=>btn('fill',n,n,'mini')).join('')+'</div>')+
 '<fieldset><legend>남은 양</legend><div class="switch">'+stockLevels.map((s,i)=>'<label><input type="radio" name="level" value="'+i+'" '+(i===(j?.level??0)?'checked':'')+'><span>'+s+'</span></label>').join('')+'</div></fieldset>'+
 '<div class="formActions">'+(j?btn('pinJar',n,'맨 앞에 놓기','mini'):'')+'<button class="primary">'+(j?'저장하기':'찬장에 담기')+'</button></div>'+
 (arr.length?'<h2>이 양념을 쓰는 요리</h2><div class="uses">'+arr.map(m=>btn('detail',m.id,portrait(m)+clean(m.name)+ic('next',17))).join('')+'</div>':'')+'</form>')
}
function spiceCheck(m){
 const spices=spiceNames(m),need=lacks(m)
 return (spices.length?'<div class="recipeSeason">'+spices.map(n=>btn('checkJar',n,porcelain(n)+'<span>'+(jarBy(n)?stockLevels[jarBy(n).level]:'미등록')+'</span>','pot '+(spiceMissing(m).includes(n)?'low':''),n+' 확인')).join('')+'</div>':'')+
 (need.length?'<div class="missing"><strong>더 필요한 재료</strong>'+need.map(n=>'<div class="restock"><span>'+clean(n)+'</span>'+bagButton(n)+'</div>').join('')+'</div>':'')
}
function jarSave(data,n){
 const j=jarBy(n),level=+data.level
 if(j)j.level=level
 else S.jars.unshift({name:n,level})
 if(level===2&&!S.bag.includes(n))S.bag.push(n)
 if(level===0)S.bag=S.bag.filter(x=>x!==n)
 const origin=cabinet.origin
 cabinet.origin=null
 finish(level===2?'다 쓴 양념을 장보기에 담았어요.':'양념 찬장을 업데이트했어요.')
 if(origin!=null)detail(origin)
}
function pantryAction(action,v,n,el){
 switch(action){
  case 'spicePage':go('spice');break
  case 'cabTab':go(n?'spice':'fridge');break
  case 'door':door(v);break
  case 'seeall':state.stock=0;cabinet.food=true;render();$('.cold').scrollIntoView({block:'start',behavior:'smooth'});break
  case 'jar':case 'newJar':case 'checkJar':cabinet.origin=action==='checkJar'?state.detail:null;jarPanel(action==='newJar'?'':v);break
  case 'pinJar':S.jars=[jarBy(v),...S.jars.filter(j=>j.name!==v)];finish('앞쪽 선반에 놓았어요.');break
  case 'allJars':listJars();break
  case 'foodPanel':foodPanel(n);break
  case 'consume':{
   const item=S.stock[n]
   S.stock.splice(n,1);finish(item.name+' 재고를 비웠어요.');break}
  case 'buy':{
   const on=!S.bag.includes(v)
   S.bag=on?[v,...S.bag]:S.bag.filter(x=>x!==v);save()
   el.outerHTML=bagButton(v);if(state.page==='fridge')render()
   toast(on?'장보기에 담았어요.':'장보기에서 뺐어요.');break}
  case 'bag':shopping();break
  case 'unbuy':case 'purchased':{
   S.bag=S.bag.filter(x=>x!==v)
   if(action==='purchased'){
    if(jarBy(v))jarBy(v).level=0
    else if(seasonings.includes(v))S.jars.unshift({name:v,level:0})
    else if(!has(v)){
     S.stock=S.stock.filter(x=>norm(x.name)!==norm(v))
     S.stock.unshift({name:v,place:'냉장',date:''})
    }
   }
   save();render();shopping();break}
 }
}

