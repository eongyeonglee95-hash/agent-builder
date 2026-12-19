'use strict';
const $=sel=>document.querySelector(sel);
const make=(tag,text,cls)=>{
  const el=document.createElement(tag);
  if(text!==undefined)el.textContent=text;
  if(cls)el.className=cls;
  return el;
};
const states={pending:'미검수',liked:'좋아요',excluded:'제외됨'};
const areas=['전체','오늘 한끼','레시피','식재료','서버 생성','보관'];
let all=[],shown=[],area='전체',current,action,targets=[],timer,working=false;
const selected=new Set(),failed=new Set();
const compact=s=>s.replace(/\s/g,'').toLowerCase();
const versionUrl=id=>'/api/photo-admin/candidate/'+id+'.webp';
let initialId=new URLSearchParams(location.search).get('photo'),poll;
const waiting=i=>['running','ready'].includes(i.job?.state);
function url(item){
  if(item.published)return versionUrl(item.published);
  if(item.source==='외부')return item.src;
  return '/'+item.src.replace('api/thumbnails/','api/photo-admin/image/');
}
function message(text){
  $('#toast').textContent=text;$('#toast').hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,3000);
}
function lock(){
  clearTimeout(poll);
  $('#request').reset();
  for(const id of ['#before','#after'])$(id).removeAttribute('src');
  for(const id of ['#guidance','#step','#studio-name','#studio-error','#progress'])$(id).textContent='';
  all=[];shown=[];current=null;targets=[];selected.clear();failed.clear();
  for(const d of document.querySelectorAll('dialog'))d.close();
  for(const panel of document.querySelectorAll('.screen'))clearScreen(panel);
  $('#zoom-view').replaceChildren();$('#zoom-title').textContent='';
  for(const el of ['#grid','#uses','#targets','#name','#memo','#areas','#status','#size','#meta'])$(el).replaceChildren();
  $('#original').removeAttribute('src');$('#decision').reset();$('#login').reset();
  $('#search').value='';area='전체';$('#source').value='';
  $('#library').hidden=$('#out').hidden=$('.bulk').hidden=true;
  $('#login').hidden=false;
}
async function api(path,input){
  const r=await fetch('/api/photo-admin/'+path,{cache:'no-store',...(input?{
    method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)
  }:{})});
  if(r.status===401){lock();throw Error(path==='login'?'관리자 암호를 확인해 주세요.':'관리자 암호로 다시 들어와 주세요.');}
  if(r.status===429){
    const {error}=await r.json();
    throw Error(error==='thumbnail_limit'?'오늘의 이미지 생성 한도를 다 썼어요.':error==='thumbnail_busy'?'다른 사진을 만드는 중이에요. 잠시 뒤 다시 시도해 주세요.':'15분 뒤에 다시 시도해 주세요.');
  }
  if(r.status===503)throw Error('서버의 이미지 생성 설정을 확인해 주세요.');
  if(r.status===404)throw Error('사진 검수 기능이 설정되지 않았어요.');
  if(r.status===409)throw Error('다른 기기에서 먼저 검수했어요. 새로고침 후 다시 선택해 주세요.');
  if(!r.ok)throw Error('요청을 처리하지 못했어요. 다시 시도해 주세요.');
  return r.json();
}
function load(items){
  all=items.sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name,'ko'));
  selected.clear();$('#login').hidden=true;
  $('#library').hidden=$('#out').hidden=false;$('#error').textContent='';
  $('#total').textContent=all.length;
  render();
  schedule();
  const linked=initialId&&all.find(i=>i.id===initialId);
  initialId=null;
  if(linked){openPhoto(linked);if(waiting(linked))studio();}
}
function rank(a){
  return a.areas.includes('오늘 한끼')?(a.src.startsWith('assets/home/')?0:1):a.source==='서버 생성'?2:a.areas.includes('보관')?5:a.source==='외부'?4:3;
}
async function refresh(initial=false){
  if(working)return;
  working=true;$('#reload').disabled=true;
  try{const res=await api('photos');failed.clear();load(res.items);}
  catch(e){if(!initial||$('#login').hidden)$('#error').textContent=e.message;}
  finally{working=false;$('#reload').disabled=false;}
}
$('#login').onsubmit=async e=>{
  e.preventDefault();const btn=$('#login button');btn.disabled=true;
  try{await api('login',{passcode:$('#password').value});$('#login').reset();await refresh();}
  catch(e){$('#error').textContent=e.message;}
  finally{btn.disabled=false;}
};
$('#out').onclick=async()=>{
  if(working)return;
  try{await api('logout',{});lock();}
  catch(e){$('#error').textContent=e.message;}
};
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
$('#reload').onclick=()=>refresh();
function updateBulk(){
  const n=selected.size;
  $('.bulk').hidden=!n;$('#n').textContent=n+'장';
  $('#bulk-action').textContent=all.some(i=>selected.has(i.id)&&i.status==='excluded')?'복원':'품질 저하로 제외';
}
function clearSelection(){
  selected.clear();for(const el of document.querySelectorAll('.tile input:checked'))el.checked=false;
  updateBulk();
}
function count(){
  const status=$('#status').value;
  const entries=[['','전체 상태',all.length],...Object.entries(states).map(([key,label])=>[key,label,all.filter(i=>i.status===key).length]),['failed','로딩 실패',failed.size]];
  entries.push(['candidates','새 후보',all.filter(waiting).length],['applied','교체됨',all.filter(i=>i.published).length]);
  $('#status').replaceChildren(...entries.map(([key,label,n])=>new Option(label+' '+n,key)));
  $('#status').value=status;
  $('#count').textContent=shown.length+'장'+(failed.size?' · 로딩 실패 '+failed.size+'장':'');
}
function tile(item){
  const el=make('article',undefined,'tile '+item.status);
  const view=make('button',undefined,'view'),preview=make('span',undefined,'preview');
  view.setAttribute('aria-label',item.name+' 원본 보기');
  const img=new Image();img.loading='lazy';img.alt='';img.referrerPolicy='no-referrer';
  img.onload=()=>{
    if(!el.isConnected)return;
    if(img.naturalWidth!==img.naturalHeight){
      const background=img.cloneNode();background.className='ambient';preview.prepend(background);
    }
    if(failed.delete(item.id))count();
  };
  img.onerror=()=>{
    if(!el.isConnected)return;
    img.hidden=true;preview.prepend(make('small','사진을 불러오지 못했어요'));
    failed.add(item.id);count();
  };
  img.src=url(item);preview.append(img);
  if(item.status!=='pending')preview.append(make('span',states[item.status],'flag'));
  const badge={running:'생성 중',ready:'새 후보',failed:'생성 실패'}[item.job?.state]||(item.published?'교체됨':'');
  if(badge)preview.append(make('span',badge,'candidate'));
  const places=item.areas.join(' · ');
  const info=places+' · '+item.source+(item.recipes.length>1?' · '+item.recipes.length+'개':'');
  view.append(preview,make('strong',item.name),make('small',info));view.onclick=()=>openPhoto(item);
  const label=make('label'),box=make('input');box.type='checkbox';box.checked=selected.has(item.id);
  box.setAttribute('aria-label',item.name+' 선택');
  box.onchange=()=>{
    if(box.checked&&selected.size>=100){box.checked=false;message('한 번에 100장까지 선택할 수 있어요.');return;}
    if(box.checked&&all.some(i=>selected.has(i.id)&&(i.status==='excluded')!==(item.status==='excluded'))){
      box.checked=false;message('복원할 사진과 제외할 사진은 따로 선택해 주세요.');return;
    }
    if(box.checked)selected.add(item.id);else selected.delete(item.id);
    updateBulk();
  };
  label.append(box);el.append(view,label);return el;
}
function render(){
  const q=compact($('#search').value),status=$('#status').value,source=$('#source').value;
  $('#areas').replaceChildren(...areas.map(text=>{
    const tab=make('button',text);tab.setAttribute('aria-pressed',String(area===text));
    tab.onclick=()=>{area=text;filter();$('#areas [aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'});};
    return tab;
  }));
  shown=all.filter(i=>(area==='전체'||i.areas.includes(area)||area===i.source)&&(!source||i.source===source)&&
    (!status||(status==='failed'?failed.has(i.id):status==='candidates'?waiting(i):status==='applied'?i.published:i.status===status))&&
    (!q||compact([i.name,i.src,i.reason||'',i.note||'',...i.recipes.flatMap(r=>[r.id,r.title])].join(' ')).includes(q)));
  $('#grid').replaceChildren(...shown.map(tile));$('#empty').hidden=shown.length>0;
  count();updateBulk();
}
function filter(){selected.clear();render();}
$('#search').oninput=filter;$('#status').onchange=filter;$('#source').onchange=filter;
$('#reset').onclick=()=>{area='전체';$('#search').value=$('#status').value=$('#source').value='';filter();};
$('#cancel').onclick=clearSelection;
$('#bulk-action').onclick=()=>{
  const items=all.filter(i=>selected.has(i.id));
  ask(items,items[0].status==='excluded'?'pending':'excluded');
};
// The preview is a script-free viewport. It uses the app styles and its real crop algorithm,
// never the household app, its storage, authenticated family APIs or a public draft URL.
const screens = [[320,640],[390,844],[430,932]];
let phone = screens[1];
const panelData = new WeakMap();
function fitScreen(panel){
  const frame=panel.querySelector('iframe');
  if(!frame)return;
  const [width,height]=phone;
  frame.width=width;frame.height=height;
  frame.style.transform='scale('+Math.min(panel.clientWidth/width,panel.clientHeight/height,1)+')';
}
const resizer=new ResizeObserver(entries=>entries.forEach(e=>fitScreen(e.target)));
for(const select of document.querySelectorAll('.phone-size')){
  for(const size of screens)select.add(new Option(size.join(' × '),String(size[0])));
  select.value=String(phone[0]);
  select.onchange=()=>{
    phone=screens[select.selectedIndex];
    for(const other of document.querySelectorAll('.phone-size'))other.value=select.value;
    document.querySelectorAll('.screen').forEach(fitScreen);
  };
}
function clearScreen(panel){
  resizer.unobserve(panel);
  panelData.delete(panel);
  panel.replaceChildren();
  panel.disabled=true;
}
function showScreen(panel,data){
  clearScreen(panel);
  panelData.set(panel,data);
  const {name,src,framing,view,ai}=data;
  const frame=make('iframe');
  frame.setAttribute('sandbox','allow-same-origin');
  frame.tabIndex=-1;
  frame.title=name+' 휴대폰 미리보기';
  frame.style.visibility='hidden';
  frame.onload=()=>{
    if(!frame.isConnected)return;
    const doc=frame.contentDocument;
    const image=doc.querySelector('main img');
    if(!image)return;
    doc.querySelector('.dish-name').textContent=name;
    const label=doc.querySelector('.cover-source,.thumb-credit');
    if(label&&!ai)label.remove();
    if(view==='home'){
      const time=doc.querySelector('.menu-time');
      for(const value of [data.recipe?.minutes,data.recipe?.portions]){
        if(value)time.append(make('span',value));
      }
    }else{
      doc.querySelector('#header [data-action=bookmark]').remove();
      doc.querySelector('nav [aria-current]').removeAttribute('aria-current');
      doc.querySelectorAll('nav a')[view==='recipe'?2:1].setAttribute('aria-current','page');
      if(view==='recipe')doc.querySelector('.candidate-source').textContent=data.credit;
    }
    image.src=src;
    image.decode().then(()=>{
      if(!frame.isConnected)return;
      if(view==='home')window.FoodPhotos.framePhoto(image,framing);
      frame.style.visibility='visible';
      panel.disabled=false;
    },()=>{
      if(!frame.isConnected)return;
      clearScreen(panel);panel.append(make('span','화면을 불러오지 못했어요.'));
    });
  };
  const styles=['styles','market','identity','moon-spice','porcelain']
    .map(s=>'<link rel="stylesheet" href="/'+s+'.css">').join('');
  const body=$('#phone-shell').innerHTML.replace('<main id="main"></main>',
    '<main id="main">'+$('#'+view+'-view').innerHTML+'</main>');
  // Only the fixed templates above enter srcdoc. Photo names and URLs are DOM properties.
  frame.srcdoc='<!doctype html><html lang="ko"><head><meta charset="utf-8">'+styles+
    '</head><body inert data-page="'+(view==='ingredient'?'pantry':view)+'" class="'+(view==='home'?'today-home':'')+'">'+body+'</body></html>';
  panel.append(frame);
  fitScreen(panel);
  resizer.observe(panel);
}
function enlarge(panel,raw){
  const data=panelData.get(panel);
  if(!data)return;
  const holder=$('#zoom-view');
  clearScreen(holder);
  holder.classList.toggle('screen',!raw);
  $('#zoom-title').textContent=data.name+' · '+(raw?'원본':phone.join(' × '));
  if(raw){
    const img=make('img');img.alt=data.name;img.referrerPolicy='no-referrer';img.src=data.src;
    img.onclick=()=>img.classList.toggle('full');
    holder.append(img);
  }else{
    holder.style.setProperty('--w',phone[0]+'px');
    holder.style.setProperty('--h',phone[1]+'px');
    showScreen(holder,data);
  }
  $('#zoom').showModal();holder.scrollTo(0,0);
}
$('#zoom').onclose=()=>clearScreen($('#zoom-view'));
for(const pair of document.querySelectorAll('.pictures')){
  const screen=pair.querySelector('.screen');
  pair.querySelector('.stage').onclick=()=>enlarge(screen,true);
  screen.onclick=()=>enlarge(screen,false);
}
for(const id of ['#detail','#studio']){
  const dialog=$(id);
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    for(const screen of dialog.querySelectorAll('.screen'))clearScreen(screen);
  });
}
function viewFor(item){
  if(item.areas.includes('식재료'))return 'ingredient';
  if(item.areas.some(a=>a==='오늘 한끼'||a==='홈 후보'))return 'home';
  return 'recipe';
}
function compareImage(img,item,version,onReady,onFailure){
  const stage=img.parentElement,screen=stage.nextElementSibling;
  clearScreen(screen);
  stage.disabled=true;
  const src=version?versionUrl(version):url({...item,published:null});
  const large=window.FoodPhotos.largeSource(src);
  img.onload=()=>{
    if(!img.naturalWidth||!img.closest('dialog').open)return;
    const view=viewFor(item);
    const framing=version?'api/photo-published/'+version+'.webp':item.src;
    const ai=!!version||item.source==='서버 생성'||(item.src.startsWith('assets/')&&!item.src.startsWith('assets/market/'));
    showScreen(screen,{name:item.name,src:img.src,view,framing,ai,recipe:item.recipes[0],
      credit:item.source==='외부'?'식품안전나라':'우리집 한끼'});
    stage.disabled=false;
    onReady?.();
  };
  img.onerror=()=>{
    if(large&&img.src===large){img.src=src;return;}
    img.hidden=true;screen.append(make('span','미리보기 없음'));onFailure();
  };
  img.src=large||src;
}

function openPhoto(item){
  current=item;
  const index=shown.indexOf(item),img=$('#original');
  $('#position').textContent=(index+1)+' / '+shown.length+'  ·  '+states[item.status];
  $('#name').textContent=item.name;
  $('#meta').textContent=item.areas.join(' · ')+' · '+item.source;
  $('#size').textContent='';
  img.hidden=false;img.alt=item.name;img.nextElementSibling.hidden=true;
  const view=viewFor(item);
  $('#detail .compare-head label').firstChild.textContent=({home:'오늘 한끼',recipe:'레시피',ingredient:'식재료'})[view]+' ';
  compareImage(img,item,item.published,()=>{
    $('#size').textContent=img.naturalWidth+' × '+img.naturalHeight+' px'+
      (img.src===window.FoodPhotos.largeSource(item.src)?' · 큰 사진':'');
  },()=>{img.nextElementSibling.hidden=false;});
  $('#uses').replaceChildren(...item.recipes.map(r=>make('div',r.title+' · '+r.id)));
  $('#memo').textContent=[item.reason,item.note].filter(Boolean).join(' · ');
  $('#like').hidden=item.status==='excluded';
  $('#like').textContent=item.status==='liked'?'좋아요 취소':'좋아요';
  $('#exclude').textContent=item.status==='excluded'?'사진 복원':'품질 저하로 제외';
  $('#redo').textContent=({ready:'새 후보 비교',running:'생성 진행 보기',failed:'실패 사유와 다시 만들기'})[item.job?.state]||'사진 다시 만들기';
  $('#undo').hidden=!item.published||waiting(item);
  $('#prev').disabled=index===0;$('#next').disabled=index===shown.length-1;
  if(!$('#detail').open)$('#detail').showModal();
  $('#detail').scrollTop=0;
}
$('#prev').onclick=()=>openPhoto(shown[shown.indexOf(current)-1]);
$('#next').onclick=()=>openPhoto(shown[shown.indexOf(current)+1]);
$('#detail').onkeydown=e=>{
  if(e.target.tagName==='SELECT')return;
  if(e.key==='ArrowLeft')$('#prev').click();
  if(e.key==='ArrowRight')$('#next').click();
};
for(const btn of document.querySelectorAll('.close'))btn.onclick=()=>btn.closest('dialog').close();
$('#exclude').onclick=()=>ask([current],current.status==='excluded'?'pending':'excluded');
function ask(items,status){
  targets=items;action=status;
  const hide=status==='excluded';
  $('#decision').reset();$('#note').required=false;$('#decision-error').textContent='';
  $('#question').textContent='사진 '+items.length+'장'+(hide?'을 제외할까요?':'을 복원할까요?');
  $('#impact').textContent=hide?'가족 화면에서 이 사진을 쓰는 모든 곳에 바로 적용돼요. 메뉴와 원본은 남고, 나중에 복원할 수 있어요.':'이 사진을 다시 사용할 수 있게 하고 미검수로 돌려요.';
  $('#targets').replaceChildren(...items.map(i=>make('div',i.name+(i.recipes.length>1?' · 레시피 '+i.recipes.length+'개':'')+' · '+i.areas.join(' / '))));
  $('#feedback').hidden=!hide;
  $('#also').hidden=!hide||items.length!==1||waiting(items[0])||items[0].areas.includes('이전 생성');
  $('#submit').textContent=hide?'운영에서 제외':'운영에 복원';
  $('#submit').classList.toggle('danger',hide);
  $('#confirm').showModal();
}
$('#why').onchange=()=>$('#note').required=$('#why').value==='기타';
async function save(items,status){
  if(working)return;
  working=true;
  const feedback=status==='excluded'?{reason:$('#why').value,note:$('#note').value.trim()}:{};
  const buttons=[...document.querySelectorAll('dialog button')].filter(b=>!b.disabled);
  buttons.forEach(b=>b.disabled=true);
  try{
    const result=await api('review',{photos:items.map(({id,revision})=>({id,revision})),status,...feedback});
    $('#confirm').close();$('#detail').close();load(result.items);
    message(items.length+'장을 '+({excluded:'제외했어요.',liked:'좋아요로 저장했어요.',pending:'미검수로 돌렸어요.'})[status]);
  }catch(e){
    if($('#confirm').open)$('#decision-error').textContent=e.message;
    else{ $('#detail').close();$('#error').textContent=e.message;message(e.message); }
  }finally{working=false;buttons.forEach(b=>b.disabled=false);}
}
$('#like').onclick=()=>save([current],current.status==='liked'?'pending':'liked');
$('#decision').onsubmit=e=>{
  e.preventDefault();
  if(e.submitter===$('#exclude-redo'))return generate(targets[0],$('#note').value,$('#why').value);
  save(targets,action);
};

// Poll metadata only. Viewing a photo or reloading the page never starts a paid job.
function schedule(){
  clearTimeout(poll);
  if(all.some(i=>i.job?.state==='running'))poll=setTimeout(checkJobs,3000);
}
async function checkJobs(){
  try{
    if(working||document.hidden)return;
    const {jobs}=await api('jobs');
    if(working||!all.length)return;
    let changed=false;
    for(const item of all){
      if(item.job?.state!=='running')continue;
      const job=jobs.find(j=>j.version===item.job.version);
      if(job&&job.state!=='running'&&['ready','failed'].includes(job.state)){
        item.job=job;changed=true;
        if(current===item&&$('#detail').open){
          if($('#studio').open)studio();
          $('#redo').textContent=job.state==='ready'?'새 후보 비교':'실패 사유와 다시 만들기';
          $('#undo').hidden=!item.published||waiting(item);
        }
      }else if(!job||!['ready','failed','running'].includes(job.state)){
        item.job=null;
        $('#error').textContent='다른 기기에서 후보를 변경했어요. 새로고침해 주세요.';
        changed=true;
      }
    }
    if(changed)render();
  }catch(e){$('#error').textContent=e.message;}
  finally{schedule();}
}
function target(item){
  return {id:item.id,revision:item.revision,published:item.published,job:item.job?.version||null};
}
function studio(undo=false){
  const item=current,job=item.job,ready=job?.state==='ready',running=job?.state==='running';
  const editing=!ready&&!running&&!undo;
  $('#studio-error').textContent='';
  $('#studio-name').textContent=item.name;
  $('#before-label').textContent=item.status==='excluded'?'제외한 사진':'현재 사진';
  $('#step').textContent=undo?'이전 사진으로 되돌리기':ready?'새 후보 비교':running?'사진 생성 중':'사진 다시 만들기';
  $('#after-label').textContent=undo?'이전 사진 · '+states[item.prior.status]:'새 후보 · 비공개';
  const before=$('#before'),after=$('#after');
  before.hidden=false;before.nextElementSibling.hidden=true;
  $('#pair').classList.toggle('single',!(ready||undo));
  compareImage(before,item,item.published,null,()=>{before.nextElementSibling.hidden=false;});
  $('#request').hidden=!editing;$('#choice').hidden=!ready;$('#accept').hidden=!undo;
  $('#publish').disabled=true;
  after.hidden=true;$('#progress').hidden=false;
  $('#progress').textContent=editing?'비교할 사진이 여기에 표시돼요':running?'한 장을 만들고 있어요':'사진 불러오는 중';
  if(ready||undo){
    compareImage(after,item,undo?item.prior.version:job.version,()=>{
      after.hidden=false;$('#progress').hidden=true;$('#publish').disabled=false;
    },()=>{$('#progress').textContent='사진을 불러오지 못했어요';});
  }else{
    after.onload=after.onerror=null;after.removeAttribute('src');
    clearScreen(after.parentElement.nextElementSibling);
  }
  $('#guidance').textContent=ready?'새 후보는 관리자만 볼 수 있어요. '+(job.feedback||''):
    running?'닫아도 계속 만들어요. 완료 후 ‘새 후보’에서 확인하세요.':
    item.areas.includes('식재료')?'식재료 전체가 보이도록 한 장을 만들어요.':
    item.areas.includes('이전 생성')?'이름과 사진 종류를 확인해 주세요.':
    '달걀볶음밥의 식기와 리넨, 닭구이의 옆빛과 질감을 참고해요. 그릇 양끝을 모두 담아요.';
  if(editing){
    const legacy=item.areas.includes('이전 생성');
    $('#unknown').hidden=!legacy;$('#subject').required=legacy;
    $('#subject').value=job?.name||'';$('#kind').value=job?.kind||'dish';
    $('#correction').value=item.note||job?.feedback||'';
    if(job?.state==='failed')$('#studio-error').textContent=({auth:'API 권한을 확인해 주세요.',quota:'이미지 API 한도를 확인해 주세요.',input:'이미지 API가 요청을 거절했어요.',interrupted:'서버가 중단됐어요.'})[job.failure]||'생성에 실패했어요. 자동으로 재시도하지 않아요.';
  }
  if(undo)confirmDecision('undo');
  if(!$('#studio').open)$('#studio').showModal();
  $('#studio').scrollTop=0;
}
$('#redo').onclick=()=>studio();
$('#undo').onclick=()=>studio(true);
$('#request').onsubmit=e=>{e.preventDefault();generate(current,$('#correction').value);};
async function generate(item,feedback,excludeReason){
  if(working)return;
  const dialog=excludeReason?'#confirm':'#studio';
  const btn=excludeReason?$('#exclude-redo'):$('#generate');
  const error=excludeReason?$('#decision-error'):$('#studio-error');
  working=btn.disabled=true;error.textContent='';
  try{
    await api('generate',{...target(item),feedback,excludeReason,confirmCost:true,name:$('#subject').value,kind:$('#kind').value});
    const {items}=await api('photos');
    const show=$(dialog).open;
    $('#confirm').close();$('#studio').close();$('#detail').close();
    load(items);
    if(show){
      const updated=all.find(i=>i.id===item.id);
      if(!shown.includes(updated))$('#reset').click();
      openPhoto(updated);studio();
    }
  }catch(e){error.textContent=e.message;}
  finally{working=btn.disabled=false;}
}
function confirmDecision(choice){
  $('#choice').hidden=true;$('#accept').hidden=false;
  $('#commit').textContent={publish:'적용 확정',discard:'버리기 확정',undo:'되돌리기 확정'}[choice];
  $('#guidance').textContent=choice==='discard'?'새 후보만 삭제해요. 현재 사진과 피드백은 남아요.':
    choice==='undo'?'이전 사진과 당시 검수 상태를 복원해요. 제외했던 사진은 계속 숨겨져요.':
    '가족 화면에서 이 사진을 쓰는 모든 곳에 즉시 적용하고 좋아요로 기록해요. 이전 상태로 되돌릴 수 있어요.';
  $('#back').onclick=()=>choice==='undo'?$('#studio').close():studio();
  $('#commit').onclick=async()=>{
    if(working)return;
    working=$('#commit').disabled=true;
    try{
      const {items}=await api('decision',{...target(current),action:choice});
      $('#studio').close();$('#detail').close();load(items);
      message({discard:'후보를 버렸어요.',undo:'이전 상태로 되돌렸어요.',publish:'운영에 적용했어요.'}[choice]);
    }catch(e){$('#studio-error').textContent=e.message;}
    finally{working=$('#commit').disabled=false;}
  };
}
$('#publish').onclick=()=>confirmDecision('publish');
$('#discard').onclick=()=>confirmDecision('discard');
refresh(true);
