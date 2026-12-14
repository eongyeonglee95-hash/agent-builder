/* Mobile UI. The sync module handles family sharing on configured servers. */
(() => {
  'use strict';
  const KEY = 'today-table-mobile-v1';
  const seeds = window.TABLE_RECIPES, catalogue = window.TABLE_CATALOGUE, houseRecipes = (window.TABLE_HOUSE_RECIPES||[]).map(r=>({...r,house:true,external:false,sample:false})), publicRecipes = (window.TABLE_PUBLIC_RECIPES||[]).map(r=>({...r,public:true,external:false,sample:false,servings:null})), F = window.TableFamily, P = window.TablePantry, S = window.TableShopping, R = window.TableRecommendations;
  const blank = () => ({version: 1, recipes: [], entries: [], saved: [], selections:[], active: null, draft: {}, feedback: {}, family: F.empty(),pantry:P.empty(),shopping:[]});
  let state = blank(), readError = '', toastTimer, installPrompt, shelfTab = null;
  let notesMonth='',notesDay='',featuredKey='';
  let servings = 2, selectedCompare = 'soy-light', photoBusy = false;
  let compareIds = [], resultFilter = '전체', lastQuery = '', eaters = [], familyDraft = null, pantrySort=false, resultLimit=5;
  let pantryInput={name:'',quantity:''},stapleInput='',stapleUndo=null,stapleNew=null;
  let openingSpices=false;
  let shoppingInput='',shoppingNotice='',shoppingNoticeRecipe='';
  const shoppingSelected=new Set();
  let familyOpen=null, familyUndo=null;
  let pantryLimit=0;
  const foldedShelves=new Set();
  let pantryAdding=false,pantryEdit=null,pantryOpen=null,pantryUndo=null,bulkInput='',lastResults='results?q=콩나물밥';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const id = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const icons = {
    bowl:'<path d="M3 11h18c-.6 5-3.8 8-9 8s-8.4-3-9-8Zm6 10h6M6 8c2-2-1-3 1-5m4 5c2-2-1-3 1-5m4 5c2-2-1-3 1-5"/>',
    pantry:'<rect x="5" y="2.5" width="14" height="18.5" rx="2.5"/><path d="M5 10h14M8.5 6v1.2m0 6v3M8 21v1m8-1v1"/>',
    notes:'<rect x="3" y="4.7" width="18" height="16.5" rx="3"/><path d="M7.5 2.5v4m9-4v4M3 10h18m-13 4h1m3 0h1m3 0h.1M8 17.5h1m3 0h1"/>',
    recipes:'<path d="M12 6c-3-2-6-2.4-10-1v14c4-1.4 7-1 10 1 3-2 6-2.4 10-1V5c-4-1.4-7-1-10 1Zm0 0v14M6 9l2 .2M6 12l2 .2"/>',
    family:'<circle cx="9" cy="8" r="3.6"/><path d="M2 20v-.8c0-3 2.5-5 7-5s7 2 7 5v.8M16 4.8a3.4 3.4 0 0 1 0 6.6m2 3c2.7.6 4 2.4 4 5.1"/>',
    bag:'<path d="M5 7.7h14l1.3 11q.3 2.5-2.5 2.5H6.2q-2.8 0-2.5-2.5L5 7.7Z"/><path d="M8.5 10V6a3.5 3.5 0 0 1 7 0v4"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    fridge:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M5 10h14M8 5v2m0 6v4"/>',
    book:'<path d="M4 4h13a3 3 0 0 1 3 3v14H7a3 3 0 0 1-3-3V4Z"/><path d="M4 17h16M8 4v13m4-8h4m-4 4h4"/>',
    recipe:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6m-6 4h6m-6 4h3M3 7h4m-4 5h4m-4 5h4"/>',
    plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>',
    back:'<path d="m14 5-7 7 7 7"/>', chevron:'<path d="m9 5 7 7-7 7"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    people:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m3 9v-2a5 5 0 0 0-3-4"/>',
    bookmark:'<path d="M6 3h12v18l-6-4-6 4V3Z"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    soupPot:'<path fill="#a4ba99" d="M4.8 10.2h14.4v5.2a4 4 0 0 1-4 4H8.8a4 4 0 0 1-4-4z"/><path d="M4.5 11H2.8a1.5 1.5 0 0 0 0 3h2m14.7-3h1.7a1.5 1.5 0 0 1 0 3h-2M4 10.1h16M9.2 7c1.5-1.6-1.5-2 0-3.6m5.2 3.6c1.5-1.6-1.5-2 0-3.6"/>',
    sidePlate:'<path fill="#fff2d4" d="M8.2 4.3Q12 .7 15.8 4.3q4.8-.7 4.6 4.2 4 3.6.2 7.2.1 5-4.8 4.2-3.8 3.7-7.6 0-5 .8-4.8-4.2-3.6-3.6.2-7.2-.2-4.9 4.6-4.2Z"/><path d="M7.6 13.3q4.2 3.8 8.8-.5"/><path fill="#d78b49" d="M8.9 10.2q2.4-3.9 6.1-1.1-2.2 3.5-6.1 1.1Z"/>',
    riceBowl:'<path fill="#fff8e7" d="M4.4 10.8Q4 7.5 7.1 7q1-3.5 4.1-2.1 2.6-2.3 4.3.4 3.7-.4 3.9 3.2l.2 2.5Z"/><path fill="#a9bbd8" d="M3 10.5h18q-.8 6.8-7.1 8.7l.8 1.5H9.3l.8-1.5Q3.8 17.4 3 10.5Z"/><path d="M4 13h16m-10-5 .8-.4m4 .6.8.3"/>',
    pan:'<circle cx="10" cy="14" r="7"/><path d="m15 9 6-6m-1-1 2 2M7 3v2m4-3v3"/>',
    plate:'<circle cx="12" cy="12" r="7"/><path d="M2 3v6m-1-6v4q0 2 2 2V21m19-18v18m0-18q-4 2-4 8h4"/>',
    note:'<path d="M20 14v6H4V4h9m-3 10 1-4 8-8 3 3-8 8-4 1Z"/>',
    chain:'<path d="m9 15 6-6m-5-2 2-2a5 5 0 0 1 7 7l-2 2M7 10l-2 2a5 5 0 0 0 7 7l2-2"/>',
    close:'<path d="m6 6 12 12m0-12L6 18"/>',
    camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3V7Z"/><circle cx="12" cy="13" r="4"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
    smile:'<circle cx="12" cy="12" r="9"/><path d="M8 14q4 5 8 0M8 9h.01M16 9h.01"/>',
    neutral:'<circle cx="12" cy="12" r="9"/><path d="M8 15h8M8 9h.01M16 9h.01"/>',
    sad:'<circle cx="12" cy="12" r="9"/><path d="M8 16q4-5 8 0M8 9h.01M16 9h.01"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    spark:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
    trash:'<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>'
  };
  const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.recipe}</svg>`;
  const all = () => [...state.recipes, ...catalogue, ...houseRecipes, ...publicRecipes, ...seeds];
  // 국 / 반찬 / 한끼 요리. 공공 레시피는 원래 분류를 쓰고, 나머지는 이름으로 가늠한다.
  const courseOf = r => r.course || (/(국|찌개|탕|전골)$/.test(r.dish||r.title||'')?'국':/(조림|볶음|무침|나물|전|찜|구이|말이|김치|겉절이)$/.test(r.dish||r.title||'')?'반찬':'한끼');
  const tableware={국:'soupPot',반찬:'sidePlate',한끼:'riceBowl'};
  const COURSES=[['국','국'],['반찬','반찬'],['한끼','한끼 요리']];
  const recipe = rid => all().find(r => r.id === rid);
  const photo = r => (r.public&&/^https:\/\/www\.foodsafetykorea\.go\.kr\//.test(r.photo||'')?r.photo:'') || ['assets/soy-chicken.png','assets/sprout-rice-thumb.jpg','assets/sprout-beef.jpg','assets/sprout-radish.jpg','assets/sprout-dallae.jpg','assets/egg-rice.jpg','assets/soy-tofu.jpg','assets/seaweed-soup.jpg'].includes(r.photo) || /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(r.photo || '') ? r.photo : '';
  const localPublicPhotos = new Set(['fsk-37','fsk-137','fsk-873','fsk-216','fsk-329']);
  function thumbnail(r) {
    if (r.public && localPublicPhotos.has(r.id)) return 'assets/market/'+r.id+'.jpg';
    return r.sample || r.photo==='assets/soy-chicken.png' ? 'assets/soy-chicken-thumb.jpg' : photo(r);
  }
  const route = () => {
    const [page, query = ''] = (location.hash.slice(1) || 'home').split('?');
    return {page:page==='TD-01'?'home':page, params: new URLSearchParams(query)};
  };
  const go = path => { if (location.hash === `#${path}`) render(); else location.hash = path; };
  const latest = rid => state.entries.find(e => e.recipeId === rid);
  const date = value => new Intl.DateTimeFormat('ko-KR', {month:'long',day:'numeric'}).format(new Date(value));
  const ratingText = n => ({good:'또 해요',okay:'그럭저럭',poor:'다신 안 해요'}[n] || '기록했어요');
  const visText = key => ({private:'나만 보기',together:'함께 보기',public:'모두에게 공개'}[key] || '나만 보기');
  function selectionHistory(value) {
    const seen=new Set();
    return (Array.isArray(value)?value:[]).filter(x=>x&&typeof x.recipeId==='string'&&typeof x.selectedAt==='string'&&!Number.isNaN(Date.parse(x.selectedAt)))
      .sort((a,b)=>Date.parse(b.selectedAt)-Date.parse(a.selectedAt)).filter(x=>{if(seen.has(x.recipeId))return false;seen.add(x.recipeId);return true;})
      .slice(0,200).map(x=>({recipeId:x.recipeId,selectedAt:x.selectedAt}));
  }
  function previousChoice(found) {
    const history=selectionHistory([...selectionHistory(state.selections),...state.entries.map(e=>({recipeId:e.recipeId,selectedAt:e.date})),...(state.active?[{recipeId:state.active.recipeId,selectedAt:state.active.started}]:[])]);
    const choice=history.find(s=>found.some(item=>item.id===s.recipeId));
    return found.find(r=>r.id===choice?.recipeId);
  }
  function previousChoiceRow(r) {
    if(!r)return '';
    const blocked=F.assess(r,state.family,eaters).blocked;
    return `<a class="previous-choice ${blocked?'previous-choice-blocked':''}" href="${href('recipe',r.id)}"><span>지난번 선택</span><strong>${esc(r.title)}</strong>${blocked?`<span class="previous-warning">제외 재료 포함</span>`:''}${icon('chevron')}</a>`;
  }
  function validState(value) {
    return value?.version === 1 && Array.isArray(value.recipes) && Array.isArray(value.entries) && Array.isArray(value.saved)
      && value.recipes.every(r => typeof r.id === 'string' && typeof r.title === 'string' && Array.isArray(r.ingredients) && Array.isArray(r.steps) && r.steps.every(s => typeof s.text === 'string'))
      && value.entries.every(e => typeof e.id === 'string' && typeof e.title === 'string' && !Number.isNaN(Date.parse(e.date)) && Array.isArray(e.tags));
  }
  try {
    const stored = localStorage.getItem(KEY);
    if (stored) { const parsed = JSON.parse(stored); if (!validState(parsed)) throw new Error(); state = {...blank(), ...parsed, family:F.normalize(parsed.family),pantry:P.normalize(parsed.pantry),shopping:S.normalize(parsed.shopping),selections:selectionHistory(parsed.selections)}; }
  } catch { readError = '저장된 기록을 읽지 못했어요. 지금 기록이 지워질까 봐 저장을 멈췄어요. 브라우저 저장 권한을 확인해 주세요.'; }
  function toast(message) {
    const el = document.querySelector('#toast'); el.textContent = message; el.classList.add('visible');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('visible'), 3800);
  }
  function commit(patch) {
    if (readError) { toast(readError); return false; }
    const next = {...state, ...patch};
    try { localStorage.setItem(KEY, JSON.stringify(next)); state = next; window.TableSync?.changed(); return true; }
    catch { toast('저장 공간이 부족하거나 저장이 차단됐어요. 사진을 줄이거나 브라우저 설정을 확인해 주세요.'); return false; }
  }
  const href = (page, rid) => `#${page}?id=${encodeURIComponent(rid)}`;
  // 시간이 안 적힌 레시피는 메뉴 이름과 단계 수로 어림잡는다. 화면에는 뚝딱 / 30분쯤 / 1시간 넘게만 보여 준다.
  function estMinutes(r){
    if(Number.isFinite(r.minutes)&&r.minutes>0)return r.minutes;
    const t=String(r.dish||r.title||'').replace(/\s/g,'');
    const base=/(갈비찜|갈비구이|수육|보쌈|삼계탕|곰탕|곰국|사골국|전골|육개장|장조림|족발|닭볶음탕|찜닭)$/.test(t)?70
      :/(찜|조림)$/.test(t)&&!/계란찜|달걀찜/.test(t)?35
      :/(김밥|국수|죽|수제비|만두)/.test(t)?30
      :/(국|찌개|탕)$/.test(t)?25
      :/(무침|나물|겉절이|샐러드|계란찜|달걀찜|주먹밥|비빔밥|볶음밥|덮밥|토스트)/.test(t)?12
      :/(볶음|구이|전|부침)$/.test(t)?15:25;
    return base+Math.max(0,(r.steps?.length||0)-5)*3;
  }
  const paceLabel=r=>{const m=estMinutes(r);return m<=15?'뚝딱':m<=45?'30분쯤':'1시간 넘게';};
  const recipeTime=r=>r.timeLabel||(r.minutes?`${r.minutes}분${r.external?' 이내':''}`:r.public?paceLabel(r):'시간 미표기');
  const recipeServings=r=>r.servingsLabel||(r.servings?`${r.servings}인분`:'인분 미표기');
  const sourceLabel=r=>[r.sourceName,r.author&&r.author!==r.sourceName?r.author:'',r.sourceLanguage==='en'?'영문':''].filter(Boolean).join(' · ');
  function sourceBadge(r){return `<span class="source-monogram ${r.sourceType==='video'?'video':''}">${esc(r.sourceMark||'만')}</span><span>${esc(sourceLabel(r))}</span>`;}
  function meta(r) { return `<div class="meta"><span>${icon('clock')}${esc(recipeTime(r))}</span><span>${icon('people')}${esc(recipeServings(r))}</span><span>${esc(r.external?r.equipment:r.difficulty || '직접 등록')}</span></div>`; }
  function bookmark(r,menuIndex) { const saved = state.saved.includes(r.id); return `<button class="icon-button" data-action="bookmark" data-id="${esc(r.id)}"${menuIndex==null?'':` aria-describedby="menu-title-${menuIndex}"`} aria-label="${saved ? '저장 취소' : '레시피 저장'}" aria-pressed="${saved}">${icon('bookmark')}</button>`; }
  function empty(title, description, target = 'home', label = '요리 찾으러 가기') {
    return `<div class="empty"><div class="friend rice" aria-hidden="true"></div><h2>${esc(title)}</h2><p>${description}</p><a class="button primary" href="#${target}">${label}</a></div>`;
  }
  function eaterPicker(){
    const f=state.family;
    if(!f.members.length)return `<a class="family-summary compact" href="#family">${icon('people')}<div><strong>가족 입맛을 더하면</strong><p>피할 재료가 든 메뉴는 따로 보여드려요.</p></div>${icon('chevron')}</a>`;
    return `<div class="eaters"><div class="section-heading"><span>오늘 함께 먹는 사람${f.example?' · 예시':''}</span><a class="text-button" href="#family">기준 수정</a></div><div class="quick-search">${f.members.map(m=>`<button class="chip" data-action="eater" data-id="${esc(m.id)}" aria-pressed="${!eaters.length||eaters.includes(m.id)}">${icon(m.kind==='child'?'smile':'people')}${esc(m.name)}</button>`).join('')}</div></div>`;
  }
  function resultCard(r,blocked=false,note=''){
    const review=F.assess(r,state.family,eaters),selected=compareIds.includes(r.id);
    return `<article class="candidate ${blocked?'candidate-excluded':''}"><div class="candidate-source">${r.external?sourceBadge(r):`<span class="source-monogram">${r.public?'식':r.house?'한':r.sample?'예':'내'}</span><span>${r.public?'식품안전나라':r.house?'우리집 한끼 레시피':r.sample?'예시 레시피':'우리 집 레시피'}</span>`}</div>
      <a class="candidate-main" href="${href('recipe',r.id)}">${recipeImage(r)}<div class="candidate-copy"><h2>${esc(r.title)}</h2><p class="candidate-time">${icon('clock')}<strong>${esc(recipeTime(r))}</strong><span>${esc(r.public||r.house?COURSES.find(c=>c[0]===courseOf(r))[1]:r.equipment||r.difficulty||'직접 등록')}</span></p><p class="candidate-ingredients"><span>주요 재료</span>${(r.mainIngredients||r.ingredients.slice(0,3).map(i=>i.name)).map(esc).join(' · ')}</p></div></a>
      ${r.difference?`<p class="candidate-difference">${esc(r.difference)}</p>`:''}${note}${pantryMatch(r)}
      <div class="candidate-bottom">${review.blocked||review.members.some(m=>m.allergens.length)?`<span class="review-label ${review.blocked?'danger':''}">${icon('info')}${esc(review.label)}</span>`:'<span></span>'}${!blocked?`<button class="compare-toggle" data-action="toggle-compare" data-id="${esc(r.id)}" aria-pressed="${selected}" aria-label="${esc(r.title)} 비교 ${selected?'선택 해제':'선택'}">${icon(selected?'check':'plus')}${selected?'비교 선택됨':'비교할 레시피 선택'}</button>`:''}</div>
      ${review.blocked?`<p class="field-error">${review.conflicts.map(c=>`${esc(c.name)} · ${esc(c.allergen)}`).join(', ')}</p>`:''}</article>`;
  }
  function foodPhoto(kind, name, {source='', credit='', large=false, generate=true}={}) {
    const basic = window.FoodPhotos.preset(kind, name);
    const src = source || basic || window.FoodPhotos.basket;
    const caption = source ? credit : basic ? 'AI 예시' : '기본 이미지';
    const request = source || basic || !name ? '' : (generate ? 'data-generate-photo' : 'data-lookup-photo');
    const classes = kind === 'ingredient' ? 'market-item-photo' : 'recipe-thumb' + (large ? ' recipe-thumb-large' : '');
    return `<span class="${classes}" data-food-photo data-kind="${kind}" data-name="${esc(name)}" ${request}><img src="${esc(src)}" alt="${esc(caption==='기본 이미지'?'기본 장바구니 사진':name+' '+(caption||'사진'))}" loading="lazy" decoding="async">${kind==='dish'&&caption?`<span class="thumb-credit">${caption}</span>`:''}</span>`;
  }
  function recipeImage(r, {large=false,menu=false}={}) {
    const name = r.dish || r.title;
    // The wide home cards use the original dish photography where available.
    if (menu && r.external && thumbnail(r)) return foodPhoto('dish',name,{source:thumbnail(r),credit:'AI 예시'});
    if (!large && (menu || r.public)) {
      const sample = window.FoodPhotos.tableSample(name);
      const personalPhoto = !r.external && !r.public && !r.house && !r.sample && photo(r);
      if (sample && !personalPhoto) return foodPhoto('dish',name,{source:sample,credit:'AI 예시'});
    }
    // B-9 레시피: 사진이 없는 레시피는 큰 장바구니 기본 그림 대신 첫 화면과 같은 그릇 사진을 쓴다.
    if (large && !thumbnail(r) && !window.FoodPhotos.preset('dish',name)) {
      const sample = window.FoodPhotos.tableSample(name);
      if (sample) return foodPhoto('dish',name,{source:sample,credit:'AI 예시',large});
    }
    let owner = r;
    if (!thumbnail(r) && !window.FoodPhotos.preset('dish',name)) {
      const key = window.FoodPhotos.key(name);
      owner = all().find(other => window.FoodPhotos.key(other.dish || other.title) === key && thumbnail(other)) || r;
    }
    return foodPhoto('dish', name, {source:thumbnail(owner), credit:owner.sample||owner.external||owner.photo==='assets/soy-chicken.png'?'AI 예시':'', large});
  }
  function ingredientImage(name, generate=true) {
    return foodPhoto('ingredient', name, {generate});
  }
  function scanRow(i, n) {
    return `<li class="scan-product">
      <label class="scan-select"><input type="checkbox" id="scan-check-${n}" data-scan-index="${n}" data-scan-key="checked" ${i.checked?'checked':''} aria-label="${esc(i.name)} 넣기"></label>
      ${ingredientImage(i.name,i.checked)}
      <div class="scan-fields"><input class="input scan-name" data-scan-index="${n}" data-scan-key="name" maxlength="60" value="${esc(i.name)}" aria-label="재료 이름" autocomplete="off">
      <label class="scan-amount"><span>수량</span><input class="input scan-quantity" data-scan-index="${n}" data-scan-key="quantity" maxlength="60" value="${esc(i.quantity)}" placeholder="양" aria-label="${esc(i.name)} 양" autocomplete="off"></label></div></li>`;
  }
  function pantryMatch(r,full=false){
    const m=P.match(r,state.pantry);if(!m.configured)return full?`<a class="pantry-summary" href="#pantry">${icon('fridge')}<span><strong>냉장고 등록</strong></span>${icon('chevron')}</a>`:'';
    const list=items=>items.length?items.slice(0,full?100:3).map(esc).join(' · ')+(items.length>(full?100:3)?` 외 ${items.length-3}개`:''):'없음';
    return `<div class="pantry-match ${full?'pantry-match-full':''}">${full?'<div class="section-heading"><h2>냉장고와 비교</h2><a class="text-button" href="#pantry">수정</a></div>':''}<p class="pantry-have">${icon('check')}<span><strong>집에 있어요</strong> ${list(m.have)}</span></p><p><span><strong>더 챙겨요</strong> ${list(m.missing)}</span></p>${full?'<p class="help">일부 재료 이름 기준 · 전체 목록·분량·제품은 원문 확인</p>':''}</div>`;
  }
  let scan={status:'idle',items:[],message:''};
  const scanCount=()=>scan.items.filter(i=>i.checked&&P.key(i.name)).length;
  function scanBlock(){
    if(scan.status==='review'){
      const more=`<label for="pantry-photo" class="button secondary">사진 더 넣기</label>
        <input class="sr-only" id="pantry-photo" type="file" accept="image/*" multiple aria-label="사진 더 넣기, 한 번에 최대 5장">`;
      return `<section class="scan-review" aria-labelledby="scan-title">
        <h2 id="scan-title">${scan.source?esc(scan.source)+' 예시 주문':'사진에서 찾은 재료'} ${scan.items.length}개</h2>
        ${scan.message?`<p class="help" role="status">${esc(scan.message)}</p>`:''}
        <ul class="scan-list">${scan.items.map(scanRow).join('')}</ul>
        <button class="button primary" id="scan-apply" data-action="scan-apply" ${scanCount()?'':'disabled'}>${scanCount()}개 냉장고에 넣기</button>
        ${scan.source?'':more}
        <button class="text-button scan-cancel" data-action="scan-cancel">넣지 않기</button></section>`;
    }
    return `<span class="scan-entry scan-compact"><label for="pantry-photo" class="button yellow" id="scan-label">${icon('camera')}<span>사진<span class="scan-verb"> 넣기</span></span></label><input class="sr-only" id="pantry-photo" type="file" accept="image/*" multiple aria-label="영수증이나 주문 사진 선택, 한 번에 최대 5장"></span>`;
  }
  function freshLine(f){
    if(!f?.useBy)return '<span class="fresh">날짜 미입력</span>';
    const date=`${Number(f.useBy.slice(5,7))}월 ${Number(f.useBy.slice(8,10))}일`;
    return `<span class="fresh fresh-${f.state}">${f.guess?'예상 기한':'포장에 적힌 기한'} ${date}</span>`;
  }
  // 포장 날짜와 기존 추정값을 구분한다. 7일 이내에는 3일 이내도 포함한다.
  const dueWithin=(f,limit)=>Number.isFinite(f?.left)&&f.left>=0&&f.left<=limit;
  function expiryStamp(f){
    if(!Number.isFinite(f?.left))return '';
    const label=f.left<0?'기한 지남':f.left===0?'오늘':`D-${f.left}`;
    const tone=f.left<0?'past':f.left<=3?'soon':f.left<=7?'week':'later';
    return `<time class="expiry ${tone}" datetime="${esc(f.useBy)}" aria-label="${P.remainingLabel(f)}">${f.guess?'예상 ':''}${label}</time>`;
  }
  function priorityShelf(){
    // Dated food first. Items without a date and past dates stay accessible at the end.
    const order=({f})=>!Number.isFinite(f?.left)?Number.MAX_SAFE_INTEGER:f.left<0?Infinity:f.left;
    const items=P.shelfRows(state.pantry.ingredients).sort((a,b)=>order(a)-order(b));
    if(!items.length)return '';
    return `<section class="priority" aria-labelledby="priority-title">
      <div class="section-heading"><h2 id="priority-title">먼저 쓸 재료</h2><a href="#pantry" class="text-button">냉장고 ${icon('chevron')}</a></div>
      <div class="priority-items swipe-row">${items.map(({i,f})=>`<a href="${f?.left<0?'#pantry':'#results?q='+encodeURIComponent(i.name)}" aria-label="${esc(i.name)} · ${P.remainingLabel(f)} · ${f?.left<0?'냉장고':'레시피'}">
        ${ingredientImage(i.name,false)}<span class="priority-name">${esc(i.name)}</span>${expiryStamp(f)}</a>`).join('')}</div></section>`;
  }
  const SHELF_LABELS={upper:'상부칸',lower:'하부칸',freezer:'냉동',room:'실온'};
  function spiceCabinet(p,editing=false){
    const SE=window.TableSeasoning;
    const known=SE.ITEMS.filter(i=>SE.owned(p.staples,i.name));
    const custom=p.staples.filter(name=>!SE.find(name)).map(name=>({name})).reverse();
    const jars=[...custom,...known];
    if(!editing)return `${cabinetDoors(true,true)}
      <button type="button" class="spice-closed" data-action="pantry-tab" data-value="staples" aria-label="양념 관리 · ${p.staples.length}가지">
        <span class="door-caption"><strong>양념 찬장</strong><span>${p.staples.length}가지</span><small>AI 예시</small>관리 ${icon('chevron')}</span>
      </button>`;
    const items=jars.map(i=>{
      const name=esc(i.name);
      return `<button type="button" class="spice-shelf-item${stapleNew&&P.key(stapleNew)===P.key(i.name)?' spice-new':''}"
        data-action="staple" data-value="${name}" data-place="shelf" aria-label="${name} 빼기">
        ${SE.portrait(i)}<span>${name}</span></button>`;
    }).join('');
    return `<div class="spice-shelf editing">
      <div class="spice-shelf-head"><strong>담은 양념</strong><span>${jars.length}가지</span></div>
      <div class="spice-shelf-row swipe-row">${items||'<p class="spice-empty">담은 양념 없음</p>'}</div></div>`;
  }
  function orderDialog(){
    const shops=['마켓컬리','SSG.COM'];
    const rows=shops.map(shop=>window.TABLE_SAMPLE_ORDERS?.[shop]
      ?`<button type="button" class="order-shop" data-action="order-example" data-value="${shop}">${shop}<span>예시 주문 ${icon('chevron')}</span></button>`
      :`<div class="order-shop">${shop}<span>자동 연동 준비 중</span></div>`);
    return `<dialog id="order-dialog" aria-labelledby="order-title" closedby="any">
      <div class="section-heading"><h2 id="order-title">쇼핑몰 연동</h2>
      <button type="button" class="icon-button" aria-label="닫기" data-action="order-close">${icon('close')}</button></div>
      ${rows.join('')}
      <button type="button" class="button primary" data-action="order-photo">${icon('camera')}주문 내역 사진 넣기</button>
    </dialog>`;
  }
  function pantryLists(p){
    const now=new Date();
    const chip=({i,n,f})=>`<button type="button" class="fridge-chip" data-action="pantry-open" data-index="${n}"
      aria-expanded="${pantryOpen===P.key(i.name)}" aria-label="${esc(i.name)}" aria-describedby="expiry-${n}">
      ${ingredientImage(i.name)}
      <span class="fridge-name">${esc(i.name)}</span>
      <span class="fridge-tag">${expiryStamp(f)}</span>
      <span id="expiry-${n}" hidden>${P.remainingLabel(f)}</span></button>`;
    const panel=({i,n,f})=>{
      const current=P.placeOf(i)==='fridge'?P.fridgeShelf(i):P.placeOf(i);
      const editing=pantryEdit?.key===P.key(i.name);
      const removeLabel=f?.state==='over'?'버렸어요':'다 썼어요';
      return `<div class="fridge-panel"><div class="fridge-panel-head">
        <div><strong>${esc(i.name)}${i.quantity?` <span class="pantry-qty">${esc(i.quantity)}</span>`:''}</strong>${freshLine(f)}</div>
        ${editing?'':`<button class="icon-button" data-action="pantry-edit" data-index="${n}" aria-label="${esc(i.name)} 양·날짜 고치기">${icon('note')}</button>`}</div>
        ${editing?`<form id="pantry-edit-form">
          <label class="field" for="pantry-edit-quantity">${esc(i.name)} 남은 양</label>
          <input id="pantry-edit-quantity" class="input" maxlength="60" value="${esc(pantryEdit.quantity)}" placeholder="예) 반 모">
          <label class="field" for="pantry-edit-useby">포장에 적힌 날짜</label>
          <input id="pantry-edit-useby" class="input" type="date" value="${esc(pantryEdit.useBy||'')}">
          <button class="button outline" data-action="pantry-edit-cancel" type="button">취소</button>
          <button class="button primary" type="submit">저장</button></form>`:
        `<div class="fridge-place" role="group" aria-label="${esc(i.name)} 보관 장소">
          ${Object.entries(SHELF_LABELS).map(([v,label])=>`<button type="button" class="chip" data-action="pantry-place" data-index="${n}" data-value="${v}" aria-pressed="${current===v}">${label}</button>`).join('')}
        </div><button type="button" class="text-button" data-action="pantry-remove" data-index="${n}" aria-label="${esc(i.name)} ${removeLabel}">${removeLabel} ${icon('check')}</button>`}</div>`;
    };
    const all=P.shelfRows(p.ingredients,now).sort((a,b)=>(a.f?.left??Infinity)-(b.f?.left??Infinity));
    const filters=[[0,'전체'],[3,'3일 이내'],[7,'7일 이내']];
    const tabs=filters.map(([days,label])=>{
      const count=days?all.filter(x=>dueWithin(x.f,days)).length:all.length;
      return `<button type="button" data-action="due-filter" data-value="${days}" aria-pressed="${days===pantryLimit}">${label} <span>${count}</span></button>`;
    }).join('');
    const rows=pantryLimit?all.filter(x=>dueWithin(x.f,pantryLimit)) : all;
    const shelf=(id,title,list)=>{
      if(!list.length)return '';
      const open=list.find(x=>pantryOpen===P.key(x.i.name));
      const lines=[];
      for(let i=0;i<list.length;i+=4){
        const line=list.slice(i,i+4);
        lines.push(`<div class="fridge-chips">${line.map(chip).join('')}</div>`);
        if(open&&line.includes(open))lines.push(panel(open));
      }
      return `<section class="fridge-shelf fridge-comp-${id}" aria-labelledby="shelf-${id}">
        <h2 id="shelf-${id}"><button type="button" data-action="fold-shelf" data-value="${id}" aria-controls="shelf-rows-${id}" aria-expanded="${!foldedShelves.has(id)}">
          ${icon('fridge')}${title} <span>${list.length}</span>${icon('chevron')}</button></h2>
        <div id="shelf-rows-${id}" ${foldedShelves.has(id)?'hidden':''}>${lines.join('')}</div></section>`;
    };
    const at=v=>rows.filter(x=>P.placeOf(x.i)===v);
    const chilled=at('fridge');
    const cold=shelf('upper','상부칸',chilled.filter(x=>P.fridgeShelf(x.i)==='upper'))
      +shelf('lower','하부칸',chilled.filter(x=>P.fridgeShelf(x.i)==='lower'));
    const body=(cold?`<section aria-label="냉장실" class="chilled">${cold}</section>`:'')+shelf('freezer','냉동실',at('freezer'));
    return `<div class="fridge-unit" data-day="${P.today(now)}"><div class="expiry-filters" role="group" aria-label="남은 기한">${tabs}</div>
      ${body?`<div class="fridge">${body}</div>`:''}${shelf('room','찬장',at('room'))}
      ${rows.length?'':`<p class="empty-filter" role="status">기한이 ${pantryLimit}일 안에 끝나는 재료가 없어요.</p>`}</div>`;
  }
  function pantryAddForm(){
    return `<form id="pantry-form" class="pantry-add"><label class="field" for="pantry-name">재료 이름</label><div class="pantry-add-row"><input class="input" id="pantry-name" maxlength="600" value="${esc(pantryInput.name)}" placeholder="양파, 대파, 콩나물" required autocomplete="off"><button class="button primary" type="submit">넣기</button></div><p class="help">쉼표로 나누면 여러 개가 한 번에 들어가요.</p><p class="field-error" id="pantry-error" role="alert"></p></form>`;
  }
  function quickChips(keys){
    const left=P.QUICK.filter(n=>!keys.has(P.key(n)));
    return left.length?`<div class="pantry-quick"><h2 class="quiet-heading">자주 사는 재료</h2><div class="quick-search">${left.map(n=>`<button class="chip" data-action="pantry-quick" data-value="${n}">${icon('plus')}${n}</button>`).join('')}</div></div>`:'';
  }
  function staplesPage(p){
    const SE=window.TableSeasoning,friends=SE.ITEMS;
    const others=p.staples.filter(name=>!SE.find(name)).map(name=>({name})).reverse();
    const full=friends.every(i=>SE.owned(p.staples,i.name));
    const card=i=>{const on=SE.owned(p.staples,i.name);return `<button type="button" class="spice-card" data-action="staple" data-value="${esc(i.name)}" aria-pressed="${on}"><span class="spice-portrait">${SE.portrait(i)}<b aria-hidden="true">${on?icon('check'):icon('plus')}</b></span><span class="spice-name">${esc(i.name)}</span></button>`;};
    return `<div class="section-heading page-heading"><h1>양념 찬장</h1><button class="text-button" data-action="pantry-tab" data-value="ingredients">${icon('back')}냉장고로</button></div>
      ${spiceCabinet(p,true)}
      <div class="spice-bulk"><h2>자주 쓰는 양념</h2>
        ${stapleUndo?'<button type="button" class="text-button" data-action="staple-undo">되돌리기</button>':
          `<button type="button" class="text-button" data-action="staple-all" ${full?'disabled':''}>${full?'전체 선택됨':'한 번에 다 담기'}</button>`}
      </div>
      <div class="spice-grid">${friends.map(card).join('')}</div>
      ${others.length?`<h2 class="spice-group">직접 넣은 양념</h2><div class="spice-grid custom-spices">${others.map(card).join('')}</div>`:''}
      <form id="staple-form" class="custom-staple"><label class="field" for="staple-name">다른 양념 추가</label><div><input class="input" id="staple-name" maxlength="60" value="${esc(stapleInput)}" placeholder="올리브유" required autocomplete="off"><button class="icon-button" type="submit" aria-label="양념 추가">${icon('plus')}</button></div><p class="field-error" id="staple-error" role="alert"></p></form>`;
  }
  function cabinetDoors(spices,compact=false){
    const label=spices?'양념 찬장':'식재료 찬장';
    return `<div class="inlay${spices?' jars':''}${compact?' compact':''}">
      <div class="cabinet-art">
        <div id="cabinet-contents" class="cabinet-contents" role="region" aria-label="${label} 안쪽" inert></div>
        <button type="button" class="lacquer${spices?'':' moon-tide'}" data-action="peek" aria-label="${label} 열기" aria-expanded="false" aria-controls="cabinet-contents"></button>
      </div>
      <div class="inlay-caption">
        <small class="cabinet-caption">${spices?'모란과 나비':'달밤의 학'} · AI 예시</small>
        <div class="inlay-controls" hidden>
          <div class="shelf-pager" hidden><button type="button" data-action="previous-shelf" aria-label="이전 선반">${icon('chevron')}</button>
            <span aria-live="polite"></span><button type="button" data-action="next-shelf" aria-label="다음 선반">${icon('chevron')}</button></div>
          <button type="button" class="inlay-close" data-action="close-doors">문 닫기</button>
        </div>
      </div>
    </div>`;
  }
  function fillCabinet(box){
    const p=state.pantry, spices=box.classList.contains('jars'), size=spices?4:6;
    const list=spices?p.staples.map(name=>({i:{name}})):
      P.shelfRows(p.ingredients).sort((a,b)=>(a.f?.left??Infinity)-(b.f?.left??Infinity));
    const rail=box.querySelector('.cabinet-contents');
    if(!list.length){
      rail.innerHTML=`<div class="inlay-empty">${spices?'담아 둔 양념이 없어요':'담아 둔 재료가 없어요'}</div>`;
      return;
    }
    function item({i,f}){
      const name=esc(i.name);
      if(spices)return `<li>${window.TableSeasoning.portrait(i)}<strong>${name}</strong></li>`;
      return `<li>${ingredientImage(i.name,false)}<strong>${name}</strong>${i.quantity?`<span>${esc(i.quantity)}</span>`:''}
        <small${f?.left<=2?' class="soon"':''}>${P.remainingLabel(f)}</small></li>`;
    }
    const pages=Math.ceil(list.length/size);
    rail.innerHTML=Array.from({length:pages},(_,n)=>`<ul class="inlay-shelf" aria-label="${n+1}번째 선반">${list.slice(n*size,(n+1)*size).map(item).join('')}</ul>`).join('');
    if(!spices)window.FoodPhotos.observe(document.querySelector('#main'));
    if(pages===1)return;
    const pager=box.querySelector('.shelf-pager');
    pager.hidden=false;
    const update=()=>{
      const page=Math.round(rail.scrollLeft/rail.clientWidth)||0;
      pager.querySelector('span').textContent=`${page+1} / ${pages}`;
      pager.firstElementChild.disabled=page===0;
      pager.lastElementChild.disabled=page===pages-1;
    };
    rail.addEventListener('scroll',update,{passive:true});
    update();
  }
  function setDoors(box,open,byHand=false){
    if(!box||box.classList.contains('is-open')===open)return;
    const door=box.querySelector('.lacquer'), rail=box.querySelector('.cabinet-contents');
    if(open&&!rail.childElementCount)fillCabinet(box);
    box.classList.toggle('is-open',open);
    rail.inert=!open;
    door.inert=open;
    door.setAttribute('aria-expanded',String(open));
    box.querySelector('.inlay-controls').hidden=!open;
    box.querySelector('.cabinet-caption').hidden=open;
    const enter=box.closest('.cabinet')?.querySelector('.cabinet-enter');
    if(enter)enter.querySelector('span').textContent=open?enter.dataset.manage:enter.dataset.label;
    if(byHand)(open?box.querySelector('.inlay-close'):door).focus({preventScroll:true});
  }
  // Use genuine input, not initial layout, route scroll restoration or a stationary pointer.
  function approachCabinet(x,y,scrolling=false){
    const box=document.querySelector('.inlay:not(.is-open)');
    if(!box||document.querySelector('dialog[open]'))return;
    const rect=box.querySelector('.cabinet-art').getBoundingClientRect();
    if(rect.bottom<=0||rect.top>=innerHeight)return;
    const nearby=x>=rect.left-24&&x<=rect.right+24&&y>=rect.top-24&&y<=rect.bottom+12;
    if(!nearby)delete box.dataset.dismissed;
    if((nearby&&!box.dataset.dismissed)||(scrolling&&rect.top<innerHeight*.62&&rect.bottom>innerHeight*.24))setDoors(box,true);
  }
  document.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'||e.pointerType==='pen')approachCabinet(e.clientX,e.clientY);
  },{passive:true});
  document.addEventListener('wheel',e=>{
    if(e.ctrlKey||Math.abs(e.deltaY)<=1)return;
    markScrollIntent();
    approachCabinet(e.clientX,e.clientY,true);
  },{passive:true});
  let touchStart;
  document.addEventListener('touchstart',e=>{touchStart=e.touches.length===1?e.touches[0]:null;},{passive:true});
  document.addEventListener('touchmove',e=>{
    if(!touchStart||e.touches.length!==1)return;
    const point=e.touches[0];
    markScrollIntent();
    if(Math.hypot(point.clientX-touchStart.clientX,point.clientY-touchStart.clientY)>8)
      approachCabinet(point.clientX,point.clientY,Math.abs(point.clientY-touchStart.clientY)>8);
  },{passive:true});
  // A restored scroll position alone must never open the cabinet.
  let scrollIntent=0;
  function markScrollIntent(){scrollIntent=performance.now()+1250;}
  document.addEventListener('keydown',e=>{
    if(['PageDown','PageUp','ArrowDown','ArrowUp',' '].includes(e.key))markScrollIntent();
  });
  window.addEventListener('scroll',()=>{
    if(scrollY>0&&performance.now()<scrollIntent)approachCabinet(-100,-100,true);
  },{passive:true});
  window.addEventListener('pageshow',e=>{if(e.persisted)setDoors(document.querySelector('.inlay'),false);});
  function cabinetPage(){
    const p=state.pantry, spices=route().params.get('tab')==='spices';
    const rows=P.shelfRows(p.ingredients).sort((a,b)=>(a.f?.left??Infinity)-(b.f?.left??Infinity));
    const first=rows.slice(0,spices?4:2).map(({i,f})=>{
      const href=f?.left<0?'#pantry':'#results?q='+encodeURIComponent(i.name);
      return `<a class="cabinet-row" href="${href}">${ingredientImage(i.name,false)}<strong>${esc(i.name)}</strong>
        ${spices?`<span>${esc(i.quantity)}</span>`:''}<small>${P.remainingLabel(f)}</small>${icon('chevron')}</a>`;
    }).join('');
    const label=spices?'양념 찬장 열기':'찬장 열기';
    const action=spices?'pantry-tab':'cabinet-open';
    return `<section class="cabinet" data-day="${P.today()}">
      <h1 class="sr-only">우리집 냉장고</h1>
      <nav class="cabinet-tabs" aria-label="찬장 선택">
        <a href="#cabinet" ${spices?'':'aria-current="page"'}>식재료 <span>${p.ingredients.length}</span></a>
        <a href="#cabinet?tab=spices" ${spices?'aria-current="page"':''}>양념 찬장 <span>${p.staples.length}</span></a>
      </nav>
      ${cabinetDoors(spices)}
      <div class="cabinet-first">${first?`<h2>먼저 쓸 재료</h2>${first}`:`<button type="button" data-action="cabinet-add">${icon('plus')} 첫 재료 넣기</button>`}</div>
      <button type="button" class="cabinet-enter" data-action="${action}" data-value="staples" data-label="${label}" data-manage="${spices?'양념 관리':'재료 관리'}"><span>${label}</span> ${icon('chevron')}</button>
    </section>`;
  }
  function pantryPage(){
    const p=state.pantry,keys=new Set(P.names(p).map(P.key));
    if(route().params.get('tab')==='staples')return staplesPage(p);
    const connect=`<button type="button" class="shop-link" data-action="order-open" aria-label="쇼핑몰 연동" aria-haspopup="dialog" aria-controls="order-dialog">${icon('chain')}연동</button>`;
    const has=p.ingredients.length>0,review=scan.status==='review';
    if(scan.status==='busy')return `<h1>우리집 냉장고</h1><section class="scan-progress" aria-labelledby="scan-progress-title">
      <img src="assets/market/basket.jpg" alt=""><h2 id="scan-progress-title">재료를 찾고 있어요</h2>
      <p role="status">${esc(scan.message)}</p><progress aria-label="읽은 사진" ${scan.current>1?`value="${scan.current-1}"`:''} max="${scan.total}" ></progress>
      <input class="sr-only" id="pantry-photo" type="file" multiple disabled aria-label="사진 읽는 중"></section>`;
    if(review)return `<div class="section-heading page-heading"><h1>우리집 냉장고</h1></div>${scanBlock()}`;
    const undo=pantryUndo?`<div class="undo-row" role="status"><span>${esc(pantryUndo.item.name)} 뺐어요</span><button class="text-button" data-action="pantry-undo">되돌리기</button></div>`:'';
    const empty=`<div class="pantry-start"><p class="pantry-start-title">냉장고가 비어 있어요</p>
      <p class="help">영수증·주문 사진 최대 5장</p></div>`;
    return `<div class="section-heading page-heading"><h1>우리집 냉장고</h1>
      <div class="pantry-actions">${connect}${scanBlock()}
        <button class="button secondary pantry-add-toggle" data-action="${pantryAdding?'pantry-add-close':'pantry-add-open'}" aria-expanded="${pantryAdding}">
          ${icon(pantryAdding?'close':'plus')}<span class="sr-only">${pantryAdding?'닫기':'직접 적기'}</span>
        </button>
      </div></div>${orderDialog()}
      ${scan.message?`<p class="help" role="status">${esc(scan.message)}</p>`:''}
      ${pantryAdding?`${pantryAddForm()}${quickChips(keys)}`:''}
      ${undo}${spiceCabinet(p)}
      ${has?pantryLists(p):pantryAdding?'':empty+quickChips(keys)}
      ${shoppingCart()}
      ${has?`<button class="button yellow section" data-action="pantry-search">${icon('search')}이 재료로 뭐 해 먹지</button>`:''}`;
  }
  function shoppingCart(){
    const list=S.normalize(state.shopping),names=list.slice(0,3).map(i=>esc(i.name)).join(' · ');
    return `<a class="shopping-cart" href="#shopping"><span><strong>장볼 것 ${list.length}</strong>${names?`<small>${names}</small>`:''}</span>${icon('chevron')}</a>`;
  }
  function shoppingPage(){
    const list=S.normalize(state.shopping),keys=new Set(list.map(i=>P.key(i.name)));
    for(const key of [...shoppingSelected])if(!keys.has(key))shoppingSelected.delete(key);
    const selectedCount=list.filter(i=>shoppingSelected.has(P.key(i.name))).length;
    const rows=list.map(item=>{
      const key=P.key(item.name),checked=shoppingSelected.has(key),type=Math.min(P.foodType(item.name),P.KINDS.length-1),[kind,label]=P.KINDS[type];
      return `<li class="shopping-item kind-${kind}"><label class="shopping-select"><input type="checkbox" data-action="shopping-select" data-name="${esc(item.name)}" ${checked?'checked':''} aria-label="${esc(item.name)} 샀어요 표시"><span aria-hidden="true"></span></label><span class="shopping-copy"><strong>${esc(item.name)}</strong><small>${esc(item.for||'직접 적음')}</small></span><span class="shopping-kind">${esc(label)}</span><button type="button" class="shopping-remove" data-action="shopping-remove" data-name="${esc(item.name)}" aria-label="${esc(item.name)} 장보기 목록에서 빼기">${icon('trash')}</button></li>`;
    }).join('');
    return `<div class="section-heading page-heading"><h1>장볼 것 ${list.length}</h1></div>
      ${list.length?`<ul class="shopping-list">${rows}</ul>`:`<div class="shopping-empty"><i class="friend onion" aria-hidden="true"></i><p>장볼 것이 없어요</p></div>`}
      <form id="shopping-form" class="shopping-form"><label class="sr-only" for="shopping-name">더 살 것 적기</label><input id="shopping-name" name="items" class="input" maxlength="600" value="${esc(shoppingInput)}" placeholder="더 살 것 적기" autocomplete="off" required><button class="button primary" type="submit">담기</button></form><p class="help shopping-help">쉼표로 여러 재료를 한 번에 담을 수 있어요.</p>
      <div class="cta-dock shopping-cta"><button type="button" class="button primary" data-action="shopping-bought" ${selectedCount?'':'disabled'}>${selectedCount?`고른 ${selectedCount}개 샀어요 · 냉장고에 넣기`:'산 재료를 골라 주세요'}</button></div>`;
  }
  function webSearch(query){
    return `<section class="web-search section"><h2>${findRecipes(query).length?'더 찾아보기':'검색 결과 없음'}</h2><a class="external-search" href="https://www.10000recipe.com/recipe/list.html?q=${encodeURIComponent(query)}" target="_blank" rel="noopener noreferrer"><span class="source-monogram">만</span><span><strong>만개의레시피</strong><small>${esc(query)} 레시피 검색</small></span>${icon('chevron')}</a><a class="external-search" href="https://www.youtube.com/results?search_query=${encodeURIComponent(query+' 레시피')}" target="_blank" rel="noopener noreferrer"><span class="source-monogram video">동</span><span><strong>YouTube</strong><small>YouTube에서 조리 과정 보기</small></span>${icon('chevron')}</a></section>`;
  }
  function safetyPanel(r){
    const a=F.assess(r,state.family,eaters),s=a.signals;
    return `<section class="ingredient-review section"><div class="section-heading"><h2>알레르기 확인</h2><a class="text-button" href="#family">수정</a></div>
      ${a.blocked?`<div class="notice allergy-alert"><strong>설정한 제외 재료가 들어 있어요</strong><p>${a.conflicts.map(c=>`${esc(c.name)}: ${esc(c.allergen)}`).join(' · ')}</p></div>`:''}
      ${a.unknown?'<p class="review-note">알레르기 아직 안 적음</p>':''}
      <dl class="review-facts"><div><dt>확인된 재료 단서</dt><dd>${s.contains.length?s.contains.map(esc).join(' · '):'확인된 게 없어요'}</dd></div><div><dt>제품 표시 확인</dt><dd>${s.check.length?s.check.map(esc).join(' · '):'소스·가공식품의 전체 표시'}</dd></div><div><dt>아직 모르는 것</dt><dd>전체 성분 · 제조 과정 · 조리 중 교차접촉</dd></div></dl>
      <p class="help">미표기는 안전을 뜻하지 않아요. 전체 재료·제품 표시를 확인해 주세요.</p>
      ${state.family.members.some(m=>m.kind==='child')?'<div class="notice section"><strong>키즈 한 끼로 함께 먹을 때</strong><p>이 원문은 어린이 식사로 검수되지 않았어요. 아이가 먹기 편한 재료·크기·양념인지 보호자가 확인해 주세요.</p></div>':''}
      <details class="review-guidance"><summary>알레르기 정보는 어떻게 보나요?</summary><p>레시피에 적힌 재료와 실제 사용하는 제품의 표시를 함께 확인해요. 조리도구나 다른 음식에서 알레르기 유발 성분이 옮겨오는 경우도 있어요.</p><a class="source-link" href="https://www.foodsafetykorea.go.kr/portal/board/boardDetail.do?bbs_no=bbs001&menu_grp=MENU_NEW01&menu_no=3120&ntctxt_no=1091412" target="_blank" rel="noopener">식품안전나라 · 표시 확인</a><br><a class="source-link" href="https://www.foodallergy.org/resources/avoiding-cross-contact" target="_blank" rel="noopener">FARE · 교차접촉 안내</a></details></section>`;
  }
  function externalDetail(r){
    const blocked=F.assess(r,state.family,eaters).blocked,previous=latest(r.id);
    return `${recipeImage(r,{large:true})}<div class="candidate-source">${sourceBadge(r)}</div><div class="detail-title"><h1>${esc(r.title)}</h1>${bookmark(r)}</div><p class="lead">${esc(r.description)}</p>${meta(r)}
      ${previous?`<a href="${href('entry',previous.id)}" class="note-teaser">${icon('book')}<div><strong>지난번 메모</strong><p>${esc(previous.next||advice(previous))}</p></div></a>`:''}
      ${pantryMatch(r,true)}
      <div class="source-reference"><span>원문 제목</span><p>${esc(r.sourceTitle)}</p><a class="button primary" href="${esc(r.source)}" target="_blank" rel="noopener noreferrer">${r.sourceType==='video'?'원본 영상 보기':'원문 레시피 열기'}</a><p class="help">전체 분량·순서는 원문 확인</p></div>
      <section class="section"><h2>조리 방식</h2><p class="lead">${esc(r.tip)}</p><div class="pills"><span class="pill">${esc(r.technique)}</span><span class="pill">${esc(r.effort)}</span></div></section>
      ${eaterPicker()}${safetyPanel(r)}
      <section class="section"><h2>함께 확인할 재료</h2><p class="help">확인된 일부 재료</p><div class="ingredient-chips">${r.ingredients.map(i=>`<span>${esc(i.name)}</span>`).join('')}</div></section>

      <div class="cta-dock"><button class="button yellow" data-action="start" data-id="${esc(r.id)}" ${blocked?'disabled':''}>${blocked?'제외 재료가 있어 선택할 수 없어요':'이 레시피 선택하고 기록하기'}</button></div><p class="source-footnote">${esc(r.checkedAt)} ${r.sourceType==='video'?'영상 설명 확인':'원문 확인'}</p>`;
  }
  function getFamilyDraft(){
    if(!familyDraft)familyDraft=structuredClone(state.family.members.length?state.family:{...F.empty(),members:[{id:'me',name:'나',kind:'adult',age:null,allergens:[],allergyStatus:'unknown',note:''},{id:'partner',name:'배우자',kind:'adult',age:null,allergens:[],allergyStatus:'unknown',note:''},{id:'child',name:'아이',kind:'child',age:7,allergens:[],allergyStatus:'unknown',note:''}]});
    return familyDraft;
  }
  function updateFamilyField(input){
    const f=getFamilyDraft();
    if(input.dataset.familyKey){f[input.dataset.familyKey]=input.dataset.familyKey==='maxMinutes'?Number(input.value):input.value;return;}
    if(input.dataset.member!=null&&input.dataset.memberKey){
      const m=f.members[Number(input.dataset.member)],key=input.dataset.memberKey;
      m[key]=key==='age'?(input.value===''?null:Number(input.value)):input.value;
      if(key==='allergyStatus'&&input.value!=='specified')m.allergens=[];
      if(key==='kind'&&input.value==='adult')m.age=null;
    }
  }
  async function sharePreview(native){
    const url=location.origin==='https://our-table.fly.dev'?'https://our-table.fly.dev/#tour':'https://today-table-mobile-hw-1207.eongyeonglee95.chatgpt.site/#tour';
    const status=document.querySelector('#share-status');
    try{
      if(native&&navigator.share){await navigator.share({title:'우리집 한끼',text:'오늘 뭐 먹을지 같이 정해요.',url});if(status)status.textContent='공유 화면을 열었어요.';}
      else{await navigator.clipboard.writeText(url);toast('주소를 복사했어요.');if(status)status.textContent='받은 사람은 가족 암호를 넣어야 들어올 수 있어요.';}
    }catch(e){if(e.name==='AbortError')return;if(status)status.innerHTML=`자동 복사를 사용할 수 없어요. 아래 주소를 길게 눌러 복사해 주세요.<br><a class="source-link" href="${url}">${url}</a>`;}
  }
  function memberSummary(m){
    const kind=m.kind==='child'?`아이${m.age!=null?` · ${m.age}세`:''}`:'어른';
    const allergy=m.allergens.length?`${m.allergens.join('·')} 제외`:m.allergyStatus==='none'?'알려진 알레르기 없음':m.allergyStatus==='specified'?(m.note.trim()?'피할 재료 메모 있음':'피할 재료를 골라 주세요'):'알레르기 미입력';
    return `${kind} · ${allergy}`;
  }
  function portrait(i){
    const faces=[
      '<path d="M8 12v1m8-1v1m-8 3q4 5 8 0M5 8q3-1 5-4 1 3 8 4"/>',
      '<circle cx="7.5" cy="12" r="3.2"/><circle cx="16.5" cy="12" r="3.2"/><path d="M10.7 12h2.6M10 18q2 2 4 0"/>',
      '<path d="M6 12q1.8-2.6 3.6 0m4.8 0q1.8-2.6 3.6 0M8 16q4 5 8 0M9 6c1 2 6 1 5-2-1-3-6-.8-6 1"/>'
    ];
    return `<span class="member-avatar" aria-hidden="true"><svg viewBox="0 0 24 24">${faces[i%faces.length]}</svg></span>`;
  }
  function familyPage(){
    const f=getFamilyDraft();
    return `<h1>가족 입맛</h1>${f.example?'<p class="notice yellow section">실제 정보가 아닌 예시 가족이에요.</p>':''}
      <form id="family-form" class="registration-form" novalidate><p id="family-error" class="field-error" role="alert" tabindex="-1"></p>
      <div class="family-list">${f.members.map((m,i)=>`<section class="family-member">
      <button id="member-toggle-${i}" class="member-toggle" type="button" data-action="edit-member" data-index="${i}" aria-expanded="${familyOpen===m.id}" aria-controls="member-fields-${i}">${portrait(i)}<span><strong>${esc(m.name||'이름 입력')}</strong><small>${esc(memberSummary(m))}</small></span>${icon('chevron')}</button>
      <div class="member-fields" id="member-fields-${i}" ${familyOpen===m.id?'':'hidden'}>
      <div class="two-fields"><div><label class="field" for="member-name-${i}">부르는 이름</label><input class="input" id="member-name-${i}" data-member="${i}" data-member-key="name" maxlength="24" value="${esc(m.name)}" required></div><div><label class="field" for="member-kind-${i}">구성원</label><select class="input" id="member-kind-${i}" data-member="${i}" data-member-key="kind"><option value="adult" ${m.kind==='adult'?'selected':''}>어른</option><option value="child" ${m.kind==='child'?'selected':''}>아이</option></select></div></div>
      ${m.kind==='child'?`<label class="field" for="member-age-${i}">나이 <span>선택</span></label><input class="input" id="member-age-${i}" type="number" inputmode="numeric" min="0" max="17" placeholder="7" value="${m.age??''}" data-member="${i}" data-member-key="age">`:''}
      <label class="field" for="member-allergy-${i}">알레르기</label><select class="input" id="member-allergy-${i}" data-member="${i}" data-member-key="allergyStatus"><option value="unknown" ${m.allergyStatus==='unknown'?'selected':''}>아직 입력하지 않음</option><option value="none" ${m.allergyStatus==='none'?'selected':''}>알려진 알레르기 없음</option><option value="specified" ${m.allergyStatus==='specified'?'selected':''}>피할 재료 있음</option></select>
      ${m.allergyStatus==='specified'?`<div class="allergen-picker"><div class="taste-tags" role="group" aria-label="${esc(m.name||'가족')} 피할 재료">${F.ALLERGENS.map(a=>`<button type="button" class="chip" data-action="allergen" data-index="${i}" data-value="${a}" aria-pressed="${m.allergens.includes(a)}">${a}</button>`).join('')}</div><p class="help">목록에 없는 재료는 메모하고 원문에서 확인하세요.</p></div>`:''}
      <details class="member-note" ${m.note?'open':''}><summary>식사 메모 <span>선택</span></summary><label class="sr-only" for="member-note-${i}">${esc(m.name||'가족')} 식사 메모</label><textarea class="input" id="member-note-${i}" maxlength="500" data-member="${i}" data-member-key="note" placeholder="양념 따로 담기 등">${esc(m.note)}</textarea><p class="help">메모는 자동 제외에 사용하지 않아요.</p></details>
      <div class="member-actions"><button type="button" class="text-button muted" data-action="remove-member" data-index="${i}">가족 삭제</button><button type="button" class="text-button" data-action="member-done" data-index="${i}">접기</button></div></div></section>`).join('')}</div>
      ${familyUndo?`<div class="inline-undo" role="status"><span>${esc(familyUndo.member.name)} 삭제됨</span><button type="button" class="text-button" data-action="undo-member">되돌리기</button></div>`:''}
      <button type="button" class="text-button family-add" data-action="add-member" ${f.members.length>=6?'disabled':''}>${icon('plus')}함께 먹는 사람 추가</button>
      <details class="form-options family-options"><summary><span>요리 시간·도구<small>${f.maxMinutes===120?'시간 제한 없음':`${f.maxMinutes}분 안에`} · ${esc(f.equipment==='전체'?'모든 도구':f.equipment)}</small></span>${icon('chevron')}</summary><div class="two-fields"><div><label class="field" for="family-time">요리 시간</label><select class="input" id="family-time" data-family-key="maxMinutes">${[20,30,60,120].map(n=>`<option value="${n}" ${f.maxMinutes===n?'selected':''}>${n===120?'제한 없음':`${n}분 안에`}</option>`).join('')}</select></div><div><label class="field" for="family-equipment">조리도구</label><select class="input" id="family-equipment" data-family-key="equipment">${['전체','밥솥','냄비','팬'].map(v=>`<option ${f.equipment===v?'selected':''}>${v}</option>`).join('')}</select></div></div></details>
      <div class="registration-footer"><button class="button yellow" type="submit">가족 입맛 저장하기</button></div></form>
      <div class="family-links">
        <a href="#shopping">${icon('bag')}장볼 것<span>${state.shopping.length}개</span>${icon('chevron')}</a>
        <a href="#pantry">${icon('fridge')}냉장고<span>${state.pantry.ingredients.length}개</span>${icon('chevron')}</a>
        <a href="#about">${icon('info')}설치·백업${icon('chevron')}</a>
      </div>`;
  }
  function tour(){
    return `<h1>가족에게 알려주기</h1>
      <a class="tour-step" href="#family"><span>1</span><div><h2>가족 입맛</h2><p>피할 재료·시간·조리도구</p></div>${icon('chevron')}</a>
      <a class="tour-step" href="#results?q=콩나물밥"><span>2</span><div><h2>레시피 비교</h2><p>콩나물밥 ${catalogue.filter(r=>r.dish==='콩나물밥').length}가지</p></div>${icon('chevron')}</a>
      <a class="tour-step" href="#notes"><span>3</span><div><h2>요리 기록</h2><p>변경한 방법·다음번 메모</p></div>${icon('chevron')}</a>
      <p class="help section">주소를 보내고 가족 암호를 알려 주세요.</p>
      <div class="form-footer"><button class="button yellow" data-action="share-preview">${icon('people')}주소 보내기</button><button class="button secondary" data-action="copy-preview">링크 복사하기</button></div><p id="share-status" class="help" role="status"></p>`;
  }
  function rescueLine(item){
    const name=item.rescue?.[0];
    const it=name&&state.pantry.ingredients.find(i=>P.key(i.name)===P.key(name));
    const f=it&&P.freshness(it);
    return f?`${esc(it.name)} ${expiryStamp(f)}`:'';
  }

  function menuCard(item,index,featured=false){
    const r=item.recipe, course=courseOf(r), vessel=tableware[course]||'riceBowl';
    const due=featured?rescueLine(item):'';
    const have=featured&&!due?item.have.slice(0,3).map(k=>state.pantry.ingredients.find(i=>P.key(i.name)===k)?.name||k):[];
    const target=(r.public||r.house)&&item.count===1?`${href('recipe',r.id)}&from=home`:`#results?q=${encodeURIComponent(item.dish)}`;
    return `<a class="menu-card" href="${target}" aria-label="${esc(item.dish)} 레시피 보기" aria-describedby="menu-course-${index}">
      <span class="menu-visual" data-vessel="${vessel}" data-surface="${window.FoodPhotos.tableSurface(item.dish)}">${recipeImage(r,{menu:true})}<span id="menu-course-${index}" class="menu-category sr-only">${icon(vessel)}${esc(course)}</span></span>
      <div class="menu-info"><h2 id="menu-title-${index}">${esc(item.dish).replace(/(조림|미역국|볶음밥|비빔밥|(?:새콤|매콤)?무침|볶음|찌개|구이)$/,'<wbr>$1')}</h2>
      <p class="menu-time">${icon('clock')}${esc(recipeTime(r))}${r.servings?' · '+esc(r.servings)+'인분':''}</p>
      ${due?`<p class="menu-why">${due}</p>`:have.length?`<p class="menu-why">${have.map(esc).join(' · ')}</p>`:''}
      ${item.review.members.some(m=>m.allergens.length)?'<p class="menu-check">원문·제품 표시 확인</p>':''}
      </div></a>`;
  }
  function featuredDishes(items){
    const slides=items.map((item,i)=>`<div class="lead-dish" id="dish-${i}" data-key="${esc(item.key)}"
      role="group" aria-label="추천 ${i+1} / ${items.length}">${menuCard(item,i,true)}${bookmark(item.recipe,i)}</div>`);
    const buttons=items.map((item,i)=>`<button type="button" aria-controls="dish-${i}"
      aria-label="${i+1}번째 추천 · ${esc(item.dish)}" aria-pressed="${i===0}"></button>`);
    return `<div class="featured" role="group" aria-roledescription="슬라이드" aria-label="추천 요리">
      <div class="dish-track swipe-row">${slides.join('')}</div>
      ${items.length>1?`<div class="dish-pages">${buttons.join('')}</div>`:''}</div>`;
  }

  // Touchscreens and trackpads use native scrolling. A primary mouse drag also works on the HTML preview.
  function mouseSwipe(row,onDrop,includeButtons=false){
    let drag=null,moved=false;
    row.addEventListener('dragstart',e=>e.preventDefault());
    row.addEventListener('pointerdown',e=>{
      moved=false;
      if(e.pointerType!=='mouse'||e.button!==0||(!includeButtons&&e.target.closest('button'))||row.scrollWidth<=row.clientWidth)return;
      drag={x:e.clientX,y:e.clientY,left:row.scrollLeft};
    });
    row.addEventListener('pointermove',e=>{
      if(!drag||!(e.buttons&1))return;
      const distance=drag.x-e.clientX;
      if(!moved){
        if(Math.abs(distance)<6||Math.abs(distance)<Math.abs(drag.y-e.clientY))return;
        row.setPointerCapture(e.pointerId);
        moved=true;row.classList.add('dragging');
      }
      row.scrollLeft=drag.left+distance;
    });
    const release=e=>{
      if(moved&&drag){
        const distance=drag.x-e.clientX;
        row.classList.remove('dragging');
        onDrop?.(drag.left,distance);
      }
      drag=null;
    };
    row.addEventListener('pointerup',release);
    row.addEventListener('pointercancel',release);
    row.addEventListener('click',e=>{
      if(moved&&e.detail){e.preventDefault();e.stopPropagation();moved=false;}
    },true);
  }

  function connectHome(main){
    // A link to the current hash alone doesn't return to the top in Safari.
    document.querySelector('#header .brand').addEventListener('click',event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      window.scrollTo({top:0,behavior:'instant'});
    });
    const ingredients=main.querySelector('.priority-items');
    if(ingredients)mouseSwipe(ingredients);
    const track=main.querySelector('.dish-track');
    if(!track||track.childElementCount<2)return;
    const slides=[...track.children],pages=[...main.querySelectorAll('.dish-pages button')];
    const clamp=i=>Math.max(0,Math.min(slides.length-1,i));
    const index=left=>clamp(Math.round(left/track.clientWidth));
    let active=-1;
    const select=i=>{
      if(active===i)return;
      active=i;
      featuredKey=slides[i].dataset.key;
      pages.forEach((button,n)=>button.setAttribute('aria-pressed',String(n===i)));
    };
    const move=(i,instant=false)=>{
      const behavior=instant||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
      track.scrollTo({left:clamp(i)*track.clientWidth,behavior});
    };
    const initial=clamp(slides.findIndex(slide=>slide.dataset.key===featuredKey));
    select(initial);move(initial,true);
    pages.forEach((button,i)=>button.addEventListener('click',()=>{
      button.focus({preventScroll:true});
      move(i);
    }));
    track.addEventListener('scroll',()=>{
      if(track.isConnected&&track.clientWidth)select(index(track.scrollLeft));
    },{passive:true});
    main.querySelector('.featured').addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)||e.altKey||e.metaKey||e.ctrlKey)return;
      e.preventDefault();
      const i=clamp(e.key==='Home'?0:e.key==='End'?slides.length-1:index(track.scrollLeft)+(e.key==='ArrowLeft'?-1:1));
      const next=track.contains(e.target)?slides[i].querySelector(e.target.closest('button')?'button':'a'):pages[i];
      next.focus({preventScroll:true});move(i);
    });
    mouseSwipe(track,(left,dx)=>move(index(left)+(Math.abs(dx)>=32?Math.sign(dx):0)));
  }

  // 평일에는 1시간 넘게 걸리는 메뉴를 빼고, 토·일과 공휴일(대체공휴일 포함)에는 같이 추천한다. 해마다 목록을 늘린다.
  const HOLIDAYS=new Set(['2026-01-01','2026-02-16','2026-02-17','2026-02-18','2026-03-02','2026-05-05','2026-05-25','2026-06-03','2026-08-17','2026-09-24','2026-09-25','2026-09-28','2026-10-05','2026-10-09','2026-12-25','2027-01-01','2027-02-08','2027-02-09','2027-03-01','2027-05-05','2027-05-13','2027-08-16','2027-09-14','2027-09-15','2027-09-16','2027-10-04','2027-10-11','2027-12-27']);
  const weekend=()=>{const d=new Date(),k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;return [0,6].includes(d.getDay())||HOLIDAYS.has(k);};
  const under30=r=>Number.isFinite(r.minutes)&&r.minutes>0&&r.minutes<=30;
  function pickHomeMenus(ranked){
    // 냉장고 재료를 가장 많이 쓰는 메뉴를 맨 위로. 냉장고가 비었으면 그냥 1등.
    // 기한이 다가온 재료를 쓰는 메뉴가 있으면 그게 먼저.
    const threshold=Math.min(2,Math.max(0,...ranked.map(item=>item.have.length)));
    const top=ranked.find(item=>item.rescue?.length)||ranked.find(item=>item.have.length>=threshold);
    if(!top)return {lead:[],quick:[],more:[]};
    const ordered=[top,...ranked.filter(item=>item!==top)];
    const lead=ordered.slice(0,3),rest=ordered.slice(3);
    // Do not infer a time limit from a description or the number of steps.
    const timed=rest.filter(item=>under30(item.recipe));
    const quick=timed.slice(0,Math.min(4,timed.length-timed.length%2));
    const more=rest.filter(item=>!quick.includes(item)).slice(0,4-quick.length);
    // A timed dish may already be one of the three featured recipes.
    const moreLink=!quick.length&&(timed.length||lead.some(item=>under30(item.recipe)))?'30분 이내':'';
    return {lead,quick,more,moreLink};
  }
  function menuRow(items,offset,title,linkText){
    if(!items.length)return '';
    const viewAll=linkText?`<a class="text-button" href="#results?from=quick" aria-label="30분 이내 전체 보기">${linkText} ${icon('chevron')}</a>`:'';
    return `<div class="section-heading more-head"><h2>${title}</h2>${viewAll}</div>
      ${items.map((item,i)=>`<div class="mini-dish">${menuCard(item,offset+i)}${bookmark(item.recipe,offset+i)}</div>`).join('')}`;
  }
  function home() {
    const recent=state.entries[0],{lead,quick,more,moreLink}=pickHomeMenus(R.rank({recipes:all().filter(r=>(!r.public||r.everyday)&&(weekend()||estMinutes(r)<=45)),family:state.family,pantry:state.pantry,entries:state.entries,limit:Infinity}).items);
    const count=state.pantry.ingredients.length;
    const priority=priorityShelf();
    return `<div id="TD-01" data-day="${P.today()}"><h1 class="sr-only">오늘 뭐 먹지?</h1>
      <form class="search-form" id="search-form" hidden><label class="sr-only" for="search">만들고 싶은 요리나 재료</label><input id="search" name="query" type="search" maxlength="80" placeholder="요리나 재료 검색" required enterkeyhint="search" autocomplete="off"><button aria-label="레시피 찾기" type="submit">${icon('search')}</button></form>
      ${state.active?`<a class="resume-row" href="#cook">${icon('pan')}<span><strong>${esc(state.active.title)}</strong><small>${(state.active.step||0)+1}단계부터 계속</small></span>${icon('chevron')}</a>`:''}
      <section class="menu-section" aria-label="오늘의 추천 요리">
      ${lead.length?`<div class="home-feed">
        ${featuredDishes(lead)}
        ${priority}
        ${menuRow(quick,lead.length,'30분 이내','전체 보기')}
        ${menuRow(more,lead.length+quick.length,'다른 요리',moreLink)}</div>`:`<div class="notice"><p>우리 가족이 먹을 수 있는 메뉴가 아직 없어요.</p><a class="text-button" href="#family">가족 입맛 보기</a> · <a class="text-button" href="#create">내 레시피 등록 ${icon('plus')}</a></div>`}
      </section>
      ${count?`<button class="fridge-more" data-action="pantry-search">${icon('fridge')}냉장고 재료로 더 찾기 ${icon('chevron')}</button>`:''}
      ${recent?`<section class="section recent-cook"><div class="section-heading"><h2>최근 요리</h2><a class="text-button" href="#notes">전체 보기</a></div><a class="note-teaser" href="${href('entry',recent.id)}">${recipeImage(recent.recipeSnapshot||recipe(recent.recipeId)||{title:recent.title})}<div><strong>${esc(recent.title)}</strong><p>${esc(recent.next||advice(recent))}</p></div>${icon('chevron')}</a><button class="button secondary" data-action="recook" data-id="${esc(recent.id)}">${icon('pan')}다시 만들기</button></section>`:''}</div>`;
  }
  function findRecipes(query) {
    const q = query.replace(/\s/g, '').toLowerCase();
    return all().filter(r => /^(20|30)분$/.test(q) ? r.minutes!=null&&r.minutes<=Number(q.slice(0,-1)) : `${r.title}${r.dish}${(r.tags || []).join('')}${r.ingredients.map(i=>i.name).join('')}`.replace(/\s/g,'').toLowerCase().includes(q));
  }
  // A-3: fridge results in three groups — ready now, buy 1–2 things, the rest folded.
  function pantryGroups(list){
    const g=P.sortOut(list,state.pantry),names=a=>a.map(esc).join('·'),more=(rows,n)=>rows.length>n?`<button class="button secondary section" data-action="more-results">${Math.min(5,rows.length-n)}개 더 보기</button>`:'';
    const card=(row,note)=>resultCard(row.recipe,false,note);
    const ready=g.ready.slice(0,resultLimit).map(r=>card(r,r.check.length?`<p class="buy-line">양념 확인 ${names(r.check)}</p>`:'')).join('');
    const buy=g.buy.slice(0,resultLimit).map(r=>card(r,`<p class="buy-line buy-need">없는 재료 <strong>${names(r.toBuy)}</strong></p>`)).join('');
    const rest=g.rest.slice(0,10).map(r=>card(r,`<p class="buy-line">없는 재료 ${r.toBuy.length}가지</p>`)).join('');
    const head=(t,n)=>`<h2 class="pantry-group-title">${t} <span>${n}</span></h2>`;
    return `${g.ready.length?`<section class="pantry-group">${head('있는 재료로',g.ready.length)}${ready}${more(g.ready,resultLimit)}</section>`:''}
      ${g.buy.length?`<section class="pantry-group">${head('한두 가지만 사면',g.buy.length)}${buy}${g.ready.length>resultLimit?'':more(g.buy,resultLimit)}</section>`:''}
      ${g.rest.length?(g.ready.length||g.buy.length?`<details class="pantry-group pantry-rest"><summary>장 보고 나서 ${g.rest.length}</summary>${rest}</details>`:`<section class="pantry-group">${head('장 보고 나서',g.rest.length)}${rest}</section>`):''}`;
  }
  function results(params) {
    const fromPantry=params.get('from')==='pantry',quick=params.get('from')==='quick';
    const query=fromPantry||quick?'':params.get('q')||'콩나물밥',contextKey=fromPantry?'pantry':quick?'quick':query;
    if(lastQuery!==contextKey){lastQuery=contextKey;resultFilter='전체';compareIds=[];resultLimit=5;if(fromPantry)pantrySort=true;}
    lastResults=fromPantry?'results?from=pantry':quick?'results?from=quick':`results?q=${encodeURIComponent(query)}`;
    const found=fromPantry?P.usingIngredients(all(),state.pantry):quick?all().filter(r=>!r.sample&&under30(r)):findRecipes(query);
    const filtered=found.filter(r=>resultFilter==='전체'||(resultFilter==='30분 안에'?under30(r):r.equipment===resultFilter));
    const blocked=filtered.filter(r=>F.assess(r,state.family,eaters).blocked),matches=filtered.filter(r=>!F.assess(r,state.family,eaters).blocked);
    if(pantrySort&&P.names(state.pantry).length)matches.sort((a,b)=>{const x=P.match(a,state.pantry),y=P.match(b,state.pantry);return y.have.length-x.have.length||x.missing.length-y.missing.length;});
    const previous=previousChoice(found),alternatives=matches.filter(r=>r.id!==previous?.id),grouped=fromPantry&&alternatives.length>0,visible=grouped?alternatives:alternatives.slice(0,resultLimit);
    compareIds=compareIds.filter(rid=>visible.some(r=>r.id===rid));
    return `<div class="results-heading"><h1>${fromPantry?'냉털 메뉴':quick?'30분 이내':`“${esc(query)}” 레시피`}</h1>${fromPantry?'<p class="help">저장된 레시피에서 찾은 결과</p>':''}</div>
      <form id="search-form" class="search-form"><label class="sr-only" for="search">다른 요리 찾기</label><input id="search" name="query" type="search" value="${esc(query)}" placeholder="다른 요리 검색" maxlength="80" required><button type="submit" aria-label="레시피 찾기">${icon('search')}</button></form>
      ${previousChoiceRow(previous)}
      ${state.family.members.length?eaterPicker():`<a class="result-family" href="#family">${icon('people')}가족 입맛${icon('chevron')}</a>`}
      ${found.length?`<div class="filter-row" aria-label="조리 조건">${(quick?['전체','밥솥','냄비']:['전체','30분 안에','밥솥','냄비']).map(v=>`<button class="chip" data-action="result-filter" data-value="${v}" aria-pressed="${resultFilter===v}">${v}</button>`).join('')}</div><div class="result-count"><strong>${previous?'다른 레시피':'레시피'} ${visible.length}개</strong>${P.names(state.pantry).length?`<button class="pantry-sort text-button" data-action="pantry-sort" aria-pressed="${pantrySort}">${icon('fridge')}${pantrySort?'보유 재료 순':'내 재료 우선'}</button>`:'<a class="text-button" href="#pantry">냉장고</a>'}</div>`:''}
      ${blocked.length?`<div class="notice allergy-alert">제외 재료 포함 · ${blocked.length}개 제외</div>`:''}
      ${grouped?pantryGroups(alternatives):visible.map(r=>resultCard(r)).join('')}
      ${!grouped&&alternatives.length>visible.length?`<button class="button secondary section" data-action="more-results">다른 레시피 ${Math.min(5,alternatives.length-visible.length)}개 더 보기</button>`:''}
      ${found.length&&!visible.length?`<div class="notice section">${!matches.length&&blocked.length?'우리 가족이 먹을 수 있는 메뉴가 없어요.':previous?'이 조건의 다른 레시피는 아직 없어요.':'이 조건에 맞는 레시피가 없어요.'}</div>`:''}
      ${fromPantry&&!found.length?`<p class="pantry-empty">${state.pantry.ingredients.length?'이 재료가 들어간 레시피가 아직 없어요.':'냉장고에 재료를 추가해 주세요.'}</p><a class="button secondary" href="#pantry">재료 수정</a>`:''}
      ${blocked.some(r=>r.id!==previous?.id)?`<details class="excluded-list"><summary>피할 재료가 든 메뉴 ${blocked.filter(r=>r.id!==previous?.id).length}개 보기</summary>${blocked.filter(r=>r.id!==previous?.id).map(r=>resultCard(r,true)).join('')}</details>`:''}
      ${found.some(r=>r.external)?'<p class="source-footnote">직접 골라 둔 레시피</p>':''}
      ${fromPantry||quick?'':webSearch(query)}
      ${!found.length&&!fromPantry?`<a class="button secondary section" href="#create?title=${encodeURIComponent(query)}">내 레시피 등록</a>`:''}
      ${visible.length>1&&compareIds.length?`<div class="cta-dock compare-dock"><p aria-live="polite">${compareIds.length<2?'1개 더 선택해 주세요':'시간·재료·조리법을 나란히 보기'}</p><button class="button yellow" data-action="open-compare" ${compareIds.length<2?'disabled':''}>${icon('recipe')}선택한 ${compareIds.length}개 비교하기</button></div>`:''}${visible.length===3&&visible.every(r=>r.sample)?`<a class="text-button" href="#compare?ids=${visible.map(r=>encodeURIComponent(r.id)).join(',')}">3개 나란히 보기</a>`:''}`;
  }
  function compare(params) {
    let items = (params.get('ids') || seeds.map(r=>r.id).join(',')).split(',').map(recipe).filter(Boolean).slice(0,3);
    if (items.length < 2) items = seeds;
    if (!items.some(r=>r.id===selectedCompare)) selectedCompare=items[0].id;
    const chosen=items.find(r=>r.id===selectedCompare),external=items.some(r=>r.external);
    const rows=external?[['출처',r=>r.external?sourceLabel(r):'내 레시피'],['차이',r=>r.difference||r.description||'직접 등록'],['시간',recipeTime],['인분',recipeServings],['도구',r=>r.technique||'원문 확인'],['수고',r=>r.effort||'원문 확인'],['양념',r=>r.taste||'원문 확인'],['가족 입맛',r=>F.assess(r,state.family,eaters).label]]:[['시간',r=>r.minutes?`${r.minutes}분`:'미표기'],['인분',r=>r.servings?`${r.servings}인분`:'미표기'],['단맛',r=>r.sugar||'직접 확인'],['맛',r=>r.taste||'직접 기록'],['수고',r=>r.effort||'조리 순서 확인']];
    rows.splice(external?3:1,0,['주요 재료',r=>(r.mainIngredients||r.ingredients.slice(0,3).map(i=>i.name)).join(' · ')]);
    return `<h1>레시피 비교</h1>
      <div class="compare-wrap"><table class="compare-table"><caption>${external?'공개 원문에 표시된 조건 · 표기가 없는 값은 미표기':'각 레시피의 표기 인분 기준 · 예시 분석'}</caption><thead><tr><th scope="col">비교</th>${items.map(r=>`<th scope="col" class="${r.id===selectedCompare?'selected-col':''}">${esc(r.short || r.title)}</th>`).join('')}</tr></thead><tbody>${rows.map(([label,get])=>`<tr><th scope="row">${label}</th>${items.map(r=>`<td class="${r.id===selectedCompare?'selected-col':''}">${esc(get(r))}</td>`).join('')}</tr>`).join('')}<tr><th scope="row">선택</th>${items.map(r=>`<td class="${r.id===selectedCompare?'selected-col':''}"><button data-action="compare-select" data-id="${esc(r.id)}" aria-pressed="${r.id===selectedCompare}" aria-label="${esc(r.title)} 선택">${r.id===selectedCompare?'선택했어요':'고르기'}</button></td>`).join('')}</tr></tbody></table></div>
      <div class="compare-reason"><h2>${esc(chosen.short || chosen.title)}, 고를 때 볼 점</h2><p>${esc(chosen.tip || '재료와 순서를 보고 오늘 만들 만한지 확인해 보세요.')}</p></div>
      ${latest(chosen.id) ? `<div class="section notice green"><strong>지난번 내 기록도 참고해요</strong><p>${esc(advice(latest(chosen.id)))}</p></div>`:''}
      <div class="cta-dock"><a class="button primary" href="${href('recipe',chosen.id)}">고른 레시피 자세히 보기</a></div>`;
  }
  function detail(params) {
    const r=recipe(params.get('id')); if (!r) return notFound();
    if(r.external)return externalDetail(r);
    const previous=latest(r.id); const factor=servings / (r.servings||2);
    // B-9 레시피(Mela 고도화): 재료마다 집에 있는지 바로 표시한다. 그래서 "냉장고와 비교" 상자는 냉장고가 비었을 때 등록 링크만 남긴다.
    const owned=P.match(r,state.pantry), haveKeys=new Set(owned.have.map(P.key));
    return `${recipeImage(r,{large:true})}
      <div class="detail-title"><h1>${esc(r.title)}</h1>${bookmark(r)}</div>${r.public?(r.tip?`<p class="lead">${esc(r.tip)}</p>`:''):`<p class="lead">${esc(r.description||'내 손으로 적어둔 우리 집 레시피.')}</p>`}${r.public?'':r.house?`<div class="meta"><span>${icon('clock')}${esc(r.minutes?recipeTime(r):paceLabel(r))}</span><span>${icon('people')}${esc(recipeServings(r))}</span></div>`:meta(r)}
      <div class="pills"><span class="pill">${r.public?`식품안전나라 레시피 · ${COURSES.find(c=>c[0]===courseOf(r))[1]}`:r.house?`우리집 한끼 레시피 · ${COURSES.find(c=>c[0]===courseOf(r))[1]}`:r.sample?'예시 레시피 · AI가 만든 사진':'우리 집 레시피'}</span></div>
      ${previous ? `<a href="${href('entry',previous.id)}" class="note-teaser">${icon('book')}<div><strong>지난번에 이렇게 남겼어요</strong><p>${esc(previous.next||advice(previous))}</p></div></a>`:''}
      <section class="section"><div class="section-heading"><h2>준비할 재료${owned.configured?` <span class="ing-count">${owned.total}개 중 ${owned.have.length}개 있어요</span>`:''}</h2>${r.public?'':`<div class="servings"><button data-action="servings" data-delta="-1" aria-label="인분 줄이기" ${servings<=1?'disabled':''}>${icon('minus')}</button><output aria-live="polite">${servings}인분</output><button data-action="servings" data-delta="1" aria-label="인분 늘리기" ${servings>=8?'disabled':''}>${icon('plus')}</button></div>`}</div>
      ${r.sample||r.house ? '' : r.public ? '<p class="help">분량은 원래 레시피에 적힌 그대로예요. 대개 1인분이에요.</p>' : '<p class="help">직접 적은 재료의 분량은 자동 환산하지 않아요. 필요한 만큼 조절해 주세요.</p>'}
      <ul class="ingredients">${r.ingredients.map(i=>{const k=P.key(i.name),known=owned.configured&&k&&!['물','생수'].includes(k),present=known&&haveKeys.has(k),buyable=k&&!['물','생수'].includes(k)&&!present,mark=known?(present?'has':'no'):'';return `<li${mark?` class="ing-${mark}"`:''}><span class="ingredient-name">${mark?`<span class="sr-only">${mark==='has'?'있어요':'없어요'} </span>`:''}${esc(i.name)}</span><span class="ingredient-amount">${i.amount ? `${Number((i.amount*factor).toFixed(2))}${esc(i.unit)}` : esc(i.quantity||'')}</span>${buyable?(S.has(state.shopping,i.name)?`<a class="shopping-added" href="#shopping">담았어요</a>`:`<button type="button" class="shopping-add-button" data-action="shopping-add" data-name="${esc(i.name)}" data-title="${esc(r.title)}">+ 장보기</button>`):''}</li>`;}).join('')}</ul>
      ${owned.configured&&owned.missing.some(n=>!S.has(state.shopping,n))?`<button type="button" class="button secondary shopping-add-all" data-action="shopping-add-all" data-title="${esc(r.title)}">없는 재료 ${owned.missing.filter(n=>!S.has(state.shopping,n)).length}개 모두 장보기에 담기</button>`:''}
      ${!owned.configured?'<p class="help shopping-unknown">냉장고 재료를 아직 확인하지 않았어요. 필요한 재료만 골라 담아 주세요.</p>':''}</section>
      <section class="section"><h2>만드는 순서</h2><ol class="steps-list">${r.steps.map(s=>`<li><div><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div></li>`).join('')}</ol></section>
      ${r.source ? `<p class="small section">참고한 원문 <a class="source-link" href="${esc(safeUrl(r.source))}" target="_blank" rel="noopener noreferrer">링크 열기</a></p>` : ''}
      ${r.public ? '<p class="small section">출처: 식품의약품안전처 식품안전나라 조리식품의 레시피 DB</p>' : r.house ? '<p class="small section">우리집 한끼가 직접 쓴 레시피예요. 불 세기와 익힘은 집 냄비에 맞춰 봐 주세요.</p>' : r.sample ? '<p class="small section">예시 레시피예요. 만들기 전에 재료와 익힘 상태를 확인해 주세요.</p>' : '<p class="small section">가족만 봐요.</p>'}
      ${owned.configured?'':pantryMatch(r,true)}${safetyPanel(r)}
      <div class="cta-dock">${shoppingNotice&&shoppingNoticeRecipe===r.id?`<div class="shopping-notice" role="status"><span>${esc(shoppingNotice)}</span><a href="#shopping">장보기 보기</a></div>`:''}<button class="button primary" data-action="start" data-id="${esc(r.id)}" ${F.assess(r,state.family,eaters).blocked?'disabled':''}>${icon('pan')}${F.assess(r,state.family,eaters).blocked?'제외 재료가 있어 선택할 수 없어요':previous?'지난 기록 참고해서 다시 만들기':'이 레시피로 만들기'}</button></div>
      ${!r.sample&&!r.public&&!r.house?`<a class="button secondary" href="#create?edit=${encodeURIComponent(r.id)}">레시피 수정하기</a>`:''}`;
  }
  function cook() {
    const a=state.active; if (!a) return empty('지금 만들고 있는 요리가 없어요','마음에 드는 레시피를 고르면<br>한 단계씩 따라 하면 돼요.');
    const r=a.recipeSnapshot || recipe(a.recipeId); if (!r) return notFound();
    if(F.assess(r,state.family,a.eaters||[]).blocked)return `<h1>가족 입맛을<br>다시 확인해 주세요.</h1>${safetyPanel(r)}<a class="button primary section" href="#results?q=${encodeURIComponent(r.dish||r.title)}">다른 메뉴 보기</a><a class="button secondary" href="#feedback">이미 만든 요리 기록하기</a>`;
    const index=Math.min(Math.max(a.step||0,0),r.steps.length-1), step=r.steps[index];
    const previous=Object.hasOwn(a,'referenceEntry')?a.referenceEntry:latest(a.recipeId);
    return `<div class="progress-header"><span>${esc(a.title)} · ${a.servings}인분</span><span>${index+1} / ${r.steps.length}</span></div><div class="progress-track" aria-label="${r.steps.length}단계 중 ${index+1}단계">${r.steps.map((_,i)=>`<span class="${i<=index?'done':''}"></span>`).join('')}</div>
      ${previous && index===0?`<div class="notice yellow section"><strong>이번에는 이렇게 해봐요</strong><p>${esc(previous.next||advice(previous))}</p></div>`:''}
      ${r.external?`<a class="button outline section" href="${esc(safeUrl(r.source))}" target="_blank" rel="noopener noreferrer">고른 원문 레시피 열기</a><p class="help">아래는 나의 요리 기록 순서예요. 실제 조리법은 원문에서 확인해요.</p>`:''}
      <section class="cooking-step"><h1>${esc(step.title)}</h1><p>${esc(step.text)}</p></section>
      <details class="notice"><summary>재료 다시 보기</summary><ul class="ingredients">${r.ingredients.map(i=>`<li><span>${esc(i.name)}</span><span>${i.amount?`${Number((i.amount*a.servings/r.servings).toFixed(2))}${esc(i.unit)}`:esc(i.quantity||'')}</span></li>`).join('')}</ul></details>
      <label class="field" for="actual">레시피와 다르게 했나요? <span>선택</span></label><textarea id="actual" class="input" maxlength="2000" placeholder="예: 설탕은 반만, 대파 대신 양파를 넣었어요.">${esc(a.actual||'')}</textarea><p class="help" id="actual-status"></p>
      <div class="step-controls"><button class="button secondary" data-action="step" data-delta="-1" ${index===0?'disabled':''}>이전 단계</button>${index===r.steps.length-1?'<a class="button yellow" href="#feedback">다 만들었어요</a>':'<button class="button primary" data-action="step" data-delta="1">다음 단계</button>'}</div>
      <p class="small section">중간에 나가도 여기서 이어서 하면 돼요.</p>`;
  }
  const tasteOptions=['간이 딱 좋아요','조금 달아요','조금 짜요','싱거워요','식감이 아쉬워요'];
  // Fridge items this dish used, so they can come out of the fridge after the meal.
  function usedItems(){
    const a=state.active;if(!a)return [];
    const r=a.recipeSnapshot||recipe(a.recipeId),wanted=new Set((r?.ingredients||[]).map(i=>P.key(i?.name)).filter(Boolean));
    return state.pantry.ingredients.filter(i=>wanted.has(P.key(i.name)));
  }
  function useUpSection(){
    const items=usedItems(),use=state.feedback.pantryUse||{},left=state.feedback.pantryLeft||{};if(!items.length)return '';
    return `<fieldset class="form-section use-up"><legend class="field-label">냉장고 비우기 <span>다 쓴 재료만 눌러요</span></legend><ul class="use-list">${items.map(i=>{const k=P.key(i.name),kept=use[k]==='left',gone=use[k]==='used';return `<li><div class="use-row"><div><strong>${esc(i.name)}</strong>${i.quantity?`<span>${esc(i.quantity)}</span>`:''}</div><div class="use-choice" role="group" aria-label="${esc(i.name)}"><button type="button" class="chip" data-action="use-up" data-key="${esc(k)}" data-value="used" aria-pressed="${gone}">다 썼어요</button><button type="button" class="chip" data-action="use-up" data-key="${esc(k)}" data-value="left" aria-pressed="${kept}">남았어요</button></div></div>${kept?`<label class="sr-only" for="left-${esc(k)}">${esc(i.name)} 남은 양</label><input id="left-${esc(k)}" class="input use-left" data-left-key="${esc(k)}" maxlength="60" value="${esc(left[k]??i.quantity??'')}" placeholder="남은 양 (선택)">`:''}</li>`;}).join('')}</ul></fieldset>`;
  }
  function feedback() {
    if (!state.active) return empty('기록할 요리를 먼저 골라주세요','레시피에서 만들기를 시작하면<br>뭘 바꿨는지, 맛은 어땠는지 같이 남겨요.');
    const f=state.feedback;
    return `<h1>요리 기록</h1><p class="lead">${esc(state.active.title)}</p><form id="feedback-form" novalidate>
      <fieldset class="form-section"><legend class="field-label">평가</legend><div class="ratings">${[['good','smile','또 해요'],['okay','neutral','그럭저럭'],['poor','sad','다신 안 해요']].map(([key,symbol,label])=>`<button type="button" class="rating" data-action="rate" data-value="${key}" aria-pressed="${f.rating===key}">${icon(symbol)}${label}</button>`).join('')}</div><p id="rating-error" class="field-error" role="alert"></p></fieldset>
      ${useUpSection()}
      <label class="field" for="feedback-next">다음에는 이렇게 <span>선택</span></label><textarea id="feedback-next" class="input" name="next" maxlength="2000" placeholder="예: 간장은 조금 덜 넣고, 마지막에 맛보기.">${esc(f.next||'')}</textarea>
      <details class="feedback-extra" ${(f.tags||[]).length||f.actual||state.active.actual||f.note||Object.values(f.familyNotes||{}).some(Boolean)?'open':''}><summary>맛·변경사항·가족 메모</summary>
      <fieldset class="form-section"><legend class="field-label optional">맛은요? <span>여러 개 선택 가능</span></legend><div class="taste-tags">${tasteOptions.map(t=>`<button type="button" class="chip" data-action="taste" data-value="${esc(t)}" aria-pressed="${(f.tags||[]).includes(t)}">${t}</button>`).join('')}</div></fieldset>
      <label class="field" for="feedback-actual">실제로 바꾼 방법 <span>선택</span></label><textarea id="feedback-actual" class="input" name="actual" maxlength="2000" placeholder="양념이나 재료를 어떻게 바꿨나요?">${esc(f.actual??state.active.actual??'')}</textarea>
      <label class="field" for="feedback-note">먹고 나서 한 줄 <span>선택</span></label><textarea id="feedback-note" class="input" name="note" maxlength="2000" placeholder="예: 남편도 좋아했어요. 끝에 너무 졸여서 조금 짰어요.">${esc(f.note||'')}</textarea>
      ${state.family.members.length?`<fieldset class="form-section family-feedback"><legend class="field-label optional">가족별 메모 <span>선택</span></legend>${state.family.members.filter(m=>!(state.active.eaters||[]).length||state.active.eaters.includes(m.id)).map((m,i)=>`<label class="field" for="person-note-${i}">${esc(m.name)}</label><input id="person-note-${i}" class="input" data-eater-note="${esc(m.id)}" maxlength="300" value="${esc(f.familyNotes?.[m.id]||'')}" placeholder="예: 양념을 따로 담으니 좋았어요">`).join('')}</fieldset>`:''}
      </details>
      <div class="form-footer"><button class="button yellow" type="submit">${icon('book')}요리 노트에 남기기</button><p class="help">먹은 기록에서 다시 볼 수 있어요.</p></div></form>`;
  }
  function advice(e) {
    if (e.next?.trim()) return e.next;
    const list=[];
    if (e.tags.includes('조금 달아요')) list.push('지난번보다 단맛 재료를 조금 줄이고, 맛을 본 뒤 추가해 보세요.');
    if (e.tags.includes('조금 짜요')) list.push('간장이나 소금은 조금 남겨두고, 졸인 뒤 간을 맞춰 보세요.');
    if (e.tags.includes('싱거워요')) list.push('완성 직전에 간을 보고, 양념을 조금씩 더해 보세요.');
    if (e.tags.includes('식감이 아쉬워요')) list.push('이번에는 불 세기와 익힌 시간을 함께 적어 식감을 비교해 보세요.');
    if (!list.length) list.push(e.rating==='good'?'이번에 쓴 양과 바꾼 방법을 그대로 따라 다시 만들어 보세요.':'이번에 바꾼 방법과 느낀 점을 보고, 한 가지만 바꿔서 비교해 보세요.');
    return list.join('\n');
  }
  // Cooking logs use instants. Group by the phone's calendar day, including near midnight.
  function notes() {
    const today=P.today(),month=notesMonth||today.slice(0,7);
    const [year,m]=month.split('-').map(Number);
    const atMonth=offset=>P.today(new Date(year,m-1+offset,1)).slice(0,7);
    const records=state.entries.map(entry=>({entry,day:P.today(new Date(entry.date))}));
    const current=records.filter(r=>r.day.startsWith(month));
    const days=new Set(current.map(r=>r.day));
    const selected=days.has(notesDay)?notesDay:'';
    const list=selected?current.filter(r=>r.day===selected):current;
    const first=new Date(year,m-1,1).getDay();
    const cells=Array.from({length:new Date(year,m,0).getDate()},(_,i)=>{
      const day=`${month}-${String(i+1).padStart(2,'0')}`,has=days.has(day);
      return `<button type="button" data-action="record-day" data-value="${day}" aria-label="${m}월 ${i+1}일${has?', 식사 기록 있음':''}"
        ${has?`aria-pressed="${selected===day}"`:'disabled'} ${day===today?'aria-current="date"':''} ${day>today?'class="future"':''}
        ${i===0?`style="grid-column-start:${first+1}"`:''}><span>${i+1}</span></button>`;
    }).join('');
    const row=({entry:e})=>`<a class="entry" href="${href('entry',e.id)}">
      ${recipeImage(e.recipeSnapshot||recipe(e.recipeId)||{title:e.title})}
      <div><small>${date(e.date)} · ${ratingText(e.rating)}${e.servings?` · ${esc(e.servings)}인분`:''}</small>
      <h3>${esc(e.title)}</h3>${e.next||e.note?`<p>${esc(e.next||e.note)}</p>`:''}</div>${icon('chevron')}</a>`;
    return `<div class="section-heading page-heading"><h1>먹은 기록</h1><a href="#about" class="icon-button" aria-label="설치와 내 기록 안내">${icon('info')}</a></div>
      <section class="meal-log" data-day="${today}" aria-label="월별 식사 기록">
      <div class="month-heading"><button class="icon-button" data-action="record-month" data-value="${atMonth(-1)}" aria-label="이전 달">${icon('back')}</button>
      <h2 aria-live="polite">${year}년 ${m}월</h2>
      <button class="icon-button" data-action="record-month" data-value="${atMonth(1)}" aria-label="다음 달" ${month>=today.slice(0,7)?'disabled':''}>${icon('chevron')}</button></div>
      <div class="meal-calendar">${[...'일월화수목금토'].map(d=>`<span>${d}</span>`).join('')}${cells}</div>
      <div class="section-heading"><h2 aria-live="polite">${selected?`${m}월 ${Number(selected.slice(-2))}일 · ${list.length}끼`:days.size?`함께 먹은 날 ${days.size}일`:'아직 기록이 없어요'}</h2>
        ${selected?'<button class="text-button" data-action="record-all">이달 전체</button>':''}</div>
      ${list.map(row).join('')}
      ${!records.length?'<a class="button secondary" href="#home">오늘 한끼</a>':''}</section>`;
  }
  function entry(params) {
    const e=state.entries.find(item=>item.id===params.get('id')); if (!e) return notFound();
    const r=recipe(e.recipeId);
    return `${params.has('saved')?`<p class="saved-confirm">기록 저장됨</p><div class="section"></div>`:''}${recipeImage(e.recipeSnapshot||r||{title:e.title},{large:true})}<p class="small">${date(e.date)} · ${e.servings}인분</p><h1 style="margin-top:8px">${esc(e.title)}</h1>
      <div class="pills"><span class="pill yellow">${ratingText(e.rating)}</span>${e.tags.map(t=>`<span class="pill">${esc(t)}</span>`).join('')}</div>
      <div class="note-highlight"><h2>${icon('note')}다음에 만들 때</h2><p>${esc(advice(e))}</p><p class="small">${e.next?'내 메모':'고른 평가에 맞춘 기본 제안'}</p></div>
      ${e.actual?`<div class="detail-line"><h3>실제로 바꾼 방법</h3><p>${esc(e.actual)}</p></div>`:''}
      ${e.note?`<div class="detail-line"><h3>먹고 나서 남긴 말</h3><p>${esc(e.note)}</p></div>`:''}
      ${(e.familyNotes||[]).filter(m=>m.note).map(m=>`<div class="detail-line"><h3>${esc(m.name)}의 한 줄</h3><p>${esc(m.note)}</p></div>`).join('')}
      <div class="detail-line"><h3>그때 고른 레시피</h3><p>${esc(e.recipeSnapshot?.title||e.title)} · ${e.servings}인분</p></div>
      <div class="section"><button class="button primary" data-action="recook" data-id="${esc(e.id)}">${icon('pan')}이 기록 참고해서 다시 만들기</button>${r?`<a class="button secondary" href="${href('recipe',r.id)}">레시피 다시 보기</a>`:''}</div>
      <button class="text-button section" data-action="delete-entry" data-id="${esc(e.id)}">이 기록 삭제</button>`;
  }
  function shelf() {
    const saved=all().filter(r=>state.saved.includes(r.id));
    const tab=shelfTab||(saved.length||!state.recipes.length?'saved':'mine');
    const items=tab==='saved'?saved:state.recipes;
    return `<h1>우리집 손맛</h1>
      <div class="tabs" role="tablist" aria-label="레시피 종류">
        <button role="tab" aria-selected="${tab==='saved'}" data-action="shelf-tab" data-value="saved">저장한 레시피 ${saved.length}</button>
        <button role="tab" aria-selected="${tab==='mine'}" data-action="shelf-tab" data-value="mine">내 레시피 ${state.recipes.length}</button>
      </div>
      ${items.length?`<div class="saved-grid">${items.map(r=>`<article class="saved-item">
        <a href="${href('recipe',r.id)}&from=shelf">${recipeImage(r)}<div><h3>${esc(r.title)}</h3>
        <p>${esc(recipeTime(r))}${r.servings||r.servingsLabel?` · ${esc(recipeServings(r))}`:''}</p>
        ${r.external?`<small>${esc(sourceLabel(r))}</small>`:r.sample?'<small>예시 레시피</small>':''}</div></a>
        ${bookmark(r)}</article>`).join('')}</div>`:
        `<p class="shelf-empty">${tab==='mine'?'아직 등록한 레시피가 없어요.':'저장한 레시피가 없어요.'}</p>`}
      <a class="button secondary section" href="#create">${icon('plus')}레시피 등록</a>`;
  }
  function safeUrl(value) { try { const u=new URL(value); return ['https:','http:'].includes(u.protocol)?u.href:''; } catch {return '';} }
  function create(params) {
    const edit=recipe(params.get('edit')); const editing=edit && !edit.sample && !edit.external && !edit.public && !edit.house;
    let d=state.draft || {};
    if (editing && d.editId!==edit.id) d={editId:edit.id,title:edit.title,description:edit.description,minutes:edit.minutes,servings:edit.servings,ingredients:edit.ingredients.map(i=>[i.name,i.quantity].filter(Boolean).join(' ')).join('\n'),steps:edit.steps.map(s=>s.text).join('\n'),photo:edit.photo,visibility:edit.visibility,source:edit.source};
    if (!editing && d.editId) d={};
    if (params.get('title') && !d.title) d={...d,title:params.get('title')};
    state.draft={...d};
    return `<h1>${editing?'내 레시피 수정':'레시피 등록'}</h1>
      <form id="recipe-form" class="registration-form" novalidate><div id="form-error" class="field-error" role="alert" tabindex="-1"></div>
      <label class="field" for="recipe-title">요리 이름</label><input class="input" id="recipe-title" name="title" value="${esc(d.title||'')}" maxlength="80" placeholder="우리 집 콩나물밥" required aria-describedby="title-error"><p id="title-error" class="field-error"></p>
      <label class="field" for="recipe-ingredients">재료와 분량</label><textarea class="input" id="recipe-ingredients" name="ingredients" maxlength="4000" rows="3" placeholder="콩나물 200g&#10;쌀 2컵&#10;간장 2큰술" required aria-describedby="ingredients-help ingredients-error">${esc(d.ingredients||'')}</textarea><p class="help" id="ingredients-help">한 줄에 한 재료씩</p><p id="ingredients-error" class="field-error"></p>
      <label class="field" for="recipe-steps">만드는 순서</label><textarea class="input" id="recipe-steps" name="steps" maxlength="6000" rows="3" placeholder="쌀을 씻어 불려요.&#10;콩나물을 올리고 밥을 지어요.&#10;양념장을 곁들여요." required aria-describedby="steps-help steps-error">${esc(d.steps||'')}</textarea><p class="help" id="steps-help">줄을 바꾸면 다음 단계가 돼요.</p><p id="steps-error" class="field-error"></p>
      <details id="recipe-options" class="form-options" ${d.extrasOpen?'open':''}><summary><span>사진·시간 등 추가<small>선택 입력</small></span>${icon('chevron')}</summary>
      <div class="two-fields"><div><label class="field" for="recipe-servings">인분 <span>선택</span></label><input class="input" id="recipe-servings" name="servings" type="number" inputmode="numeric" value="${esc(d.servings??'')}" min="1" max="20" placeholder="2" aria-describedby="servings-error"><p id="servings-error" class="field-error"></p></div><div><label class="field" for="recipe-minutes">시간 (분) <span>선택</span></label><input class="input" id="recipe-minutes" name="minutes" type="number" inputmode="numeric" value="${esc(d.minutes??'')}" min="1" max="1440" placeholder="30" aria-describedby="minutes-error"><p id="minutes-error" class="field-error"></p></div></div>
      <label for="recipe-photo" class="photo-upload" id="photo-label">${d.photo?`<img src="${esc(photo(d))}" alt="내가 고른 요리 사진"><span>사진 바꾸기</span>`:`${icon('camera')}<span>요리 사진 추가</span>`}</label><input class="sr-only" id="recipe-photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/gif" aria-describedby="photo-status"><p class="help" id="photo-status" role="status">JPG·PNG·WebP·GIF · 10MB 이하</p>${d.photo?'<button class="text-button" type="button" data-action="remove-photo">사진 지우기</button>':''}
      <label class="field" for="recipe-description">한 줄 소개 <span>선택</span></label><input class="input" id="recipe-description" name="description" value="${esc(d.description||'')}" maxlength="160" placeholder="양념장을 따로 곁들이는 콩나물밥">
      <label class="field" for="recipe-source">참고 링크 <span>선택</span></label><input class="input" id="recipe-source" name="source" type="url" inputmode="url" maxlength="2000" value="${esc(d.source||'')}" placeholder="https://" aria-describedby="source-error"><p id="source-error" class="field-error"></p>
      </details><div class="registration-footer"><button class="button yellow" type="submit">${editing?'수정한 레시피 저장':'내 레시피 저장'}</button><p id="draft-status" class="help" role="status"></p></div></form>`;
  }

  function about() {
    return `<h1>설치·백업</h1><section class="section"><h2>앱처럼 열기</h2><ol class="install-steps"><li>이 주소를 <strong>Safari</strong>에서 열어요.</li><li>공유 버튼을 누르고 <strong>홈 화면에 추가</strong>를 선택해요.</li><li><strong>웹 앱으로 열기</strong>가 보이면 켜고, 추가를 눌러요.</li></ol><p class="help">Safari와 홈 화면에 추가한 앱은 가족 암호를 따로 물어볼 수 있어요.</p><a class="text-button source-link" target="_blank" rel="noopener" href="https://support.apple.com/en-az/guide/iphone/iphea86e5236/26/ios/26">Apple 설치 안내</a>${installPrompt?'<button class="button yellow" data-action="install">이 기기에 설치하기</button>':''}</section>
      <section class="section"><h2>기록 백업</h2><p class="lead">가족 암호로 들어온 휴대폰끼리는 냉장고와 레시피, 먹은 기록을 같이 봐요.</p><p class="lead">혹시 모르니 아끼는 레시피는 파일로도 받아 두세요.</p><button class="button secondary section" data-action="export">${icon('download')}내 기록 백업하기</button><label class="button outline" for="backup-file" style="margin-top:10px;cursor:pointer">백업 파일 가져오기</label><input id="backup-file" class="sr-only" type="file" accept="application/json,.json"></section>
      <section class="section notice"><strong>알아 두세요</strong><p>가족 입맛 설정은 알레르기 안전 판정이나 질환별 식단 처방이 아니에요. 예시 사진은 AI로 만들었어요.</p></section><a class="button secondary section" href="#tour">가족에게 주소 보내기</a>`;
  }
  function notFound() { return empty('이 기록을 찾을 수 없어요','삭제됐거나 다른 기기에 있는 기록일 수 있어요.'); }
  function render({focus=true, scroll=true}={}) {
    const {page,params}=route();
    const pages={home,results:()=>results(params),compare:()=>compare(params),recipe:()=>detail(params),cook,feedback,notes,entry:()=>entry(params),shelf,create:()=>create(params),about,family:familyPage,cabinet:cabinetPage,pantry:pantryPage,shopping:shoppingPage,tour};
    const top=['cabinet','home','notes','shelf','pantry','family'].includes(page);
    document.body.dataset.page=page;
    const titles={results:'레시피 찾기',compare:'레시피 비교',recipe:'레시피',cook:'지금 요리 중',feedback:'잘 먹었습니다',entry:'요리 노트',create:'내 레시피 적기',about:'설치와 내 기록',family:'우리 가족',cabinet:'자개 찬장',pantry:'우리 집 냉장고',shopping:'장볼 것',tour:'가족에게 알려주기'};
    const back={results:params.get('from')==='pantry'?'#pantry':'#home',compare:`#${lastResults}`,recipe:params.get('from')==='shelf'?'#shelf':params.get('from')==='home'?'#home':`#${lastResults}`,cook:'#home',feedback:'#cook',entry:'#notes',create:'#shelf',about:'#home',shopping:'#pantry',tour:'#home'};
    const previousSearch=page==='home' && document.querySelector('#TD-01 #search-form:not([hidden])');
    document.body.classList.toggle('today-home',page==='home');
    const header=document.querySelector('#header');
    header.classList.toggle('brand-header',top);
    const searchAction=page==='home'?`<button type="button" class="icon-button" data-action="toggle-search" aria-label="요리 검색" aria-controls="search-form" aria-expanded="${Boolean(previousSearch)}">${icon('search')}</button>`
      :`<a class="icon-button" href="#home?search" aria-label="요리 검색">${icon('search')}</a>`;
    header.innerHTML=top?`<a class="brand" href="#home">우리집 한끼</a>
      ${searchAction}<a class="icon-button bag-link" href="#shopping" aria-label="장볼 것 ${state.shopping.length}개">${icon('bag')}${state.shopping.length?'<span></span>':''}</a>`
      :`<a class="icon-button" href="${back[page]||'#home'}" aria-label="이전 화면">${icon('back')}</a><div class="header-title">${titles[page]||'우리집 한끼'}</div><a class="icon-button" href="#home" aria-label="요리 찾기 홈">${icon('search')}</a>`;
    const shelfLeft=document.querySelector('.spice-shelf-row')?.scrollLeft||0;
    const bar=document.querySelector('#header');
    bar.classList.toggle('cabinet-header',page==='cabinet');
    if(page==='cabinet')bar.innerHTML=`<a class="brand" href="#home">우리집 한끼</a>
      <button class="text-button" data-action="cabinet-add">재료 넣기 ${icon('plus')}</button>`;
    const keepDoorsOpen=!scroll&&document.querySelector('.inlay.is-open');
    document.querySelector('#main').innerHTML=`${readError?`<p class="storage-warning" role="alert">${esc(readError)}</p>`:''}${(pages[page]||notFound)()}`;
    const main = document.querySelector('#main');
    if(previousSearch){
      const form=main.querySelector('#search-form');
      form.hidden=false;
      form.elements.query.value=previousSearch.elements.query.value;
    }
    for (const chip of main.querySelectorAll('[data-action="pantry-quick"]')) {
      chip.insertAdjacentHTML('afterbegin',ingredientImage(chip.dataset.value,false));
    }
    if(page==='home')connectHome(main);
    const rail=main.querySelector('.spice-shelf-row');
    if(rail){
      mouseSwipe(rail,null,true);
      const target=stapleNew&&rail.querySelector(`[data-value="${CSS.escape(stapleNew)}"]`);
      if(target)rail.scrollLeft=target.offsetLeft-rail.offsetLeft-(rail.clientWidth-target.offsetWidth)/2;
      else if(shelfLeft)rail.scrollLeft=shelfLeft;
    }
    if(keepDoorsOpen)setDoors(main.querySelector('.inlay'),true);
    window.FoodPhotos.observe(main);
    const active=['notes','entry','feedback'].includes(page)?'notes':['shelf','create'].includes(page)?'shelf':['shopping','cabinet'].includes(page)?'pantry':['family','pantry'].includes(page)?page:'home';
    for(const link of document.querySelectorAll('.desktop-links a')){
      if(link.hash==='#'+(active==='pantry'?'cabinet':active))link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
    }
    document.querySelector('#navigation').innerHTML=[['home','bowl','오늘 한끼'],['pantry','pantry','냉장고'],['notes','notes','먹은 기록'],['shelf','recipes','우리집 손맛'],['family','family','우리 가족']].map(([key,symbol,label])=>`<a href="#${key==='pantry'?'cabinet':key}" ${active===key?'aria-current="page"':''}><span class="nav-icon">${icon(symbol)}</span>${label}</a>`).join('');
    document.title=`${titles[page]||({notes:'먹은 기록',shelf:'우리집 손맛'}[page])||'오늘 한끼'} · 우리집 한끼`;
    if (scroll) window.scrollTo({top:0,behavior:'instant'});
    if(page==='home'&&params.has('search')){
      history.replaceState(history.state,'','#home');
      header.querySelector('[data-action="toggle-search"]').click();
    }else if(focus) main.focus({preventScroll:true});
  }
  function refreshControl(control, targetSelector, scrollToControl=false) {
    const selector=targetSelector || (control.id?`#${CSS.escape(control.id)}`:control.tagName.toLowerCase()+['action','id','index','value'].filter(key=>control.dataset[key]!==undefined).map(key=>`[data-${key}="${CSS.escape(control.dataset[key])}"]`).join(''));
    const keepExpanded=control?.closest('details')?.open;
    render({focus:false,scroll:false});
    const next=document.querySelector(selector);
    if(keepExpanded && next?.closest('details'))next.closest('details').open=true;
    next?.focus({preventScroll:!scrollToControl});
  }
  function savePantry(patch){return commit({pantry:P.normalize({...state.pantry,...patch,updatedAt:new Date().toISOString()})});}
  function addIngredient(name,quantity=''){
    name=name.trim().replace(/\s+/g,' ').slice(0,60);quantity=quantity.trim().slice(0,60);const k=P.key(name);
    if(!k){toast('재료 이름을 적어주세요.');return false;}
    if(state.pantry.staples.some(s=>P.key(s)===k)){toast('기본 양념에 이미 저장되어 있어요.');return false;}
    const existing=state.pantry.ingredients.findIndex(i=>P.key(i.name)===k),items=[...state.pantry.ingredients];
    if(existing<0&&items.length>=100){toast('냉장고에는 100개까지 넣을 수 있어요. 다 쓴 재료를 빼 주세요.');return false;}
    if(existing>=0&&!quantity){toast('이미 냉장고에 있어요.');return false;}
    if(existing>=0)items[existing]={...items[existing],name,quantity};else items.push({name,quantity,addedAt:P.today()});
    if(!savePantry({ingredients:items}))return false;
    toast(existing>=0?'남은 양을 바꿨어요.':`${name} 넣었어요.`);return true;
  }
  function start(r, count=servings, actual='', reference=latest(r.id)) {
    if(F.assess(r,state.family,eaters).blocked){toast('가족이 피할 재료가 있어요. 다른 메뉴를 골라주세요.');return;}
    if (state.active && !confirm('만들던 요리의 진행 기록을 새 요리로 바꿀까요? 저장한 요리 노트는 그대로 남아요.')) return;
    const referenceEntry=reference?structuredClone({id:reference.id,recipeId:reference.recipeId,next:reference.next,note:reference.note,actual:reference.actual,tags:reference.tags,rating:reference.rating}):null;
    const selectedAt=new Date().toISOString(),selections=selectionHistory([{recipeId:r.id,selectedAt},...selectionHistory(state.selections)]);
    if (commit({selections,active:{recipeId:r.id,title:r.title,recipeSnapshot:structuredClone(r),referenceEntry,eaters:[...eaters],servings:count,step:0,actual,started:selectedAt},feedback:{}})){resultLimit=5;go('cook');}
  }
  function draftFromForm() {
    const form=document.querySelector('#recipe-form'); if (!form) return;
    const data=new FormData(form); const draft={...state.draft};
    for(const key of ['title','description','minutes','servings','ingredients','steps','source']) draft[key]=data.get(key)||'';
    const okay=commit({draft}),status=document.querySelector('#draft-status');
    if(status)status.textContent=okay?'임시 저장됨':'임시 저장 실패 · 내용을 복사해 주세요.';
  }
  document.addEventListener('input', event => {
    if(event.target.dataset.scanKey&&event.target.type!=='checkbox'){const found=scan.items[Number(event.target.dataset.scanIndex)];if(found){found[event.target.dataset.scanKey]=event.target.value;if(event.target.dataset.scanKey==='name'){
        const row=event.target.closest('.scan-product');
        row.querySelector('[data-food-photo]').outerHTML=ingredientImage(found.name,false);
        row.querySelector('[type=checkbox]').setAttribute('aria-label',found.name+' 넣기');
        row.querySelector('.scan-quantity').setAttribute('aria-label',found.name+' 양');
      }const apply=document.querySelector('#scan-apply');if(apply){apply.textContent=`${scanCount()}개 냉장고에 넣기`;apply.disabled=!scanCount();}}}
    if(event.target.id==='pantry-name')pantryInput.name=event.target.value;
    if(event.target.id==='staple-name')stapleInput=event.target.value;
    if(event.target.id==='shopping-name')shoppingInput=event.target.value;
    if(event.target.id==='pantry-edit-quantity'&&pantryEdit)pantryEdit.quantity=event.target.value;
    if(event.target.id==='pantry-edit-useby'&&pantryEdit)pantryEdit.useBy=event.target.value;
    if(event.target.closest('#family-form')){updateFamilyField(event.target);const i=event.target.dataset.member,m=getFamilyDraft().members[Number(i)],row=i!=null?document.querySelector(`#member-toggle-${i}`):null;if(row&&m){row.querySelector('strong').textContent=m.name||'이름 입력';row.querySelector('small').textContent=memberSummary(m);}event.target.removeAttribute('aria-invalid');document.querySelector('#family-error').textContent='';}
    if(event.target.dataset.leftKey)commit({feedback:{...state.feedback,pantryLeft:{...(state.feedback.pantryLeft||{}),[event.target.dataset.leftKey]:event.target.value.slice(0,60)}}});
    if(event.target.dataset.eaterNote)commit({feedback:{...state.feedback,familyNotes:{...(state.feedback.familyNotes||{}),[event.target.dataset.eaterNote]:event.target.value}}});
    if(event.target.id==='actual' && state.active) {
      const okay=commit({active:{...state.active,actual:event.target.value}});
      document.querySelector('#actual-status').textContent=okay?'저장됨':'저장하지 못했어요. 이 화면을 닫기 전에 내용을 복사해 주세요.';
    }
    if(event.target.closest('#recipe-form') && event.target.type!=='file'){draftFromForm();event.target.removeAttribute('aria-invalid');const error=document.querySelector(`#${event.target.name}-error`);if(error)error.textContent='';}
    if(event.target.closest('#feedback-form') && event.target.name) commit({feedback:{...state.feedback,[event.target.name]:event.target.value}});
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && event.target.closest('#TD-01 #search-form')){
      const toggle=document.querySelector('[data-action="toggle-search"]');
      toggle.click();
      toggle.focus();
    }
  });
  document.addEventListener('click', event => {
    const button=event.target.closest('[data-action]'); if(!button) return;
    const {action,id:rid,value,delta}=button.dataset;
    if(action==='toggle-search'){
      const form=document.querySelector('#TD-01 #search-form');
      form.hidden=!form.hidden;
      button.setAttribute('aria-expanded',String(!form.hidden));
      if(!form.hidden)form.elements.query.focus();
      return;
    }
    if(action==='fold-shelf'){
      if(foldedShelves.has(value))foldedShelves.delete(value);else foldedShelves.add(value);
      refreshControl(button);return;
    }
    if(action==='due-filter'){
      pantryLimit=Number(value);pantryOpen=null;pantryEdit=null;foldedShelves.clear();
      refreshControl(button);return;
    }
    if(action==='peek'||(button.matches('.cabinet-enter')&&!document.querySelector('.cabinet .inlay.is-open'))){
      setDoors(document.querySelector('.inlay'),true,true);
      return;
    }
    if(action==='close-doors'){
      const box=button.closest('.inlay');
      box.dataset.dismissed='1';
      setDoors(box,false,true);
      return;
    }
    if(action==='previous-shelf'||action==='next-shelf'){
      const rail=button.closest('.inlay').querySelector('.cabinet-contents');
      rail.scrollBy({left:rail.clientWidth*(action==='next-shelf'?1:-1),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      return;
    }
    if(action==='cabinet-open'||action==='cabinet-add'){
      pantryAdding=action==='cabinet-add';
      openPantry('pantry');
      return;
    }
    if(action==='pantry-search'){pantrySort=true;go('results?from=pantry');}
    if(action==='pantry-tab'){
      openingSpices=value==='staples';
      stapleNew=null;
      pantryAdding=false;
      openPantry(value==='staples'?'pantry?tab=staples':'pantry');
    }
    if(action==='order-open')document.querySelector('#order-dialog').showModal();
    if(action==='order-close'||action==='order-photo'){
      document.querySelector('#order-dialog').close();
      if(action==='order-photo')document.querySelector('#pantry-photo').click();
    }
    if(action==='order-example'){
      const order=window.TABLE_SAMPLE_ORDERS?.[value];
      if(!order)return;
      document.querySelector('#order-dialog').close();
      scan={status:'review',source:value,items:order.map(([name,quantity])=>({name,quantity,checked:true})),message:''};
      render();
    }
    if(action==='shopping-add'||action==='shopping-add-all'){
      const title=button.dataset.title||'';
      const r=action==='shopping-add-all'?recipe(route().params.get('id')):null;
      const names=action==='shopping-add'?[button.dataset.name]:r?P.match(r,state.pantry).missing.filter(n=>!S.has(state.shopping,n)):[];
      const result=S.add(state.shopping,names,{for:title,pantry:state.pantry});
      if(result.added&&commit({shopping:result.list})){
        shoppingNotice=`${result.added}개 장보기 목록에 담았어요.`;
        shoppingNoticeRecipe=route().params.get('id')||'';
        render({focus:false,scroll:false});
        toast(shoppingNotice);
      }else if(names.length&&names.every(n=>S.has(state.shopping,n)))go('shopping');
      else toast('이미 냉장고에 있거나 장보기에 담긴 재료예요.');
      return;
    }
    if(action==='shopping-select'){
      const key=P.key(button.dataset.name);
      if(key){if(button.checked)shoppingSelected.add(key);else shoppingSelected.delete(key);}
      render({focus:false,scroll:false});
      document.querySelector(`[data-action="shopping-select"][data-name="${CSS.escape(button.dataset.name)}"]`)?.focus({preventScroll:true});
      return;
    }
    if(action==='shopping-remove'){
      const name=button.dataset.name,key=P.key(name);
      if(commit({shopping:S.remove(state.shopping,name)})){shoppingSelected.delete(key);render({focus:false,scroll:false});document.querySelector('#shopping-name')?.focus({preventScroll:true});}
      return;
    }
    if(action==='shopping-bought'){
      const names=state.shopping.filter(item=>shoppingSelected.has(P.key(item.name))).map(item=>item.name);
      if(!names.length)return;
      const result=S.bought(state.shopping,state.pantry,names);
      if(commit({shopping:result.list,pantry:result.pantry})){shoppingSelected.clear();render({focus:false,scroll:false});toast(`${result.moved.length}개 냉장고에 넣었어요.`);}
      return;
    }
    if(action==='pantry-add-open'){pantryLimit=0;foldedShelves.clear();pantryAdding=true;refreshControl(button,'#pantry-name');return;}
    if(action==='pantry-add-close'){pantryAdding=false;refreshControl(button,'[data-action="pantry-add-open"]');return;}
    if(action==='pantry-edit'){
      const item=state.pantry.ingredients[Number(button.dataset.index)];if(item){pantryEdit={key:P.key(item.name),quantity:item.quantity,useBy:item.useBy||''};refreshControl(button,'#pantry-edit-quantity');}
    }
    if(action==='pantry-edit-cancel'){pantryEdit=null;refreshControl(button,'[data-action="pantry-edit"]',true);}
    if(action==='pantry-open'){const item=state.pantry.ingredients[Number(button.dataset.index)];if(item){const k=P.key(item.name);pantryOpen=pantryOpen===k?null:k;if(pantryEdit?.key!==k)pantryEdit=null;refreshControl(button,`.fridge-chip[data-index="${button.dataset.index}"]`);
      if(pantryOpen)document.querySelector('.fridge-panel')?.scrollIntoView({block:'nearest'});
    }}
    if(action==='pantry-place'){
      const index=Number(button.dataset.index);
      const move=value==='upper'||value==='lower'?{place:'fridge',shelf:value}:{place:value};
      const items=state.pantry.ingredients.map((item,i)=>i===index?{...item,...move}:item);
      // Freezing a product can remove an inferred expiry. Keep the moved item visible.
      if(savePantry({ingredients:items})){
        foldedShelves.delete(value);
        if(pantryLimit&&!dueWithin(P.freshness(items[index]),pantryLimit))pantryLimit=0;
        refreshControl(button,null,true);
      }
      return;
    }
    if(action==='pantry-undo'&&pantryUndo){
      const {item,index}=pantryUndo;
      if(P.names(state.pantry).some(n=>P.key(n)===P.key(item.name))){pantryUndo=null;refreshControl(button,'#pantry-name');toast('이미 있는 재료예요.');return;}
      if(state.pantry.ingredients.length>=100){toast('재료는 100개까지 저장할 수 있어요.');return;}
      const items=[...state.pantry.ingredients];items.splice(Math.min(index,items.length),0,item);
      if(savePantry({ingredients:items})){pantryUndo=null;refreshControl(button,'#pantry-name');toast('복원했어요.');}
    }
    if(action==='scan-cancel'){
      const target=scan.source?'.shop-link':'#pantry-photo';
      scan={status:'idle',items:[],message:''};
      refreshControl(button,target);
    }
    if(action==='scan-apply'){
      const items=[...state.pantry.ingredients];let added=0,updated=0,skipped=0;
      for(const found of scan.items){
        const name=found.name.trim().replace(/\s+/g,' ').slice(0,60),quantity=found.quantity.trim().slice(0,60),k=P.key(name);
        if(!found.checked||!k)continue;
        if(state.pantry.staples.some(s=>P.key(s)===k)){skipped++;continue;}
        const at=items.findIndex(i=>P.key(i.name)===k);
        if(at>=0){if(quantity){items[at]={...items[at],quantity};updated++;}else skipped++;}
        else if(items.length>=100)skipped++;
        else{items.push({name,quantity,addedAt:P.today()});added++;}
      }
      if(!added&&!updated){scan={status:'idle',items:[],message:''};refreshControl(button,'#pantry-photo');toast('새로 넣을 재료가 없어요. 이미 냉장고에 있어요.');return;}
      if(savePantry({ingredients:items})){scan={status:'idle',items:[],message:''};pantryLimit=0;foldedShelves.clear();pantryUndo=null;refreshControl(button,'#pantry-photo');toast(`${added}개 넣었어요${updated?` · ${updated}개 양 바꿈`:''}${skipped?` · ${skipped}개 건너뜀`:''}`);}
    }
    if(action==='pantry-sort'){pantrySort=!pantrySort;refreshControl(button);}
    if(action==='pantry-quick'&&addIngredient(value))refreshControl(button,'#pantry-name');
    if(action==='pantry-remove'){
      const index=Number(button.dataset.index),item=state.pantry.ingredients[index],items=state.pantry.ingredients.filter((_,i)=>i!==index);
      if(item&&savePantry({ingredients:items})){pantryUndo={item,index};if(pantryEdit?.key===P.key(item.name))pantryEdit=null;pantryOpen=null;refreshControl(button,items.length?'.fridge-chip':'[data-action="pantry-add-open"]',true);}
    }
    if(action==='staple'){
      const exists=state.pantry.staples.some(s=>P.key(s)===P.key(value));
      if(!exists&&state.pantry.staples.length>=40){toast('양념은 40개까지 넣을 수 있어요.');return;}
      if(savePantry({staples:exists?state.pantry.staples.filter(s=>P.key(s)!==P.key(value)):[...state.pantry.staples,value],ingredients:state.pantry.ingredients.filter(i=>P.key(i.name)!==P.key(value))})){
        const friend=window.TableSeasoning?.find(value);stapleUndo=null;stapleNew=exists?null:value;
        refreshControl(button,friend?`.spice-card[data-value="${CSS.escape(friend.name)}"]`:exists?'#staple-name':undefined);toast(exists?`${value} 뺐어요.`:`${value} 담았어요.`);
      }
    }
    if(action==='staple-all'){
      const before=[...state.pantry.staples],next=window.TableSeasoning.addAll(before),added=next.length-before.length;
      if(!added){toast(before.length>=40?'양념은 40개까지 넣을 수 있어요.':'다 담겨 있어요.');return;}
      if(savePantry({staples:next})){stapleUndo=before;stapleNew=null;refreshControl(button,'[data-action="staple-undo"]');toast(`${added}가지 담았어요.`);}
    }
    if(action==='staple-undo'&&stapleUndo){if(savePantry({staples:stapleUndo})){stapleUndo=null;stapleNew=null;refreshControl(button,'[data-action="staple-all"]');toast('담기 전으로 되돌렸어요.');}}
    if(action==='result-filter'){resultFilter=value;resultLimit=5;refreshControl(button);}
    if(action==='more-results'){const previousCount=document.querySelectorAll('.candidate:not(.candidate-excluded)').length;resultLimit+=5;render({focus:false,scroll:false});document.querySelectorAll('.candidate:not(.candidate-excluded) .candidate-main')[previousCount]?.focus();}
    if(action==='toggle-compare'){
      if(compareIds.includes(rid))compareIds=compareIds.filter(x=>x!==rid);
      else if(compareIds.length<3)compareIds.push(rid);
      else {toast('한 번에 3개까지 비교할 수 있어요.');return;}
      refreshControl(button);
    }
    if(action==='open-compare'&&compareIds.length>=2)go(`compare?ids=${compareIds.map(encodeURIComponent).join(',')}`);
    if(action==='eater'){
      let selected=eaters.length?[...eaters]:state.family.members.map(m=>m.id);
      if(selected.includes(rid)){if(selected.length===1){toast('함께 먹는 사람을 한 명 이상 골라주세요.');return;}selected=selected.filter(x=>x!==rid);}else selected.push(rid);
      eaters=selected;refreshControl(button);
    }
    if(action==='allergen'){const m=getFamilyDraft().members[Number(button.dataset.index)];m.allergens=m.allergens.includes(value)?m.allergens.filter(x=>x!==value):[...m.allergens,value];m.allergyStatus='specified';refreshControl(button);}
    if(action==='edit-member'||action==='member-done'){const m=getFamilyDraft().members[Number(button.dataset.index)];familyOpen=familyOpen===m.id?null:m.id;refreshControl(button,`#member-toggle-${button.dataset.index}`);}
    if(action==='add-member'&&getFamilyDraft().members.length<6){const m={id:id(),name:'',kind:'adult',age:null,allergens:[],allergyStatus:'unknown',note:''};familyDraft.members.push(m);familyOpen=m.id;refreshControl(button,`#member-name-${familyDraft.members.length-1}`,true);}
    if(action==='remove-member'){const f=getFamilyDraft(),index=Number(button.dataset.index);familyUndo={member:f.members[index],index};f.members.splice(index,1);familyOpen=null;refreshControl(button,f.members.length?`#member-toggle-${Math.min(index,f.members.length-1)}`:'[data-action="add-member"]',true);}
    if(action==='undo-member'&&familyUndo){const f=getFamilyDraft();if(f.members.length>=6){toast('가족은 6명까지 넣을 수 있어요.');return;}f.members.splice(Math.min(familyUndo.index,f.members.length),0,familyUndo.member);familyOpen=familyUndo.member.id;familyUndo=null;refreshControl(button,`#member-name-${f.members.findIndex(m=>m.id===familyOpen)}`,true);}
    if(action==='copy-preview'||action==='share-preview')sharePreview(action==='share-preview');
    if(action==='bookmark') {
      const saved=state.saved.includes(rid)?state.saved.filter(x=>x!==rid):[...state.saved,rid];
      if(commit({saved})) {button.setAttribute('aria-pressed',String(saved.includes(rid)));button.setAttribute('aria-label',saved.includes(rid)?'저장 취소':'레시피 저장');if(route().page==='shelf')refreshControl(button,saved.includes(rid)||shelfTab==='mine'?null:'.tabs [aria-selected="true"]');
        toast(saved.includes(rid)?'우리집 손맛에 저장했어요.':'저장을 취소했어요.');}
    }
    if(action==='compare-select') {selectedCompare=rid;render({focus:false,scroll:false});document.querySelector(`[data-action="compare-select"][data-id="${CSS.escape(rid)}"]`)?.focus({preventScroll:true});}
    if(action==='servings') {servings=Math.max(1,Math.min(8,servings+Number(delta)));render({focus:false,scroll:false});document.querySelector(`[data-action="servings"][data-delta="${delta}"]`)?.focus({preventScroll:true});}
    if(action==='start') {const r=recipe(rid);if(r)start(r);}
    if(action==='recook') {const e=state.entries.find(e=>e.id===rid);if(e)start(e.recipeSnapshot||recipe(e.recipeId),e.servings,'',e);}
    if(action==='step' && state.active) {const max=state.active.recipeSnapshot.steps.length-1;if(commit({active:{...state.active,step:Math.max(0,Math.min(max,state.active.step+Number(delta)))}}))render();}
    if(action==='use-up'){if(commit({feedback:{...state.feedback,pantryUse:{...(state.feedback.pantryUse||{}),[button.dataset.key]:value}}}))refreshControl(button,value==='left'?`#left-${CSS.escape(button.dataset.key)}`:undefined);}
    if(action==='rate') {if(commit({feedback:{...state.feedback,rating:value}})){document.querySelectorAll('[data-action="rate"]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.value===value)));document.querySelector('#rating-error').textContent='';}}
    if(action==='taste') {let tags=state.feedback.tags||[];tags=tags.includes(value)?tags.filter(t=>t!==value):[...tags,value];if(value==='간이 딱 좋아요' && tags.includes(value))tags=tags.filter(t=>!['조금 달아요','조금 짜요','싱거워요'].includes(t));else if(['조금 달아요','조금 짜요','싱거워요'].includes(value) && tags.includes(value))tags=tags.filter(t=>t!=='간이 딱 좋아요' && !(value==='싱거워요'&&t==='조금 짜요') && !(value==='조금 짜요'&&t==='싱거워요'));if(commit({feedback:{...state.feedback,tags}}))document.querySelectorAll('[data-action="taste"]').forEach(el=>el.setAttribute('aria-pressed',String(tags.includes(el.dataset.value))));}
    if(action==='record-month'){
      notesMonth=value;notesDay='';
      refreshControl(button,`[aria-label="${button.getAttribute('aria-label')}"]`);return;
    }
    if(action==='record-day'||action==='record-all'){
      notesDay=value&&notesDay!==value?value:'';
      refreshControl(button,value?null:'[data-action="record-day"][aria-pressed]');return;
    }
    if(action==='shelf-tab') {shelfTab=value;render({focus:false,scroll:false});document.querySelector(`[data-action="shelf-tab"][data-value="${value}"]`)?.focus({preventScroll:true});}
    if(action==='remove-photo' && commit({draft:{...state.draft,photo:''}}))refreshControl(button,'#recipe-photo');
    if(action==='delete-entry' && confirm('이 요리 기록을 삭제할까요? 삭제한 기록은 되돌릴 수 없어요.')){if(commit({entries:state.entries.filter(e=>e.id!==rid)}))go('notes');}
    if(action==='export') {
      const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`오늘의식탁-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);toast('백업 파일을 저장해 주세요.');
    }
    if(action==='install' && installPrompt) {installPrompt.prompt();installPrompt=null;}
  });
  document.addEventListener('submit',event=>{
    if(event.target.id==='pantry-edit-form'&&pantryEdit){
      event.preventDefault();const items=state.pantry.ingredients.map(i=>P.key(i.name)===pantryEdit.key?(({useBy,...rest})=>pantryEdit.useBy?{...rest,quantity:pantryEdit.quantity.trim().slice(0,60),useBy:pantryEdit.useBy}:{...rest,quantity:pantryEdit.quantity.trim().slice(0,60)})(i):i);
      if(savePantry({ingredients:items})){
        if(pantryLimit&&!dueWithin(P.freshness(items.find(i=>P.key(i.name)===pantryEdit.key)),pantryLimit))pantryLimit=0;
        pantryEdit=null;refreshControl(event.target,'.fridge-chip[aria-expanded="true"]',true);toast('저장했어요.');}return;
    }
    if(event.target.id==='pantry-form'){
      event.preventDefault();const text=pantryInput.name;
      if(/[,\n]/.test(text)){const result=P.addMany(state.pantry,text);if(!result.added){toast('이미 다 들어 있어요. 냉장고에는 100개까지 넣을 수 있어요.');return;}
        if(savePantry({ingredients:result.pantry.ingredients})){pantryInput={name:'',quantity:''};refreshControl(event.target,'#pantry-name');toast(`${result.added}개 넣었어요${result.skipped?` · ${result.skipped}개는 이미 있어요`:''}`);}return;}
      if(addIngredient(text)){pantryInput={name:'',quantity:''};refreshControl(event.target,'#pantry-name');}return;
    }
    if(event.target.id==='shopping-form'){
      event.preventDefault();
      const result=S.add(state.shopping,shoppingInput,{pantry:state.pantry});
      if(!result.added){toast('이미 장볼 것에 있거나 냉장고에 있는 재료예요.');return;}
      if(commit({shopping:result.list})){shoppingInput='';render({focus:false,scroll:false});document.querySelector('#shopping-name')?.focus({preventScroll:true});toast(`${result.added}개 담았어요${result.skipped?` · ${result.skipped}개는 이미 있어요`:''}`);}
      return;
    }
    if(event.target.id==='staple-form'){
      event.preventDefault();const name=stapleInput.trim().replace(/\s+/g,' ').slice(0,60),k=P.key(name);
      if(!k){document.querySelector('#staple-error').textContent='양념 이름을 적어주세요.';return;}
      if(P.names(state.pantry).some(n=>P.key(n)===k)){document.querySelector('#staple-error').textContent='냉장고에 이미 저장된 재료예요.';return;}
      if(state.pantry.staples.length>=40){document.querySelector('#staple-error').textContent='양념은 40개까지 넣을 수 있어요.';return;}
      if(savePantry({staples:[...state.pantry.staples,name]})){stapleInput='';stapleUndo=null;stapleNew=name;refreshControl(event.target,'#staple-name');toast(`${name} 담았어요.`);}return;
    }
    if(event.target.id==='family-form'){
      event.preventDefault();const draft=getFamilyDraft();
      const invalid=draft.members.findIndex(m=>!m.name.trim()||(m.kind==='child'&&m.age!=null&&(!Number.isInteger(m.age)||m.age<0||m.age>17))||(m.allergyStatus==='specified'&&!m.allergens.length&&!m.note.trim()));
      if(!draft.members.length||invalid>=0){
        if(invalid>=0)familyOpen=draft.members[invalid].id;
        render({focus:false,scroll:false});
        const m=draft.members[invalid],key=!m?.name.trim()?'name':m.kind==='child'&&m.age!=null&&(!Number.isInteger(m.age)||m.age<0||m.age>17)?'age':'allergy';
        const error=document.querySelector('#family-error');error.textContent=!draft.members.length?'함께 먹는 사람을 추가해 주세요.':key==='name'?'부르는 이름을 적어주세요.':key==='age'?'아이 나이는 0–17 사이의 정수로 적어주세요.':'피할 재료를 고르거나 식사 메모에 적어주세요.';
        const input=document.querySelector(`#member-${key}-${invalid}`);if(input){input.setAttribute('aria-invalid','true');input.setAttribute('aria-describedby','family-error');if(key==='allergy')document.querySelector(`#member-fields-${invalid} .member-note`).open=true;input.focus();}else error.focus();return;
      }
      const f=F.normalize(draft);
      if(commit({family:f})){familyDraft=null;familyOpen=null;familyUndo=null;eaters=[];go('home');toast('가족 입맛을 저장했어요.');}return;
    }
    if(event.target.id==='search-form'){event.preventDefault();const q=new FormData(event.target).get('query').trim();if(q)go(`results?q=${encodeURIComponent(q)}`);}
    if(event.target.id==='feedback-form') {
      event.preventDefault();if(!state.active)return;
      if(!state.feedback.rating){document.querySelector('#rating-error').textContent='전체적으로 어땠는지 하나 골라주세요.';document.querySelector('[data-action="rate"]').focus();return;}
      const form=new FormData(event.target),a=state.active,e={id:id(),recipeId:a.recipeId,title:a.title,recipeSnapshot:a.recipeSnapshot,servings:a.servings,date:new Date().toISOString(),rating:state.feedback.rating,tags:state.feedback.tags||[],actual:String(form.get('actual')||''),note:String(form.get('note')||''),next:String(form.get('next')||''),familyNotes:state.family.members.filter(m=>!(a.eaters||[]).length||a.eaters.includes(m.id)).map(m=>({name:m.name,note:state.feedback.familyNotes?.[m.id]||''}))};
      const use=state.feedback.pantryUse||{},left=state.feedback.pantryLeft||{},usedKeys=new Set(usedItems().map(i=>P.key(i.name)));let removed=0;
      const ingredients=state.pantry.ingredients.flatMap(i=>{const k=P.key(i.name);if(!usedKeys.has(k)||!use[k])return [i];if(use[k]==='left')return [{...i,quantity:String(left[k]??i.quantity??'').trim().slice(0,60)}];removed++;return [];});
      const patch={entries:[e,...state.entries],active:null,feedback:{}};if(usedKeys.size)patch.pantry=P.normalize({...state.pantry,ingredients,updatedAt:new Date().toISOString()});
      if(commit(patch)){notesMonth='';notesDay='';go(`entry?id=${encodeURIComponent(e.id)}&saved=1`);if(removed)toast(`냉장고에서 ${removed}개 뺐어요.`);}
    }
    if(event.target.id==='recipe-form') {
      event.preventDefault();if(photoBusy){toast('사진을 준비하고 있어요. 잠시 후 저장해 주세요.');return;}
      const form=event.target,fd=new FormData(form),value=key=>String(fd.get(key)||'').trim();
      let first=null;for(const key of ['title','ingredients','steps']){const input=form.elements.namedItem(key),missing=!value(key);input.setAttribute('aria-invalid',String(missing));document.querySelector(`#${key}-error`).textContent=missing?({title:'요리 이름을 적어주세요.',ingredients:'재료를 한 가지 이상 적어주세요.',steps:'만드는 순서를 한 단계 이상 적어주세요.'}[key]):'';if(missing&&!first)first=input;}
      if(first){first.focus();return;}
      for(const [key,max] of [['servings',20],['minutes',1440]]){
        const invalid=value(key)&&(!Number.isInteger(Number(value(key)))||Number(value(key))<1||Number(value(key))>max);
        form.elements[key].setAttribute('aria-invalid',String(Boolean(invalid)));document.querySelector(`#${key}-error`).textContent=invalid?`1–${max} 사이의 정수로 적어주세요.`:'';
        if(invalid&&!first)first=form.elements[key];
      }
      const badSource=value('source')&&!safeUrl(value('source'));
      form.elements.source.setAttribute('aria-invalid',String(Boolean(badSource)));document.querySelector('#source-error').textContent=badSource?'http:// 또는 https:// 주소를 적어주세요.':'';if(badSource&&!first)first=form.elements.source;
      if(first){document.querySelector('#recipe-options').open=true;first.focus();return;}
      const d=state.draft,r={id:d.editId||`mine-${id()}`,title:value('title'),dish:value('title'),description:value('description'),minutes:value('minutes')?Number(value('minutes')):null,servings:value('servings')?Number(value('servings')):null,ingredients:value('ingredients').split('\n').map(x=>x.trim()).filter(Boolean).map(x=>({name:x})),steps:value('steps').split('\n').map(x=>x.trim()).filter(Boolean).map((text,i)=>({title:`${i+1}단계`,text})),photo:d.photo||'',source:safeUrl(value('source')),visibility:d.visibility||'private',sample:false,tags:[],created:recipe(d.editId)?.created||new Date().toISOString()};
      if(commit({recipes:[r,...state.recipes.filter(item=>item.id!==r.id)],draft:{}})){shelfTab='mine';go('shelf');toast('우리집 손맛에 저장했어요.');}
    }
  });
  document.addEventListener('toggle',event=>{
    if(event.target.id==='recipe-options'&&event.target.isConnected&&state.draft.extrasOpen!==event.target.open)commit({draft:{...state.draft,extrasOpen:event.target.open}});
  },true);
  document.addEventListener('change',async event=>{
    if(event.target.closest('#family-form')){updateFamilyField(event.target);if(['kind','allergyStatus'].includes(event.target.dataset.memberKey)||event.target.dataset.familyKey)refreshControl(event.target);}
    if(event.target.dataset.scanKey==='name'){
      const row=event.target.closest('.scan-product');
      row.querySelector('[data-food-photo]').outerHTML=ingredientImage(event.target.value,row.querySelector('[type=checkbox]').checked);
      window.FoodPhotos.observe(document.querySelector('#main'));
    }
    if(event.target.dataset.scanKey==='checked'){const found=scan.items[Number(event.target.dataset.scanIndex)];if(found){found.checked=event.target.checked;const apply=document.querySelector('#scan-apply');if(apply){apply.textContent=`${scanCount()}개 냉장고에 넣기`;apply.disabled=!scanCount();}}}
    if(event.target.id==='pantry-photo') {
      const files=Array.from(event.target.files||[]);if(!files.length||scan.status==='busy')return;
      if(window.TABLE_SAMPLE_ORDERS){
        event.target.value='';
        toast('미리보기에서는 연동 메뉴의 예시 주문을 이용해 주세요.');
        return;
      }
      if(files.length>5){toast('사진은 한 번에 5장까지 골라 주세요.');event.target.value='';return;}
      const items=scan.items.map(i=>({...i})),failures=[];
      let duplicates=0,read=0;
      scan={status:'busy',items,current:1,total:files.length,message:`사진 1 / ${files.length} 읽는 중…`};
      const repaint=()=>{if(route().page==='pantry')render({focus:false,scroll:false});};
      repaint();
      for(let n=0;n<files.length;n++){
        const file=files[n];let objectUrl;
        scan.current=n+1;scan.message=`사진 ${n+1} / ${files.length} 읽는 중…`;repaint();
        try {
          if(file.size>25*1024*1024)throw new Error('25MB 이하의 사진을 골라 주세요.');
          let picture;
          try{objectUrl=URL.createObjectURL(file);const image=new Image();image.src=objectUrl;await image.decode();const scale=Math.min(1,1600/Math.max(image.width,image.height)),canvas=document.createElement('canvas');canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);picture=canvas.toDataURL('image/jpeg',.82);}
          catch{throw new Error('사진을 열지 못했어요. JPG나 PNG로 다시 골라 주세요.');}
          let response;const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),70000);
          try{response=await fetch('api/pantry/scan',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({image:picture}),signal:controller.signal});}
          catch{throw new Error('연결을 확인하고 다시 골라 주세요.');}
          finally{clearTimeout(timer);}
          const data=await response.json().catch(()=>null);
          if(!response.ok||!Array.isArray(data?.items))throw new Error(data?.message||'사진 읽기를 마치지 못했어요. 다시 골라 주세요.');
          const next=data.items.filter(i=>i&&typeof i.name==='string'&&P.key(i.name)).slice(0,40).map(i=>({name:i.name.slice(0,60),quantity:typeof i.quantity==='string'?i.quantity.slice(0,60):'',checked:!(i.snack===true||P.isSnack(i.name))}));
          if(!next.length)throw new Error('재료를 찾지 못했어요. 글자가 잘 보이는 사진을 골라 주세요.');
          for(const item of next){
            if(items.some(i=>P.key(i.name)===P.key(item.name))){duplicates++;continue;}
            items.push(item);
          }
          read++;
        } catch(error){failures.push(`${n+1}번 사진: ${error.message}`);}
        finally{if(objectUrl)URL.revokeObjectURL(objectUrl);}
      }
      const message=[`${files.length}장 중 ${read}장 읽었어요.`,...failures,duplicates?'겹친 재료는 처음 읽은 양을 남겼어요. 합칠 양을 확인해 주세요.':'',items.some(i=>!i.checked)?'과자·간식은 체크를 빼 뒀어요. 넣으려면 체크해 주세요.':''].filter(Boolean).join(' ');
      scan={status:items.length?'review':'idle',items,message};
      if(route().page==='pantry'&&route().params.get('tab')!=='staples'){repaint();document.querySelector(items.length?'#scan-check-0':'#pantry-photo')?.focus();}
    }
    if(event.target.id==='recipe-photo') {
      const file=event.target.files?.[0];if(!file)return;
      if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)){toast('JPG, PNG, WebP, GIF 사진을 골라주세요. HEIC는 JPG로 바꿔 주세요.');event.target.value='';return;}
      if(file.size>10*1024*1024){toast('10MB 이하의 사진을 골라주세요.');event.target.value='';return;}
      photoBusy=true;document.querySelector('#photo-status').textContent='사진을 준비하고 있어요…';
      const objectUrl=URL.createObjectURL(file);
      try {const image=new Image();image.src=objectUrl;await image.decode();const scale=Math.min(1,1000/Math.max(image.width,image.height)),canvas=document.createElement('canvas');canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);const data=canvas.toDataURL('image/jpeg',.8);if(commit({draft:{...state.draft,photo:data}})){render({focus:false,scroll:false});toast('사진을 추가했어요.');}}
      catch{toast('사진을 읽지 못했어요. 다른 JPG나 PNG 사진을 골라주세요.');if(document.querySelector('#photo-status'))document.querySelector('#photo-status').textContent='사진을 읽지 못했어요. 다른 사진으로 다시 시도해 주세요.';}
      finally{URL.revokeObjectURL(objectUrl);photoBusy=false;}
    }
    if(event.target.id==='backup-file') {
      const file=event.target.files?.[0];if(!file)return;
      if(file.size>20*1024*1024){toast('20MB 이하의 백업 파일을 골라주세요.');return;}
      try{const data=JSON.parse(await file.text());if(!validState(data))throw new Error();if(!confirm('백업의 레시피·기록·냉장고를 현재 목록에 합칠까요? 겹치는 내용은 현재 기기의 것을 유지해요. 가족 입맛은 아직 저장하지 않은 경우에만 가져와요.'))return;
      const merge=(old,add)=>[...old,...add.filter(x=>!old.some(y=>y.id===x.id))];if(commit({recipes:merge(state.recipes,data.recipes),entries:merge(state.entries,data.entries).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)),saved:[...new Set([...state.saved,...data.saved])],family:state.family.members.length?state.family:F.normalize(data.family),pantry:P.merge(state.pantry,data.pantry),selections:selectionHistory([...selectionHistory(state.selections),...selectionHistory(data.selections).filter(x=>!selectionHistory(state.selections).some(y=>y.recipeId===x.recipeId))])})){familyDraft=null;toast('백업한 레시피·기록·냉장고를 가져왔어요.');render({focus:false,scroll:false});}}
      catch{toast('우리집 한끼에서 만든 올바른 백업 파일을 골라주세요.');}
    }
  });
  function refreshShelfDate(){
    const shelf=document.querySelector('.fridge-unit[data-day], .cabinet[data-day], #TD-01[data-day], .meal-log[data-day]');
    if(document.visibilityState==='visible' && shelf && shelf.dataset.day!==P.today())showShared();
  }
  function atMidnight(){
    const next=new Date();next.setHours(24,0,0,50);
    setTimeout(()=>{refreshShelfDate();atMidnight();},Math.max(1000,next-Date.now()));
  }
  atMidnight();
  document.addEventListener('visibilitychange',refreshShelfDate);
  window.addEventListener('pageshow',refreshShelfDate);
  // A reload, restored tab or history entry must start at a closed door.
  let enteringCabinet=false;
  function openPantry(path){
    if(route().page==='cabinet'){
      enteringCabinet=true;
      const door=route().params.get('tab')==='spices'?'spices':'food';
      path+=(path.includes('?')?'&':'?')+'door='+door;
    }
    go(path);
  }
  function closeRestoredDoors(){
    const {page,params}=route();
    if(page!=='pantry'||!params.has('door'))return false;
    history.replaceState(history.state,'',params.get('door')==='spices'?'#cabinet?tab=spices':'#cabinet');
    return true;
  }
  closeRestoredDoors();
  // An old address, reload or history restore must never open the cupboard.
  // Only an explicit tap on the closed doors enters the seasoning editor.
  function closeRestoredCabinet(){
    const {page,params}=route();
    if(page!=='pantry'||params.get('tab')!=='staples')return false;
    history.replaceState(history.state,'','#pantry');
    return true;
  }
  closeRestoredCabinet();
  window.addEventListener('pageshow',event=>{
    if(event.persisted&&(closeRestoredDoors()||closeRestoredCabinet()))render({focus:false});
  });
  window.addEventListener('hashchange',()=>{
    scrollIntent=0;
    if(!enteringCabinet)closeRestoredDoors();
    enteringCabinet=false;
    if(!openingSpices)closeRestoredCabinet();
    const {page,params}=route();if(page==='recipe')servings=recipe(params.get('id'))?.servings||2;else{shoppingNotice='';shoppingNoticeRecipe='';}
    render();
    if(page==='pantry'&&params.has('door')&&pantryAdding)document.querySelector('#pantry-name')?.focus();
    openingSpices=false;
  });
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;if(route().page==='about')render({focus:false,scroll:false});});
  window.addEventListener('storage',event=>{if(event.key===KEY&&event.newValue){try{const data=JSON.parse(event.newValue);if(validState(data)){state={...blank(),...data,family:F.normalize(data.family),pantry:P.normalize(data.pantry),shopping:S.normalize(data.shopping),selections:selectionHistory(data.selections)};if(!['create','feedback','cook','family','pantry'].includes(route().page))render({focus:false,scroll:false});}}catch{/* Leave current data intact. */}}});

  if('serviceWorker' in navigator && ['https:','http:'].includes(location.protocol))navigator.serviceWorker.register('./sw.js').catch(()=>{/* Core app still works; installation help remains available. */});
  if(route().page==='recipe')servings=recipe(route().params.get('id'))?.servings||2;
  render({focus:false});
  // Family sharing: take in what the other phone changed, without disturbing someone who is typing.
  function applyShared(patch){
    if(readError)return false;
    for(const key of ['recipes','entries','saved'])if(key in patch&&!Array.isArray(patch[key]))return false;
    const next={...state,...patch};
    if('pantry' in patch)next.pantry=P.normalize(patch.pantry);
    if('family' in patch)next.family=F.normalize(patch.family);
    if('selections' in patch)next.selections=selectionHistory(patch.selections);
    if('shopping' in patch)next.shopping=S.normalize(patch.shopping);
    try{localStorage.setItem(KEY,JSON.stringify(next));}catch{return false;}
    state=next;
    if(route().page!=='family')familyDraft=null;
    showShared();
    return true;
  }
  // Redraw now when nobody is mid-word; otherwise wait until they leave the field.
  let sharedPending=false;
  function showShared(){
    if(['create','feedback','cook','family'].includes(route().page))return;
    const field=document.activeElement,typing=/^(INPUT|TEXTAREA|SELECT)$/.test(field?.tagName||'');
    if(typing&&(field.value||!field.id)){sharedPending=true;return;}
    sharedPending=false;render({focus:false,scroll:false});
    if(typing)document.querySelector(`#${CSS.escape(field.id)}`)?.focus({preventScroll:true});
  }
  document.addEventListener('focusout',()=>{if(sharedPending)setTimeout(()=>{if(sharedPending)showShared();},0);});
  window.TableSync?.start({get:()=>state,apply:applyShared,ready:()=>{if(route().page==='pantry'&&!/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName||''))render({focus:false,scroll:false});}});
})();
