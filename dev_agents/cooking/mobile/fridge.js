'use strict';
// FR-01 and FR-05 share the family pantry. The two views keep only transient UI state.
window.createFridge = function({get,commit,savePantry,renderApp,toast,esc,recipes,recipePhoto,recipeTime,orderDialog,scanBlock}){
  // Transparent 1402 × 1122 sheets. Each rectangle gives [sheet, left, top, width, height].
  const artwork={
    콩나물:[1,27,49,248,221],
    두부:[1,304,55,254,227],
    우유:[1,641,25,125,257],
    달걀:[1,850,66,247,209],
    닭다리살:[1,1127,53,252,220],
    배추:[1,22,306,255,250],
    버섯:[1,292,318,254,227],
    오이:[1,564,318,263,229],
    토마토:[1,852,322,246,199],
    대파:[1,1126,307,264,243],
    당근:[1,20,574,258,255],
    감자:[1,289,583,249,226],
    쌀:[1,555,596,274,218],
    소고기:[1,838,598,273,217],
    사과:[1,1136,571,246,246],
    무:[1,22,844,254,265],
    마늘:[1,303,855,233,240],
    양파:[1,560,842,267,261],
    새우:[1,845,860,273,243],
    치즈:[1,1136,855,246,236],
    요거트:[2,55,49,216,241],
    버터:[2,309,63,249,213],
    생크림:[2,578,35,243,247],
    햄:[2,839,54,255,230],
    어묵:[2,1108,48,267,238],
    소시지:[2,35,317,254,236],
    메추리알:[2,310,328,238,213],
    명란:[2,564,338,263,203],
    오징어젓:[2,834,321,262,222],
    김치:[2,1101,320,279,221],
    깍두기:[2,24,592,274,225],
    단무지:[2,301,598,251,215],
    피클:[2,597,573,197,248],
    두유:[2,878,571,205,251],
    딸기:[2,1101,573,277,237],
    포도:[2,21,842,267,251],
    키위:[2,302,850,252,244],
    블루베리:[2,571,861,251,225],
    레몬:[2,836,857,254,229],
    바나나:[2,1106,841,273,247],
    상추:[3,19,44,264,232],
    시금치:[3,302,33,252,257],
    깻잎:[3,570,46,258,239],
    부추:[3,850,35,254,252],
    양배추:[3,1122,50,258,223],
    브로콜리:[3,19,309,262,241],
    연근:[3,301,311,253,240],
    우엉:[3,572,311,260,241],
    파프리카:[3,835,330,272,211],
    고추:[3,1113,311,272,230],
    가지:[3,21,570,259,252],
    애호박:[3,293,583,262,238],
    아스파라거스:[3,566,569,262,256],
    쑥갓:[3,840,575,267,246],
    미나리:[3,1114,570,277,257],
    치커리:[3,17,841,267,254],
    청경채:[3,291,852,264,237],
    숙주:[3,560,851,273,239],
    콜리플라워:[3,838,855,266,228],
    셀러리:[3,1114,841,279,250],
    오징어:[4,27,26,268,256],
    고등어:[4,294,61,281,180],
    갈치:[4,589,47,241,235],
    조기:[4,842,57,270,196],
    삼치:[4,1113,55,263,225],
    연어:[4,16,330,280,209],
    낙지:[4,301,311,257,236],
    홍합:[4,572,317,258,222],
    바지락:[4,839,317,269,217],
    전복:[4,1119,319,270,220],
    꽃게:[4,16,603,273,204],
    가리비:[4,297,579,260,241],
    문어:[4,561,576,276,243],
    참치:[4,840,587,263,235],
    돼지갈비:[4,1110,586,278,227],
    삼겹살:[4,17,862,272,231],
    오리고기:[4,303,853,263,235],
    만두:[4,572,847,259,237],
    떡국떡:[4,840,869,264,209],
    완두콩:[4,1116,848,272,245],
    죽순:[5,54,52,231,240],
    옥수수:[5,316,45,254,253],
    고구마:[5,570,65,251,222],
    단호박:[5,833,73,251,216],
    귤:[5,1096,74,251,213],
    파인애플:[5,84,309,181,257],
    멜론:[5,312,324,245,236],
    호두:[5,573,337,249,219],
    아몬드:[5,833,350,253,190],
    땅콩:[5,1101,337,252,208],
    귀리:[5,42,604,254,210],
    보리:[5,304,598,257,212],
    밀가루:[5,568,582,260,238],
    소면:[5,835,587,258,233],
    라면:[5,1095,591,263,218],
    당면:[5,35,855,263,226],
    미역:[5,302,855,260,224],
    다시마:[5,562,852,260,224],
    김:[5,834,846,257,240],
    깨:[5,1100,845,259,243],
  };
  // Four ingredients shown at full size in today's view use the higher resolution sheet.
  const fresh={토마토:[0,58,63,516,541],콩나물:[0,625,96,614,502],오이:[0,81,669,522,562],두부:[0,613,682,619,539]};
  function cutout(name){
    const [sheet,x,y,w,h]=fresh[name]||artwork[name];
    const W=sheet?1402:1254,H=sheet?1122:1254;
    const file=sheet?'market-'+sheet:'fresh';
    const side=Math.max(w,h);
    const pct=n=>(100*n).toFixed(4)+'%';
    const size='width:'+pct(w/side)+';height:'+pct(h/side);
    const bg='background:url(assets/fridge/'+file+'.webp) '+pct(x/(W-w))+' '+pct(y/(H-h))+' / '+pct(W/w)+' '+pct(H/h)+' no-repeat';
    return '<span class="cutout'+(sheet===3||!sheet?' greens':'')+'" style="'+size+';'+bg+'"></span>';
  }

  const $=(s,root=document)=>root.querySelector(s);
  const all=(s,root=document)=>[...root.querySelectorAll(s)];
  const icons={
    menu:'<g fill="currentColor" stroke="none"><circle cx="4" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="20" cy="12" r="1.8"/></g>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    search:'<circle cx="10" cy="10" r="6.8"/><path d="m15.4 15.4 5 5"/>',
    door:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18M8.5 11v2m7-2v2"/>',
    close:'<path d="M5 5l14 14M19 5 5 19"/>',
    check:'<path d="m5 12 5 5L20 7"/>',
    pot:'<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 12h2m16 0h2M3 7h18M10 4h4"/>',
    down:'<path d="m6 9 6 6 6-6"/>',
    plus:'<path d="M12 4v16M4 12h16"/>',
    edit:'<path d="M4 16 16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4"/>',
  };
  const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;
  const tool=(action,glyph,label)=>`<button class="tool" data-fr="${action}" aria-label="${label}" title="${label}">${icon(glyph)}</button>`;

  const P=window.TablePantry,S=window.TableShopping;
  const categories=['식재료','양념'],levelKeys=['full','mid','low','out'],levels=['넉넉해요','적당해요','조금 남음','다 썼어요'];
  const places=['upper','lower','freezer','room'],locationNames=['냉장 상부','냉장 하부','냉동','실온'];
  const food=Object.keys(artwork),spices=[...new Set([...P.STAPLES,...window.TableSeasoning.ITEMS.map(i=>i.name)])];
  const sheet=document.createElement('dialog');
  sheet.id='fridge-sheet';
  sheet.setAttribute('aria-labelledby','sheet-title');
  document.body.append(sheet);
  const key=P.key;
  const compact=name=>name.replace(/\s+/g,'').toLowerCase();
  const artName=name=>Object.hasOwn(artwork,name)?name:key(name)==='참깨'?'깨':key(name);
  const short=(s,n=9)=>esc([...s].length>n?[...s].slice(0,n-1).join('')+'…':s);
  const post=s=>{const c=s.charCodeAt(s.length-1)-44032;return c>=0&&c<=11171&&c%28&&c%28!==8?'으로':'로'};

  const due=i=>{
    if(!Number.isFinite(i.f?.left))return '';
    const n=i.f.left;
    return (i.f.guess?'예상 ':'')+(n<0?'기한 지남':n===0?'오늘까지':n===1?'내일까지':`${n}일 남음`);
  };
  const reading=i=>i.spice?levels[i.level]:[locationNames[i.slot],i.qty,due(i)].filter(Boolean).join(' · ');
  const available=i=>i.spice?i.level!==3:!(i.f?.left<0);
  const soon=i=>i.spice?i.level>=2:Number.isFinite(i.f?.left)&&i.f.left<=1;
  function photo(i){
    if(i.spice){
      const label=i.name.replace(/\s/g,'');
      const scale=label.length<4?32:label.length<5?24:label.length<7?23:18;
      const split=Math.ceil(Math.min(8,label.length)/2);
      const ink=label.length<=4?esc(label):esc(label.slice(0,split))+'<br>'+short(label.slice(split),4);
      return `<span class="photo jar" aria-hidden="true"><img src="assets/moon-jar.png" alt=""><span style="font-size:${scale}cqw">${ink}</span></span>`;
    }
    return `<span class="photo" aria-hidden="true">${Object.hasOwn(artwork,artName(i.name))?cutout(artName(i.name)):`<img src="assets/fridge/bowl.svg" class="bowl" alt="">`}</span>`;
  }
  const check=`<span class="tick">${icon('check')}</span>`;

  const group=spice=>items.filter(i=>i.spice===spice);
  const byId=id=>items.find(i=>i.id===Number(id));
  const match=name=>items.find(i=>key(name)===key(i.name));
  const focusList=()=>group(false).sort((a,b)=>Number(available(b))-Number(available(a))||
    (a.f?.left??Infinity)-(b.f?.left??Infinity));
  const focusItem=()=>byId(focusId)||focusList()[0];
  const freshState=()=>({spice:false,filter:'전체',page:0,picked:new Set()});
  const state={door:freshState(),today:freshState()};
  let items=[],anchor='door',opened=true,focusId,addingSpice=false,draft=[],editMode=false;
  let undo,serial=0,base;
  const render=()=>renderApp({focus:false,scroll:false});
  const slotOf=i=>places.indexOf(P.placeOf(i)==='fridge'?P.fridgeShelf(i):P.placeOf(i));
  function refresh(p){
    // IDs survive reordering and the arrival of a family update. Never write by list index.
    const ids=new Map(items.map(i=>[i.spice+key(i.name),i.id]));
    const jars=[...p.staples,...(p.spiceStock||[]).filter(i=>i.level==='out').map(i=>i.name)];
    items=[
      ...p.ingredients.map(i=>({name:i.name,qty:i.quantity,date:i.useBy||'',slot:slotOf(i),f:P.freshness(i),spice:false})),
      ...jars.map(name=>({name,level:levelKeys.indexOf(P.spiceLevel(p,name)),spice:true}))
    ];
    for(const i of items)i.id=ids.get(i.spice+key(i.name))??++serial;
    for(const s of Object.values(state)){
      for(const id of s.picked)if(!byId(id)||!available(byId(id)))s.picked.delete(id);
    }
    if(!byId(focusId))focusId=undefined;
    if(undo?.after!==p)undo=null;
  }
  function current(k){
    const s=state[k],list=group(s.spice);
    if(s.filter==='전체')return list;
    if(s.spice)return list.filter(soon);
    if(s.filter.endsWith('이내'))return focusList().filter(i=>available(i)&&i.f?.left!=null&&i.f.left<=parseInt(s.filter,10));
    if(s.filter==='기한 지남')return list.filter(i=>!available(i));
    return list.filter(i=>locationNames[i.slot].startsWith(s.filter));
  }
  function picked(k){
    const selected=[...state[k].picked].map(byId).filter(i=>i&&available(i));
    const hero=focusItem();
    if(k==='today'&&hero&&available(hero)&&(!state.today.spice||state.today.include!==false))selected.unshift(hero);
    return selected;
  }
  const action=(a,label,cl='primary')=>`<button data-fr="${a}" class="${cl}">${label}</button>`;
  function categoryBar(k){
    const s=state[k];
    const tabs=categories.map((label,x)=>{
      const inTab=s.spice!==!!x&&[...s.picked].some(id=>byId(id)?.spice===!!x);
      const count=s.spice===!!x&&s.filter!=='전체'?current(k).length:group(!!x).length;
      return `<button data-kind="${x}" aria-pressed="${s.spice===!!x}">${label} <small>${count}</small>${inTab?'<i aria-label="선택함"></i>':''}</button>`;
    }).join('');
    const filter=s.filter==='전체'?'':`<button class="filter" data-fr="clear-filter" aria-label="${esc(s.filter)} 필터 해제">${esc(s.filter)}${icon('close')}</button>`;
    const menu=k==='today'&&!s.spice?'':`<button class="tool" data-fr="menu" aria-label="더보기" aria-haspopup="dialog" aria-controls="fridge-sheet">${icon('menu')}</button>`;
    return `<div class="category" role="group" aria-label="종류">${tabs}<div class="tools">${filter}${menu}</div></div>`;
  }
  const pageSize=16;
  function grid(k){
    const s=state[k],list=current(k);
    const pages=Math.ceil(list.length/pageSize);
    s.page=Math.min(s.page,Math.max(0,pages-1));
    const tiles=list.map(i=>{
      const stamp=soon(i)?`<small class="attention">${i.spice?(i.level===3?'다 씀':'조금 남음'):due(i)}</small>`:'';
      return `<button class="tile" ${available(i)?'':'data-review'} data-select="${i.id}" aria-pressed="${s.picked.has(i.id)}" aria-label="${esc(i.name+' '+reading(i))}">
        ${photo(i)}<span class="caption">${i.spice?'':`<b${i.name.length>5?' class="long"':''}>${short(i.name,7)}</b>`}${stamp}</span>${check}</button>`;
    });
    let html='';
    for(let i=0;i<list.length;i+=pageSize)html+=`<div class="page">${tiles.slice(i,i+pageSize).join('')}</div>`;
    if(!list.length)return `<div class="empty-state"><img src="assets/fridge/bowl.svg" alt="">${s.filter==='전체'?'아직 담아 둔 '+(s.spice?'양념이':'재료가')+' 없어요.':'여기에 해당하는 항목이 없어요.'}${s.filter==='전체'?'':action('clear-filter','전체 보기','soft')}</div>`;
    return `<div class="rail">${html}</div>
      <div class="pages">${pages<2?'':pages<=5?Array.from({length:pages},(_,n)=>`<button aria-label="${n+1}쪽" data-page="${n}" aria-pressed="${s.page===n}"><span></span></button>`).join(''):
      action('pages',`<span>${s.page+1} / ${pages}</span>${icon('down')}`,'page-no')}</div>`;
  }
  function hero(){
    const item=focusItem();
    if(!item)return grid('today');
    const list=focusList(), set=list.slice(0,4);
    if(!set.includes(item))set[3]=item;
    const meta=[item.qty?short(item.qty,9):'',locationNames[item.slot],due(item)?`<strong class="${soon(item)?'soon':''}">${due(item)}</strong>`:''].filter(Boolean);
    return `<div class="feature" aria-label="옆으로 넘겨 재료 보기">
        <div class="portrait ${Object.hasOwn(fresh,artName(item.name))?'':'regular'}">${photo(item)}</div>
        <div class="feature-title"><h3 aria-live="polite">${short(item.name,10)}</h3>
          <button data-edit="${item.id}" aria-label="${esc(item.name)} 정보 수정">${meta.join('<i>·</i>')}${icon('edit')}</button>
        </div>
      </div>
      <div class="picks">${set.map(i=>`<button data-focus="${i.id}" ${available(i)?'':'data-review'} aria-pressed="${i.id===item.id}" aria-label="${esc(i.name)}">${photo(i)}</button>`).join('')}</div>`;
  }
  function footer(k){
    const s=state[k],chosen=picked(k),num=chosen.length;
    if(!group(s.spice).length&&!num)return `<div class="actions">${action('add',icon('plus')+(s.spice?'양념 추가':'재료 추가'))}</div>`;
    let label=num===0||num===1&&chosen[0].name.length>6?'요리 찾기':num===1?esc(chosen[0].name)+post(chosen[0].name)+' 요리 찾기':`${num}개로 요리 찾기`;
    if(num===2&&chosen[0].name.length+chosen[1].name.length<=5)label=chosen.map(i=>esc(i.name)).join(' + ')+' 요리 찾기';
    if(k==='today'&&!s.spice&&focusItem()&&!available(focusItem()))label='기한 확인하기';
    return `<div class="actions">${action('add',icon('plus')+(s.spice?'양념 추가':'재료 추가'),'soft')}${action('cook',(!num?icon('pot'):'')+label)}</div>`;
  }

  function url(k,spice){
    const params=new URLSearchParams();
    if(k==='today')params.set('view','today');
    if(spice)params.set('tab','spices');
    return '#cabinet'+(params.size?'?'+params:'');
  }
  function page(p,params,message){
    refresh(p);
    anchor=params.get('view')==='today'?'today':'door';
    const k=anchor,door=k==='door',s=state[k],i=focusItem();
    const spicy=params.get('tab')==='spices';
    if(s.spice!==spicy)Object.assign(s,{spice:spicy,page:0,filter:'전체'});
    const back=`<a class="switch" href="${url('door',s.spice)}">${icon('grid')}전체 보기</a>`;
    const heading=door||s.spice?'':`<div class="heading"><h2>먼저 쓸 재료</h2>${back}</div>`;
    const summary=!door&&s.spice&&i&&available(i)?action('include',photo(i)+short(i.name,8)+' 함께 쓰기'+check,'include'):'';
    const cabinet=door?`<button class="doors" title="달밤의 학 · AI 예시" data-fr="open" ${opened?'inert':''} aria-label="자개문 열기">
      <span class="leaf"></span><span class="leaf"></span>
      <span class="calligraphy">우리집 냉장고</span><span class="open-label">${icon('door')} 문 열기</span></button>`:'';
    const notice=undo?`<div class="undo-stock" role="status">${short(undo.name,12)} ${undo.action}${action('undo','되돌리기','')}</div>`:'';
    return `<section class="fr-stock fr-ui ${k} ${s.spice?'fr-jars':''}" data-panel="${k}" data-day="${P.today()}">
      <svg aria-hidden="true" style="position:absolute;width:0;height:0"><defs><filter id="clean-edge" color-interpolation-filters="sRGB">
        <feComponentTransfer><feFuncA type="linear" slope="1.18" intercept="-0.15"/></feComponentTransfer></filter></defs></svg>
      <div class="screen ${opened||!door?'opened':''} ${s.spice?'spice':''}">
        <div class="inside ${door?'ivory':''}" ${door&&!opened?'inert':''}>
          ${heading}${categoryBar(k)}${message?`<p class="alert" role="status">${esc(message)}</p>`:''}
          ${!door&&s.spice?`<div class="pairing">${summary}${back}</div>`:''}
          ${door||s.spice?grid(k):hero()}${notice}${footer(k)}
        </div>${cabinet}
      </div></section>
      ${orderDialog()}<div hidden>${scanBlock()}</div>`;
  }
  function mount(){
    const card=$('.fr-stock');
    if(!card){if(sheet.open)sheet.close();return}
    const s=state[anchor],rail=$('.rail',card);
    if(undo&&!undo.timer){
      const saved=undo;
      saved.timer=setTimeout(()=>{
        if(undo===saved){undo=null;$('.undo-stock')?.remove()}
      },4600);
    }
    if($('.include',card))$('.include',card).setAttribute('aria-pressed',s.include!==false);
    if(rail){
      rail.scrollLeft=s.page*rail.clientWidth;
      rail.onscroll=()=>{
        if(!rail.clientWidth)return;
        s.page=Math.round(rail.scrollLeft/rail.clientWidth);
        all('[data-page]',card).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.page===s.page));
        if($('.page-no span',card))$('.page-no span',card).textContent=`${s.page+1} / ${rail.children.length}`;
      };
    }
    const feature=$('.feature',card);
    if(feature){
      let x;
      feature.onpointerdown=e=>{if(!e.target.closest('button')){x=e.clientX;feature.setPointerCapture(e.pointerId)}};
      feature.onpointercancel=()=>x=null;
      feature.onpointerup=e=>{
        if(x!=null&&Math.abs(e.clientX-x)>36){
          const list=focusList();
          focusId=list[(list.indexOf(focusItem())+(e.clientX<x?1:-1)+list.length)%list.length].id;
          render();
        }
        x=null;
      };
    }
  }

  function modal(title,body){
    sheet.className='fr-ui '+anchor;
    sheet.innerHTML=`<header><h2 id="sheet-title">${title}</h2>${tool('close','close','닫기')}</header>${body}`;
    if(!sheet.open)sheet.showModal();
    else $('header .tool',sheet).focus({preventScroll:true});
    sheet.scrollTop=0;
  }
  function error(message){
    let status=$('[role="alert"]',sheet);
    if(!status){
      status=document.createElement('p');
      status.className='confirm soon';
      status.role='alert';
      sheet.querySelector('.actions')?.before(status);
    }
    status.textContent=message;
  }
  function sources(){
    return `<div class="sources">${action('scan','사진 넣기','')}${action('orders','주문 내역','')}</div>`;
  }
  function optionList(title,options,idx,data){
    modal(title,`<div class="results scroller">${options.map((label,n)=>`<button class="jump" data-${data}="${n}" aria-pressed="${n===idx}">${esc(label)}${n===idx?icon('check'):''}</button>`).join('')}</div>`);
  }
  const filters=()=>state[anchor].spice?['전체','부족한 양념']:['전체','냉장','냉동','실온','3일 이내','7일 이내','기한 지남'];
  function showMenu(){
    const s=state[anchor],kind=s.spice?'양념':'식재료';
    const choices=filters().map((label,n)=>`<button data-filter="${n}" aria-pressed="${s.filter===label}">${label}</button>`);
    const row=(name,glyph,label)=>action(name,icon(glyph)+label,'menu-row');
    modal(kind+' 보기',`<div class="stock-menu scroller">
      <div class="filter-set" role="group" aria-label="${s.spice?'남은 양':'보관 장소와 기한'}">
        <div>${choices.slice(0,4).join('')}</div>
        ${s.spice?'':`<div>${choices.slice(4).join('')}</div>`}
      </div>
      ${anchor==='door'?row('today','clock','먼저 쓸 재료'):''}
      ${row('search','edit',kind+' 관리')}
      ${anchor==='door'?row('shut','door','자개문 닫기'):''}
    </div>`);
  }
  function searchBox(hint){
    return `<label class="query">${icon('search')}<input type="search" autocomplete="off" placeholder="${hint}" aria-label="${hint}" maxlength="60"></label>`;
  }
  function showItem(i){
    if(!i)return browse();
    const s=state[anchor];
    history.replaceState(history.state,'',url(anchor,i.spice));
    Object.assign(s,{spice:i.spice,filter:'전체',page:Math.max(0,Math.floor(group(i.spice).indexOf(i)/pageSize))});
    if(anchor==='today'&&!i.spice)focusId=i.id;
    sheet.close();
    render();
    const el=$(`[data-panel="${anchor}"] [data-select="${i.id}"]`);
    if(el){
      el.focus({preventScroll:true});
      el.classList.add('located');
      setTimeout(()=>el.classList.remove('located'),1800);
    }
  }
  function browse(){
    const spice=state[anchor].spice;
    const list=spice?group(true):focusList();
    modal(spice?'양념 관리':'식재료 관리',`${searchBox(spice?'양념 찾기':'재료 찾기')}<div class="results scroller"></div>
      <div class="actions">${action('add',icon('plus')+(spice?'양념 추가':'재료 추가'))}</div>`);
    const input=$('input',sheet);
    input.oninput=()=>{
      const result=$('.results',sheet);
      result.innerHTML=list.filter(i=>key(i.name).includes(key(input.value))).map(i=>`
        <div class="row">
          <button class="look" data-look="${i.id}">${photo(i)}<span class="desc"><b>${esc(i.name)}</b><span class="${soon(i)?'soon':''}">${esc(reading(i))}</span></span></button>
          <button class="tool" data-edit="${i.id}" aria-label="${esc(i.name)} 수정">${icon('edit')}</button>
        </div>`).join('')||'<p class="empty">아직 없는 항목이에요.</p>';
      result.scrollTop=0;
    };
    input.oninput();
  }
  function newEntry(name){
    const existing=match(name);
    if(existing)return {...existing};
    return addingSpice?{name,spice:true,level:0}:{name,spice:false,slot:slotOf({name}),date:'',qty:''};
  }
  function quickFooter(){
    if(!draft.length)return '<button class="primary" disabled>한 가지를 골라 주세요</button>';
    const i=draft[0];
    return action('details',i.spice?'남은 양 설정':'수량·기한 입력','soft')+
      action('save',short(i.name,6)+' 바로 담기');
  }
  function quickAdd(query){
    const tab=categories.map((c,x)=>`<button data-addkind="${x}" aria-pressed="${!!x===addingSpice}">${c}</button>`).join('');
    modal('한 가지 바로 담기',`
      <div class="subtabs">${tab}${sources()}</div>
      ${searchBox('이름 검색 또는 직접 입력')}
      <div class="results scroller quick"></div>
      <div class="actions fast-footer">${quickFooter()}</div>`);
    const input=$('input',sheet),result=$('.quick',sheet);
    input.value=query;
    const category=addingSpice?spices:food;
    const existing=group(addingSpice).map(i=>i.name);
    const list=[...new Set([...category.filter(name=>!match(name)),...existing])];
    input.oninput=()=>{
      draft=[];
      $('.fast-footer',sheet).innerHTML=quickFooter();
      const q=input.value.trim();
      const options=list.filter(name=>compact(name).includes(compact(q))||!!key(q)&&key(name).includes(key(q)));
      if(key(q)&&!options.some(x=>key(q)===key(x)))options.push(q);
      result.innerHTML=options.map(name=>{
        const i=newEntry(name);
        return `<button class="fast" data-choose="${esc(name)}" aria-pressed="false">
          ${photo(i)}<span><b>${esc(i.name)}</b><small>${i.id!=null?'이미 있어요 · 수정':!list.includes(name)?'직접 추가':i.spice?'넉넉해요':locationNames[i.slot]+' 보관'}</small></span>
          ${i.id!=null?icon('edit'):check}</button>`;
      }).join('');
      result.scrollTop=0;
    };
    input.oninput();
  }
  function catalog(query=''){
    if(anchor==='today')return quickAdd(query);
    const types=categories.map((cat,x)=>`<button data-addkind="${x}" aria-pressed="${!!x===addingSpice}">${cat}</button>`).join('');
    modal(addingSpice?'양념 추가':'재료 추가',`
      <div class="subtabs">${types}${sources()}</div>
      ${searchBox('이름 검색 또는 직접 입력')}
      <div class="results scroller"></div>
      <div class="cart"></div><div class="actions"></div>`);
    const input=$('input',sheet),result=$('.results',sheet);
    input.value=query;
    const category=addingSpice?spices:food;
    const options=[...new Set([...category,...group(addingSpice).map(i=>i.name)])];
    options.sort((a,b)=>Number(!!match(a))-Number(!!match(b)));
    input.oninput=()=>{
      const q=input.value.trim(),exact=match(q);
      if(q.includes(',')){
        const batch=[...new Map(q.split(',').map(n=>[key(n),n.trim()])).values()]
          .filter(n=>key(n)&&!match(n)&&!draft.some(i=>key(i.name)===key(n)));
        result.innerHTML=batch.length?`<button class="direct" data-fr="paste">${icon('plus')}${esc(batch.join(' · '))} 담기</button>`:
          '<p class="hint">이미 담은 항목이에요.</p>';
        const paste=$('[data-fr=paste]',result);
        if(paste)paste.onclick=()=>{draft.push(...batch.map(newEntry));input.value='';input.oninput()};
        return updateCart();
      }
      let list=options.filter(name=>compact(name).includes(compact(q))||!!key(q)&&key(name).includes(key(q)));
      if(q&&exact&&!list.includes(exact.name))list.unshift(exact.name);
      if(key(q)&&!exact&&!list.some(name=>key(name)===key(q)))list.push(q);
      const custom=key(q)&&!exact&&!options.some(name=>key(name)===key(q));
      const draw=name=>{
        const entry=newEntry(name),has=entry.id!=null;
        return `<button data-choose="${esc(name)}" class="choice" aria-label="${esc(name)}${has?' 재고 수정':''}">
          ${photo(entry)}${entry.spice?'':`<span>${short(name,6)}</span>`}${has?'<small>수정</small>':''}${check}</button>`;
      };
      const existing=list.filter(name=>match(name));
      const fresh=list.filter(name=>!match(name)&&(!custom||q!==name));
      result.innerHTML=(fresh.length?`<p class="hint">쉼표로 나눠 적어도 돼요.${addingSpice&&!q?action('bulk','전체 선택','bulk'):''}</p>
        <div class="catalog">${fresh.map(draw).join('')}</div>`:'')+
        (custom?`<button class="direct" data-choose="${esc(q)}">${icon('plus')}<span>‘${esc(q)}’ 직접 추가</span>${check}</button>`:'')+
        (existing.length?`<p class="hint">이미 있어요. 누르면 재고를 수정해요.</p><div class="catalog">${existing.map(draw).join('')}</div>`:'');
      result.scrollTop=0;
      updateCart();
    };
    input.oninput();
  }
  function updateCart(){
    if(anchor!=='door')return;
    $('.sources',sheet).hidden=!!draft.length;
    for(const b of all('[data-choose]',sheet))b.setAttribute('aria-pressed',draft.some(i=>key(i.name)===key(b.dataset.choose)));
    $('.cart',sheet).innerHTML=draft.map((i,j)=>`<button data-remove="${j}">${esc(i.name)}${icon('close')}</button>`).join('');
    $('.cart',sheet).scrollLeft=$('.cart',sheet).scrollWidth;
    $('.actions',sheet).innerHTML=`<button class="primary" data-fr="details" ${draft.length?'':'disabled'}>${draft.length?draft.length+'개 확인하기':'담을 항목을 골라 주세요'}</button>`;
  }
  function choose(name){
    if(anchor==='today'){
      draft=[newEntry(name)];
      if(draft[0].id!=null)return details();
      const selected=$('[data-choose][aria-pressed=true]',sheet);
      if(selected)selected.setAttribute('aria-pressed',false);
      all('[data-choose]',sheet).find(b=>b.dataset.choose===name)?.setAttribute('aria-pressed',true);
      $('.fast-footer',sheet).innerHTML=quickFooter();
      return;
    }
    const idx=draft.findIndex(i=>key(i.name)===key(name));
    const existing=match(name);
    if(existing&&idx<0){
      draft.push({...existing});
      details();
      return;
    }
    if(idx<0)draft.push(newEntry(name));
    else draft.splice(idx,1);
    updateCart();
  }
  function startAdd(){
    base=get().pantry;
    addingSpice=state[anchor].spice;
    editMode=false;
    draft=[];
    catalog(sheet.open?$('.query input',sheet)?.value||'':'');
  }
  function edit(i){
    if(!i)return browse();
    base=get().pantry;
    addingSpice=i.spice;
    draft=[{...i}];
    editMode=true;
    details();
  }
  function details(){
    const only=draft.length===1,onlyEdit=only&&draft[0].id!=null;
    const fields=draft.map((i,n)=>{
      const controls=i.spice?levels.map((v,j)=>[j,v]):locationNames.map((v,j)=>[j,v]);
      const field=i.spice?'level':'slot';
      return `<fieldset data-idx="${n}">
        <div class="bar">${photo(i)}<div><b>${esc(i.name)}</b><small>${i.id!=null?'기존 재고 수정':i.spice?'남은 양':'보관 장소'}</small></div>
        ${only?'':`<button data-drop="${n}" class="tool" aria-label="목록에서 빼기">${icon('close')}</button>`}</div>
        <div class="options" role="group" aria-label="${i.spice?'남은 양':'보관 장소'}">${controls.map(([val,label])=>
          `<button data-field="${field}" data-value="${val}" aria-pressed="${i[field]===val}">${label}</button>`).join('')}</div>
        ${i.spice?'':`<div class="fields"><label>수량 <small>선택</small><input data-field="qty" value="${esc(i.qty)}" placeholder="예) 한 팩" maxlength="60"></label>
          <label>소비기한 <small>선택</small><input type="date" data-field="date" value="${esc(i.date)}"></label></div>`}
        </fieldset>`;
    }).join('');
    const title=onlyEdit?'재고 수정':only?(draft[0].spice?'양념 추가':'재료 추가'):`${draft.length}개 확인하기`;
    modal(title,`<div class="scroller editor">${fields}${onlyEdit?stockActions(draft[0]):''}</div>
      <div class="actions">${editMode?'':action('back',anchor==='door'?'더 담기':'다시 선택','soft')}${action('save',onlyEdit?'변경 저장':only?'저장하기':`${draft.length}개 저장하기`)}</div>`);
  }
  function stockActions(i){
    const shop=S.has(get().shopping,i.name)?'<a href="#shopping?from='+ (i.spice?'spice':'cabinet')+(anchor==='today'?'&amp;view=today':'')+'">장보기 목록에 있음</a>':action('buy','장보기에 추가','');
    const pin=i.spice&&i.level!==3?action('pin','맨 앞으로',''):'';
    return `<div class="extra">${shop}${pin}${action('delete','삭제','delete')}</div>`;
  }
  function unchanged(){
    const p=get().pantry;
    if(base===p)return true;
    const item=(p,k)=>[p.ingredients.find(i=>key(i.name)===k),P.spiceLevel(p,k)];
    if(draft.some(i=>JSON.stringify(item(base,key(i.name)))!==JSON.stringify(item(p,key(i.name))))){
      error('다른 화면에서 재고가 바뀌었어요. 닫고 다시 확인해 주세요.');
      return false;
    }
    return true;
  }
  function save(pin=false){
    if(!draft.length||!unchanged())return;
    let p=P.normalize(get().pantry);
    const before=get().pantry,added=[];
    for(const i of draft){
      const k=key(i.name);
      if(!k)return error('재료 이름을 확인해 주세요.');
      if(i.spice){
        p=P.setSpice(p,i.name,levelKeys[i.level]);
        if(!p)return error('양념은 최대 40개까지 담을 수 있어요.');
        if(pin&&i.level!==3)p.staples=[i.name,...p.staples.filter(x=>key(x)!==k)];
      }else{
        const at=p.ingredients.findIndex(x=>key(x.name)===k);
        const item={...p.ingredients[at],name:i.name,quantity:i.qty,useBy:i.date,place:i.slot<2?'fridge':places[i.slot]};
        if(i.slot<2)item.shelf=places[i.slot];
        if(at<0)added.push({...item,addedAt:P.today()});
        else p.ingredients[at]=item;
      }
    }
    if(p.ingredients.length+added.length>100)return error('식재료는 최대 100개까지 담을 수 있어요.');
    p.ingredients.unshift(...added);
    if(!savePantry(p))return error('저장 공간과 브라우저 설정을 확인해 주세요.');
    if(draft.every(i=>!i.id))undo={before,after:get().pantry,name:draft.length>1?draft.length+'개':draft[0].name,action:'추가'};
    refresh(get().pantry);
    showItem(match(draft[0].name));
    if(!undo)toast(draft.length>1?`${draft.length}개를 저장했어요.`:`${draft[0].name} 재고를 저장했어요.`);
  }
  function remove(){
    if(!unchanged())return;
    const before=get().pantry,{name,spice}=draft[0];
    const next=spice?P.setSpice(before,name,null):{ingredients:before.ingredients.filter(x=>key(x.name)!==key(name))};
    if(!next||!savePantry(next))return error('저장하지 못했어요.');
    undo={before,after:get().pantry,name,action:'삭제'};
    sheet.close();
    render();
  }
  function buy(){
    const name=draft[0].name;
    const result=S.add(get().shopping,[name]);
    if(!result.added||!commit({shopping:result.list}))return error('장보기 목록을 확인해 주세요.');
    $('.extra',sheet).outerHTML=stockActions(draft[0]);
    render();
  }

  function findDishes(showAll=false,limit=12){
    const chosen=showAll?[]:picked(anchor);
    const pantry=get().pantry;
    const stocked={...pantry,ingredients:pantry.ingredients.filter(i=>!(P.freshness(i)?.left<0))};
    const target=(showAll?items:group(state[anchor].spice)).filter(available).map(i=>key(i.name));
    const hits=[];
    for(const r of recipes()){
      const keys=new Set((r.ingredients||[]).map(i=>key(i.name)));
      if(chosen.length?!chosen.every(i=>keys.has(key(i.name))):!target.some(k=>keys.has(k)))continue;
      const {missing,have}=P.match(r,stocked);
      hits.push({r,missing,have});
    }
    hits.sort((a,b)=>a.missing.length-b.missing.length||b.have.length-a.have.length);
    const chips=chosen.map(i=>{
      const fixed=anchor==='today'&&!i.spice;
      return `<button data-unpick="${i.id}" ${fixed?'disabled':''}>${photo(i)}${esc(i.name)}${fixed?'':icon('close')}</button>`;
    }).join('');
    const source=state[anchor].spice?'spice':'cabinet';
    const rows=hits.slice(0,limit).map(({r,missing})=>{
      const src=recipePhoto(r);
      const line=missing.length?`더 필요한 재료 ${missing.length}개`:'집에 있는 재료로 가능';
      return `<a class="dish" href="#recipe?id=${encodeURIComponent(r.id)}&amp;from=${source}${anchor==='today'?'&amp;view=today':''}">
        <span class="dish-icon">${icon('pot')}${src?`<img src="${esc(src)}" alt="" loading="lazy">`:''}</span>
        <span><b>${esc(r.dish||r.title)}</b><small>${esc(recipeTime(r))} · ${line}</small></span>${icon('down')}</a>`;
    }).join('');
    const empty=chosen.length?'고른 항목을 모두 쓰는 요리가 없어요.':'보관 중인 재료로 찾은 요리가 없어요.';
    const scroll=$('.recipes',sheet)?.scrollTop||0;
    modal('요리 찾기',`${chips?`<div class="chips">${chips}</div>`:''}
      <div class="results scroller recipes">${rows||`<p class="empty">${empty}</p>${chosen.length?action('all','전체 재고로 찾기'):action('add','추가하기')}`}
      ${hits.length>limit?action('more','더 보기','more'):''}</div>`);
    if(limit>12)$('.recipes',sheet).scrollTop=scroll;
    const more=$('.more',sheet);
    if(more)more.onclick=()=>findDishes(showAll,limit+12);
  }
  function cabinet(open){
    opened=open;
    const card=$('.door .screen');
    card.classList.toggle('opened',open);
    $('.inside',card).inert=!open;
    $('.doors',card).inert=open;
    $(open?'[data-fr="menu"]':'.doors',card).focus({preventScroll:true});
  }
  // Release the catalog images and old inventory snapshot after dismissing a sheet.
  sheet.addEventListener('close',()=>{
    if(sheet.open)return;
    sheet.replaceChildren();
    draft=[];
    base=null;
  });
  sheet.addEventListener('error',event=>{
    if(event.target.matches('.dish img'))event.target.remove();
  },true);
  sheet.addEventListener('input',({target})=>{
    if(target.dataset.field)draft[target.closest('fieldset').dataset.idx][target.dataset.field]=target.value;
  });
  document.addEventListener('click',e=>{
    const t=e.target.closest('button');
    if(e.target===sheet){
      const r=sheet.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close();
    }
    if(!t||!t.closest('.fr-stock,#fridge-sheet'))return;
    anchor=t.closest('[data-panel]')?.dataset.panel||anchor;
    const d=t.dataset,s=state[anchor];
    if(undo&&d.fr!=='undo'){undo=null;$('.undo-stock')?.remove()}
    if('kind' in d){if(s.spice!==!!+d.kind)location.hash=url(anchor,!!+d.kind);return}
    if('select' in d){
      const id=+d.select;
      if(!byId(id)||!available(byId(id)))return edit(byId(id));
      if(s.picked.has(id))s.picked.delete(id);else s.picked.add(id);
      render();
      $(`[data-panel="${anchor}"] [data-select="${id}"]`).focus({preventScroll:true});
      return;
    }
    if('unpick' in d){s.picked.delete(+d.unpick);render();findDishes();return}
    if('page' in d){s.page=+d.page;sheet.close();render();return}
    if('focus' in d){focusId=+d.focus;render();return}
    if('filter' in d){s.filter=filters()[+d.filter];s.page=0;sheet.close();render();return}
    if('look' in d)return showItem(byId(d.look));
    if('edit' in d)return edit(byId(d.edit));
    if('addkind' in d){if(addingSpice!==!!+d.addkind){addingSpice=!!+d.addkind;catalog()}return}
    if('choose' in d)return choose(d.choose);
    if('remove' in d){draft.splice(+d.remove,1);updateCart();return}
    if('drop' in d){draft.splice(+d.drop,1);details();return}
    if('field' in d){
      draft[t.closest('fieldset').dataset.idx][d.field]=+d.value;
      for(const b of all('button',t.parentElement))b.setAttribute('aria-pressed',b===t);
      return;
    }
    switch(d.fr){
      case 'bulk':
        for(const name of spices)if(!match(name)&&!draft.some(i=>key(i.name)===key(name)))draft.push(newEntry(name));
        updateCart();break;
      case 'scan':$('#pantry-photo').click();break;
      case 'orders':$('#order-dialog').showModal();break;
      case 'buy':buy();break;
      case 'pin':save(true);break;
      case 'undo':if(undo?.after===get().pantry&&savePantry(undo.before)){undo=null;render()}break;
      case 'open':cabinet(true);break;
      case 'menu':showMenu();break;
      case 'today':sheet.close();location.hash=url('today',false);break;
      case 'shut':sheet.close();cabinet(false);break;
      case 'search':browse();break;
      case 'add':startAdd();break;
      case 'include':s.include=s.include===false;render();break;
      case 'close':sheet.close();break;
      case 'clear-filter':s.filter='전체';s.page=0;render();break;
      case 'pages':{
        const list=current(anchor);
        const labels=Array.from({length:Math.ceil(list.length/pageSize)},(_,n)=>`${n+1}쪽　`+list.slice(n*pageSize,(n+1)*pageSize).map(i=>i.name).join(' · '));
        optionList('쪽 선택',labels,s.page,'page');break;
      }
      case 'details':details();break;
      case 'back':if(anchor==='today')draft=[];catalog();break;
      case 'save':save();break;
      case 'delete':modal('재고를 삭제할까요?',`<p class="confirm">${esc(draft[0].name)} 항목을 냉장고에서 빼요.</p>
          <div class="actions">${action('details','취소','soft')}${action('confirm','삭제하기')}</div>`);break;
      case 'confirm':remove();break;
      case 'cook':if(anchor==='today'&&!s.spice&&focusItem()&&!available(focusItem()))edit(focusItem());else findDishes();break;
      case 'all':findDishes(true);break;
    }
  });
  window.addEventListener('hashchange',()=>{
    if(sheet.open)sheet.close();
    undo=null;
    opened=true;
  });
  return {page,mount};
};
