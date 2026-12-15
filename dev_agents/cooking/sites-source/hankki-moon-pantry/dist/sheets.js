import {art,btn,esc,icon,jar,only} from './marks.js';
import {day,places,productPhotos,spices,stockLabels,recipes,ymd} from './food.js';
import {findRecipe,hasJar,ingredient,jarFor,left,need,recipeRow,saveButton,stamp} from './kitchen.js';
export const fonts={font:{paper:'페이퍼로지',jua:'주아',sans:'원티드 산스'},ink:{brush:'동해독도',yeon:'연성',sans:'원티드 산스'}};
const full=(act,text,cls='dark',attrs='')=>btn(act,text,'full '+cls,attrs);
const backTitle=t=>`<h3>${t}</h3>`;
const input=(name,label,value='',attrs='')=>`<label class="field">${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
const submit=t=>`<button class="full dark" type="submit">${t}</button>`;
const results=(a,empty='일치하는 요리가 없어요.')=>a.map(r=>recipeRow(r)).join('')||`<p class="sub">${empty}</p>`;
export const scale=(v,n)=>+(v*n/3).toFixed(1);
const bowl=(n,i,selected)=>btn('selectJar|'+i,jar(n)+`<i>${icon('check')}</i>`,'pick',`aria-label="${esc(n)}" aria-pressed="${selected}"`);
const bagged=(db,n)=>db.bag.some(x=>x.name===n&&!x.done);
const mark=(selected)=>selected?'selected':'';
const productOptions=Object.keys(productPhotos).map(n=>`<option value="${n}"></option>`).join('');
const options=(db,key)=>`<div class="font-opts">${Object.entries(fonts[key]).map(([v,label])=>btn('choose|'+key+'|'+v,label,'',`aria-pressed="${db[key]===v}"`)).join('')}</div>`;
export const queryResults=(db,value)=>{
  const q=value.trim().replaceAll(' ','').toLowerCase();
  const like=t=>t.toLowerCase().replaceAll(' ','').includes(q);
  const items=db.foods.filter(f=>like(f.name)),jars=db.jars.filter(j=>like(j.name));
  const menu=recipes.filter(r=>[r.name,...r.foods.map(([n])=>n),...r.spice.map(([n])=>n)].some(like));
  return `${q&&items.length?backTitle('식재료')+items.map(f=>btn('food|'+f.id,ingredient(f.name)+esc(f.name)+stamp(f),'search-food')).join(''):''}
    ${q&&jars.length?backTitle('양념')+'<div class="shelf-list">'+jars.map(j=>btn('jar|'+j.id,jar(j.name),'pick','aria-label="'+esc(j.name)+'"')).join('')+'</div>':''}
    ${menu.length?backTitle('요리')+results(menu):q&&!items.length&&!jars.length?'<p class="sub">검색 결과가 없어요.</p>':''}`;
};
export function sheet(db,type,key,extra,selection){
  switch(type){
    case 'jar': {
      const j=db.jars.find(j=>j.id===key);if(!j)return;
      const related=recipes.filter(r=>r.spice.some(([n])=>n===j.name));
      return [j.name,`<div class="large-jar">${jar(j.name)}</div>
        <div class="levels" role="group" aria-label="남은 양">${stockLabels.map((l,i)=>btn('level|'+key+'|'+i,l,'',`aria-pressed="${j.level===i}"`)).join('')}</div>
        ${bagged(db,j.name)?full('bag',icon('check')+'장보기 목록에 있음','secondary'):full('buyJar|'+key,icon('plus')+'장보기에 추가')}
        ${related.length?backTitle('이 양념을 쓰는 요리')+results(related):''}
        ${btn('deleteJar|'+key,'찬장에서 빼기','delete')}`];
    }
    case 'arrange': {
      const jars=db.jars.filter(hasJar);
      return ['진열 순서',`<p class="sub compact">자주 쓰는 양념을 누르면 맨 앞에 놓입니다.</p>
        ${jars.length?backTitle('앞쪽')+`<div class="shelf-list">${jars.map((j,i)=>(i===6?'</div><h3>안쪽</h3><div class="shelf-list">':'')+btn('pin|'+j.id,jar(j.name),'pick','aria-label="'+esc(j.name)+' 맨 앞으로"')).join('')}</div>`:full('addJar','양념 추가','secondary')}
        ${full('close','완료')}`];
    }
    case 'addJar':{
      const available=[...new Set([...selection.custom,...spices])].filter(n=>!jarFor(db,n)||jarFor(db,n).level===2);
      return ['양념 추가',`<form data-form="newJar" class="line-form">
        <input aria-label="양념 이름" placeholder="양념 이름" maxlength="6" name="name" required autocomplete="off">
        <button class="dark">선택</button></form>
        <p class="form-error" role="alert"></p>
        <div class="shelf-list add-jars">${available.map(n=>bowl(n,encodeURIComponent(n),selection.picked.has(n))).join('')}</div>
        <div class="sticky-end">${full('insertJars',selection.picked.size?selection.picked.size+'개 담기':'담을 양념 선택','dark',selection.picked.size?'':'disabled')}</div>`];
    }
    case 'addFood':
    case 'food':{
      const item=db.foods.find(f=>f.id===key);
      if(type==='food'&&!item)return;
      const related=item?recipes.filter(r=>r.foods.some(([n])=>n===item.name)):[];
      return [item?item.name:'식재료 추가',`${item?`<div class="stock-preview">${ingredient(item.name)}${stamp(item)}</div>`:''}
        <form data-form="food" data-id="${esc(key)}">
          ${input('name','식재료',item?.name,'required maxlength="16" list="food-options" placeholder="예) 두부" autocomplete="off"')}
          <datalist id="food-options">${productOptions}</datalist>
          <div class="field-pair">${input('amount','남은 양',item?.amount,'maxlength="18" placeholder="1모"')}
          <label class="field">보관 위치<select name="place">${places.map((t,i)=>`<option value="${i}" ${mark(item?.place===i)}>${t}  </option>`).join('')}</select></label></div>
          ${input('date','소비기한',item?.due==null?'':ymd(item.due),'type="date" min="2000-01-01" max="2100-12-31"')}
          <div class="date-opts">${[[0,'오늘'],[3,'3일 뒤'],[7,'7일 뒤'],['','미정']].map(([i,t])=>btn('date|'+i,t,'secondary')).join('')}</div>
          <p class="form-error" role="alert"></p>${submit(item?'저장':'냉장고에 넣기')}
        </form>
        ${item?`<div class="pair">${full('buyFood|'+key,bagged(db,item.name)?'장보기 목록':'장보기 추가','secondary') }${full('deleteFood|'+key,'다 씀','secondary')}</div>`:''}
        ${related.length?backTitle('이 재료로 만드는 요리')+results(related):''}`];
    }
    case 'dish':{
      const r=findRecipe(key);if(!r)return;
      const s=db.servings;
      const measure=([n,q,unit],jarItem)=>{
        const ready=jarItem?[0,1].includes(jarFor(db,n)?.level):db.foods.some(f=>f.name===n);
        const status=ready?'있음':bagged(db,n)?'담음':'장보기';
        return `<div class="part"><span>${n}</span><span>${scale(q,s)}${unit}</span>${ready?'<small>'+icon('check')+status+'</small>':btn('part|'+key+'|'+encodeURIComponent(n),status,'text small-add')}</div>`;
      };
      return [r.name,`<div class="recipe-hero">${art(r)}<span class="credit">AI 예시</span></div>
        <div class="row meta"><span>${icon('time')}${r.min}분 · ${s}인분</span>${saveButton(db,r)}</div>
        ${backTitle('식재료') }${r.foods.map(part=>measure(part,false)).join('')}
        ${backTitle('양념') }${r.spice.map(part=>measure(part,true)).join('')}
        ${backTitle('만드는 법')}<ol class="steps">${r.steps.map(t=>`<li>${t}</li>`).join('')}</ol>
        ${full('record|'+key,db.history.some(h=>h.id===key&&h.day===day())?'오늘 기록 취소':'오늘 먹은 요리로 기록')}`];
    }
    case 'recipeJars':{
      const r=findRecipe(key);if(!r)return;
      const lack=need(db,r);
      const list=r.spice.map(([n,q,u])=>{
        const j=jarFor(db,n);
        return btn(j?'jar|'+j.id:'pickJar|'+spices.indexOf(n),jar(n)+`<span>${scale(q,db.servings)}${u}</span><small>${j?stockLabels[j.level]:'양념 추가'}</small>`,'pick',`aria-label="${n} ${j?'확인':'추가'}"`);
      }).join('');
      return ['필요한 양념',`<p class="sub compact">${r.name} · ${db.servings}인분</p><div class="shelf-list jar-check">${list}</div>
        ${lack.length?full('need|'+r.id,lack.join(' · ')+' 장보기에 담기'):full('dish|'+key,'레시피 보기')}
        ${full('showSpice','양념 찬장','secondary')}`];
    }
    case 'bag':
      return ['장보기',`<form class="line-form" data-form="bag"><input aria-label="장볼 것" maxlength="20" name="name" placeholder="장볼 것" autocomplete="off" required><button class="dark">추가</button></form><p class="form-error" role="alert"></p>
        <div class="bag-items">${db.bag.map(x=>`<div class="row">${btn('pack|'+x.id,`<i>${x.done?icon('check'):''}</i>${esc(x.name)}`,'pack',`aria-pressed="${x.done}"`)}${only('unbag|'+x.id,'close',x.name+' 삭제')}</div>`).join('')||'<p class="empty">장볼 게 없어요.</p>'}</div>
        ${db.bag.some(x=>x.done)?full('unpack','산 것만 집에 넣기'):''}`];
    case 'search':return ['검색',`<input id="lookup" aria-label="요리, 식재료, 양념 검색" type="search" autocomplete="off" placeholder="요리, 식재료, 양념" autofocus><div class="results">${queryResults(db,'')}</div>`];
    case 'quick':return ['30분 이내',results(recipes.filter(r=>r.min<=30))];
    case 'fromFood':
    case 'fromSpice':{
      const season=type==='fromSpice';
      const ranked=recipes.map(r=>{
        const list=season?r.spice:r.foods;
        const match=list.map(([n])=>n).filter(n=>season?[0,1].includes(jarFor(db,n)?.level):db.foods.some(f=>f.name===n&&(left(f)===null||left(f)>=0)));
        return {r,match,all:match.length===list.length};
      }).filter(i=>i.match.length).sort((a,b)=>Number(b.all)-Number(a.all)||b.match.length-a.match.length);
      return [season?'양념으로 찾은 요리':'냉장고에 있는 재료로',ranked.map(({r,match})=>recipeRow(r,match.join(' · '))).join('')||`<p class="empty">맞는 요리가 없어요.</p>${full(season?'addJar':'addFood',season?'양념 추가':'식재료 추가')}`];
    }
    case 'fonts':return ['글씨 비교',`<div class="font-preview">${jar('설탕')}${jar('소금')}</div>
      ${backTitle('항아리 글씨')}${options(db,'ink')}
      <div class="title-demo"><strong>간장 닭다리구이</strong><span>먼저 쓸 재료</span></div>
      ${backTitle('화면 제목')}${options(db,'font')}
      <p class="sub">로고는 동해독도, 본문은 원티드 산스입니다.</p>
      ${full('close','완료','dark')}
      <div class="pair">${full('copy','조합 복사','secondary') }${full('reset','처음으로','secondary')}</div>
      <p class="disclosure">우리집 한끼 시안 · 재료와 기록은 예시입니다. 음식 사진과 자개문, 백자는 AI로 만들었습니다.</p>`];
    case 'reset':return ['처음으로',`<p>바꾼 글씨와 재료, 양념, 기록을 처음 상태로 되돌릴까요?</p>
      <div class="pair">${full('close','취소','secondary')}${full('confirmReset','되돌리기')}</div>`];
  }
}
