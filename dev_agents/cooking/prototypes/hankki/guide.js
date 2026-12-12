(()=>{
  'use strict';
  const {$,design,applyDesign,faces,bodyKeys,accents,icon}=UI;
  const params=new URLSearchParams(location.search);
  const preview=$('#example'),panel=$('.panel'),options=$('#options');
  const storage='hankki.design-choices.v1';
  let saved;
  try{saved=JSON.parse(localStorage.getItem(storage))}catch{}
  const defaults=design({});
  let choice=design([...params].length?Object.fromEntries(params):saved||{});
  let role='brand';
  let page=['home','pantry','notes','shelf','family'].includes(location.hash.slice(1))?location.hash.slice(1):'home';
  const narrow=matchMedia('(max-width: 780px)');
  const colorValues={yellow:'#F5C518',light:'#F5D64E',mono:'#E4E6E8',teal:'#07695A'};
  const typeName=key=>faces.find(f=>f.key===key).name;
  const sample=()=>{
    if(role==='font')return '25분 · 3인분 / 내일까지';
    if(role==='titles')return '간장 닭다리구이';
    return '우리집 한끼';
  };
  function option(key,name,example){
    return `<button class="option" data-key="${key}" aria-pressed="${key===choice[role]}">
      <span class="face-name">${name}</span>${example}${icon('check')}</button>`;
  }
  function renderOptions(){
    document.querySelectorAll('[data-role]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.role===role));
    options.setAttribute('aria-label',role==='accent'?'강조색 선택':'글꼴 선택');
    options.innerHTML=role==='accent'?Object.entries(accents).map(([k,name])=>
      option(k,name,`<span class="paint"><i style="background:${colorValues[k]}"></i>${colorValues[k]}</span>`)).join(''):
      faces.filter(f=>role!=='font'||bodyKeys.includes(f.key)).map(f=>{
        const size=role==='font'?16:role==='brand'?f.size:Math.min(f.size,20);
        const example=`<span class="face-sample" style="font-family:${f.family},var(--sans);font-weight:${role==='font'?520:f.weight};font-size:${size/16}rem;letter-spacing:${role==='font'?-.016:f.tracking}em">${sample()}</span>`;
        return option(f.key,f.name,example);
      }).join('');
    options.scrollTop=0;
  }
  function syncLink(){
    const qs=new URLSearchParams(choice);
    const url='./?'+qs.toString()+'#'+page;
    $('#direct').href=$('#open').href=url;
    if(location.protocol!=='file:')history.replaceState(null,'','?'+qs.toString()+'#'+page);
  }
  function paint(){
    applyDesign(choice);
    preview.contentWindow.postMessage({type:'hankki-design',...choice},location.protocol==='file:'?'*':location.origin);
    options.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.key===choice[role]));
    $('#summary').textContent=typeName(choice.brand)+' · '+typeName(choice.titles);
    $('#logo-size').textContent='로고 '+faces.find(f=>f.key===choice.brand).size;
    $('#swatches').innerHTML=['--paper','--ink','--muted','--point'].map(key=>{
      const c=getComputedStyle(document.documentElement).getPropertyValue(key).trim().toUpperCase();
      return `<span><i style="background:${c}"></i>${c}</span>`;
    }).join('');
    try { localStorage.setItem(storage,JSON.stringify(choice)) } catch {}
    syncLink();
  }
  function locationChange(){
    if(location.protocol==='file:')return;
    page=preview.contentWindow.location.hash.slice(1)||'home';
    syncLink();
  }
  function movePanel(){
    if(narrow.matches)$('#chooser').append(panel);
    else {
      $('#chooser').close();
      $('.studio').prepend(panel);
    }
  }
  panel.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.role){role=b.dataset.role;renderOptions()}
    if(b.dataset.key){
      choice[role]=b.dataset.key;
      paint();
      if(narrow.matches)$('#chooser').close();
    }
  });
  $('#choose').onclick=()=>{$('#chooser').showModal();$('#roles [aria-pressed=true]').focus({preventScroll:true})};
  $('#defaults').onclick=()=>{choice={...defaults};paint();options.scrollTop=0};
  $('#rules').onclick=()=>$('#spec').showModal();
  $('#dismiss').onclick=()=>$('#spec').close();
  for(const el of document.querySelectorAll('dialog'))el.addEventListener('click',e=>{
    const r=el.getBoundingClientRect();
    if(e.target===el && (e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right))el.close();
  });
  $('#copy').onclick=async()=>{
    try{
      await navigator.clipboard.writeText($('#open').href);
      $('#copy').textContent='복사 완료';
      setTimeout(()=>$('#copy').textContent='링크 복사',1400);
    }catch{window.prompt('로컬 시안 주소',$('#open').href)}
  };
  narrow.addEventListener('change',movePanel);
  renderOptions();movePanel();paint();
  preview.onload=()=>{
    if(location.protocol!=='file:')preview.contentWindow.addEventListener('hashchange',locationChange);
    paint();
  };
  preview.src=$('#open').href;
})();
