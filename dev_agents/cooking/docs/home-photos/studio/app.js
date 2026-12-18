'use strict';
const $=s=>document.querySelector(s);
const menu=$('#menu'),size=$('#size'),note=$('#note'),statusLine=$('#status'),dialog=$('#zoom');
const buttons=[...document.querySelectorAll('.choices button')];
let menus=[],current,fit=false,pick=null,busy=false;
function zoom(url,alt){
  const image=$('#zoomImage img');
  image.src=url;image.alt=alt;
  $('.bar strong').textContent=alt;
  $('#zoomImage').classList.remove('large');
  dialog.showModal();
  dialog.scrollTop=0;dialog.scrollLeft=0;
}
$('#zoomImage').onclick=()=>$('#zoomImage').classList.toggle('large');
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
function paint(){
  const baseline=current.photos[0],candidate=current.photos.at(-1);
  const ready=candidate!==baseline;
  const adjusted=fit&&candidate.layout;
  $('#compare').replaceChildren();
  $('#compare').dataset.width=size.value;
  $('#layout').hidden=!candidate.layout;
  $('#normal').setAttribute('aria-pressed',String(!adjusted));
  $('#fit').setAttribute('aria-pressed',String(adjusted));
  $('#review').hidden=!ready;
  $('#waiting').hidden=ready;
  for(const photo of ready?[baseline,candidate]:[baseline]){
    const isNew=photo!==baseline;
    const article=document.createElement('article');
    article.className='pair'+(isNew?' new':'');
    const heading=document.createElement('h2');
    const text=isNew?'새 후보':'기존 사진';
    heading.textContent=text;
    const detail=document.createElement('span');
    detail.textContent=isNew?(photo.version+' · '+(adjusted?'여백 조정안':'개발 앱')):'운영 v51 기본 사진';
    heading.append(detail);
    const images=document.createElement('div');
    images.className='images';
    for(const raw of [true,false]){
      const url=photo.url+(raw?'raw':(isNew&&adjusted?'fit-':'')+size.value);
      const link=document.createElement('button'),img=document.createElement('img'),caption=document.createElement('span');
      caption.textContent=raw?'원본':'메인 화면';
      img.alt=[current.name,text,caption.textContent].join(' ');
      img.src=url;
      img.onerror=()=>{caption.textContent='이미지를 불러오지 못했어요.'};
      link.onclick=()=>zoom(url,img.alt);
      link.append(img,caption);images.append(link);
    }
    article.append(heading,images);$('#compare').append(article);
  }
}
// Drafts belong to the exact comparison, not just the recipe or its list position.
const ready=()=>menus.filter(m=>m.photos.length>1);
const changes=new Map();
const cacheKey='photo-studio-pending-v1';
function stash(){
  try{sessionStorage.setItem(cacheKey,JSON.stringify([...changes.values()]))}catch{}
}
function edit(){
  const saved=current.choice;
  const layout=fit?'fit':'current';
  const dirty=(saved?.pick||null)!==pick||(saved?.note||'')!==note.value.trim()
    ||(pick==='새 후보 선택'&&saved?.layout!==layout);
  if(dirty)changes.set(current.key,{key:current.key,pick,note:note.value,layout,previous:saved?.time||null});
  else changes.delete(current.key);
  stash();mark();
}
function mark(){
  const n=changes.size;
  for(const b of buttons)b.setAttribute('aria-pressed',String(pick===b.textContent));
  for(const m of ready()){
    const draft=changes.get(m.key),value=draft||m.choice;
    m.tab.setAttribute('aria-current',String(current===m));
    m.tab.dataset.state=draft?'draft':value?.pick||value?.note?'saved':'';
    m.tab.lastChild.textContent=value?.pick||(value?.note?'메모':draft?'취소 예정':'미선택');
  }
  $('#save').disabled=busy||!n;
  $('#save').textContent=busy?'저장 중':n>1?n+'개 함께 저장':n?'1개 저장':'함께 저장';
  $('#copy').hidden=n>0||!ready().some(m=>m.choice?.pick);
  statusLine.textContent=n?'메뉴를 옮겨도 선택과 메모가 남아요. '+n+'개를 저장할 수 있어요.':
    current.choice?.pick?'이 Mac에 저장했어요.':'메뉴별로 선택하고 한 번에 저장하세요.';
}
function load(id){
  current=menus.find(m=>m.id===id)||menus[0];
  menu.value=current.id;
  $('#count').textContent=(menus.indexOf(current)+1)+' / '+menus.length;
  const value=changes.get(current.key)||current.choice;
  fit=current.photos.at(-1).layout&&(!value||value.layout==='fit');
  pick=value?.pick||null;
  note.value=value?.note||'';
  history.replaceState(null,'','#'+current.id);
  showBrief(false);
  $('#gemini').hidden=current.id!=='seaweed-wtable'||current.photos.at(-1).version!=='v09';
  mark();paint();
  if(current.tab){
    const parent=$('#batch'),left=current.tab.offsetLeft-parent.offsetLeft;
    if(left<parent.scrollLeft||left+current.tab.offsetWidth>parent.scrollLeft+parent.clientWidth)
      parent.scrollLeft=Math.max(0,left-15);
  }
}
let originalBrief=false;
const visibleBrief=()=>originalBrief?current.prompt:current.nextPrompt;
function showBrief(original){
  originalBrief=original&&Boolean(current.prompt);
  $('#script').hidden=false;
  $('#originalBrief').hidden=!current.prompt;
  $('#originalBrief').setAttribute('aria-pressed',String(originalBrief));
  $('#nextBrief').setAttribute('aria-pressed',String(!originalBrief));
  $('#version').textContent=current.name+' · '+(originalBrief?'내장 ImageGen '+current.photos.at(-1).version:'다음 홈 사진용 기본 문구');
  $('#copyPrompt').textContent='문구 복사';
  const output=$('#prompt');
  output.replaceChildren();
  for(const part of visibleBrief().split(/\n\n(?=\[)/)){
    const match=/^\[([^\n]+)\]\n/.exec(part);
    const block=document.createElement('section');
    if(match){
      const title=document.createElement('h3');
      title.textContent=match[1];block.append(title);
    }
    const text=document.createElement('p');
    text.textContent=part.slice(match?.[0].length||0);
    block.append(text);output.append(block);
  }
}
$('#nextBrief').onclick=()=>showBrief(false);
$('#originalBrief').onclick=()=>showBrief(true);
menu.onchange=()=>load(menu.value);
window.onhashchange=()=>{if(!busy)load(location.hash.slice(1))};
size.onchange=paint;
$('#normal').onclick=()=>{fit=false;paint();edit()};
$('#fit').onclick=()=>{fit=true;paint();edit()};
for(const b of buttons)b.onclick=()=>{pick=pick===b.textContent?null:b.textContent;edit()};
note.oninput=edit;
$('#save').onclick=async()=>{
  if(busy||!changes.size)return;
  const controls=[...buttons,note,menu,$('#normal'),$('#fit'),...ready().map(m=>m.tab)];
  busy=true;
  for(const c of controls)c.disabled=true;
  mark();let message;
  try{
    const response=await fetch('/api/choices',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify([...changes.values()])});
    if(!response.ok)throw Error(response.status===409?'다른 창에서 바뀐 메뉴가 있어요. 저장하지 않았어요. 새로고침해 주세요.':'저장하지 못했어요. 다시 시도해 주세요.');
    const saved=await response.json();
    for(const m of ready())if(saved[m.key])m.choice=saved[m.key];
    message=changes.size===1&&!pick&&!note.value.trim()?'선택을 지웠어요.':changes.size+'개를 이 Mac에 저장했어요.';
    changes.clear();stash();
  }catch(error){message=error.message}
  busy=false;for(const c of controls)c.disabled=false;
  load(location.hash.slice(1));statusLine.textContent=message;
};
$('#copy').onclick=async()=>{
  const text=ready().filter(m=>m.choice?.pick).map(m=>{
    const v=m.choice;
    return [m.name,m.photos.at(-1).version,v.pick,v.layout==='fit'?'여백 조정 화면':'현재 배치 화면',v.note].filter(Boolean).join(' · ');
  }).join('\n');
  try{await navigator.clipboard.writeText(text);statusLine.textContent='저장한 선택을 복사했어요.'}
  catch{statusLine.textContent=text}
};
$('#ref').onclick=()=>zoom('/reference/chicken.jpg','공통 참고 사진 · 간장 닭다리구이');
$('#copyPrompt').onclick=async()=>{
  try{await navigator.clipboard.writeText(visibleBrief());$('#copyPrompt').textContent='복사했어요'}
  catch{window.getSelection().selectAllChildren($('#prompt'));$('#copyPrompt').textContent='선택한 문구를 복사하세요'}
};
fetch('/api/catalog').then(r=>r.json()).then(records=>{
  menus=records;
  for(const m of menus)menu.add(new Option(m.name,m.id));
  for(const m of ready()){
    const tab=document.createElement('button');
    tab.append(m.name,document.createElement('span'));
    tab.onclick=()=>load(m.id);
    $('#batch').append(tab);m.tab=tab;
  }
  try{
    for(const draft of JSON.parse(sessionStorage.getItem(cacheKey)||'[]')){
      const row=ready().find(m=>m.key===draft.key);
      if(row&&(row.choice?.time||null)===draft.previous)changes.set(row.key,draft);
    }
  }catch{}
  load(location.hash.slice(1));
  if(new URLSearchParams(location.search).get('prompt')==='next'){
    $('#script').open=true;
    $('#script').scrollIntoView();
  }
}).catch(()=>{$('#compare').textContent='로컬 사진 목록을 열지 못했어요. 서버를 확인해 주세요.'});
