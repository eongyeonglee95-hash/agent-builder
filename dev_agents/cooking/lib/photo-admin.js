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
function url(item){
  if(item.source==='외부')return item.src;
  return '/'+item.src.replace('api/thumbnails/','api/photo-admin/image/');
}
function message(text){
  $('#toast').textContent=text;$('#toast').hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,3000);
}
function lock(){
  all=[];shown=[];current=null;targets=[];selected.clear();failed.clear();
  for(const d of document.querySelectorAll('dialog'))d.close();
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
  if(r.status===429)throw Error('15분 뒤에 다시 시도해 주세요.');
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
    (!status||(status==='failed'?failed.has(i.id):i.status===status))&&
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
function openPhoto(item){
  current=item;
  const index=shown.indexOf(item),img=$('#original');
  $('#position').textContent=(index+1)+' / '+shown.length+'  ·  '+states[item.status];
  $('#name').textContent=item.name;
  $('#meta').textContent=item.areas.join(' · ')+' · '+item.source;
  $('#size').textContent='';
  img.hidden=false;$('.stage p').hidden=true;
  img.onload=()=>$('#size').textContent=img.naturalWidth+' × '+img.naturalHeight+' px';
  img.onerror=()=>{img.hidden=true;$('.stage p').hidden=false;};
  img.src=url(item);img.alt=item.name;
  $('#uses').replaceChildren(...item.recipes.map(r=>make('div',r.title+' · '+r.id)));
  $('#memo').textContent=[item.reason,item.note].filter(Boolean).join(' · ');
  $('#like').hidden=item.status==='excluded';
  $('#like').textContent=item.status==='liked'?'좋아요 취소':'좋아요';
  $('#exclude').textContent=item.status==='excluded'?'사진 복원':'품질 저하로 제외';
  $('#prev').disabled=index===0;$('#next').disabled=index===shown.length-1;
  if(!$('#detail').open)$('#detail').showModal();
  $('#detail').scrollTop=0;
}
$('#prev').onclick=()=>openPhoto(shown[shown.indexOf(current)-1]);
$('#next').onclick=()=>openPhoto(shown[shown.indexOf(current)+1]);
$('#detail').onkeydown=e=>{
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
$('#decision').onsubmit=e=>{e.preventDefault();save(targets,action);};
refresh(true);
