const paths={
 home:'M2 11H22Q21 20 12 20T2 11ZM8 21H16|M5 9Q6 5 10 6Q13 1 17 6Q20 6 20 9M16 5L21 2',
 pantry:'M5 10V5Q5 2 8 2H16Q19 2 19 5V10ZM5 10V19Q5 21 8 21H16Q19 21 19 19V10|M8 6V7M8 13V16M8 22H8M16 22H16',
 notes:'M3 9H21V18Q21 21 18 21H6Q3 21 3 18Z|M3 9V7Q3 4 6 4H18Q21 4 21 7V9M8 2V6M16 2V6M9 15L11 17L15 13',
 shelf:'M9 3H17Q20 3 20 6V21H7Q4 21 4 18V6Q4 3 7 3ZM11 3V11L14 9L17 11V3|M4 18Q4 16 7 16H20',
 family:'M2 20C2 12 15 12 15 20Z|M5 8A3.5 3.5 0 1 0 12 8A3.5 3.5 0 1 0 5 8M15 5Q21 6 18 11L16 12M16 14Q22 14 22 20H19',
 save:'M5 21V5Q5 3 7 3H17Q19 3 19 5V21L12 16Z',
 clock:'M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12M12 7V12L15 14',
 search:'M3 10A7 7 0 1 0 17 10A7 7 0 1 0 3 10M15 15L21 21',
 next:'M9 6L15 12L9 18',
 leaf:'M4 18Q1 6 20 3Q21 21 4 18Z|M3 21L14 10'
}
function icon(k){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round">'+paths[k].split('|').map((p,i)=>'<path class="'+(i?'':'tint')+'" d="'+p+'"/>').join('')+'</svg>'}
const navItems=['home','pantry','notes','shelf','family']
const defaults={stock:['콩나물','두부','대파','쌀','달걀','소고기','우유','닭다리살','양배추','오이','버섯','당근','감자','양파'],members:['나','배우자','아이'],saved:[],recipes:[],records:S.records}
try{Object.assign(S,defaults,JSON.parse(localStorage.getItem('hankki-v1')||'{}'))}catch{Object.assign(S,defaults)}
function persist(){try{localStorage.setItem('hankki-v1',JSON.stringify(Object.fromEntries(Object.keys(defaults).map(k=>[k,S[k]]))))}catch{toast('기기 저장 공간을 확인해 주세요')}}
function saveBtn(m){return `<button class="save" aria-label="${m.author} ${m.title} 저장" aria-pressed="${S.saved.includes(m.id)}" data-save="${m.id}">${icon('save')}</button>`}
const matched=m=>m.ingredients.filter(a=>S.stock.some(x=>x.split(' ')[0]===a))
function grid(list){return '<div class="grid">'+list.map(m=>`<article class="tile"><button data-detail="${m.id}"><img src="${m.image}" alt=""><strong>${m.name}</strong><small>${S.page==="shelf"?m.author+" · "+m.title:"레시피 "+versions(m.dish).length+"개"}</small><span class="meta">${icon('clock')}${m.time||"시간 미표기"} · ${matched(m).length?'보유 재료 '+matched(m).length+'개':m.kind}</span></button>${saveBtn(m)}</article>`).join('')+'</div>'}
function home(){
 return `<div class="topline"><h1 class="page-title">오늘 뭐 먹지?</h1><label class="lookup">${icon('search')}<input type="search" id="query" value="${esc(S.query||'')}" placeholder="메뉴, 재료, 작성자 검색" aria-label="메뉴, 재료, 작성자 검색"></label></div><div id="results">${results()}</div>`
}
function results(){
 const q=S.query?.trim(), ranked=retrieve(q||''), unique=ranked.filter((r,i)=>ranked.findIndex(x=>x.dish===r.dish)===i)
 const m=unique[0],others=unique.slice(1)
 if(!m)return `<div class="share-card"><h3>일치하는 레시피가 없어요</h3><p>콩나물밥, 두부, 미역국 등으로 검색해 보세요.</p><button class="button light" data-reset>전체 메뉴</button></div>`
 const items=matched(m)
 return `<article class="hero"><img src="${m.image}" alt=""><span class="pill">${q?'검색 결과':items.length?'냉장고 추천':'오늘의 한 끼'}</span><button class="heroContent" data-detail="${m.id}"><strong>${meals[m.dish].name}</strong><span class="meta">${q?esc(m.author):items.length?esc(items.slice(0,3).join(' · ')):'우리집 한끼'} · 레시피 ${versions(m.dish).length}개</span></button></article>
 ${choices(m,true)}
 ${q?'<button class="text-link" data-reset>검색 초기화</button>':`<button class="fridge-peek" data-page="pantry">${icon('pantry')}<div><b>우리집 냉장고 · ${S.stock.length}개</b><span>${S.stock.slice(0,4).map(esc).join(' · ')||'재료 추가'}</span></div>${icon('next')}</button>`}
 ${others.length?`<div class="section-head"><h2>${q?'관련 메뉴':'다른 메뉴 추천'}</h2><button class="chip ${S.fast?'active':''}" data-fast aria-pressed="${!!S.fast}">30분 이내</button></div>${grid(others.map(x=>S.fast?ranked.find(y=>y.dish===x.dish&&y.min&&y.min<=30):x).filter(Boolean))}`:''}`
}
function choices(m,home=false){
 return '<div class="choices">'+[m,...versions(m.dish).filter(x=>x.id!==m.id)].map((r,i)=>`<div class="choice ${!i?'chosen':''}"><button data-${home?'detail':'switch'}="${r.id}" ${!home&&!i?'aria-pressed="true"':''}><b>${r.author}</b><span>${r.title}</span><small>${r.time||'시간 미표기'}</small></button>${saveBtn(r)}</div>`).join('')+'</div>'
}
function search(){return home()}
const produce={
 '콩나물':['sprouts',1],'두부':['tofu',3],'우유':['milk',6],'달걀':['eggs',20],'닭다리살':['chicken',1,1],'양배추':['cabbage',2,1],'오이':['cucumber',4,1],'버섯':['mushroom',4,1],'대파':['scallions',6,1],'당근':['carrot',9,1],'쌀':['rice',null,2],'감자':['potato',null,2],'양파':['onion',null,2]
}
function pantry(){
 if(S.manage)return '<button class="text-link" data-manage>‹ 냉장고로 돌아가기</button>'+editor('stock','재료 관리','재료 이름')
 const items=S.stock.map((name,i)=>{
 const [photo,days,place=0]=produce[name.split(' ')[0]]||[null,null,1]
 return {name,i,photo,days,place}
 })
 const cold=items.filter(x=>x.place!==2)
 const filters=[['전체',()=>true],['3일 이내',x=>x.days!=null&&x.days<=3],['7일 이내',x=>x.days!=null&&x.days<=7],['여유 있음',x=>x.days>7]]
 const group=(place,title)=>{
 const rows=items.filter(x=>x.place===place&&(place===2||filters[S.filter||0][1](x)))
 return `<section class="fridge-compartment ${place===1?'lower':''}"><h2 class="compartment-label"><span>${title}</span><span>${rows.length}개</span></h2><div class="pantry-grid">${rows.map(x=>`<button class="pantry-item" data-stock="${x.i}">${x.photo?`<img src="assets/market/${x.photo}.jpg" alt="">`:icon('leaf')}<span><b>${esc(x.name)}</b><small class="${x.days&&x.days<=3?'soon':''}">${x.days?'예상 '+x.days+'일 남음':'기한 미확인'}</small></span></button>`).join('')||'<p class="pantry-empty">해당 재료 없음</p>'}</div></section>`
 }
 return `<div class="pantry-top"><h1 class="page-title">우리집 냉장고</h1><button class="button yellow" data-manage>재료 관리</button></div><div class="expiry-filters">${filters.map(([label,fn],i)=>`<button class="expiry-filter ${i===1?'soon':''} ${(S.filter||0)===i?'active':''}" data-filter="${i}">${label}<b>${cold.filter(fn).length}개</b></button>`).join('')}</div><div class="fridge-body">${group(0,'상부칸')}${group(1,'하부칸')}</div>${group(2,'찬장')}`
}
function family(){return editor('members','우리 가족','이름 또는 별명')+'<div class="share-card"><h3>저장 위치</h3><p>레시피와 식사 기록은 이 브라우저에만 저장됩니다.</p></div>'}
function editor(key,title,label){
 return `<h1 class="page-title">${title}</h1><form id="edit" data-list="${key}" style="display:flex;gap:8px;margin-top:22px"><input type="text" id="entry" maxlength="30" placeholder="${label}" aria-label="${label}" required><button class="button yellow" style="flex:none">추가</button></form><div class="rows">${S[key].map((x,i)=>`<div class="food-row">${icon(key==='stock'?'leaf':'family')}<div class="food-row-copy"><b>${esc(x)}</b></div><button data-edit="${i}">수정</button><button data-delete="${i}">삭제</button></div>`).join('')}</div>`
}
function shelf(){return `<h1 class="page-title">우리집 손맛</h1><button class="button yellow full" style="margin-top:16px" data-page="create">내 레시피 쓰기</button>${S.recipes.map(r=>`<details class="share-card"><summary>${esc(r.name)}</summary><p style="white-space:pre-wrap">${esc(r.amounts)}<br><br>${esc(r.steps)}</p></details>`).join('')}<div class="section-head"><h2>저장한 메뉴</h2><span>${S.saved.length}개</span></div>${S.saved.length?grid(S.saved.map(byId).filter(Boolean)):'<p class="lead">사진 위 북마크를 누르면 여기에 저장됩니다.</p>'}`}
function detail(){
 const m=byId(S.meal)
 return `<button class="text-link" data-back>‹ ${labels[S.origin]||'오늘 한끼'}</button><div class="hero-dish"><div class="hero-photo"><img src="${m.image}" alt="${m.name}"></div><div class="dish-copy"><h3>${m.name}</h3></div></div>${choices(m)}
 <div class="dish-actions" style="padding:0"><button class="button light" data-save="${m.id}" aria-pressed="${S.saved.includes(m.id)}">${S.saved.includes(m.id)?'담기 취소':'레시피 담기'}</button><button class="button yellow" data-page="record">식사 기록하기</button></div>
 ${m.url?`<div class="share-card"><h3>${m.title}</h3><p>${m.author} · 만개의레시피</p><p>${m.ingredients.join(' · ')}</p><a class="button full" style="margin-top:16px" target="_blank" rel="noopener noreferrer" href="${m.url}">원문에서 조리법 보기</a></div>`:`<div class="section-head"><h2>재료</h2><span>3인분</span></div><p style="line-height:1.8;word-break:keep-all">${m.amounts}</p><div class="section-head"><h2>만드는 법</h2></div>${m.steps.map((x,i)=>`<div class="step"><b>${i+1}</b>${x}</div>`).join('')}`}`
}
document.addEventListener('submit',e=>{
 if(e.target.id!=='edit')return
 e.preventDefault()
 const list=S[e.target.dataset.list],v=$('#entry').value.trim(),i=e.target.dataset.index
 if(!v)return
 if(list.some((x,j)=>x===v&&String(j)!==i))return toast('이미 등록된 이름입니다')
 if(i===undefined)list.unshift(v);else list[i]=v
 persist();render()
})
document.addEventListener('input',e=>{
 if(e.target.id!=='query')return
 S.query=e.target.value
 S.fast=false;$('#results').innerHTML=results()
})
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 const d=b.dataset
 if('filter'in d){S.filter=+d.filter;render()}
 if('manage'in d){S.manage=!S.manage;S.filter=0;render();$('#main').scrollTop=0}
 if('stock'in d){S.query=S.stock[+d.stock].split(' ')[0];S.fast=false;setPage('home')}
 
 if('save'in d){
 const id=+d.save,on=!S.saved.includes(id)
 S.saved=on?[id,...S.saved]:S.saved.filter(x=>x!==id)
 b.setAttribute('aria-pressed',on);toast(on?'우리집 손맛에 저장했습니다':'저장을 해제했습니다');persist();document.querySelectorAll('[data-save]').forEach(x=>{if(+x.dataset.save===id){x.setAttribute('aria-pressed',on);if(x.classList.contains('button'))x.textContent=on?'담기 취소':'레시피 담기'}});if(S.page==='shelf')render()
 }
 if('reset'in d){S.query='';S.fast=false;render()}
 if('switch'in d){S.meal=+d.switch;render()}
 if('fast'in d){S.fast=!S.fast;render()}
 if('edit'in d){const form=$('#edit');form.dataset.index=d.edit;$('#entry').value=S[form.dataset.list][d.edit];$('button',form).textContent='저장';$('#entry').focus()}
 if('delete'in d){S[$('#edit').dataset.list].splice(+d.delete,1);persist();render()}
 if('back'in d){setPage(S.origin||'home');if(S.origin==='search'&&S.query){$('#query').value=S.query;$('#query').dispatchEvent(new Event('input',{bubbles:true}))}$('#main').scrollTop=S.scroll||0}
})
