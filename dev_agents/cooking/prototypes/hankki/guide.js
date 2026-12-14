(()=>{
  'use strict';
  const {$,design,applyDesign,faces,bodyKeys,logoOnly,accents,icon}=UI;
  const params=new URLSearchParams(location.search);
  const preview=$('#example'),panel=$('.panel'),options=$('#options');
  const storage='hankki.design-choices.v2';
  const defaults=design({});
  const pairs=[
    design({brand:'brush',titles:'paper'}),
    design({brand:'yeon',titles:'dohyeon'}),
    defaults,
    design({mark:'bowl',brand:'bagel',titles:'wanted',accent:'yellow'})
  ];
  const sameDesign=(a,b)=>Object.keys(defaults).every(key=>a[key]===b[key]);
  let saved;
  try{
    saved=JSON.parse(localStorage.getItem(storage));
    // The previous guide saved its first preset automatically, even without a selection.
    if(!saved){
      const previous=JSON.parse(localStorage.getItem('hankki.design-choices.v1'));
      if(previous&&!sameDesign(design(previous),pairs[0]))saved=previous;
    }
  }catch{}
  let choice=design([...params].length?Object.fromEntries(params):saved||{});
  let role='pair';
  const screens=['home','pantry','notes','shelf','family'];
  let page=screens.includes(location.hash.slice(1))?location.hash.slice(1):'home';
  const narrow=matchMedia('(max-width: 780px)');
  const colorValues={yellow:'#F5C518',light:'#F5D64E',mono:'#E4E6E8',teal:'#07695A'};
  const face=key=>faces.find(f=>f.key===key);
  const typeName=key=>face(key).name;
  const sample=()=>{
    if(role==='font')return '25분 · 3인분 · D-3';
    if(role==='titles')return '간장 닭다리구이';
    return '우리집 한끼';
  };
  function specimen(f,text,size,usage=role){
    const weight=usage==='font'?520:usage==='titles'?f.titleWeight:f.weight;
    const tracking=usage==='font'?-.016:usage==='titles'?-.02:f.tracking;
    return `<span class="face-sample" style="font-family:${f.family},var(--sans);font-weight:${weight};font-size:${size/16}rem;letter-spacing:${tracking}em">${text}</span>`;
  }
  function pairOption({brand,titles,mark},index){
    return `<button class="option pair" data-pair="${index}">
      <span><span class="face-name">${typeName(brand)}</span>
        <span class="pair-brand"><img src="${mark==='bowl'?'mark':'moon'}.svg" width="27" height="27" alt="">${specimen(face(brand),'우리집 한끼',face(brand).size*.83)}</span></span>
      <span><span class="face-name">${typeName(titles)}</span>${specimen(face(titles),'간장 닭다리구이',17,'titles')}</span>
      ${icon('check')}</button>`;
  }
  function option(key,name,example){
    return `<button class="option" data-key="${key}">
      <span class="face-name">${name}</span>${example}${icon('check')}</button>`;
  }
  function renderOptions(){
    document.querySelectorAll('[data-role]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.role===role));
    options.setAttribute('aria-label',role==='pair'?'조합 선택':role==='accent'?'강조색 선택':'글꼴 선택');
    if(role==='pair'){
      options.innerHTML=$('#reference').innerHTML+pairs.map(pairOption).join('');
    }else if(role==='accent'){
      options.innerHTML=Object.entries(accents).map(([k,name])=>
        option(k,name,`<span class="paint"><i style="background:${colorValues[k]}"></i>${colorValues[k]}</span>`)).join('');
    }else{
      const available=faces.filter(f=>role==='font'?bodyKeys.includes(f.key):role==='brand'||!logoOnly.includes(f.key));
      const marks=role==='brand'?`<div class="marks" role="group" aria-label="로고 그림">
        <button data-mark="moon"><img src="moon.svg" alt="">달항아리</button>
        <button data-mark="bowl"><img src="mark.svg" alt="">밥그릇</button>
      </div>`:'';
      options.innerHTML=marks+available.map(f=>{
        const size=role==='font'?16:role==='brand'?f.size:20;
        return option(f.key,f.name,specimen(f,sample(),size));
      }).join('');
    }
    highlight();
    options.scrollTop=0;
  }
  function highlight(){
    options.querySelectorAll('button').forEach(b=>{
      const {pair,mark,key}=b.dataset;
      const pressed=pair!=null?sameDesign(choice,pairs[pair])
        :mark?mark===choice.mark:key===choice[role];
      b.setAttribute('aria-pressed',pressed);
    });
  }
  let addressTimer, lastWrite=-200;
  function syncLink(){
    const qs=new URLSearchParams(choice);
    const suffix='?'+qs.toString()+'#'+page;
    $('#direct').href=$('#open').href=(location.protocol==='file:'?'./index.html':'./')+suffix;
    clearTimeout(addressTimer);
    if(location.protocol==='file:'||location.search+location.hash===suffix)return;
    // WebKit limits rapid history writes. The copy and open links are always current.
    const write=()=>{history.replaceState(null,'',suffix);lastWrite=performance.now()};
    const delay=lastWrite+160-performance.now();
    if(delay>0)addressTimer=setTimeout(write,delay);
    else write();
  }
  function paint(){
    applyDesign(choice);
    preview.contentWindow.postMessage({type:'hankki-design',...choice},location.protocol==='file:'?'*':location.origin);
    highlight();
    $('#summary').textContent=typeName(choice.brand)+' · '+typeName(choice.titles);
    $('#logo-size').textContent='로고 '+face(choice.brand).size;
    $('#swatches').innerHTML=['--paper','--ink','--muted','--point'].map(key=>{
      const c=getComputedStyle(document.documentElement).getPropertyValue(key).trim().toUpperCase();
      return `<span><i style="background:${c}"></i>${c}</span>`;
    }).join('');
    try { localStorage.setItem(storage,JSON.stringify(choice)) } catch {}
    syncLink();
  }
  function locationChange(view){
    page=screens.includes(view)?view:'home';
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
    if(b.dataset.mark){choice.mark=b.dataset.mark;paint()}
    if(b.dataset.key||b.dataset.pair!=null){
      if(b.dataset.pair!=null)choice={...pairs[b.dataset.pair]};
      else choice[role]=b.dataset.key;
      paint();
      if(narrow.matches)$('#chooser').close();
    }
  });
  $('#choose').onclick=()=>{
    $('#chooser').showModal();
    $('#roles [aria-pressed=true]').focus({preventScroll:true});
    options.querySelector('.option[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  };
  $('#defaults').onclick=()=>{
    choice={...defaults};
    paint();
    if(narrow.matches)$('#chooser').close();
    else options.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  };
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
  // File previews cannot read the child frame's location directly.
  if(location.protocol==='file:')window.addEventListener('message',e=>{
    if(e.source===preview.contentWindow&&e.data?.type==='hankki-page')locationChange(e.data.view);
  });
  preview.onload=()=>{
    if(location.protocol!=='file:')preview.contentWindow.addEventListener('hashchange',()=>locationChange(preview.contentWindow.location.hash.slice(1)));
    paint();
  };
  preview.src=$('#open').href;
})();
