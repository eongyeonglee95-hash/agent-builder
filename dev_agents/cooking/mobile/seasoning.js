/* Seasoning friends: 24 everyday seasonings drawn as small characters for the staples shelf.
   Names match recipe ingredient names (간장, 참깨) so owned staples count in matching. */
(function(root){
  const GROUPS=['간·단맛','장·매운맛','기름·고소함','향·새콤함','육수·감칠맛'];
  // shape: bottle | slim | shaker | squeeze | tub | jar | pouch | box; mood: face 0-5
  const ITEMS=[
    ['소금','간·단맛','shaker','#f7f0d9','#9ebeb6',0],
    ['간장','간·단맛','bottle','#8f5c48','#d5805d',1],
    ['국간장','간·단맛','bottle','#a47b58','#7a9378',2],
    ['설탕','간·단맛','jar','#fae9b7','#dab16f',3],
    ['올리고당','간·단맛','squeeze','#e7bd6d','#e8a777',4],
    ['된장','장·매운맛','tub','#c49a6b','#977656',5],
    ['고추장','장·매운맛','tub','#df8165','#b65446',0],
    ['고춧가루','장·매운맛','pouch','#e58d6a','#b97456',1],
    ['후추','장·매운맛','shaker','#bbb1a5','#5c7167',2],
    ['참기름','기름·고소함','slim','#dfb565','#7e905a',3],
    ['들기름','기름·고소함','slim','#c5a867','#6e866b',4],
    ['식용유','기름·고소함','bottle','#f0d583','#a1b276',5],
    ['참깨','기름·고소함','jar','#e5c79b','#bd976d',0],
    ['들깻가루','기름·고소함','pouch','#d3bd9e','#9b9a72',1],
    ['식초','향·새콤함','bottle','#d9deaa','#8eb5aa',2],
    ['맛술','향·새콤함','slim','#f1d9aa','#dcad87',3],
    ['다진 마늘','향·새콤함','jar','#f3e4ba','#a8b880',4],
    ['다진 생강','향·새콤함','jar','#e7c38f','#c49a70',5],
    ['멸치액젓','육수·감칠맛','bottle','#be9769','#789b9b',0],
    ['참치액','육수·감칠맛','squeeze','#cfaa72','#8f9ead',1],
    ['굴소스','육수·감칠맛','squeeze','#976b58','#bb7864',2],
    ['코인 육수','육수·감칠맛','box','#d0c79b','#91aba1',3],
    ['국물용 멸치','육수·감칠맛','pouch','#b3c9c6','#7b9d98',4],
    ['다시마','육수·감칠맛','pouch','#a6b58a','#7a8d65',5]
  ].map(([name,group,shape,color,cap,mood])=>({name,group,shape,color,cap,mood}));

  const BODY={
    bottle:'M40 27h27v15q0 4 8 9 7 5 7 16v32q0 13-13 13H38q-13 0-13-13V67q0-11 7-16 8-5 8-9Z',
    slim:'M46 20h16v20q0 5 9 11 8 6 8 17v31q0 13-13 13H42q-13 0-13-13V68q0-11 8-17 9-6 9-11Z',
    shaker:'M34 33h40l10 65q2 14-12 14H36q-14 0-12-14Z',
    squeeze:'M29 42q0-6 6-6h38q6 0 6 6v56q0 14-14 14H43q-14 0-14-14Z',
    tub:'M17 50h74l-4 50q-1 12-13 12H34q-12 0-13-12Z',
    jar:'M25 38h58v61q0 13-14 13H39q-14 0-14-13Z',
    pouch:'M26 28h56l-5 15 8 58q1 11-12 11H35q-12 0-11-11l8-58Z',
    box:'M24 34h60v66q0 12-12 12H36q-12 0-12-12Z'
  };
  const CAP={
    bottle:'<rect x="37" y="15" width="33" height="15" rx="6" fill="C"/>',
    slim:'<rect x="44" y="6" width="20" height="16" rx="5" fill="C"/>',
    shaker:'<rect x="29" y="22" width="50" height="15" rx="6" fill="C"/><g fill="#fff" opacity=".55" stroke="none"><circle cx="44" cy="29" r="1.8"/><circle cx="54" cy="29" r="1.8"/><circle cx="64" cy="29" r="1.8"/></g>',
    squeeze:'<path d="M41 37l7-21h12l7 21Z" fill="C"/>',
    tub:'<rect x="13" y="38" width="82" height="15" rx="6" fill="C"/>',
    jar:'<rect x="21" y="24" width="66" height="16" rx="6" fill="C"/>',
    pouch:'<path d="M28 38h52" fill="none" stroke-dasharray="3 4"/><path d="M26 28h56l-2 6H28Z" fill="C"/>',
    box:'<path d="M24 34h60M24 44h60" fill="none"/><rect x="24" y="34" width="60" height="10" fill="C"/>'
  };
  const EYES=['<circle cx="42" cy="66" r="3"/><circle cx="62" cy="66" r="3"/>','<path d="M38 67q4-7 8 0m12 0q4-7 8 0" fill="none"/>','<circle cx="42" cy="66" r="3"/><path d="M58 63l6 4-6 2" fill="none"/>','<path d="M38 64l7 3-7 3m28-6-7 3 7 3" fill="none"/>','<path d="M38 66h7m13 0h7" fill="none"/>','<circle cx="42" cy="66" r="3"/><circle cx="62" cy="66" r="3"/>'];
  function art(item){
    const m=item.mood,mouth=m===4?'M49 74q4-3 8 0':m===5?'M49 73q5 11 10 0Z':'M48 73q6 8 12 0';
    return `<svg viewBox="0 0 108 128" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><ellipse cx="54" cy="120" rx="28" ry="4" fill="#263c32" opacity=".09"/><g class="spice-character" stroke="#4b5042" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><path d="M40 108l-4 8h-5m32-8 4 8h5" fill="none"/><path class="spice-arm" d="M24 80q-13 0-12-12m68 12q13 0 13-15" fill="none"/><path d="${BODY[item.shape]}" fill="${item.color}"/><path d="M34 84v14" stroke="#fff" opacity=".38" stroke-width="5"/>${CAP[item.shape].replace(/"C"/g,`"${item.cap}"`)}<g fill="#414b3f">${EYES[m]}<path d="${mouth}" fill="${m===5?'#f8ae98':'none'}"/><ellipse cx="34" cy="73" rx="5" ry="3" fill="#ed9c87" stroke="none"/><ellipse cx="74" cy="73" rx="5" ry="3" fill="#ed9c87" stroke="none"/></g></g></svg>`;
  }
  const key=s=>String(s||'').replace(/\s+/g,'').toLowerCase();
  const find=name=>ITEMS.find(i=>key(i.name)===key(name))||null;
  const owned=(staples,name)=>(staples||[]).some(s=>key(s)===key(name));
  // Adds every friend not already on the list, keeping what is there first. Max 40 like the pantry.
  function addAll(staples){
    const next=[...(staples||[])];
    for(const i of ITEMS)if(!owned(next,i.name)&&next.length<40)next.push(i.name);
    return next;
  }
  // Row-major order in spices-c. The last cell is a neutral porcelain jar.
  const customPatterns=[
    /올리브|olive/, /케[첩찹]|ketchup/, /마요|mayo/, /머스[터타]드|겨자|mustard/,
    /꿀|허니|honey/, /잼|쨈|마멀레이드|jam$/, /발사믹|balsamic/, /칠리|스리라차|핫소스|타바스코|chili/,
    /허브|바질|파슬리|오레가노|로즈마리|herb/, /카레|커리|강황|curry/, /땅콩|피넛|견과|peanut/
  ];
  function portraitIndex(name){
    const k=key(name);
    const exact=ITEMS.findIndex(i=>key(i.name)===k);
    if(exact>=0)return exact;
    const custom=customPatterns.findIndex(pattern=>pattern.test(k));
    if(custom>=0)return 24+custom;
    const similar=ITEMS.findIndex(i=>k.endsWith(key(i.name)));
    if(similar>=0)return similar;
    if(/오일|기름|카놀라유|포도씨유|해바라기유|oil$/.test(k))return 11;
    if(/소스|케챂|sauce/.test(k))return 20;
    if(/가루|분말|파우더/.test(k))return 13;
    if(/시럽|물엿|조청|당$/.test(k))return 4;
    return 35;
  }
  function portrait(item){
    const n=portraitIndex(item.name);
    return `<i aria-hidden="true" class="spice-art spice-${'abc'[Math.floor(n/12)]}" style="background-position:${(n%4)*100/3}% ${Math.floor(n%12/4)*50}%"></i>`;
  }
  const api={GROUPS,ITEMS,art,portrait,find,owned,addAll};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TableSeasoning=api;
})(typeof window!=='undefined'?window:null);
