'use strict';
/* The cabinet reads the family's real pantry. Only an explicit save changes stock. */
window.createMoonSpice = function ({get,commit,render,toast,esc,icon,recipes,recipePhoto,recipeTime}) {
  const P=window.TablePantry, S=window.TableShopping;
  const staples=['소금','설탕','간장','참기름','고추장','된장','후추','식초','맛술'];
  const catalogue=[...new Set([...staples,...window.TableSeasoning.ITEMS.map(i=>i.name)])];
  const names=items=>new Set(items.map(P.key));
  const levels={full:'넉넉함',low:'조금 남음',out:'다 씀'};
  const bagHref='#shopping?from=spice';
  const doorIcon='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="1"/><path d="M12 5v14M8.5 11v2m7-2v2"/></svg>';
  const closeIcon='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg>';
  const button=(action,text,css='',value='',attrs='')=>
    `<button type="button" class="${css}" data-moon="${action}" data-value="${esc(value)}" ${attrs}>${text}</button>`;
  const label=text=>`aria-label="${esc(text)}"`;
  const dialog=document.createElement('dialog');
  dialog.className='moon-sheet';
  dialog.setAttribute('aria-labelledby','moon-title');
  document.body.append(dialog);
  let sheet='',current='',picked=[],custom=[],undo=null,limit=6,returnTo;

  function jar(name){
    const letters=Array.from(name.replace(/\s/g,''));
    const count=letters.length,chunks=name.trim().split(/\s+/);
    const single=count<=3||count===4&&chunks.length===1;
    const split=Math.ceil(Math.min(8,count)/2);
    const text=single?esc(name):chunks.length===2&&chunks.every(s=>s.length<=3)?chunks.map(esc).join('<br>'):
      esc(letters.slice(0,split).join(''))+'<br>'+esc(letters.slice(split,count>8?7:8).join(''))+(count>8?'…':'');
    return `<span class="porcelain n${Math.min(7,count)} ${single?'single-line':''}" aria-hidden="true">
      <img src="assets/moon-jar.png" alt="" draggable="false"><span class="jar-name">${text}</span></span>`;
  }
  function tabs(p,spicy,adding=false){
    return `<nav class="cabinet-tabs moon-tabs" aria-label="찬장 선택">
      <a href="#cabinet" ${spicy?'':'aria-current="page"'}>식재료 <span>${p.ingredients.length}</span></a>
      <a href="#cabinet?tab=spices" ${spicy?'aria-current="page"':''}>양념 <span>${p.staples.length}</span></a>
      ${spicy?button('add',icon('plus')+'추가','moon-add','',label('양념 추가')+' aria-haspopup="dialog"'):
        `<button type="button" class="moon-add" data-action="${adding?'pantry-add-close':'cabinet-add'}" aria-expanded="${adding}" aria-label="식재료 추가${adding?' 닫기':''}">${adding?icon('close')+'닫기':icon('plus')+'추가'}</button>`}
    </nav>`;
  }
  // Suggestions only occupy vacant spaces in the view. Never seed the family's pantry.
  function starters(p,limit){
    if(limit<=0)return [];
    const taken=names(P.names(p));
    for(const {name} of p.spiceStock||[])taken.add(P.key(name));
    return catalogue.filter(name=>!taken.has(P.key(name))).slice(0,limit);
  }
  // Keep neighbouring touch targets still while adding jars. Re-entering the tab
  // or receiving new family stock restores the saved shelf order.
  let quickLayout=null;
  function shelfNames(p,size){
    if(quickLayout?.pantry===p && quickLayout.size===size)return quickLayout.names;
    return [...p.staples,...starters(p,size-p.staples.length)];
  }
  function suggestion(name){
    return button('suggest',jar(name)+icon('plus'),'shelf-jar quick-jar',name,label(name+' 담기'));
  }
  function shelf(items,p,inside=false){
    const rail=inside&&items.length>3;
    const row=items.map(name=>{
      const level=P.spiceLevel(p,name);
      if(!level)return suggestion(name);
      const low=level==='low';
      return button('jar',jar(name),'shelf-jar'+(low?' low':''),name,label(name+(low?', 조금 남음':''))+' aria-haspopup="dialog"');
    }).join('');
    const extra=items.length<3?button('add',jar('새 양념')+icon('plus'),'shelf-jar quick-jar','',label('직접 양념 추가')+' aria-haspopup="dialog"'):'';
    return `<div class="pot-row${rail?' inner-rail':''}" style="--slots:${Math.min(3,items.length+1)}" ${rail?'role="group" aria-label="안쪽 양념" tabindex="0"':''}>${row+extra}</div>`;
  }
  function undoRow(p){
    if(undo?.after!==p)undo=null;
    return undo?`<div class="moon-undo" role="status">${esc(undo.message)}${button('undo','되돌리기','moon-text')}</div>`:'';
  }
  function buyButton(name,compact=false){
    const exists=S.has(get().shopping,name),css=compact?'moon-text':'moon-cta';
    if(exists)return `<a class="${css} in-bag" href="${bagHref}">${icon('check')}${compact?'장보기':'장보기 목록에 있음'}</a>`;
    return button('buy',icon('plus')+(compact?'장보기':'장보기에 추가'),css,name,compact?label(name+' 장보기에 추가'):'');
  }
  function page(p){
    const count=p.staples.length;
    const visible=shelfNames(p,9);
    const front=visible.slice(0,6),inside=visible.slice(6);
    const stored=inside.filter(name=>P.spiceLevel(p,name)).length;
    const insideCount=stored?`<span>안쪽 ${stored}개</span>`:'';
    const low=(p.spiceStock||[]).map(({name,level})=>
      `<div class="shortage">${button('jar',`<i></i><strong>${esc(name)}</strong><span>${levels[level]}</span>`,'low-jar',name)}${buyButton(name,true)}</div>`).join('');
    const action=count?button('recipes','이 양념으로 요리 찾기','moon-cta below')
      :front.length?button('basics',`기본 양념 ${front.length}개 담기`,'moon-cta below')
      :button('add','양념 추가','moon-cta below');
    return `<section class="cabinet moon-cupboard" data-day="${P.today()}">
      <h2 class="sr-only">양념 찬장</h2>${tabs(p,true)}
      <div class="cabinet-top">
        ${button('door',doorIcon+'<b>문 열기</b>'+insideCount,'door-link','','aria-expanded="false" aria-controls="moon-inside"')}
      </div>
      <section class="furniture" aria-label="자개 찬장">
        <div class="inside">
          <div class="hidden-shelf" id="moon-inside" inert>${shelf(inside,p,true)}</div>
          ${button('door','<i class="leaf left-door"></i><i class="leaf right-door"></i>','peony-doors','',label('모란 자개문 열기')+' aria-controls="moon-inside" aria-expanded="false"')}
        </div>
        <div class="open-shelves">${shelf(front.slice(0,3),p)}
          ${front.length>3?shelf(front.slice(3),p):''}</div>
        ${count>1?button('arrange','진열 순서'+icon('chevron'),'moon-drawer','','aria-haspopup="dialog"'):
          button('add',icon('plus')+'양념 추가','moon-drawer','drawer','aria-haspopup="dialog"')}
      </section>
      ${undoRow(p)}
      ${low?`<section class="restock" aria-label="채울 양념">${low}</section>`:''}
      ${action}
    </section>`;
  }
  function setDoors(open,byHand=false){
    const root=document.querySelector('.moon-cupboard');
    if(!root)return;
    const toggle=root.querySelector('.door-link'),door=root.querySelector('.peony-doors');
    root.querySelector('.inside').classList.toggle('is-open',open);
    root.querySelector('.hidden-shelf').inert=!open;
    for(const control of [toggle,door])control.setAttribute('aria-expanded',String(open));
    toggle.querySelector('b').textContent=open?'문 닫기':'문 열기';
    if(byHand||document.activeElement===door)toggle.focus({preventScroll:true});
    door.inert=open;
  }
  // The food shelves are populated on first opening, after mount(). Keep each
  // four-item row as a native scroll-snap page and the editor outside the rail.
  function mountFood(cabinet,previous){
    const contents=cabinet.querySelector('.cabinet-contents');
    const filter=cabinet.querySelector('.expiry-filters [aria-pressed=true]')?.dataset.value;
    const saved=previous?.filter===filter?previous:null;
    const observer=new MutationObserver(()=>{
      observer.disconnect();
      if(!contents.isConnected)return;
      for(const photo of contents.querySelectorAll('[data-name].market-item-photo')){
        photo.dataset.initial=Array.from(photo.dataset.name)[0]||'';
      }
      for(const rows of contents.querySelectorAll('[id^="shelf-rows-"]')){
        if(rows.hidden)continue;
        const pages=[...rows.querySelectorAll('.fridge-chips')];
        if(pages.length<2)continue;
        const title=rows.previousElementSibling.querySelector('button');
        const section=title.textContent.trim().split(' ')[0];
        const rail=document.createElement('div');
        rail.className='food-pages';
        rail.id=rows.id+'-pages';
        const stepper=(direction,text)=>
          `<button type="button" class="food-step" data-value="${direction}" aria-label="${esc(section)} ${text}" aria-controls="${rail.id}">${icon('chevron')}</button>`;
        const strip=document.createElement('div');
        strip.className='food-strip';
        strip.innerHTML=stepper(-1,'이전 재료')+stepper(1,'다음 재료');
        const [back,next]=strip.children;
        const status=document.createElement('span');
        status.className='food-page-number';
        status.setAttribute('aria-live','polite');
        title.lastElementChild.before(status);
        rows.prepend(strip);
        back.after(rail);
        rail.append(...pages);
        const index=pages.findIndex(row=>row.querySelector('[aria-expanded=true]'));
        const last=pages.length-1;
        let active=-1;
        const update=()=>{
          const n=Math.min(last,Math.max(0,Math.round(rail.scrollLeft/rail.clientWidth)||0));
          if(n===active)return;
          active=n;
          rail.dataset.page=n;
          status.textContent=(n+1)+' / '+pages.length;
          back.disabled=n===0;
          next.disabled=n===last;
          // A drawer belongs to the visible page, including after a touch swipe.
          if(index>=0&&n!==index&&rail.isConnected&&rail.clientWidth)pages[index].querySelector('[aria-expanded=true]')?.click();
        };
        for(const control of [back,next])control.onclick=()=>{
          rail.scrollBy({left:Number(control.dataset.value)*rail.clientWidth,
            behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
        };
        rail.addEventListener('scroll',update,{passive:true});
        rail.scrollLeft=(index>=0?index:Math.min(saved?.pages?.[rail.id]||0,last))*rail.clientWidth;
        update();
      }
      if(saved&&!contents.querySelector('.undo-row'))contents.scrollTop=saved.top;
      const panel=contents.querySelector('.fridge-panel');
      if(panel){
        const bounds=contents.getBoundingClientRect(),box=panel.getBoundingClientRect();
        if(box.bottom>bounds.bottom)contents.scrollTop+=box.bottom-bounds.bottom+6;
        else if(box.top<bounds.top)contents.scrollTop+=box.top-bounds.top-6;
      }
    });
    observer.observe(contents,{childList:true});
  }
  function snapshot(){
    const food=document.querySelector('.food.is-open .cabinet-contents');
    if(food)return {
      top:food.scrollTop,filter:document.querySelector('.food .expiry-filters [aria-pressed=true]')?.dataset.value,
      pages:Object.fromEntries(Array.from(food.querySelectorAll('.food-pages'),el=>[el.id,Number(el.dataset.page)]))
    };
    const open=document.querySelector('.moon-cupboard .inside.is-open');
    return open?{left:open.querySelector('.inner-rail')?.scrollLeft||0}:null;
  }
  function mount(previous){
    const food=document.querySelector('.food-cabinet');
    if(food)return mountFood(food,previous);
    const door=document.querySelector('.moon-cupboard .inside');
    if(!door)return;
    if(previous){
      setDoors(true);
      const rail=door.querySelector('.inner-rail');
      if(rail)rail.scrollLeft=previous.left;
    }
    door.addEventListener('pointermove',e=>{
      if((e.pointerType==='mouse'||e.pointerType==='pen')&&!dialog.open&&!door.dataset.dismissed)setDoors(true);
    });
    door.addEventListener('pointerleave',()=>{delete door.dataset.dismissed;});
    let start;
    door.addEventListener('touchstart',e=>{start=e.touches[0];},{passive:true});
    door.addEventListener('touchmove',e=>{
      const point=e.touches[0];
      if(start&&e.touches.length===1&&Math.hypot(point.clientX-start.clientX,point.clientY-start.clientY)>8)setDoors(true);
    },{passive:true});
    door.addEventListener('wheel',e=>{if(!e.ctrlKey&&Math.abs(e.deltaY)>1)setDoors(true);},{passive:true});
  }

  function recipeRows(query=''){
    const source=document.querySelector('.moon-cupboard')?'spice':'cabinet';
    const p=get().pantry,available=names(p.staples),known=names([...catalogue,...p.staples,...(p.spiceStock||[]).map(i=>i.name)]);
    const rows=[],seen=new Set(),shownPhotos=new Set(),clean=text=>String(text||'').replace(/\s/g,'').toLowerCase();
    for(const r of recipes()){
      const title=r.dish||r.title;
      if(!title||seen.has(title))continue;
      const ingredients=[...new Set((r.ingredients||[]).map(i=>P.key(i.name)).filter(Boolean))];
      const match=ingredients.filter(k=>available.has(k));
      if(sheet==='jar'&&!ingredients.includes(P.key(current)))continue;
      if(sheet==='recipes'&&!match.length)continue;
      if(sheet==='search'&&query&&![title,...ingredients].some(x=>clean(x).includes(clean(query))))continue;
      const missing=ingredients.filter(k=>known.has(k)&&!available.has(k));
      const photo=recipePhoto(r);
      const priority=!photo||shownPhotos.has(photo)?0:photo.startsWith('assets/')?2:1;
      if(photo)shownPhotos.add(photo);
      rows.push({r,title,match,complete:!missing.length,photo:priority?photo:null,priority});
      seen.add(title);
    }
    rows.sort((a,b)=>{
      if(sheet!=='recipes')return b.priority-a.priority;
      return Number(b.complete)-Number(a.complete)||Number(b.priority===2)-Number(a.priority===2)
        ||b.match.length-a.match.length||b.priority-a.priority;
    });
    const list=rows.slice(0,limit).map(({r,title,match,photo})=>{
      const line=sheet==='recipes'?p.staples.filter(n=>match.includes(P.key(n))).join(' · '):recipeTime(r);
      return `<a class="moon-recipe" href="#recipe?id=${encodeURIComponent(r.id)}&amp;from=${source}">${photo?`<span class="recipe-thumb"><img alt="" loading="lazy" src="${esc(photo)}"></span>`:''}
        <span><strong>${esc(title)}</strong><small>${esc(line)}</small></span></a>`;
    }).join('');
    const more=rows.length>limit?button('more','더 보기','moon-text more'):'';
    return list?list+more:sheet==='jar'?'':'<p class="moon-hint">맞는 요리가 없어요.</p>';
  }
  function selection(p){
    const blocked=names(P.names(p));
    const options=[...custom,...catalogue,...(p.spiceStock||[]).filter(i=>i.level==='out').map(i=>i.name)];
    const available=options.filter(n=>{
      const k=P.key(n);
      if(blocked.has(k))return false;
      blocked.add(k);return true;
    });
    const chosen=names(picked);
    const choices=available.map(n=>button('pick',jar(n)+'<i>'+icon('check')+'</i>','pick',n,
      label(n)+' aria-pressed="'+chosen.has(P.key(n))+'"')).join('');
    const bulk=catalogue.filter(n=>available.some(x=>P.key(x)===P.key(n)));
    return `<form class="moon-form" id="moon-add">
      <input id="moon-name" aria-label="양념 이름" placeholder="양념 이름" maxlength="60" required autocomplete="off">
      <button class="moon-cta">선택</button></form>
      <div class="moon-error" role="alert"></div>
      <div class="moon-grid">${choices}</div>
      ${bulk.length&&bulk.length+p.staples.length<=40?button('bulk','한 번에 다 담기','moon-text bulk'):''}
      <footer>${button('save',picked.length?picked.length+'개 담기':'담기','moon-cta','',picked.length?'':'disabled')}</footer>`;
  }
  function sheetBody(){
    const p=get().pantry;
    if(sheet==='add')return ['양념 추가',selection(p)];
    if(sheet==='arrange'){
      const positions=p.staples.map((n,i)=>(i===6?'</div><h3>안쪽</h3><div class="moon-grid">':'')+
        button('pin',jar(n),'pick',n,label(n+' 맨 앞으로'))).join('');
      return ['진열 순서',`<p class="moon-hint">누른 양념이 맨 앞으로 옮겨집니다.</p>
        <h3>앞쪽</h3><div class="moon-grid">${positions}</div>
        <footer>${button('close','완료','moon-cta')}</footer>`];
    }
    if(sheet==='jar'){
      const level=P.spiceLevel(p,current);
      if(!level)return [current,'<p class="moon-hint">찬장에서 빠진 양념입니다.</p>'];
      const controls=Object.entries(levels).map(([id,text])=>button('level',text,'',id,'aria-pressed="'+(id===level)+'"')).join('');
      const related=recipeRows();
      return [current,`<div class="large-jar">${jar(current)}</div>
        <div class="moon-levels" role="group" aria-label="남은 양">${controls}</div>
        ${buyButton(current)}
        ${related?'<h3>이 양념을 쓰는 요리</h3><div class="moon-results">'+related+'</div>':''}
        ${button('remove','찬장에서 빼기','moon-remove',current)}`];
    }
    if(sheet==='search')return ['요리 검색',`<input class="moon-search" type="search" aria-label="요리 검색" placeholder="요리나 재료 이름" maxlength="80" autocomplete="off"><div class="moon-results">${recipeRows()}</div>`];
    return ['양념으로 찾은 요리',`<div class="moon-results">${recipeRows()}</div>`];
  }
  function draw(focus,keep=false){
    const [title,content]=sheetBody();
    const scroll=keep?dialog.querySelector('.moon-body')?.scrollTop||0:0;
    dialog.innerHTML=`<header><h2 id="moon-title">${esc(title)}</h2>${button('close',closeIcon,'moon-tool','',label('닫기'))}</header>
      <div class="moon-body">${content}</div><div class="moon-alert" role="status"></div>`;
    if(!dialog.open)dialog.showModal();
    dialog.querySelector('.moon-body').scrollTop=scroll;
    if(focus)dialog.querySelector(focus)?.focus({preventScroll:true});
  }
  function close(restore=true){
    if(!dialog.open)return;
    dialog.close();
    dialog.replaceChildren();
    sheet='';
    if(restore&&returnTo){
      const target=document.querySelector(returnTo);
      (target&&!target.closest('[inert]')?target:document.querySelector('.moon-add'))?.focus({preventScroll:true});
    }
    returnTo=null;
  }
  function message(text){
    if(dialog.open)(dialog.querySelector('.moon-error')||dialog.querySelector('.moon-alert')).textContent=text;
    else toast(text);
  }
  function repaint(){render({focus:false,scroll:false});}
  function save(pantry){
    if(!pantry){message('찬장에 최대 40개까지 담을 수 있어요.');return false;}
    if(!commit({pantry:{...pantry,updatedAt:new Date().toISOString()}})){
      message('저장할 수 없어요. 저장 공간을 확인해 주세요.');return false;
    }
    return true;
  }
  function add(batch,keepSlots=0){
    if(!batch.length)return;
    const before=get().pantry,blocked=names(P.names(before));
    if(batch.some(n=>blocked.has(P.key(n))))return message('이미 냉장고에 있는 항목이 있어요.');
    if(before.staples.length+batch.length>40)return message('찬장에 최대 40개까지 담을 수 있어요.');
    let next=before;
    for(const name of batch)next=P.setSpice(next,name,'full');
    if(!save(next))return;
    quickLayout=keepSlots?{pantry:get().pantry,size:keepSlots,names:shelfNames(before,keepSlots)}:null;
    undo={before,after:get().pantry,message:(batch.length===1?batch[0]:batch.length+'개')+' 담음'};
    close(false);repaint();
    const n=next.staples.length;
    if(n>6&&!keepSlots){
      setDoors(true);
      const rail=document.querySelector('.moon-cupboard .inner-rail');
      if(rail)rail.scrollLeft=rail.scrollWidth;
    }
    document.querySelector('[data-moon="undo"]')?.focus({preventScroll:true});
  }
  function toggle(name){
    const chosen=names(picked);
    if(!chosen.has(P.key(name))&&get().pantry.staples.length+picked.length>=40)return message('찬장에 최대 40개까지 담을 수 있어요.');
    picked=chosen.has(P.key(name))?picked.filter(n=>P.key(n)!==P.key(name)):[...picked,name];
    const pick=dialog.querySelector(`[data-moon="pick"][data-value="${CSS.escape(name)}"]`);
    if(pick)pick.setAttribute('aria-pressed',String(!chosen.has(P.key(name))));
    const submit=dialog.querySelector('[data-moon="save"]');
    submit.disabled=!picked.length;
    submit.textContent=picked.length?picked.length+'개 담기':'담기';
    message('');
  }

  document.addEventListener('click',event=>{
    const el=event.target.closest('[data-moon]');
    if(!el||el.disabled)return;
    const {moon:action,value}=el.dataset;
    const before=get().pantry;
    switch(action){
      case 'door': {
        const door=document.querySelector('.moon-cupboard .inside');
        const open=!door.classList.contains('is-open');
        if(!open)door.dataset.dismissed='1';
        setDoors(open,true);return;
      }
      case 'suggest':add([value],el.closest('.inlay.jars')?4:9);return;
      case 'basics':add(starters(before,6));return;
      case 'jar':case 'arrange':case 'recipes':case 'add':case 'search': {
        sheet=action;
        current=value;custom=[];picked=[];limit=sheet==='jar'?4:8;
        returnTo=`[data-moon="${action}"][data-value="${CSS.escape(value)}"]`;
        draw(action==='search'?'.moon-search':'header button');return;
      }
      case 'close':close();return;
      case 'level': {
        if(!P.spiceLevel(before,current))return draw();
        if(!save(P.setSpice(before,current,value)))return;
        undo=null;repaint();draw('[aria-pressed=true]',true);return;
      }
      case 'buy': {
        const added=S.add(get().shopping,[value]);
        if(!added.added)return message('장보기 목록을 확인해 주세요.');
        if(!commit({shopping:added.list}))return message('목록을 저장하지 못했어요.');
        close(false);repaint();toast(value+' 장보기 추가');return;
      }
      case 'more': {
        limit+=8;
        const results=dialog.querySelector('.moon-results'),count=results.querySelectorAll('a').length;
        results.innerHTML=recipeRows(dialog.querySelector('.moon-search')?.value||'');
        results.querySelectorAll('a')[count]?.focus();return;
      }
      case 'remove': {
        if(!save(P.setSpice(before,value,null)))return;
        undo={before,after:get().pantry,message:value+' 뺌'};
        close(false);repaint();document.querySelector('[data-moon="undo"]')?.focus({preventScroll:true});return;
      }
      case 'undo': {
        // Never replace a newer remote or local pantry with an old snapshot.
        if(undo&&undo.after===before&&save(undo.before)){
          if(quickLayout?.pantry===before)quickLayout.pantry=get().pantry;
          undo=null;repaint();document.querySelector('.moon-add, .spice-closed')?.focus({preventScroll:true});
        }
        return;
      }
      case 'pick':toggle(value);return;
      case 'save':if(picked.length)add(picked);return;
      case 'bulk': {
        const owned=names(P.names(before));
        add(catalogue.filter(n=>!owned.has(P.key(n))));return;
      }
      case 'pin': {
        if(!before.staples.includes(value))return draw();
        if(!save({...before,staples:[value,...before.staples.filter(n=>n!==value)]}))return;
        undo=null;repaint();draw('[data-moon="pin"]');return;
      }
    }
  });
  dialog.addEventListener('error',event=>{
    if(event.target.matches('.moon-recipe img'))event.target.parentElement.remove();
  },true);
  dialog.addEventListener('submit',event=>{
    if(event.target.id!=='moon-add')return;
    event.preventDefault();
    const name=dialog.querySelector('#moon-name').value.trim().replace(/\s+/g,' '),k=P.key(name);
    if(!k)return message('양념 이름을 적어 주세요.');
    if(names(P.names(get().pantry)).has(k))return message('이미 냉장고에 있어요.');
    if(names(picked).has(k))return message('이미 선택한 양념이에요.');
    if(get().pantry.staples.length+picked.length>=40)return message('찬장에 최대 40개까지 담을 수 있어요.');
    custom=[name,...custom.filter(n=>P.key(n)!==k)];
    picked.push(name);draw('[data-moon="pick"]');
  });
  dialog.addEventListener('input',e=>{
    if(e.target.matches('.moon-search')){
      limit=8;dialog.querySelector('.moon-results').innerHTML=recipeRows(e.target.value);
    }
  });
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const {left,top,bottom,right}=dialog.getBoundingClientRect();
    if(e.clientY<top||e.clientY>bottom||e.clientX<left||e.clientX>right)close();
  });
  window.addEventListener('hashchange',()=>{close(false);undo=null;quickLayout=null;});
  window.addEventListener('pageshow',e=>{if(e.persisted){close(false);setDoors(false);}});
  return {tabs,doorIcon,jar,shelfNames,suggestion,undoRow,snapshot,mount,page};
};
