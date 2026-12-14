const UI = (() => {
  const paths = {
    bowl: '<path d="M3 11h18c-.6 5-3.8 8-9 8s-8.4-3-9-8Zm6 10h6M6 8c2-2-1-3 1-5m4 5c2-2-1-3 1-5m4 5c2-2-1-3 1-5"/>',
    pantry: '<rect x="5" y="2.5" width="14" height="18.5" rx="2.5"/><path d="M5 10h14M8.5 6v1.2m0 6v3M8 21v1m8-1v1"/>',
    notes: '<rect x="3" y="4.7" width="18" height="16.5" rx="3"/><path d="M7.5 2.5v4m9-4v4M3 10h18m-13 4h1m3 0h1m3 0h.1M8 17.5h1m3 0h1"/>',
    recipes: '<path d="M12 6c-3-2-6-2.4-10-1v14c4-1.4 7-1 10 1 3-2 6-2.4 10-1V5c-4-1.4-7-1-10 1Zm0 0v14M6 9l2 .2M6 12l2 .2"/>',
    family: '<circle cx="9" cy="8" r="3.6"/><path d="M2 20v-.8c0-3 2.5-5 7-5s7 2 7 5v.8M16 4.8a3.4 3.4 0 0 1 0 6.6m2 3c2.7.6 4 2.4 4 5.1"/>',
    search: '<circle cx="10.7" cy="10.7" r="7.5"/><path d="m16 16 5.3 5.3"/>',
    bag: '<path d="M5 7.7h14l1.3 11q.3 2.5-2.5 2.5H6.2q-2.8 0-2.5-2.5L5 7.7Z"/><path d="M8.5 10V6a3.5 3.5 0 0 1 7 0v4"/>',
    bookmark: '<path d="M5 5q0-2 2-2h10q2 0 2 2v16l-7-4.7L5 21Z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6.8V12l3.5 2"/>',
    right: '<path d="m9 5 7 7-7 7"/>',
    left: '<path d="m15 5-7 7 7 7"/>',
    back: '<path d="M21 12H3m8-8-8 8 8 8"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    camera: '<path d="M4 6.5h3L9 4h6l2 2.5h3q2 0 2 2v10q0 2-2 2H4q-2 0-2-2v-10q0-2 2-2Z"/><circle cx="12" cy="13" r="4.25"/>',
    plus: '<path d="M4.5 12h15M12 4.5v15"/>',
    minus: '<path d="M5 12h14"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    check: '<path d="m4.5 13 5 5L20 6"/>',
    edit: '<path d="m4 15-1 6 6-1L21 8l-5-5L4 15Zm9-9 5 5"/>',
    cupboard: '<rect x="3" y="3" width="18" height="17" rx="2"/><path d="M12 3v17M9 10v3m6-3v3M6 20v2m12-2v2"/>',
    freezer: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10M9 4l3 3 3-3m-6 16 3-3 3 3M3 10l4-1-1-4m12 14-1-4 4-1M6 19l1-4-4-1m18-4-4-1 1-4"/>',
    upper: '<rect x="4" y="2.5" width="16" height="19" rx="3"/><path d="M4 11h16"/><rect stroke="none" fill="currentColor" x="6.5" y="5" width="11" height="4" rx="1"/>',
    lower: '<rect x="4" y="2.5" width="16" height="19" rx="3"/><path d="M4 11h16"/><rect stroke="none" fill="currentColor" x="6.5" y="13" width="11" height="6" rx="1"/>'
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c=>({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[c]);
  const icon = (name, cls='') => `<svg aria-hidden="true" viewBox="0 0 24 24" class="${cls}">${paths[name]}</svg>`;
  const action = (op, label, glyph, extra='') => `<button type="button" class="icon-btn" data-op="${op}" aria-label="${esc(label)}" ${extra}>${icon(glyph)}</button>`;
  const $ = (s,root=document) => root.querySelector(s);
  const day = (offset=0) => {
    const d = new Date();
    d.setDate(d.getDate()+offset);
    return TablePantry.today(d);
  };
  const asset = file => '../../mobile/assets/'+file;
  const food = (file, text='') => file
    ? `<img src="${esc(asset(file))}" alt="${esc(text)}">`
    : `<span class="fallback" aria-hidden="true">${icon('bowl')}</span>`;
  // Key, name, font-face, logo weight, optical logo size, tracking, optional title weight.
  const faces = [
    ['brush','나눔손글씨 붓','NanumBrush',400,36,-.015],
    ['yeon','배민 연성','YeonSung',400,27,-.03],
    ['east','동해독도','EastSeaDokdo',400,36,-.005],
    ['bagel','베이글 팻 원','Bagel',400,24,-.02],
    ['black','검은고딕','BlackHan',400,24,-.03],
    ['line','LINE Seed KR','LineSeed',700,22,-.045],
    ['wanted','원티드 산스','Wanted',750,23,-.04],
    ['paper','페이퍼로지','Paperlogy',800,22,-.035,700],
    ['gmarket','G마켓 산스','Gmarket',700,21,-.03],
    ['dohyeon','도현','DoHyeon',400,25,-.03],
    ['jua','주아','Jua',400,25,-.035],
    ['gugi','구기','Gugi',400,23,0],
    ['dot','42dot Sans','Dot',760,23,-.04],
    ['pretendard','프리텐다드','Pretendard',750,23,-.04]
  ].map(([key,name,family,weight,size,tracking,titleWeight=weight])=>({key,name,family,weight,size,tracking,titleWeight}));
  const logoOnly = ['brush','yeon','east'];
  const bodyKeys = ['wanted','pretendard','dot'];
  const accents = {yellow:'처음 노랑',light:'연노랑',mono:'무채색',teal:'청록'};
  function design(input){
    return {
      mark:input.mark==='bowl'?'bowl':'moon',
      brand:faces.some(f=>f.key===input.brand)?input.brand:'east',
      titles:faces.some(f=>f.key===input.titles&&!logoOnly.includes(f.key))?input.titles:'jua',
      font:bodyKeys.includes(input.font)?input.font:'wanted',
      accent:Object.hasOwn(accents,input.accent)?input.accent:'light'
    };
  }
  function applyDesign(input) {
    const {mark,font,accent,brand,titles}=design(input);
    const root=document.documentElement;
    const logo=faces.find(f=>f.key===brand),title=faces.find(f=>f.key===titles);
    root.dataset.mark=mark;
    root.dataset.titles=titles;
    root.dataset.font=font;
    root.dataset.accent=accent;
    root.style.setProperty('--brand-font',logo.family);
    root.style.setProperty('--brand-weight',logo.weight);
    root.style.setProperty('--brand-size',logo.size/16+'rem');
    root.style.setProperty('--tracking',logo.tracking+'em');
    root.style.setProperty('--recipe',title.family);
    root.style.setProperty('--heading-weight',title.titleWeight);
    const favicon=document.querySelector('link[rel=icon]');
    if(favicon)favicon.href=mark==='moon'?'moon.svg':'mark.svg';
  }
  const q=new URLSearchParams(location.search);
  applyDesign(Object.fromEntries(q));
  window.addEventListener('message', e=>{
    const localFile=location.protocol==='file:' && e.origin==='null';
    if(e.source===parent && (e.origin===location.origin||localFile) && e.data?.type==='hankki-design') {
      applyDesign(e.data);
    }
  });
  return {esc,icon,action,$,day,asset,food,applyDesign,design,faces,bodyKeys,logoOnly,accents};
})();
