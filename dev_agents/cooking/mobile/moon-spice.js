'use strict';
/* Recipe search in the shared header and the spice preview in #pantry. */
window.createMoonSpice = function ({get,commit,render,toast,esc,icon,recipes,recipePhoto,recipeTime}) {
  const P=window.TablePantry;
  const staples=['소금','설탕','간장','참기름','고추장','된장','후추','식초','맛술'];
  const catalogue=[...new Set([...staples,...window.TableSeasoning.ITEMS.map(i=>i.name)])];
  const names=items=>new Set(items.map(P.key));
  const closeIcon='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg>';
  const button=(action,text,css='',value='',attrs='')=>
    `<button type="button" class="${css}" data-moon="${action}" data-value="${esc(value)}" ${attrs}>${text}</button>`;
  const label=text=>`aria-label="${esc(text)}"`;
  const dialog=document.createElement('dialog');
  dialog.className='moon-sheet';
  dialog.setAttribute('aria-labelledby','moon-title');
  document.body.append(dialog);
  let undo=null,limit=8;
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
  function undoRow(p){
    if(undo?.after!==p)undo=null;
    return undo?`<div class="moon-undo" role="status">${esc(undo.message)}${button('undo','되돌리기','moon-text')}</div>`:'';
  }
  function recipeRows(query=''){
    const source=document.querySelector('.fr-jars')?'spice':'cabinet';
    const rows=[],seen=new Set(),shownPhotos=new Set(),clean=text=>String(text||'').replace(/\s/g,'').toLowerCase();
    for(const r of recipes()){
      const title=r.dish||r.title;
      if(!title||seen.has(title))continue;
      const ingredients=[...new Set((r.ingredients||[]).map(i=>P.key(i.name)).filter(Boolean))];
      if(query&&![title,...ingredients].some(x=>clean(x).includes(clean(query))))continue;
      const photo=recipePhoto(r);
      const priority=!photo||shownPhotos.has(photo)?0:photo.startsWith('assets/')?2:1;
      if(photo)shownPhotos.add(photo);
      rows.push({r,title,photo:priority?photo:null,priority});
      seen.add(title);
    }
    rows.sort((a,b)=>b.priority-a.priority);
    const list=rows.slice(0,limit).map(({r,title,photo})=>{
      const line=recipeTime(r);
      return `<a class="moon-recipe" href="#recipe?id=${encodeURIComponent(r.id)}&amp;from=${source}${document.querySelector('.fr-stock.today')?'&amp;view=today':''}">${photo?`<span class="recipe-thumb"><img alt="" loading="lazy" src="${esc(photo)}"></span>`:''}
        <span><strong>${esc(title)}</strong><small>${esc(line)}</small></span></a>`;
    }).join('');
    const more=rows.length>limit?button('more','더 보기','moon-text more'):'';
    return list?list+more:'<p class="moon-hint">맞는 요리가 없어요.</p>';
  }

  function search(){
    limit=8;
    dialog.innerHTML=`<header><h2 id="moon-title">요리 검색</h2>${button('close',closeIcon,'moon-tool','',label('닫기'))}</header>
      <div class="moon-body"><input class="moon-search" type="search" aria-label="요리 검색" placeholder="요리나 재료 이름" maxlength="80" autocomplete="off">
        <div class="moon-results">${recipeRows()}</div></div>`;
    dialog.showModal();
    dialog.querySelector('input').focus();
  }
  function close(){
    if(dialog.open)dialog.close();
    dialog.replaceChildren();
  }
  function message(text){toast(text)}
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
    close();repaint();
    document.querySelector('[data-moon="undo"]')?.focus({preventScroll:true});
  }
  document.addEventListener('click',event=>{
    const el=event.target.closest('[data-moon]');
    if(!el||el.disabled)return;
    const {moon:action,value}=el.dataset;
    const before=get().pantry;
    switch(action){
      case 'suggest':add([value],el.closest('.inlay.jars')?4:9);return;
      case 'search':search();return;
      case 'close':close();return;
      case 'more': {
        limit+=8;
        const results=dialog.querySelector('.moon-results'),count=results.querySelectorAll('a').length;
        results.innerHTML=recipeRows(dialog.querySelector('.moon-search')?.value||'');
        results.querySelectorAll('a')[count]?.focus();return;
      }
      case 'undo': {
        // Never replace a newer remote or local pantry with an old snapshot.
        if(undo&&undo.after===before&&save(undo.before)){
          if(quickLayout?.pantry===before)quickLayout.pantry=get().pantry;
          undo=null;repaint();document.querySelector('.spice-closed')?.focus({preventScroll:true});
        }
        return;
      }
    }
  });
  dialog.addEventListener('error',event=>{
    if(event.target.matches('.moon-recipe img'))event.target.parentElement.remove();
  },true);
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
  window.addEventListener('hashchange',()=>{close();undo=null;quickLayout=null;});
  window.addEventListener('pageshow',e=>{if(e.persisted)close()});
  return {jar,shelfNames,suggestion,undoRow};
};
