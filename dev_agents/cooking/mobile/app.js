/* Mobile UI. The sync module handles family sharing on configured servers. */
(() => {
  'use strict';
  const KEY = 'today-table-mobile-v1';
  const seeds = window.TABLE_RECIPES, catalogue = window.TABLE_CATALOGUE, houseRecipes = (window.TABLE_HOUSE_RECIPES||[]).map(r=>({...r,house:true,external:false,sample:false})), publicRecipes = (window.TABLE_PUBLIC_RECIPES||[]).map(r=>({...r,public:true,external:false,sample:false,servings:null})), F = window.TableFamily, P = window.TablePantry, S = window.TableShopping, R = window.TableRecommendations;
  const blank = () => ({version: 1, recipes: [], entries: [], saved: [], selections:[], active: null, draft: {}, feedback: {}, family: F.empty(),pantry:P.empty(),shopping:[]});
  let state = blank(), readError = '', toastTimer, installPrompt, shelfTab = null;
  let notesMonth='',notesDay='',chosenTip='';
  let bookLimit=12;
  let todayPick=null;
  const Meals=window.TableMeals;
  let servings = 2, selectedCompare = 'soy-light', photoBusy = false;
  let compareIds = [], resultFilter = '전체', lastQuery = '', eaters = [], familyDraft = null, pantrySort=false, resultLimit=5;
  let pantryInput={name:'',quantity:''};
  let shoppingInput='',shoppingNotice='',shoppingNoticeRecipe='';
  const shoppingSelected=new Set();
  let familyOpen=null, familyUndo=null, familyOriginal;
  let pantryLimit=0;
  const foldedShelves=new Set();
  let pantryAdding=false,pantryEdit=null,pantryOpen=null,pantryUndo=null,bulkInput='',lastResults='results?q=콩나물밥';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const id = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const icons = {
    familyList:'<path d="M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1"/>',
    familyTable:'<path d="M3 11h18q-.8 6-7 7.5l.7 1.5H9.3l.7-1.5Q3.8 17 3 11ZM5 11a7 6 0 0 1 14 0M10 3V2m4 1V2"/>',
    bowl:'<path d="M4 12h16"/><path d="M5 12a7 7 0 0 0 14 0"/><path d="M9 19h6"/>',
    pantry:'<rect x="5" y="2" width="14" height="20" rx="2.5"/><path d="M5 10h14"/><path d="M9 6v1.5M9 13.5V16"/>',
    notes:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    recipes:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    family:'<circle cx="9" cy="8" r="3"/><path d="M3 19a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 19a5 5 0 0 1 5-4.5"/>',
    bag:'<path d="M5 7.7h14l1.3 11q.3 2.5-2.5 2.5H6.2q-2.8 0-2.5-2.5L5 7.7Z"/><path d="M8.5 10V6a3.5 3.5 0 0 1 7 0v4"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    fridge:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M5 10h14M8 5v2m0 6v4"/>',
    book:'<path d="M4 4h13a3 3 0 0 1 3 3v14H7a3 3 0 0 1-3-3V4Z"/><path d="M4 17h16M8 4v13m4-8h4m-4 4h4"/>',
    recipe:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6m-6 4h6m-6 4h3M3 7h4m-4 5h4m-4 5h4"/>',
    plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>',
    back:'<path d="m14 5-7 7 7 7"/>', chevron:'<path d="m9 5 7 7-7 7"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    people:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m3 9v-2a5 5 0 0 0-3-4"/>',
    bookmark:'<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z"/>',
    shuffle:'<path d="M16 3h5v5M4 20 21 3m0 13v5h-5m-1-6 6 6M4 4l5 5"/>',
    history:'<path d="M3 4v5h5M3.5 9A9 9 0 1 1 3 13m9-6v5l3 2"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    soupPot:'<path fill="#a4ba99" d="M4.8 10.2h14.4v5.2a4 4 0 0 1-4 4H8.8a4 4 0 0 1-4-4z"/><path d="M4.5 11H2.8a1.5 1.5 0 0 0 0 3h2m14.7-3h1.7a1.5 1.5 0 0 1 0 3h-2M4 10.1h16M9.2 7c1.5-1.6-1.5-2 0-3.6m5.2 3.6c1.5-1.6-1.5-2 0-3.6"/>',
    sidePlate:'<path fill="#fff2d4" d="M8.2 4.3Q12 .7 15.8 4.3q4.8-.7 4.6 4.2 4 3.6.2 7.2.1 5-4.8 4.2-3.8 3.7-7.6 0-5 .8-4.8-4.2-3.6-3.6.2-7.2-.2-4.9 4.6-4.2Z"/><path d="M7.6 13.3q4.2 3.8 8.8-.5"/><path fill="#d78b49" d="M8.9 10.2q2.4-3.9 6.1-1.1-2.2 3.5-6.1 1.1Z"/>',
    riceBowl:'<path fill="#fff8e7" d="M4.4 10.8Q4 7.5 7.1 7q1-3.5 4.1-2.1 2.6-2.3 4.3.4 3.7-.4 3.9 3.2l.2 2.5Z"/><path fill="#a9bbd8" d="M3 10.5h18q-.8 6.8-7.1 8.7l.8 1.5H9.3l.8-1.5Q3.8 17.4 3 10.5Z"/><path d="M4 13h16m-10-5 .8-.4m4 .6.8.3"/>',
    pot:'<path d="M4 10h16v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zM2 10h20M5 9q7-7 14 0M10 5V3h4v2M2 13h2m16 0h2"/>',
    cooker:'<rect x="3" y="5" width="18" height="15" rx="5"/><path d="M3 10h18M9 5V3h6v2m-5 9h4M7 20v1m10-1v1"/>',
    hourglass:'<path d="M5 3h14M5 21h14M7 3v3q0 3 5 6-5 3-5 6v3M17 3v3q0 3-5 6 5 3 5 6v3M8 7h8M9 18h6"/>',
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
  const photo = r => (r.public&&/^https:\/\/www\.foodsafetykorea\.go\.kr\//.test(r.photo||'')?r.photo:'') || ['assets/beef-pot-rice.webp','assets/soy-chicken.png','assets/sprout-rice-thumb.jpg','assets/sprout-beef.jpg','assets/sprout-radish.jpg','assets/sprout-dallae.jpg','assets/egg-rice.jpg','assets/soy-tofu.jpg','assets/seaweed-soup.jpg'].includes(r.photo) || /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(r.photo || '') ? r.photo : '';
  const thumbnail = r => window.FoodPhotos.thumbnail(r,photo(r));
  const route = () => {
    const [page, query = ''] = (location.hash.slice(1) || 'home').split('?');
    if(page==='spice'||page==='staples'||page==='pantry'&&new URLSearchParams(query).get('tab')==='staples')
      return {page:'cabinet',params:new URLSearchParams('tab=spices')};
    return {page:page==='TD-01'?'home':page==='book'?'shelf':page==='diary'?'notes':page, params: new URLSearchParams(query)};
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
    return `<div class="eaters"><div class="section-heading"><span>오늘 함께 먹는 사람</span><a class="text-button" href="#family">기준 수정</a></div><div class="quick-search">${f.members.map(m=>`<button class="chip" data-action="eater" data-id="${esc(m.id)}" aria-pressed="${!eaters.length||eaters.includes(m.id)}">${icon(m.kind==='child'?'smile':'people')}${esc(m.name)}</button>`).join('')}</div></div>`;
  }
  function resultCard(r,blocked=false,note=''){
    const review=F.assess(r,state.family,eaters),selected=compareIds.includes(r.id);
    return `<article class="candidate ${blocked?'candidate-excluded':''}"><div class="candidate-source">${r.external?sourceBadge(r):`<span class="source-monogram">${r.public?'식':r.house?'한':r.sample?'예':'내'}</span><span>${r.public?'식품안전나라':r.house?'우리집 한끼 레시피':r.sample?'예시 레시피':'우리 집 레시피'}</span>`}</div>
      <a class="candidate-main" href="${href('recipe',r.id)}">${recipeImage(r)}<div class="candidate-copy"><h2>${esc(r.title)}</h2><p class="candidate-time">${icon('clock')}<strong>${esc(recipeTime(r))}</strong><span>${esc(r.public||r.house?COURSES.find(c=>c[0]===courseOf(r))[1]:r.equipment||r.difficulty||'직접 등록')}</span></p><p class="candidate-ingredients"><span>주요 재료</span>${(r.mainIngredients||r.ingredients.slice(0,3).map(i=>i.name)).map(esc).join(' · ')}</p></div></a>
      ${r.difference?`<p class="candidate-difference">${esc(r.difference)}</p>`:''}${note}${pantryMatch(r)}
      <div class="candidate-bottom">${review.blocked||review.members.some(m=>m.allergens.length)?`<span class="review-label ${review.blocked?'danger':''}">${icon('info')}${esc(review.label)}</span>`:'<span></span>'}${!blocked?`<button class="compare-toggle" data-action="toggle-compare" data-id="${esc(r.id)}" aria-pressed="${selected}" aria-label="${esc(r.title)} 비교 ${selected?'선택 해제':'선택'}">${icon(selected?'check':'plus')}${selected?'비교 선택됨':'비교할 레시피 선택'}</button>`:''}</div>
      ${review.blocked?`<p class="field-error">${review.conflicts.map(c=>`${esc(c.name)} · ${esc(c.allergen)}`).join(', ')}</p>`:''}</article>`;
  }
  function photoAttributes(src,large) {
    const full=large && window.FoodPhotos.largeSource(src);
    return full ? `src="${esc(full)}" data-photo-fallback="${esc(src)}"` : `src="${esc(src)}"`;
  }
  function foodPhoto(kind, name, {source='', credit='', large=false, generate=true}={}) {
    const basic = window.FoodPhotos.preset(kind, name);
    const src = window.FoodPhotos.allowed(source || basic) || window.FoodPhotos.basket;
    const caption = src===window.FoodPhotos.basket ? '기본 이미지' : src.startsWith('api/photo-published/')||!source ? 'AI 예시' : credit;
    const request = source || basic || !name ? '' : (generate ? 'data-generate-photo' : 'data-lookup-photo');
    const classes = kind === 'ingredient' ? 'market-item-photo' : 'recipe-thumb' + (large ? ' recipe-thumb-large' : '');
    return `<span class="${classes}" data-food-photo data-kind="${kind}" data-name="${esc(name)}" ${request}><img ${photoAttributes(src,large)} alt="${esc(caption==='기본 이미지'?'기본 장바구니 사진':name+' '+(caption||'사진'))}" loading="lazy" decoding="async">${kind==='dish'&&caption?`<span class="thumb-credit">${caption}</span>`:''}</span>`;
  }
  function recipeImage(r, {large=false}={}) {
    const name = r.dish || r.title;
    if (!large && r.public) {
      const sample = window.FoodPhotos.tableSample(name);
      if(sample)return foodPhoto('dish',name,{source:sample,credit:'AI 예시'});
    }
    let owner = r;
    if (!thumbnail(r) && !window.FoodPhotos.preset('dish',name)) {
      const key = window.FoodPhotos.key(name);
      owner = all().find(other => window.FoodPhotos.key(other.dish || other.title) === key && thumbnail(other)) || r;
    }
    return foodPhoto('dish', name, {source:thumbnail(owner), credit:owner.sample||owner.external||['assets/soy-chicken.png','assets/beef-pot-rice.webp'].includes(owner.photo)?'AI 예시':'', large});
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
  function recipePantry(){
    return ['home','shelf'].includes(route().params.get('from'))?R.mealPantry(state.pantry,nextMeal(new Date()).target):state.pantry;
  }
  function pantryMatch(r,full=false){
    const m=P.match(r,full?recipePantry():state.pantry);
    if(!m.configured)return full?`<a class="pantry-summary" href="#cabinet">${icon('fridge')}<span><strong>냉장고 등록</strong></span>${icon('chevron')}</a>`:'';
    const list=items=>items.length?items.slice(0,full?100:3).map(esc).join(' · ')+(items.length>(full?100:3)?` 외 ${items.length-3}개`:''):'없음';
    return `<div class="pantry-match ${full?'pantry-match-full':''}">${full?'<div class="section-heading"><h2>냉장고와 비교</h2><a class="text-button" href="#cabinet">수정</a></div>':''}<p class="pantry-have">${icon('check')}<span><strong>집에 있어요</strong> ${list(m.have)}</span></p><p><span><strong>더 챙겨요</strong> ${list(m.missing)}</span></p>${full?'<p class="help">일부 재료 이름 기준 · 전체 목록·분량·제품은 원문 확인</p>':''}</div>`;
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
  const dueWithin=(f,limit=Infinity)=>Number.isFinite(f?.left)&&f.left>=0&&f.left<=limit;
  function expiryStamp(f){
    if(!Number.isFinite(f?.left))return '';
    const label=f.left<0?'기한 지남':f.left===0?'오늘':`D-${f.left}`;
    const tone=f.left<0?'past':f.left<=3?'soon':f.left<=7?'week':'later';
    return `<time class="expiry ${tone}" datetime="${esc(f.useBy)}" aria-label="${P.remainingLabel(f)}">${f.guess?'예상 ':''}${label}</time>`;
  }
  const weekday=d=>'일월화수목금토'[d.getDay()];
  function nextMeal(now){
    const morning=now.getHours()>=21,target=new Date(now);
    if(morning)target.setDate(target.getDate()+1);
    return {meal:morning?'내일 아침':'오늘 저녁',target};
  }
  function priorityShelf(now){
    const items=P.shelfRows(state.pantry.ingredients,now).filter(({f})=>dueWithin(f,3))
      .sort((a,b)=>a.f.left-b.f.left);
    if(!items.length)return '';
    return `<section class="priority" aria-labelledby="priority-title">
      <h2 id="priority-title">3일 안에 끝나는 재료 <span>${items.length}개</span></h2>
      <div class="priority-items">${items.map(({i,f})=>{
        const src=window.FoodPhotos.allowed(window.FoodPhotos.preset('ingredient',i.name));
        return `<a href="#results?from=ingredient&q=${encodeURIComponent(i.name)}" class="${f.left<=1?'urgent':''}" aria-label="${esc(i.name)} · ${P.remainingLabel(f)} · 레시피">
          ${src?`<img src="${src}" alt=""> `:icon('fridge')}<span>${esc(i.name)}</span>
          <time datetime="${esc(f.useBy)}">${f.guess?'예상 ':''}${f.left?'D-'+f.left:'오늘'}</time></a>`;
      }).join('')}</div></section>`;
  }
  const SHELF_LABELS={upper:'상부칸',lower:'하부칸',freezer:'냉동',room:'실온'};
  function spiceCabinet(p){
    return `${spiceDoors()}
      <button type="button" class="spice-closed" data-action="pantry-tab" data-value="staples" aria-label="양념 관리 · ${p.staples.length}가지">
        <span class="door-caption"><strong>양념</strong><span>${p.staples.length}가지</span>관리 ${icon('chevron')}</span>
      </button>${moon.undoRow(p)}`;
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
  function inventoryRows(p){
    return P.shelfRows(p.ingredients).sort((a,b)=>(a.f?.left??Infinity)-(b.f?.left??Infinity));
  }
  function expiryFilters(all){
    const filters=[[0,'전체'],[3,'3일 이내'],[7,'7일 이내']];
    const tabs=filters.map(([days,label])=>{
      const count=days?all.filter(x=>dueWithin(x.f,days)).length:all.length;
      return `<button type="button" data-action="due-filter" data-value="${days}" aria-pressed="${days===pantryLimit}">${label} <span>${count}</span></button>`;
    }).join('');
    return `<div class="expiry-filters" role="group" aria-label="남은 기한">${tabs}</div>`;
  }
  function pantryLists(all,inside=false){
    const chip=({i,n,f})=>`<button type="button" class="fridge-chip" data-action="pantry-open" data-index="${n}"
      aria-expanded="${pantryOpen===P.key(i.name)}" aria-label="${esc(i.name)}" aria-describedby="expiry-${n}">
      ${ingredientImage(i.name,!inside)}
      <span class="fridge-name">${esc(i.name)}</span>
      ${inside&&i.quantity?`<span class="shelf-quantity">${esc(i.quantity)}</span>`:''}
      <span class="fridge-tag">${expiryStamp(f)}</span>
      <span id="expiry-${n}" hidden>${inside&&i.quantity?esc(i.quantity)+' · ':''}${P.remainingLabel(f)}</span></button>`;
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
        </div>${inside&&!(f?.left<0)?`<a class="text-button food-recipes" href="#results?q=${encodeURIComponent(i.name)}&from=cabinet">요리 찾기 ${icon('chevron')}</a>`:''}
        <button type="button" class="text-button" data-action="pantry-remove" data-index="${n}" aria-label="${esc(i.name)} ${removeLabel}">${removeLabel} ${icon('check')}</button>`}</div>`;
    };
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
    return `<div class="fridge-unit" data-day="${P.today()}">${inside?'':expiryFilters(all)}
      ${body?`<div class="fridge">${body}</div>`:''}${shelf('room',inside?'실온':'찬장',at('room'))}
      ${rows.length?'':`<p class="empty-filter" role="status">기한이 ${pantryLimit}일 안에 끝나는 재료가 없어요.</p>`}</div>`;
  }
  function pantryAddForm(){
    return `<form id="pantry-form" class="pantry-add"><label class="field" for="pantry-name">재료 이름</label><div class="pantry-add-row"><input class="input" id="pantry-name" maxlength="600" value="${esc(pantryInput.name)}" placeholder="양파, 대파, 콩나물" required autocomplete="off"><button class="button primary" type="submit">넣기</button></div><p class="help">쉼표로 나누면 여러 개가 한 번에 들어가요.</p><p class="field-error" id="pantry-error" role="alert"></p></form>`;
  }
  function quickChips(keys){
    const left=P.QUICK.filter(n=>!keys.has(P.key(n)));
    return left.length?`<div class="pantry-quick"><h2 class="quiet-heading">자주 사는 재료</h2><div class="quick-search">${left.map(n=>`<button class="chip" data-action="pantry-quick" data-value="${n}">${icon('plus')}${n}</button>`).join('')}</div></div>`:'';
  }
  function spiceDoors(){
    return `<div class="inlay jars compact">
      <div class="cabinet-art">
        <div id="cabinet-contents" class="cabinet-contents" role="region" aria-label="양념 찬장 안쪽" inert></div>
        <button type="button" class="lacquer" data-action="peek" aria-label="양념 찬장 열기" aria-expanded="false" aria-controls="cabinet-contents"></button>
      </div>
      <div class="inlay-caption">
        <div class="inlay-controls" hidden>
          <div class="shelf-pager" hidden><button type="button" data-action="previous-shelf" aria-label="이전 선반">${icon('chevron')}</button>
            <span aria-live="polite"></span><button type="button" data-action="next-shelf" aria-label="다음 선반">${icon('chevron')}</button></div>
          <button type="button" class="inlay-close" data-action="close-doors">문 닫기</button>
        </div>
      </div>
    </div>`;
  }
  function fillSpicePreview(box){
    const p=state.pantry,size=4;
    const list=moon.shelfNames(p,size);
    const rail=box.querySelector('.cabinet-contents');
    if(!list.length){
      rail.innerHTML='<a class="inlay-empty" href="#cabinet?tab=spices">양념 추가</a>';
      return;
    }
    const item=name=>`<li>${P.spiceLevel(p,name)
      ?`<a href="#cabinet?tab=spices" aria-label="${esc(name)} 양념 관리">${moon.jar(name)}</a>`
      :moon.suggestion(name)}</li>`;
    const pages=Math.ceil(list.length/size);
    rail.innerHTML=Array.from({length:pages},(_,n)=>`<ul class="inlay-shelf" aria-label="${n+1}번째 선반">${list.slice(n*size,(n+1)*size).map(item).join('')}</ul>`).join('');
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
    const toggle=box.querySelector('.cabinet-enter');
    if(open&&!rail.childElementCount){
      if(toggle){
        const p=state.pantry;
        rail.innerHTML=pantryUndoRow()+(p.ingredients.length?pantryLists(inventoryRows(p),true):
          `<div class="inlay-empty"><p>담아 둔 재료가 없어요</p><button type="button" data-action="cabinet-add">${icon('plus')} 첫 재료 넣기</button></div>`);
        window.FoodPhotos.observe(document.querySelector('#main'));
      }else fillSpicePreview(box);
    }
    box.classList.toggle('is-open',open);
    rail.inert=!open;
    door.inert=open;
    door.setAttribute('aria-expanded',String(open));
    if(toggle){
      toggle.setAttribute('aria-expanded',String(open));
      toggle.querySelector('b').textContent=open?'문 닫기':'문 열기';
    }else box.querySelector('.inlay-controls').hidden=!open;
    if(byHand)(toggle||(open?box.querySelector('.inlay-close'):door)).focus({preventScroll:true});
  }
  // Use genuine input, not initial layout, route scroll restoration or a stationary pointer.
  function approachCabinet(x,y,scrolling=false){
    const box=document.querySelector('.inlay:not(.is-open)');
    if(!box||document.querySelector('dialog[open]'))return;
    if(!scrolling&&document.elementFromPoint(x,y)?.closest('.cabinet-top button'))return;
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
  const moon=window.createMoonSpice({
    get:()=>state,commit,render,toast,esc,icon,recipeTime,
    recipes:()=>all().filter(r=>!F.assess(r,state.family,eaters).blocked),
    recipePhoto:r=>window.FoodPhotos.allowed((r.public&&window.FoodPhotos.tableSample(r.dish||r.title))||thumbnail(r)||window.FoodPhotos.preset('dish',r.dish||r.title))
  });
  function cabinetPage(){
    const p=state.pantry;
    if(route().params.get('tab')==='spices')return moon.page(p);
    if(scan.status==='busy'||scan.status==='review')return pantryPage();
    const has=p.ingredients.length>0;
    return `<section class="cabinet food-cabinet" data-day="${P.today()}">
      <h2 class="sr-only">우리집 냉장고</h2>
      ${moon.tabs(p,false,pantryAdding)}
      ${pantryAdding?`<div class="food-add">
        <div class="pantry-actions">${orderLink()}${scanBlock()}</div>${orderDialog()}${pantryAddForm()}${quickChips(new Set(P.names(p).map(P.key)))}
      </div>`:''}
      ${scan.message?`<p class="help" role="status">${esc(scan.message)}</p>`:''}
      <div class="inlay food">
        <div class="cabinet-top">
          <button type="button" class="cabinet-enter" data-action="cabinet-open" aria-controls="cabinet-contents" aria-expanded="false">${moon.doorIcon}<b>문 열기</b></button>
          ${has?expiryFilters(inventoryRows(p)):''}
        </div>
        <div class="cabinet-art">
          <div id="cabinet-contents" class="cabinet-contents" role="region" aria-label="식재료 찬장 안쪽" inert></div>
          <button type="button" class="lacquer moon-tide" data-action="peek" aria-label="식재료 찬장 열기" aria-expanded="false" aria-controls="cabinet-contents"></button>
        </div>
        <small class="cabinet-caption">달밤의 학 · AI 예시</small>
      </div>
      ${has?`<button type="button" class="button food-search" data-action="pantry-search">${pantryLimit?'전체':'이'} 재료로 요리 찾기</button>`:''}
    </section>`;
  }
  function orderLink(){
    return `<button type="button" class="shop-link" data-action="order-open" aria-label="쇼핑몰 연동" aria-haspopup="dialog" aria-controls="order-dialog">${icon('chain')}연동</button>`;
  }
  function pantryUndoRow(){
    return pantryUndo?`<div class="undo-row" role="status"><span>${esc(pantryUndo.item.name)} 뺐어요</span><button class="text-button" data-action="pantry-undo">되돌리기</button></div>`:'';
  }
  function pantryPage(){
    const p=state.pantry,keys=new Set(P.names(p).map(P.key));
    const has=p.ingredients.length>0,review=scan.status==='review';
    if(scan.status==='busy')return `<h2 class="tab-title">우리집 냉장고</h2><section class="scan-progress" aria-labelledby="scan-progress-title">
      <img src="assets/market/basket.jpg" alt=""><h2 id="scan-progress-title">재료를 찾고 있어요</h2>
      <p role="status">${esc(scan.message)}</p><progress aria-label="읽은 사진" ${scan.current>1?`value="${scan.current-1}"`:''} max="${scan.total}" ></progress>
      <input class="sr-only" id="pantry-photo" type="file" multiple disabled aria-label="사진 읽는 중"></section>`;
    if(review)return `<div class="section-heading page-heading"><h2 class="tab-title">우리집 냉장고</h2></div>${scanBlock()}`;
    const empty=`<div class="pantry-start"><p class="pantry-start-title">냉장고가 비어 있어요</p>
      <p class="help">영수증·주문 사진 최대 5장</p></div>`;
    return `<div class="section-heading page-heading"><h2 class="tab-title">우리집 냉장고</h2>
      <div class="pantry-actions">${orderLink()}${scanBlock()}
        <button class="button secondary pantry-add-toggle" data-action="${pantryAdding?'pantry-add-close':'pantry-add-open'}" aria-expanded="${pantryAdding}">
          ${icon(pantryAdding?'close':'plus')}<span class="sr-only">${pantryAdding?'닫기':'직접 적기'}</span>
        </button>
      </div></div>${orderDialog()}
      ${scan.message?`<p class="help" role="status">${esc(scan.message)}</p>`:''}
      ${pantryAdding?`${pantryAddForm()}${quickChips(keys)}`:''}
      ${pantryUndoRow()}${spiceCabinet(p)}
      ${has?pantryLists(inventoryRows(p)):pantryAdding?'':empty+quickChips(keys)}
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
  function sheetHeading(r,blocked){
    const history=R.mealHistory(state.entries,all(),new Date());
    const cover=Meals.familyPhoto(r,history);
    const dish=R.dishKey(r);
    const cooked=dish&&history.some(h=>h.key===dish&&h.entry.homeCooked===true);
    return `
      ${cover?`<a href="#home" class="sheet-backdrop" tabindex="-1" aria-label="레시피 닫기"><img class="sheet-photo" alt="" src="${cover}"></a>`:''}
      <article class="recipe-sheet">
      <div class="detail-title"><div>
        <h1>${esc(r.title)}</h1>
        <p class="recipe-meta"><span>${icon('clock')}${esc(recipeTime(r))}</span>
          ${cooked?`<span class="cooked-label">${icon('check')}만들어 본 요리</span>`:''}</p>
      </div>
        ${bookmark(r)}<a href="#home" class="sheet-close" aria-label="이전 화면">${icon('close')}</a>
      </div>
      ${blocked?'<p class="field-error">가족이 피할 재료가 있어요.</p>':''}
    `;
  }
  function externalDetail(r,more,sheet){
    const blocked=F.assess(r,state.family,eaters).blocked,previous=latest(r.id);
    return `${sheet?sheetHeading(r,blocked):recipeImage(r,{large:true})}<div class="candidate-source">${sourceBadge(r)}</div>
      ${sheet?'':`<div class="detail-title"><h1>${esc(r.title)}</h1>${bookmark(r)}</div>`}${more}<p class="lead">${esc(r.description)}</p>${meta(r)}
      ${previous?`<a href="${href('entry',previous.id)}" class="note-teaser">${icon('book')}<div><strong>지난번 메모</strong><p>${esc(previous.next||advice(previous))}</p></div></a>`:''}
      ${pantryMatch(r,true)}
      <div class="source-reference"><span>원문 제목</span><p>${esc(r.sourceTitle)}</p><a class="button primary" href="${esc(r.source)}" target="_blank" rel="noopener noreferrer">${r.sourceType==='video'?'원본 영상 보기':'원문 레시피 열기'}</a><p class="help">전체 분량·순서는 원문 확인</p></div>
      <section class="section"><h2>조리 방식</h2><p class="lead">${esc(r.tip)}</p><div class="pills"><span class="pill">${esc(r.technique)}</span><span class="pill">${esc(r.effort)}</span></div></section>
      ${eaterPicker()}${safetyPanel(r)}
      <section class="section"><h2>함께 확인할 재료</h2><p class="help">확인된 일부 재료</p><div class="ingredient-chips">${r.ingredients.map(i=>`<span>${esc(i.name)}</span>`).join('')}</div></section>

      ${sheet?recordLink(r):''}
      <div class="cta-dock meal-actions">${sheet?'':recordLink(r)}<button class="button yellow" data-action="start" data-id="${esc(r.id)}" ${blocked?'disabled':''}>${blocked?'제외 재료가 있어 선택할 수 없어요':'이 레시피 선택하고 기록하기'}</button></div><p class="source-footnote">${esc(r.checkedAt)} ${r.sourceType==='video'?'영상 설명 확인':'원문 확인'}</p>${sheet?'</article>':''}`;
  }
  function availableFace(members){
    return Object.keys(F.AVATARS).find(key=>!members.some(m=>m.avatar===key))||'straight';
  }
  function resetFamilyDraft(){
    familyDraft=null;
    familyOpen=null;
    familyUndo=null;
  }
  function getFamilyDraft(){
    if(familyDraft)return familyDraft;
    familyDraft=structuredClone(state.family);
    // Assign missing characters only in the draft. Removing someone must not renumber the others.
    for(const m of familyDraft.members)m.avatar??=availableFace(familyDraft.members);
    familyOriginal=JSON.stringify(familyDraft);
    return familyDraft;
  }
  function updateFamilyField(input){
    const f=getFamilyDraft();
    if(input.dataset.familyKey){f[input.dataset.familyKey]=input.dataset.familyKey==='maxMinutes'?Number(input.value):input.value;return;}
    if(input.dataset.member!=null&&input.dataset.memberKey){
      const m=f.members[Number(input.dataset.member)],key=input.dataset.memberKey;
      if(key==='dislikedIngredients'){m[key]=F.ingredientList(input.value);return;}
      if(key==='age'){
        // Erasing a two-digit age should not leave the role inferred from its first digit.
        input.dataset.previousKind??=m.kind;
        m.age=input.validity.badInput?NaN:input.value===''?null:input.valueAsNumber;
        m.kind=F.validAge(m.age)?F.kindAtAge(m.age):input.dataset.previousKind;
      }else if(key==='ageAvatar'){
        if(input.checked)delete m.ageAvatar;
        else m.ageAvatar=false;
      }else m[key]=input.value;
      if(key==='allergyStatus'&&m.allergyStatus!=='specified')m.allergens=[];
      if(key==='kind'&&m.age!=null&&(!F.validAge(m.age)||m.kind!==F.kindAtAge(m.age)))m.age=null;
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
    const kind=`${m.kind==='child'?'아이':'어른'}${F.validAge(m.age)?` · ${m.age}세`:''}`;
    const allergy=m.allergens.length?`${m.allergens.join('·')} 제외`:m.allergyStatus==='none'?'알려진 알레르기 없음':m.allergyStatus==='specified'?(m.note.trim()?'피할 재료 메모 있음':'피할 재료를 골라 주세요'):'알레르기 미입력';
    return [kind,allergy,m.dislikedIngredients?.length?'싫어하는 재료 '+m.dislikedIngredients.join(', '):''].filter(Boolean).join(' · ');
  }
  function portrait(m,key=m.avatar){
    const stage=F.avatarStage(m),cell=F.portraitCell(key,stage);
    return `<i class="portrait" data-face="${key}" data-stage="${stage}" data-sheet="${cell.file}" style="background-position:${cell.position};background-size:${cell.size}" aria-hidden="true"></i>`;
  }
  function faceLabel(m,key){
    if(!['original','senior'].includes(F.avatarStage(m))){
      if(key==='grandma')return '웨이브 단발';
      if(key==='grandpa')return '금테 안경';
    }
    return F.AVATARS[key];
  }
  function refreshPortraits(index,m){
    const fields=document.querySelector(`#member-fields-${index}`);
    document.querySelector(`#member-toggle-${index} .portrait`).outerHTML=portrait(m);
    fields.querySelector('[data-member-key="kind"]').value=m.kind;
    for(const item of fields.querySelectorAll('.family-faces button')){
      item.querySelector('.portrait').outerHTML=portrait(m,item.dataset.value);
      item.setAttribute('aria-pressed',String(item.dataset.value===m.avatar));
      item.title=faceLabel(m,item.dataset.value);
      item.setAttribute('aria-label',item.title);
    }
  }
  function familyMemberLine(m){
    const age=F.validAge(m.age)?`${m.age}세`:m.kind==='child'?'아이':'어른';
    const summary=[m.allergens.length?m.allergens.join(' · ')+' 제외':'',m.note.trim()].filter(Boolean).join(' · ');
    const text=summary||(m.allergyStatus==='none'?'알려진 알레르기 없음':F.validAge(m.age)?'알레르기 미입력':'');
    return `<span class="member-line" aria-hidden="true"><span>${esc(text)}</span><em>${age}</em></span>`;
  }
  function facePicker(m,i){
    return `<fieldset class="family-faces">
      <legend>캐릭터</legend>
      <label class="age-match"><input type="checkbox" data-member="${i}" data-member-key="ageAvatar" ${m.ageAvatar===false?'':'checked'}>나이에 맞추기</label>
      <div>${Object.keys(F.AVATARS).map(key=>{
        const label=faceLabel(m,key);
        return `<button type="button" data-action="choose-face" data-index="${i}" data-value="${key}" aria-pressed="${m.avatar===key}" aria-label="${label}" title="${label}">${portrait(m,key)}</button>`;
      }).join('')}</div>
      <input class="input face-query" data-face-for="${i}" aria-label="생김새 한 줄로 캐릭터 찾기" placeholder="생김새 한 줄로 찾기 (선택)" maxlength="46" autocomplete="off" aria-describedby="face-match-${i}">
      <span id="face-match-${i}" class="face-match" role="status"></span>
    </fieldset>`;
  }
  function familyChoices(f,key,title,symbol,options){
    return `<fieldset class="family-choice"><legend>${icon(symbol)}${title}</legend>
      <div>${options.map((option,i)=>`<label><input type="radio" name="${key}" id="family-${key}-${i}" data-family-key="${key}" value="${option}" ${f[key]===option?'checked':''}><span>${key==='maxMinutes'?(option===120?'제한 없음':option+'분'):option}</span></label>`).join('')}</div>
    </fieldset>`;
  }
  function familySummary(members){
    if(!members.length)return '';
    const pending=members.filter(m=>m.allergyStatus==='unknown').length;
    const described=m=>m.note.trim()||m.allergens.length||m.allergyStatus==='specified';
    const hasDetails=members.some(described);
    const status=pending?`알레르기 미입력 ${pending}명`:members.some(m=>m.allergyStatus==='specified'||m.allergens.length)?'입력 완료':'알려진 알레르기 없음';
    return `<details class="family-overview" ${hasDetails?'open':''}>
      <summary>피할 재료와 메모<span>${status}</span>${icon('chevron')}</summary>
      ${members.map((m,i)=>{
        if(hasDetails&&!described(m))return '';
        const avoided=m.allergens.length?`${m.allergens.join(' · ')} 제외`:'';
        const line=hasDetails?[avoided,m.note.trim()].filter(Boolean).join(' · '):'';
        return `<button type="button" data-action="edit-member" data-index="${i}">
          ${portrait(m)}<b>${esc(m.name||'이름 입력')}</b>
          <span>${esc(line||memberSummary(m))}</span>${icon('chevron')}</button>`;
      }).join('')}
    </details>`;
  }
  function familyPage(){
    const f=getFamilyDraft(),editing=familyOpen!==null||familyOriginal!==JSON.stringify(f);
    const table=f.members.length>0&&route().params.get('view')==='table';
    const minutes=f.maxMinutes===120?'제한 없음':f.maxMinutes+'분';
    return `<form id="family-form" data-layout="${table?'table':'list'}" class="${editing?'registration-form':''}" novalidate>
      <div class="family-title"><h2>우리 가족</h2><span role="status"></span>
        ${f.members.length&&familyOpen===null?`<a class="family-view" href="#family?view=${table?'list':'table'}" aria-label="${table?'목록':'식탁'}으로 보기">${icon(table?'familyList':'familyTable')}${table?'목록':'식탁'}</a>`:''}
        ${f.members.length?`<button type="button" data-action="add-member" aria-label="함께 먹는 사람 추가" ${f.members.length>=6?'disabled':''}>${f.members.length>=6?'최대 6명':icon('plus')+'가족 추가'}</button>`:''}
      </div>
      ${!f.members.length?`<button type="button" class="family-start" data-action="add-member" aria-label="함께 먹는 사람 추가">
        <span>${icon('plus')}가족 추가</span>함께 먹는 사람의 입맛과 피할 재료를 기록해요.
      </button>`:''}
      <div class="family-cast" style="--seats:${f.members.length||1};--columns:${f.members.length>4?Math.ceil(f.members.length/2):f.members.length||1}">
        ${f.members.map((m,i)=>`<button id="member-toggle-${i}" class="member-toggle" style="--seat:${i+1}" type="button" data-action="edit-member" data-index="${i}" aria-expanded="${familyOpen===m.id}" aria-controls="member-fields-${i}">
          ${portrait(m)}<span class="member-name"><strong>${esc(m.name||'이름 입력')}</strong>${familyMemberLine(m)}${icon('note')}</span><small class="sr-only">${esc(memberSummary(m))} 수정</small>
        </button>`).join('')}
      </div>
      ${familyUndo?`<div class="inline-undo" role="status"><span>${esc(familyUndo.member.name||'가족')} 삭제됨</span><button type="button" class="text-button" data-action="undo-member">되돌리기</button></div>`:''}
      ${f.members.map((m,i)=>`<div class="member-fields" id="member-fields-${i}" ${familyOpen===m.id?'':'hidden'}>
      <div class="two-fields member-basics">
        <div><label class="field" for="member-name-${i}">부르는 이름</label><input class="input" id="member-name-${i}" data-member="${i}" data-member-key="name" maxlength="24" value="${esc(m.name)}" required></div>
        <div><label class="field" for="member-age-${i}">나이</label><input class="input" id="member-age-${i}" type="number" inputmode="numeric" min="0" max="100" placeholder="선택" value="${Number.isFinite(m.age)?m.age:''}" data-member="${i}" data-member-key="age"></div>
        <div><label class="field" for="member-kind-${i}">구성원</label><select class="input" id="member-kind-${i}" data-member="${i}" data-member-key="kind"><option value="adult" ${m.kind==='adult'?'selected':''}>어른</option><option value="child" ${m.kind==='child'?'selected':''}>아이</option></select></div>
      </div>
      ${facePicker(m,i)}
      <label class="field" for="member-allergy-${i}">알레르기</label><select class="input" id="member-allergy-${i}" data-member="${i}" data-member-key="allergyStatus"><option value="unknown" ${m.allergyStatus==='unknown'?'selected':''}>아직 입력하지 않음</option><option value="none" ${m.allergyStatus==='none'?'selected':''}>알려진 알레르기 없음</option><option value="specified" ${m.allergyStatus==='specified'?'selected':''}>피할 재료 있음</option></select>
      ${m.allergyStatus==='specified'?`<div class="allergen-picker"><div class="taste-tags" role="group" aria-label="${esc(m.name||'가족')} 피할 재료">${F.ALLERGENS.map(a=>`<button type="button" class="chip" data-action="allergen" data-index="${i}" data-value="${a}" aria-pressed="${m.allergens.includes(a)}">${a}</button>`).join('')}</div><p class="help">목록에 없는 재료는 메모하고 원문에서 확인하세요.</p></div>`:''}
      <details class="member-note" ${m.note?'open':''}><summary>식사 메모 <span>선택</span></summary><label class="sr-only" for="member-note-${i}">${esc(m.name||'가족')} 식사 메모</label><textarea class="input" id="member-note-${i}" maxlength="500" data-member="${i}" data-member-key="note" placeholder="양념 따로 담기 등">${esc(m.note)}</textarea><p class="help">메모는 자동 제외에 사용하지 않아요.</p></details>
      <div class="member-actions"><button type="button" class="text-button muted" data-action="remove-member" data-index="${i}">${icon('trash')}가족 삭제</button><button type="button" class="text-button" data-action="member-done" data-index="${i}">접기</button></div></div>`).join('')}
      ${familyOpen===null?familySummary(f.members):''}
      <details class="family-cooking" ${table||editing?'open':''}>
      <summary>요리 시간과 도구<span>${minutes} · ${esc(f.equipment)}</span>${icon('chevron')}</summary>
      ${familyChoices(f,'maxMinutes','요리 시간','clock',[20,30,60,120])}
      ${familyChoices(f,'equipment','조리도구','pan',['전체','밥솥','냄비','팬'])}
      </details>
      ${editing?`<div class="registration-footer">
        <p id="family-error" class="field-error" role="alert" tabindex="-1"></p>
        <button type="button" data-action="cancel-family">취소</button>
        <button class="button" type="submit" aria-label="가족 입맛 저장하기">저장</button>
      </div>`:''}
    </form>
    <div class="family-links">
      <a href="#shopping">${icon('bag')}장볼 것<span>${state.shopping.length}개</span>${icon('chevron')}</a>
      <a href="#cabinet">${icon('fridge')}냉장고<span>${state.pantry.ingredients.length}개</span>${icon('chevron')}</a>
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
  function rotateDish(step,button){
    const {picks,pageIndex,pageCount,slot}=homePlan(new Date());
    if(!picks.length)return;
    const target=(pageIndex+step+pageCount)%pageCount;
    todayPick={id:picks[target]?.recipe.id,more:target===picks.length,slot};
    if(button)refreshControl(button);
    else render({focus:false,scroll:false});
    window.scrollTo({top:0,behavior:'instant'});
    if(!button&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      document.querySelector('.lead-dish, .pick-more')?.animate([
        {transform:`translateX(${step*16}px)`,opacity:.72},{transform:'none',opacity:1}
      ],{duration:180,easing:'ease-out'});
    }
  }

  // A trackpad's momentum continues after render replaces the feed.
  let wheelTime=-Infinity,wheelDistance=0,wheelUsed=false;
  function connectDishSwipe(feed){
    let start,dragged=false;
    const inPicks=target=>target.closest('.lead-dish,.pick-more');
    feed.addEventListener('dragstart',event=>{
      if(inPicks(event.target))event.preventDefault();
    });
    feed.addEventListener('pointerdown',event=>{
      start=null;
      dragged=false;
      if(!event.isPrimary||event.button!==0||!inPicks(event.target))return;
      const x=event.clientX;
      if(event.pointerType==='touch'&&(x<24||x>innerWidth-24))return;
      start={id:event.pointerId,x,y:event.clientY};
      event.target.setPointerCapture(event.pointerId);
    });
    feed.addEventListener('pointercancel',()=>{start=null;});
    feed.addEventListener('pointerup',event=>{
      if(start?.id!==event.pointerId)return;
      const dx=event.clientX-start.x,dy=event.clientY-start.y;
      start=null;
      dragged=Math.abs(dx)>10;
      if(Math.abs(dx)>=48&&Math.abs(dx)>Math.abs(dy)*1.5)rotateDish(dx<0?1:-1);
    });
    // A short drag on the photo should not follow the recipe link.
    feed.addEventListener('click',event=>{
      if(dragged&&event.detail){
        event.preventDefault();
        event.stopPropagation();
      }
    },true);
    feed.addEventListener('wheel',event=>{
      if(event.ctrlKey||!inPicks(event.target)||Math.abs(event.deltaX)<=Math.abs(event.deltaY)*1.5)return;
      event.preventDefault();
      const now=performance.now();
      if(now-wheelTime>180){wheelDistance=0;wheelUsed=false;}
      wheelTime=now;
      if(wheelUsed)return;
      wheelDistance+=event.deltaX*(event.deltaMode===1?16:1);
      if(Math.abs(wheelDistance)>=48){
        wheelUsed=true;
        rotateDish(Math.sign(wheelDistance));
      }
    },{passive:false});
  }
  function connectHome(){
    const feed=document.querySelector('.home-feed');
    if(feed?.querySelector('.pick-position'))connectDishSwipe(feed);
    // A link to the current hash alone doesn't return to the top in Safari.
    document.querySelector('#header .brand').addEventListener('click',event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      window.scrollTo({top:0,behavior:'instant'});
    });
  }

  // 평일에는 1시간 넘게 걸리는 메뉴를 빼고, 토·일과 공휴일(대체공휴일 포함)에는 같이 추천한다. 해마다 목록을 늘린다.
  const HOLIDAYS=new Set(['2026-01-01','2026-02-16','2026-02-17','2026-02-18','2026-03-02','2026-05-05','2026-05-25','2026-06-03','2026-08-17','2026-09-24','2026-09-25','2026-09-28','2026-10-05','2026-10-09','2026-12-25','2027-01-01','2027-02-08','2027-02-09','2027-03-01','2027-05-05','2027-05-13','2027-08-16','2027-09-14','2027-09-15','2027-09-16','2027-10-04','2027-10-11','2027-12-27']);
  const weekend=d=>[0,6].includes(d.getDay())||HOLIDAYS.has(P.today(d));
  const under30=r=>Number.isFinite(r.minutes)&&r.minutes>0&&r.minutes<=30;
  // fsk-3174 lists just cucumber, sugar and vinegar, but its instructions also require paprika.
  const cucumberSalad=publicRecipes.find(r=>r.id==='fsk-3174');
  if(cucumberSalad&&!cucumberSalad.ingredients.some(i=>i.name==='파프리카'))cucumberSalad.ingredientCoverage='partial';
  const mealTip=r=>Meals.suggestion(r,state.entries,recipe);
  function homePlan(now){
    const recipes=all(),mealDate=nextMeal(now).target,dayOff=weekend(mealDate);
    const eligible=recipes.filter(r=>(!r.public||r.everyday)&&(dayOff||estMinutes(r)<=45));
    const slot=P.today(now)+nextMeal(now).meal;
    const pickId=todayPick?.slot===slot?todayPick.id:null;
    const plan=R.homePlan({recipes,eligible,now,mealDate,family:state.family,pantry:state.pantry,
      entries:state.entries,active:state.active,suggestion:mealTip,pickId});
    const more=todayPick?.slot===slot&&todayPick.more&&!!plan.lead;
    return {...plan,slot,more,pageIndex:more?plan.picks.length:plan.index,pageCount:plan.picks.length+1};
  }
  const homeRecipe=r=>href('recipe',r.id)+'&from=home';
  const homeServings=r=>state.family.members.length||r?.servings||2;
  function portion(r){
    const n=homeServings(r);
    return n===4?'':n+'인분';
  }
  function homeCheck(item){
    return item.review.members.some(m=>m.allergens.length)?'<small class="menu-check">원문·제품 표시 확인</small>':'';
  }
  function homeMemory(r,tip,prior){
    if(tip?.ingredient)return `<a class="home-memory" href="${homeRecipe(r)}">${icon('history')}<strong>지난번 메모 · ${esc(tip.note)}</strong></a>`;
    if(tip)return `<a class="home-memory" href="${homeRecipe(r)}"><small>${esc(tip.dish)} 때처럼</small><strong>${esc(tip.note)}</strong></a>`;
    if(!prior)return '';
    const {entry:e}=prior;
    const memo=e.next||e.note||e.familyNotes?.find(m=>m.note)?.note||e.actual||e.tags?.[0];
    const source=date(e.date)+(prior.key===R.dishKey(r)?'':' '+e.title);
    return `<a class="home-memory" href="${href('entry',e.id)}"><small>${esc(source)} · ${ratingText(e.rating)}</small>${memo?`<strong>“${esc(memo)}”</strong>`:''}</a>`;
  }
  function pickPosition({pageCount,pageIndex}){
    return `<span class="pick-position" role="img" aria-label="${pageCount}개 중 ${pageIndex+1}번째">${Array.from({length:pageCount},(_,i)=>`<i${i===pageIndex?' class="current"':''}></i>`).join('')}</span>`;
  }
  function homePhoto(item,history){
    const r=item.recipe,family=Meals.familyPhoto(r,history);
    const src=family||window.FoodPhotos.allowed(window.FoodPhotos.homeSource(item.key,item.dish,thumbnail(r),r.id))||'';
    const sample=!family&&(src.startsWith('api/photo-published/')||src.startsWith('assets/')&&!src.startsWith('assets/market/'));
    const caption=family?'우리 집 사진':sample?'AI 예시':'레시피 사진';
    return `<a class="lead-photo${family?'':' cover-photo'}" href="${homeRecipe(r)}" aria-label="${esc(item.dish)} 레시피 보기">
      ${src?`<span class="photo-frame"><img ${photoAttributes(src,!family)} alt="${esc(item.dish)} ${caption}" referrerpolicy="no-referrer"></span>${sample?'<span class="cover-source">AI 예시</span>':''}`:''}
      <template><span class="photo-frame waiting-photo">${icon('bowl')}완성 사진 준비 중</span></template></a>`;
  }
  function leadDish(plan,tip,prior,now,meal){
    const {lead:item,reasons,history}=plan;
    const r=item.recipe;
    const due=reasons.find(x=>x.kind==='today'||x.kind==='tomorrow');
    const stock=reasons.find(x=>['ready','one','several','partial'].includes(x.kind));
    const portions=r.public||r.external
      ?(state.family.members.length?homeServings(r)+'인분 예정':'')
      :homeServings(r)+'인분';
    const info=[r.minutes>0?recipeTime(r):'',portions].filter(Boolean);
    const minutes=stock?.kind==='ready'?r.minutes:0;
    const time=Meals.dinnerTime(now,minutes);
    const variety=!tip&&!prior&&!due&&reasons.find(x=>x.kind==='variety');
    return `<section class="lead-dish" data-key="${esc(item.key)}" aria-labelledby="menu-title-0">
      ${homePhoto(item,history)}
      <div class="dish-info">
        <div class="pick-heading"><p class="today-line">${meal}</p>${pickPosition(plan)}</div>
        <div class="dish-details">
        <h2 id="menu-title-0" aria-live="polite"><a href="${homeRecipe(r)}">${esc(item.dish)}</a></h2>
        <p class="menu-time">${info.map(text=>`<span>${esc(text)}</span>`).join('')}${stock?`<span class="stock-${stock.kind}" aria-label="${esc(stock.description)}">${stock.kind==='ready'?'':icon('bag')}${esc(stock.label)}</span>`:''}</p>
        <div class="home-reason">${due?`<a class="due-reason" href="#results?from=ingredient&q=${encodeURIComponent(item.rescue[0])}">${esc(due.description)}.</a>`:''}${variety?`<span>${esc(variety.label)}</span>`:''}
        <span class="finish-time" data-minutes="${Number(minutes)||0}">${time}</span></div>
        ${homeMemory(r,tip,prior)}${homeCheck(item)}
        </div>
        <div class="decision"><a class="button primary" href="${homeRecipe(r)}">레시피 보기 ${icon('chevron')}</a>
        <button class="icon-button" data-action="next-dish" aria-label="다른 메뉴 추천">${icon('shuffle')}</button></div>
      </div>
    </section>`;
  }
  function dishRow({item,ready},history){
    const r=item.recipe,tip=mealTip(r),src=Meals.familyPhoto(r,history);
    const meta=[portion(r),r.minutes>0?r.minutes+'분':''].filter(Boolean).join(' · ');
    return `<a class="dish-row" data-key="${esc(item.key)}" href="${homeRecipe(r)}">
      ${src?`<img class="family-thumb" src="${src}" alt="">`:''}
      <span class="dish-copy"><strong>${esc(item.dish)}</strong>${ready?'<span class="stock-ready">장보기 없이</span>':''}
      ${tip?`<small>${esc(tip.dish)} 때처럼 ${esc(tip.note)}</small>`:''}${homeCheck(item)}</span>
      ${meta?`<span class="alt-time">${esc(meta)}</span>`:''}</a>`;
  }
  function excludedDish({item,days,entry}){
    const last=recipe(entry.recipeId);
    const target=last&&R.dishKey(last)===item.key&&!F.assess(last,state.family).blocked?last:item.recipe;
    const particle=(item.dish.charCodeAt(item.dish.length-1)-0xac00)%28?'은':'는';
    return `<a class="skipped" data-key="${esc(item.key)}" href="${homeRecipe(target)}">${esc(item.dish)}${particle} ${['오늘','어제','그제'][days]} 드셔서 이번엔 뺐어요 · <strong>그래도 보기</strong></a>`;
  }
  function recentDay({date:d,days},now){
    if(days<=1)return days?'어제':'오늘';
    const start=(now.getDay()+6)%7;
    if(days<=start)return weekday(d)+'요일';
    if(days<=start+7)return '지난 '+weekday(d);
    return `${d.getMonth()+1}/${d.getDate()}`;
  }
  function recentTable(records,now){
    if(!records.length)return '';
    return `<section class="recent-cook"><div class="section-heading"><h2>최근 우리 집 식탁</h2>
      <a href="#notes">전체 보기 ${icon('chevron')}</a></div>
      ${records.map(h=>{
        const {entry:e,recipe:r}=h,memo=e.note||e.next||e.tags?.[0]||e.actual;
        const name=r?.dish||e.title;
        return `<div class="table-row" data-key="${esc(h.key)}">
          <a href="${href('entry',e.id)}"><time datetime="${P.today(h.date)}">${recentDay(h,now)}</time>
          <span><strong>${esc(name)}</strong><small>${ratingText(e.rating)}${memo?' · '+esc(memo):''}</small></span></a>
          ${r?`<button data-action="recook" data-id="${esc(e.id)}" aria-label="${esc(name)} 다시 하기" ${F.assess(r,state.family).blocked?'disabled':''}>다시 하기</button>`:''}</div>`;
      }).join('')}</section>`;
  }
  function moreDishes(plan,now,meal){
    const {ready,other,history,records,omitted}=plan;
    const options=ready.length?ready:other;
    const priority=priorityShelf(now);
    return `<div class="pick-more">
      <div class="pick-heading"><p class="today-line">${meal}</p>${pickPosition(plan)}</div>
      ${priority||`<a class="empty-priority" href="#cabinet">${icon('fridge')}${state.pantry.ingredients.length?'3일 안에 끝나는 재료가 없어요':'냉장고에 재료 넣기'}${icon('chevron')}</a>`}
      <section class="alternatives">
        <div class="section-heading"><h2>아니면 이건 어때요?</h2>${ready.length?`<a class="ready-more" href="#results?from=ready">장보기 없이 ${ready.length}개 ${icon('chevron')}</a>`:'<a href="#home?search">요리 검색 '+icon('search')+'</a>'}</div>
        ${options.slice(0,3).map(item=>dishRow({item},history)).join('')}
        ${omitted?excludedDish(omitted):''}
      </section>
      <button class="button primary" data-action="next-dish">${icon('back')} 첫 추천으로</button>
      ${recentTable(records,now)}
    </div>`;
  }
  function home(plan,now) {
    const {meal}=nextMeal(now);
    const {lead,history}=plan;
    const tip=lead&&mealTip(lead.recipe);
    const prior=lead&&!tip&&Meals.memory(lead.recipe,history);
    return `<div id="TD-01" data-day="${P.today(now)}" data-meal="${meal}"><h2 class="sr-only">오늘의 추천</h2>
      ${lead?'':`<p class="today-line">${meal}</p>`}
      <form class="search-form" id="search-form" hidden><label class="sr-only" for="search">만들고 싶은 요리나 재료</label><input id="search" name="query" type="search" maxlength="80" placeholder="요리나 재료 검색" required enterkeyhint="search" autocomplete="off"><button aria-label="레시피 찾기" type="submit">${icon('search')}</button></form>
      ${state.active?`<a class="resume-row" href="#cook">${icon('pan')}<span><strong>${esc(state.active.title)}</strong><small>${(state.active.step||0)+1}단계부터 계속</small></span>${icon('chevron')}</a>`:''}
      <div class="home-feed">
      ${plan.more?moreDishes(plan,now,meal):lead?leadDish(plan,tip,prior,now,meal):`<div class="notice"><p>새로 추천할 메뉴가 아직 없어요.</p><a class="text-button" href="#family">가족 입맛 보기</a> · <a class="text-button" href="#create">내 레시피 등록 ${icon('plus')}</a></div>${priorityShelf(now)}${recentTable(plan.records,now)}`}
      </div></div>`;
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
    const ready=params.get('from')==='ready',ingredient=params.get('from')==='ingredient';
    const fromCabinet=params.get('from')==='cabinet';
    const fromPantry=params.get('from')==='pantry'||(fromCabinet&&!params.has('q')),quick=params.get('from')==='quick';
    const query=fromPantry||quick||ready?'':params.get('q')||'콩나물밥',contextKey=ready?'ready':ingredient?'ingredient:'+query:fromPantry?'pantry':quick?'quick':query;
    if(lastQuery!==contextKey){lastQuery=contextKey;resultFilter='전체';compareIds=[];resultLimit=5;if(fromPantry)pantrySort=true;}
    lastResults=fromCabinet||ready||ingredient?`results?${params}`:fromPantry?'results?from=pantry':quick?'results?from=quick':`results?q=${encodeURIComponent(query)}`;
    const found=ready?homePlan(new Date()).ready.map(item=>item.recipe)
      :ingredient?all().filter(r=>r.ingredients.some(i=>P.key(i.name)===P.key(query)))
      :fromPantry?P.usingIngredients(all(),state.pantry):quick?all().filter(r=>!r.sample&&under30(r)):findRecipes(query);
    const filtered=found.filter(r=>resultFilter==='전체'||(resultFilter==='30분 안에'?under30(r):r.equipment===resultFilter));
    const blocked=filtered.filter(r=>F.assess(r,state.family,eaters).blocked),matches=filtered.filter(r=>!F.assess(r,state.family,eaters).blocked);
    if(pantrySort&&P.names(state.pantry).length)matches.sort((a,b)=>{const x=P.match(a,state.pantry),y=P.match(b,state.pantry);return y.have.length-x.have.length||x.missing.length-y.missing.length;});
    const previous=ready?null:previousChoice(found),alternatives=matches.filter(r=>r.id!==previous?.id),grouped=fromPantry&&alternatives.length>0,visible=grouped?alternatives:alternatives.slice(0,resultLimit);
    compareIds=compareIds.filter(rid=>visible.some(r=>r.id===rid));
    return `<div class="results-heading"><h1>${ready?'장 안 보고 바로':fromPantry?'냉털 메뉴':quick?'30분 이내':`“${esc(query)}” 레시피`}</h1>${fromPantry?'<p class="help">저장된 레시피에서 찾은 결과</p>':''}</div>
      <form id="search-form" class="search-form"><label class="sr-only" for="search">다른 요리 찾기</label><input id="search" name="query" type="search" value="${esc(query)}" placeholder="다른 요리 검색" maxlength="80" required><button type="submit" aria-label="레시피 찾기">${icon('search')}</button></form>
      ${previousChoiceRow(previous)}
      ${state.family.members.length?eaterPicker():`<a class="result-family" href="#family">${icon('people')}가족 입맛${icon('chevron')}</a>`}
      ${found.length?`<div class="filter-row" aria-label="조리 조건">${(quick?['전체','밥솥','냄비']:['전체','30분 안에','밥솥','냄비']).map(v=>`<button class="chip" data-action="result-filter" data-value="${v}" aria-pressed="${resultFilter===v}">${v}</button>`).join('')}</div><div class="result-count"><strong>${previous?'다른 레시피':'레시피'} ${visible.length}개</strong>${P.names(state.pantry).length?`<button class="pantry-sort text-button" data-action="pantry-sort" aria-pressed="${pantrySort}">${icon('fridge')}${pantrySort?'보유 재료 순':'내 재료 우선'}</button>`:'<a class="text-button" href="#cabinet">냉장고</a>'}</div>`:''}
      ${blocked.length?`<div class="notice allergy-alert">제외 재료 포함 · ${blocked.length}개 제외</div>`:''}
      ${grouped?pantryGroups(alternatives):visible.map(r=>resultCard(r)).join('')}
      ${!grouped&&alternatives.length>visible.length?`<button class="button secondary section" data-action="more-results">다른 레시피 ${Math.min(5,alternatives.length-visible.length)}개 더 보기</button>`:''}
      ${found.length&&!visible.length?`<div class="notice section">${!matches.length&&blocked.length?'우리 가족이 먹을 수 있는 메뉴가 없어요.':previous?'이 조건의 다른 레시피는 아직 없어요.':'이 조건에 맞는 레시피가 없어요.'}</div>`:''}
      ${fromPantry&&!found.length?`<p class="pantry-empty">${state.pantry.ingredients.length?'이 재료가 들어간 레시피가 아직 없어요.':'냉장고에 재료를 추가해 주세요.'}</p><a class="button secondary" href="#cabinet">재료 수정</a>`:''}
      ${blocked.some(r=>r.id!==previous?.id)?`<details class="excluded-list"><summary>피할 재료가 든 메뉴 ${blocked.filter(r=>r.id!==previous?.id).length}개 보기</summary>${blocked.filter(r=>r.id!==previous?.id).map(r=>resultCard(r,true)).join('')}</details>`:''}
      ${found.some(r=>r.external)?'<p class="source-footnote">직접 골라 둔 레시피</p>':''}
      ${fromPantry||quick||ready||ingredient?'':webSearch(query)}
      ${!found.length&&(ingredient||ready)?'<p class="pantry-empty">이 조건에 맞는 레시피가 아직 없어요.</p>':''}
      ${!found.length&&!fromPantry&&!ready?`<a class="button secondary section" href="#create?title=${encodeURIComponent(query)}">내 레시피 등록</a>`:''}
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
  function moreReasons(r){
    const {lead,detailReasons}=homePlan(new Date());
    if(lead?.recipe.id!==r.id||!detailReasons.length)return '';
    return `<ul class="more-reasons" aria-label="다른 추천 이유">${detailReasons.map(text=>`<li>${esc(text)}</li>`).join('')}</ul>`;
  }
  const recordLink=r=>`<a class="log-recipe" href="#record?recipe=${encodeURIComponent(r.id)}&n=${servings}&from=${encodeURIComponent(route().params.get('from')||'')}" aria-label="이 요리 기록하기">${icon('notes')}기록하기</a>`;
  function tipBox(tip,selected){
    const e=tip.entry;
    return `<aside class="meal-tip" aria-label="지난 식사 기록">
      <a href="${href('entry',e.id)}">${icon('notes')}${date(e.date)} · ${esc(tip.dish)}${icon('chevron')}</a>
      <p>“${esc(tip.memo)}”</p>
      <button data-action="see-tip">${tip.step+1}단계에서 바뀌는 점 보기${icon('chevron')}</button>
      <div class="tip-choices" role="group" aria-label="이번에 쓸 조리법">
        <button data-action="choose-tip" data-value="base" aria-pressed="${!selected}">기본 조리법</button>
        <button data-action="choose-tip" data-value="family" aria-pressed="${selected}">우리집 방식</button>
      </div>
    </aside>`;
  }
  function withChoice(r,tip){
    if(!tip||chosenTip!==tip.entry.id)return r;
    const copy=structuredClone(r);
    if(tip.ingredient){
      const ingredient=copy.ingredients.find(i=>i.name===tip.ingredient);
      if(ingredient)ingredient.amount*=tip.multiplier;
    }
    copy.steps[tip.step]={...copy.steps[tip.step],text:tip.text,familyTip:tip.note};
    return copy;
  }
  function stepChoice(step,tip,selected){
    return `<div id="changed-step" tabindex="-1">
      <h3>${esc(step.title)} <span>${selected?'우리집 방식':'기본 조리법'}</span></h3>
      <p>${esc(selected?tip.text:step.text)}</p>
      <details><summary>${selected?'기본 조리법':'우리집 방식'}과 비교</summary><p>${esc(selected?step.text:tip.text)}</p></details>
      <button data-action="choose-tip" data-value="${selected?'base':'family'}">${selected?'기본 조리법으로 돌아가기':'이번엔 우리집 방식으로'}</button>
    </div>`;
  }
  function shoppingControl(r,name,compact=false){
    if(S.has(state.shopping,name))return `<a class="shopping-added" href="#shopping" aria-label="${esc(name)} 담았어요, 장보기 목록 보기">${icon('check')}담았어요</a>`;
    return `<button type="button" class="shopping-add-button" data-action="shopping-add" data-name="${esc(name)}" data-title="${esc(r.title)}" aria-label="${esc(name)} 장보기 담기">${compact?icon('plus')+'담기':icon('bag')+'장보기 담기'}</button>`;
  }
  function ingredientAmount(i,r){
    return i.amount?Number((i.amount*servings/(r.servings||2)).toFixed(2))+(i.unit||''):i.quantity||'';
  }
  const seasoningKeys=new Set([
    ...P.STAPLES,...window.TableSeasoning.ITEMS.map(item=>item.name),
    '진간장','양조간장','맛간장','후춧가루','물','생수'
  ].map(P.key));
  function ingredientList(r,owned,sheet){
    const have=new Set(owned.have.map(P.key));
    const rows=r.ingredients.map(i=>{
      const key=P.key(i.name),counted=key&&!['물','생수'].includes(key);
      const buy=counted&&!have.has(key);
      const mark=counted&&owned.configured?(buy?'no':'has'):'';
      const amount=ingredientAmount(i,r);
      if(sheet&&mark==='no'){
        const short=owned.shortages[key];
        const name=`<span class="ingredient-name">${esc(i.name)}</span>`;
        const quantity=`<span class="ingredient-amount">${esc(amount)}</span>`;
        const line=short?`${name} <strong>${esc(short)} 더 필요</strong><small>레시피 분량 ${quantity}</small>`:`${name} ${quantity}`;
        return {purchase:true,html:`<li class="to-buy ing-no"><div>${line}</div>${shoppingControl(r,i.name,owned.missing.length>1)}</li>`};
      }
      const html=`<li class="${buy?'to-buy':'in-stock'}${mark?' ing-'+mark:''}"><span class="ingredient-name">${mark?`<span class="sr-only">${buy?'없어요':'있어요'} </span>`:''}${esc(i.name)}</span><span class="ingredient-amount">${esc(amount)}</span>${buy?shoppingControl(r,i.name):''}</li>`;
      return {html,seasoning:seasoningKeys.has(key)};
    });
    const list=items=>items.length?`<ul class="ingredients">${items.map(x=>x.html).join('')}</ul>`:'';
    const need=owned.missing.filter(n=>!S.has(state.shopping,n));
    const allLabel=sheet?need.length+'가지 모두 담기':'없는 재료 '+need.length+'개 모두 장보기에 담기';
    const all=owned.configured&&need.length>(sheet?1:0)
      ?`<button type="button" class="button secondary shopping-add-all" data-action="shopping-add-all" data-title="${esc(r.title)}">${allLabel}</button>`:'';

    if(!sheet)return list(rows)+all;
    const purchase=rows.filter(x=>x.purchase),other=rows.filter(x=>!x.purchase);
    const heading=need.length?'구매 필요':'장보기 목록';
    const group=purchase.length?`<div class="purchase-group${purchase.length>1?' multiple':''}"><div class="purchase-header"><h3>${heading}</h3>${all}</div>${list(purchase)}</div>`:'';
    const seasoning=other.filter(x=>x.seasoning);
    const main=list(other.filter(x=>!x.seasoning));
    const spices=seasoning.length?`<section class="recipe-seasonings" aria-labelledby="seasoning-title">
      <h3 id="seasoning-title" class="seasoning-title">양념</h3>${list(seasoning)}
    </section>`:'';
    return group+main+spices;
  }
  function recordedStep(step,tip,selected){
    const e=tip.entry;
    return `<div id="changed-step" tabindex="-1">
      <h3>${esc(step.title)}</h3><p>${esc(selected?tip.text:step.text)}</p>
      <details class="step-history">
        <summary>${icon('history')} 지난번 기록 · ${esc(tip.note)} ${icon('chevron')}</summary>
        <a href="${href('entry',e.id)}">${date(e.date)} · ${esc(tip.dish)}</a>
        <p>“${esc(e.note||tip.memo)}”</p>
        <button type="button" role="switch" aria-checked="${Boolean(selected)}" data-action="choose-tip" data-value="${selected?'base':'family'}">${esc(tip.note)} 적용</button>
      </details>
    </div>`;
  }
  function detail(params) {
    const r=recipe(params.get('id')); if (!r) return notFound();
    const sheet=params.get('from')==='home';
    const more=sheet?moreReasons(r):'';
    if(r.external)return externalDetail(r,more,sheet);
    const tip=mealTip(r),selected=tip&&tip.entry.id===chosenTip;
    const previous=latest(r.id),blocked=F.assess(r,state.family,eaters).blocked;
    const adjusted=withChoice(r,tip),owned=P.match(adjusted,recipePantry(),servings);
    const intro=sheet?sheetHeading(r,blocked):`${recipeImage(r,{large:true})}
      <div class="detail-title"><h1>${esc(r.title)}</h1>${bookmark(r)}</div>${tip?tipBox(tip,selected):''}${more}${r.public?(r.tip?`<p class="lead">${esc(r.tip)}</p>`:''):`<p class="lead">${esc(r.description||'내 손으로 적어둔 우리 집 레시피.')}</p>`}${r.public?'':r.house?`<div class="meta"><span>${icon('clock')}${esc(r.minutes?recipeTime(r):paceLabel(r))}</span><span>${icon('people')}${servings}인분</span></div>`:meta(r)}
      <div class="pills"><span class="pill">${r.public?`식품안전나라 레시피 · ${COURSES.find(c=>c[0]===courseOf(r))[1]}`:r.house?`우리집 한끼 레시피 · ${COURSES.find(c=>c[0]===courseOf(r))[1]}`:r.sample?'예시 레시피 · AI가 만든 사진':'우리 집 레시피'}</span></div>
      ${previous&&previous!==tip?.entry ? `<a href="${href('entry',previous.id)}" class="note-teaser">${icon('book')}<div><strong>지난번에 이렇게 남겼어요</strong><p>${esc(previous.next||advice(previous))}</p></div></a>`:''}
`;
    return `${intro}
      <section class="section recipe-supplies"><div class="section-heading"><h2>${sheet?'재료':'준비할 재료'}${owned.configured?` <span class="ing-count">${owned.total}개 중 ${owned.have.length}개 있어요</span>`:''}</h2>${r.public?'':`<div class="servings"><button data-action="servings" data-delta="-1" aria-label="인분 줄이기" ${servings<=1?'disabled':''}>${icon('minus')}</button><output aria-live="polite">${servings}인분</output><button data-action="servings" data-delta="1" aria-label="인분 늘리기" ${servings>=8?'disabled':''}>${icon('plus')}</button></div>`}</div>
      ${r.sample||r.house ? '' : r.public ? '<p class="help">분량은 원래 레시피에 적힌 그대로예요. 대개 1인분이에요.</p>' : '<p class="help">직접 적은 재료의 분량은 자동 환산하지 않아요. 필요한 만큼 조절해 주세요.</p>'}
      ${ingredientList(adjusted,owned,sheet)}
      ${!owned.configured?'<p class="help shopping-unknown">냉장고 재료를 아직 확인하지 않았어요. 필요한 재료만 골라 담아 주세요.</p>':''}</section>
      <section class="section recipe-method"><h2>${sheet?'만드는 법':'만드는 순서'}</h2><ol class="steps-list">${r.steps.map((s,i)=>`<li>${tip?.step===i?(sheet?recordedStep:stepChoice)(s,tip,selected):`<div><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`}</li>`).join('')}</ol></section>
      ${sheet&&previous&&previous!==tip?.entry?`<a href="${href('entry',previous.id)}" class="note-teaser">${icon('history')}<div><strong>지난번 메모</strong><p>${esc(previous.next||advice(previous))}</p></div></a>`:''}
      ${sheet&&r.tip?`<p class="lead">${esc(r.tip)}</p>`:''}
      ${sheet?more:''}
      ${r.references?.length?`<section class="section"><h2>참고 레시피</h2>${references(r.references)}</section>`:''}
      ${r.source ? `<p class="small section">참고한 원문 <a class="source-link" href="${esc(safeUrl(r.source))}" target="_blank" rel="noopener noreferrer">링크 열기</a></p>` : ''}
      ${r.public ? '<p class="small section">출처: 식품의약품안전처 식품안전나라 조리식품의 레시피 DB</p>' : r.house ? '<p class="small section">우리집 한끼가 직접 쓴 레시피예요. 불 세기와 익힘은 집 냄비에 맞춰 봐 주세요.</p>' : r.sample ? '<p class="small section">예시 레시피예요. 만들기 전에 재료와 익힘 상태를 확인해 주세요.</p>' : '<p class="small section">가족만 봐요.</p>'}
      ${owned.configured?'':pantryMatch(r,true)}${safetyPanel(r)}
      ${sheet?recordLink(r):''}
      <div class="cta-dock meal-actions">${sheet?'':recordLink(r)}${!sheet&&shoppingNotice&&shoppingNoticeRecipe===r.id?`<div class="shopping-notice" role="status"><span>${esc(shoppingNotice)}</span><a href="#shopping">장보기 보기</a></div>`:''}<button class="button primary" data-action="start" data-id="${esc(r.id)}" ${blocked?'disabled':''}>${sheet?'':icon('pan')}${blocked?'제외 재료가 있어 선택할 수 없어요':sheet?'요리 시작':previous?'지난 기록 참고해서 다시 만들기':'이 레시피로 만들기'}</button></div>
      ${!r.sample&&!r.public&&!r.house?`<a class="button secondary" href="#create?edit=${encodeURIComponent(r.id)}">레시피 수정하기</a>`:''}
      ${sheet?'</article>':''}`;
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
      <section class="cooking-step">${step.familyTip?`<strong class="step-summary">우리집 방식 · ${esc(step.familyTip)}</strong>`:''}<h1>${esc(step.title)}</h1><p>${esc(step.text)}</p></section>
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
  function mealPhotoField(value){
    const src=Meals.photo(value);
    return `<div class="meal-attachment">
      ${src?`<img src="${src}" alt="선택한 식사 사진">`:''}
      <label>${icon('camera')}${src?'사진 바꾸기':'식사 사진 추가'}<input id="meal-photo" class="sr-only" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="meal-photo-status"></label>
      ${src?'<button type="button" data-action="remove-meal-photo">사진 빼기</button>':''}
      <small id="meal-photo-status" role="status">${window.TableSync?.active?'저장하면 가족과 함께 봐요.':''}</small></div>`;
  }
  const attachedPhoto=form=>Meals.photo(form.querySelector('.meal-attachment img')?.getAttribute('src'));
  function setMealPhoto(form,src){
    if(!form.isConnected)return;
    if(form.id==='feedback-form'&&!commit({feedback:{...state.feedback,photo:src}}))return;
    form.querySelector('.meal-attachment').outerHTML=mealPhotoField(src);
    form.querySelector('#meal-photo').focus({preventScroll:true});
  }
  async function attachMealPhoto(input){
    const file=input.files?.[0],form=input.form;
    if(!file)return;
    input.value='';
    const status=form.querySelector('#meal-photo-status');
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024){
      status.textContent='10MB 이하의 JPG, PNG, WebP 사진을 골라 주세요.';return;
    }
    const url=URL.createObjectURL(file),img=new Image();
    const buttons=[...form.querySelectorAll('button[type="submit"],[data-action="remove-meal-photo"],[data-action="use-up"]')];
    form.setAttribute('aria-busy','true');
    input.disabled=true;buttons.forEach(b=>b.disabled=true);
    status.textContent='사진을 준비하고 있어요.';
    try{
      img.src=url;await img.decode();
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      let data='';
      // Store only a compressed rendition, without the original file or location metadata.
      for(const edge of [840,640,480,320]){
        const scale=Math.min(1,edge/Math.max(img.naturalWidth,img.naturalHeight));
        canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
        canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
        ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        data=canvas.toDataURL('image/jpeg',.76);
        if(data.length<=108000)break;
      }
      if(!Meals.photo(data)||data.length>108000)throw Error('image');
      status.textContent='';
      setMealPhoto(form,data);
    }catch{status.textContent='사진을 읽지 못했어요. 다른 사진을 골라 주세요.';}
    finally{
      URL.revokeObjectURL(url);form.removeAttribute('aria-busy');
      input.disabled=false;buttons.forEach(b=>b.disabled=false);
    }
  }
  function feedback() {
    if (!state.active) return empty('기록할 요리를 먼저 골라주세요','레시피에서 만들기를 시작하면<br>뭘 바꿨는지, 맛은 어땠는지 같이 남겨요.');
    const f=state.feedback;
    return `<h1>요리 기록</h1><p class="lead">${esc(state.active.title)}</p><form id="feedback-form" novalidate>
      <fieldset class="form-section"><legend class="field-label">평가</legend><div class="ratings">${[['good','smile','또 해요'],['okay','neutral','그럭저럭'],['poor','sad','다신 안 해요']].map(([key,symbol,label])=>`<button type="button" class="rating" data-action="rate" data-value="${key}" aria-pressed="${f.rating===key}">${icon(symbol)}${label}</button>`).join('')}</div><p id="rating-error" class="field-error" role="alert"></p></fieldset>
      ${mealPhotoField(f.photo)}
      ${useUpSection()}
      <label class="field" for="feedback-next">다음에는 이렇게 <span>선택</span></label><textarea id="feedback-next" class="input" name="next" maxlength="2000" placeholder="예: 간장은 조금 덜 넣고, 마지막에 맛보기.">${esc(f.next||'')}</textarea>${quickNotes(f.next)}
      <details class="feedback-extra" ${(f.tags||[]).length||f.actual||state.active.actual||f.note||Object.values(f.familyNotes||{}).some(Boolean)?'open':''}><summary>맛·변경사항·가족 메모</summary>
      <fieldset class="form-section"><legend class="field-label optional">맛은요? <span>여러 개 선택 가능</span></legend><div class="taste-tags">${tasteOptions.map(t=>`<button type="button" class="chip" data-action="taste" data-value="${esc(t)}" aria-pressed="${(f.tags||[]).includes(t)}">${t}</button>`).join('')}</div></fieldset>
      <label class="field" for="feedback-actual">실제로 바꾼 방법 <span>선택</span></label><textarea id="feedback-actual" class="input" name="actual" maxlength="2000" placeholder="양념이나 재료를 어떻게 바꿨나요?">${esc(f.actual??state.active.actual??'')}</textarea>
      <label class="field" for="feedback-note">먹고 나서 한 줄 <span>선택</span></label><textarea id="feedback-note" class="input" name="note" maxlength="2000" placeholder="예: 남편도 좋아했어요. 끝에 너무 졸여서 조금 짰어요.">${esc(f.note||'')}</textarea>
      ${state.family.members.length?`<fieldset class="form-section family-feedback"><legend class="field-label optional">가족별 메모 <span>선택</span></legend>${state.family.members.filter(m=>!(state.active.eaters||[]).length||state.active.eaters.includes(m.id)).map((m,i)=>`<label class="field" for="person-note-${i}">${esc(m.name)}</label><input id="person-note-${i}" class="input" data-eater-note="${esc(m.id)}" maxlength="300" value="${esc(f.familyNotes?.[m.id]||'')}" placeholder="예: 양념을 따로 담으니 좋았어요">`).join('')}</fieldset>`:''}
      </details>
      <div class="form-footer"><button class="button yellow" type="submit">${icon('book')}요리 노트에 남기기</button><p class="help">식사 기록에서 다시 볼 수 있어요.</p></div></form>`;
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
  function quickNotes(value=''){
    const selected=value.split('·').map(s=>s.trim());
    return `<div class="quick-notes">${Meals.notes.map(word=>`<button type="button" data-action="quick-note" data-value="${word}" aria-pressed="${selected.includes(word)}">${word}</button>`).join('')}</div>`;
  }
  function record(params){
    const e=state.entries.find(entry=>entry.id===params.get('id'));
    const r=e?.recipeSnapshot||recipe(e?.recipeId||params.get('recipe'));
    if((params.has('id')&&!e)||(params.has('recipe')&&!r))return notFound();
    const day=e?P.today(new Date(e.date)):params.get('day')||P.today();
    const name=e?.title||r?.title||'';
    const amount=e?.servings||Number(params.get('n'))||homeServings(r);
    const tip=r&&!e&&chosenTip?mealTip(r):null;
    const options=[...new Set([...state.recipes,...houseRecipes,...catalogue,...publicRecipes].map(r=>r.title))];
    return `<form id="record-form">
      <label class="field" for="meal-name">먹은 요리</label>
      <input class="input" id="meal-name" name="dish" maxlength="100" list="meal-names" placeholder="예를 들어 콩나물밥" value="${esc(name)}" required>
      ${tip&&tip.entry.id===chosenTip?`<label class="confirm-tip"><input type="checkbox" name="apply" checked>우리집 방식으로 만들었어요 · ${esc(tip.note)}</label>`:''}
      <datalist id="meal-names">${options.map(title=>`<option value="${esc(title)}"></option>`).join('')}</datalist>
      <div class="record-fields"><label class="field">먹은 날<input class="input" name="day" type="date" value="${esc(day)}" max="${P.today()}" required></label>
      <label class="field">인분<input class="input" name="portions" type="number" inputmode="numeric" min="1" max="99" value="${esc(amount)}" required></label></div>
      <label class="home-cooked"><input type="checkbox" name="homeCooked" ${e?.homeCooked===true?'checked':''}>집에서 만들었어요</label>
      <fieldset><legend class="field-label">또 먹고 싶나요?</legend>
        <div class="ratings">${['good','okay','poor'].map((rating,i)=>`<label class="rating">
          <input type="radio" name="rating" value="${rating}" ${e?.rating===rating?'checked':''} required>
          ${icon(['smile','neutral','sad'][i])}${ratingText(rating)}</label>`).join('')}</div></fieldset>
      <label class="field" for="meal-next">다음에 기억할 점 <span>선택</span></label>
      <textarea id="meal-next" class="input" name="next" maxlength="2000" rows="2" placeholder="예를 들어 양념장은 따로">${esc(e?.next)}</textarea>
      ${quickNotes(e?.next)}
      ${mealPhotoField(e?.photo)}
      <div class="form-footer"><button class="button primary" type="submit">기록 저장</button></div>
    </form>`;
  }
  function saveRecord(form){
    const params=route().params;
    const old=state.entries.find(e=>e.id===params.get('id'));
    if(params.has('id')&&!old){toast('이미 삭제한 기록이에요.');return;}
    const data=new FormData(form),name=data.get('dish').trim(),day=data.get('day');
    if(!name){form.elements.dish.focus();toast('먹은 요리 이름을 적어주세요.');return;}
    const when=Meals.mealTime(day,old?.date);
    if(!when){toast('먹은 날을 확인해 주세요.');return;}
    const from=old?.recipeSnapshot||recipe(old?.recipeId||params.get('recipe'));
    const matches=all().filter(r=>r.title===name);
    const r=name===(old?.title||from?.title)?from:matches.length===1?matches[0]:null;
    const e={...old,id:old?.id||id(),date:when,title:name,servings:Number(data.get('portions')),homeCooked:data.has('homeCooked'),
      recipeId:r?.id||'',recipeSnapshot:r?(r===from&&data.has('apply')?withChoice(r,mealTip(r)):structuredClone(r)):null,
      photo:attachedPhoto(form),rating:data.get('rating'),tags:old?.tags||[],next:data.get('next').trim()};
    const entries=[e,...state.entries.filter(x=>x.id!==e.id)].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
    if(commit({entries})){
      notesMonth=day.slice(0,7);notesDay=day;
      go('notes');toast(old?'식사 기록을 고쳤어요.':'식사 기록에 남겼어요.');
    }
  }
  // Cooking logs use instants. Group by the phone's calendar day, including near midnight.
  function notes() {
    const today=P.today(),month=notesMonth||today.slice(0,7);
    const [year,m]=month.split('-').map(Number);
    const atMonth=offset=>P.today(new Date(year,m-1+offset,1)).slice(0,7);
    const records=state.entries.map(entry=>({entry,day:P.today(new Date(entry.date))}));
    const home=Meals.homeCooking(records,month,today);
    const monthName=month===today.slice(0,7)?'이번 달':m+'월';
    const current=records.filter(r=>r.day<=today&&r.day.startsWith(month));
    const days=new Set(current.map(r=>r.day));
    const selected=notesDay.startsWith(month)&&notesDay<=today?notesDay:'';
    const list=selected?current.filter(r=>r.day===selected):current;
    const first=new Date(year,m-1,1).getDay();
    const cells=Array.from({length:new Date(year,m,0).getDate()},(_,i)=>{
      const day=`${month}-${String(i+1).padStart(2,'0')}`,has=days.has(day),cooked=home.days.has(day);
      const weekday=(first+i)%7;
      return `<button type="button" data-action="record-day" data-value="${day}" aria-label="${m}월 ${i+1}일${cooked?', 집밥 기록 있음':has?', 식사 기록 있음':''}"
        ${cooked?'data-home-cooked':''} ${weekday===0?'data-week-start':weekday===6?'data-week-end':''}
        ${day<=today?`aria-pressed="${selected===day}"`:'disabled'} ${has?'data-meal':''} ${day===today?'aria-current="date"':''} ${day>today?'class="future"':''}
        ${i===0?`style="grid-column-start:${first+1}"`:''}><span>${i+1}</span></button>`;
    }).join('');
    const row=({entry:e})=>`<div class="meal-entry"><a class="entry" href="${href('entry',e.id)}">
      ${Meals.photo(e.photo)?`<img class="family-thumb" src="${e.photo}" alt="">`:''}
      <div><small>${date(e.date)}${e.homeCooked===true?' · 집밥':''} · ${ratingText(e.rating)}${e.servings?` · ${esc(e.servings)}인분`:''}</small>
      <h3>${esc(e.title)}</h3>${e.next||e.note?`<p>${esc(e.next||e.note)}</p>`:''}</div></a>
      <a class="icon-button" href="${href('record',e.id)}&calendar=1" aria-label="${esc(e.title)} 식사 기록 수정">${icon('note')}</a></div>`;
    const addLink='#record?day='+(selected||(month===today.slice(0,7)?today:month+'-01'));
    return `<div class="meal-heading"><h2 class="tab-title">식사 기록</h2>
      <a class="icon-button" href="#about" aria-label="설치와 내 기록 안내">${icon('info')}</a>
      <a class="meal-add" href="${addLink}">${icon('plus')}기록하기</a></div>
      <section class="meal-log" data-day="${today}" aria-label="월별 식사 기록">
      <div class="month-heading"><button class="icon-button" data-action="record-month" data-value="${atMonth(-1)}" aria-label="이전 달">${icon('back')}</button>
      <h2 aria-live="polite">${year}년 ${m}월</h2>
      <button class="icon-button" data-action="record-month" data-value="${atMonth(1)}" aria-label="다음 달" ${month>=today.slice(0,7)?'disabled':''}>${icon('chevron')}</button></div>
      <div class="home-days" aria-live="polite">
        ${icon('bowl')}<strong>${monthName} 집밥 ${home.count}일</strong>
        ${home.streak>1?`<span>${home.throughYesterday?'어제까지 ':''}${home.streak}일 연속</span>`:''}
      </div>
      <div class="meal-calendar">${[...'일월화수목금토'].map(d=>`<span>${d}</span>`).join('')}${cells}</div>
      <div class="section-heading"><h2 aria-live="polite">${selected?`${m}월 ${Number(selected.slice(-2))}일 · ${list.length}끼`:days.size?`${m}월의 식탁 · ${list.length}끼`:'아직 기록이 없어요'}</h2>
        ${selected?'<button class="text-button" data-action="record-all">이달 전체</button>':''}</div>
      ${list.map(row).join('')}
      ${!list.length?`<a class="button secondary" href="${addLink}">${selected?'이날 먹은 요리 남기기':'첫 식사 기록하기'}</a>`:''}</section>`;
  }
  function entry(params) {
    const e=state.entries.find(item=>item.id===params.get('id')); if (!e) return notFound();
    const r=recipe(e.recipeId),applied=e.recipeSnapshot?.steps?.find(s=>s.familyTip);
    return `${params.has('saved')?`<p class="saved-confirm">기록 저장됨</p><div class="section"></div>`:''}${Meals.photo(e.photo)?`<img class="logged-photo" src="${e.photo}" alt="${esc(e.title)} 식사 사진">`:''}<p class="small">${date(e.date)} · ${e.servings}인분</p><h1 style="margin-top:8px">${esc(e.title)}</h1>
      <div class="pills"><span class="pill yellow">${ratingText(e.rating)}</span>${e.tags.map(t=>`<span class="pill">${esc(t)}</span>`).join('')}</div>
      <div class="note-highlight"><h2>${icon('note')}다음에 만들 때</h2><p>${esc(advice(e))}</p><p class="small">${e.next?'내 메모':'고른 평가에 맞춘 기본 제안'}</p></div>
      ${e.actual?`<div class="detail-line"><h3>실제로 바꾼 방법</h3><p>${esc(e.actual)}</p></div>`:''}
      ${e.note?`<div class="detail-line"><h3>먹고 나서 남긴 말</h3><p>${esc(e.note)}</p></div>`:''}
      ${(e.familyNotes||[]).filter(m=>m.note).map(m=>`<div class="detail-line"><h3>${esc(m.name)}의 한 줄</h3><p>${esc(m.note)}</p></div>`).join('')}
      ${applied?`<div class="detail-line"><h3>우리집 방식 · ${esc(applied.familyTip)}</h3><p>${esc(applied.text)}</p></div>`:''}
      ${e.recipeSnapshot||r?`<div class="detail-line"><h3>그때 고른 레시피</h3><p>${esc(e.recipeSnapshot?.title||r?.title||e.title)} · ${e.servings}인분</p></div>
      <div class="section"><button class="button primary" data-action="recook" data-id="${esc(e.id)}">${icon('pan')}이 기록 참고해서 다시 만들기</button>${r?`<a class="button secondary" href="${href('recipe',r.id)}&from=entry&entry=${encodeURIComponent(e.id)}">레시피 다시 보기</a>`:''}</div>`:''}
      <a class="button secondary" href="${href('record',e.id)}">식사 기록 수정</a>
      <a class="log-recipe" href="#notes">${icon('notes')}식사 기록 보기</a>
      <button class="text-button section" data-action="delete-entry" data-id="${esc(e.id)}">이 기록 삭제</button>`;
  }
  function shelf() {
    const tabs={all:'전체',saved:'저장한 레시피',mine:'내 레시피',sources:'참고 레시피'};
    const tab=shelfTab||'all';
    const stock=R.mealPantry(state.pantry,nextMeal(new Date()).target);
    const byId=new Map(all().map(r=>[r.id,r]));
    const saved=state.saved.slice().reverse().map(id=>byId.get(id)).filter(Boolean);
    let items;
    if(tab==='saved')items=saved;
    else if(tab==='mine')items=state.recipes;
    else if(tab==='sources')items=[...houseRecipes.filter(r=>r.references),...catalogue];
    else {
      // Start with the same dishes as home. Keep all versions accessible, even when a source is partial.
      const {lead,alternatives}=homePlan(new Date());
      const picks=[lead?.recipe,...alternatives.map(a=>a.item.recipe)].filter(Boolean);
      const rest=[...byId.values()].filter(r=>!picks.includes(r));
      const order=r=>F.assess(r,state.family).blocked?5:
        r.sample?4:r.public&&!window.FoodPhotos.hasLocalPhoto(r.id)?3:
        thumbnail(r)||window.FoodPhotos.tableSample(r.dish||r.title)?0:2;
      const seen=new Set(picks.map(R.dishKey));
      const unique=[],variants=[];
      for(const {r} of rest.map(r=>({r,n:order(r)})).sort((a,b)=>a.n-b.n)){
        (seen.has(R.dishKey(r))?variants:unique).push(r);
        seen.add(R.dishKey(r));
      }
      items=[...picks,...unique,...variants];
    }
    const tile=r=>{
      const blocked=F.assess(r,state.family).blocked;
      const stockText=blocked?'제외 재료 포함':Meals.storageLabel(r,stock);
      const source=r.external?sourceLabel(r):r.public?'식품안전나라':r.sample?'예시 레시피':'';
      const image=thumbnail(r)||window.FoodPhotos.preset('dish',r.dish||r.title);
      const visual=image?recipeImage(r):`<span class="recipe-thumb book-vessel" aria-hidden="true">${icon(tableware[courseOf(r)]||'riceBowl')}</span>`;
      return `<article class="saved-item"><a href="${href('recipe',r.id)}&from=shelf">${visual}
        <div><h3>${esc(r.title)}</h3><p>${esc([recipeTime(r),stockText].filter(Boolean).join(' · '))}</p>
          ${source?`<small>${esc(source)}</small>`:''}</div></a>${bookmark(r)}</article>`;
    };
    const refs=tab==='sources'?items.flatMap(r=>r.references||[]):[];
    return `<div class="meal-heading"><h2 class="tab-title">레시피북</h2>
      <a class="meal-add" href="#create">${icon('plus')}레시피 쓰기</a></div>
      <div class="tabs book-tabs" role="tablist" aria-label="레시피 종류">
        ${Object.entries(tabs).map(([v,label])=>`<button role="tab" aria-selected="${v===tab}" data-action="shelf-tab" data-value="${v}">${label}</button>`).join('')}
      </div>
      ${refs.length?references(refs):''}
      ${items.length?`<div class="saved-grid">${items.slice(0,bookLimit).map(tile).join('')}</div>
        ${items.length>bookLimit?`<button class="button secondary" data-action="book-more">${Math.min(12,items.length-bookLimit)}개 더 보기</button>`:''}`:
        `<p class="shelf-empty">${tab==='mine'?'아직 등록한 레시피가 없어요.':'저장한 레시피가 없어요.'}</p>
        <button class="button secondary" data-action="shelf-tab" data-value="all">전체 레시피 보기</button>`}`;
  }
  function references(refs){
    return `<div class="book-refs">${refs.map(ref=>`<a href="${esc(safeUrl(ref.url))}" target="_blank" rel="noopener noreferrer">
      <span><small>${esc(ref.name)}</small>${esc(ref.title)}</span>${icon('chain')}</a>`).join('')}</div>`;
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
  const brandMark=document.querySelector('#brand-mark');
  document.querySelector('.desktop-brand').append(brandMark.content.cloneNode(true));
  function brandHeader(page,params,searchOpen){
    let search=`<a class="icon-button" href="#home?search" aria-label="요리 검색">${icon('search')}</a>`;
    let shopping='#shopping';
    if(page==='home'){
      search=`<button type="button" class="icon-button" data-action="toggle-search" aria-label="요리 검색" aria-controls="search-form" aria-expanded="${searchOpen}">${icon('search')}</button>`;
    }else if(page==='cabinet'){
      search=`<button type="button" class="icon-button" data-moon="search" aria-label="요리 검색" aria-haspopup="dialog">${icon('search')}</button>`;
      shopping=params.get('tab')==='spices'?'#shopping?from=spice':'#shopping?from=cabinet';
    }
    return `<h1 class="brand-title"><a class="brand" href="#home" aria-label="우리집 한끼">${brandMark.innerHTML}</a></h1>
      ${search}<a class="icon-button bag-link" href="${shopping}" aria-label="장볼 것 ${state.shopping.length}개">${icon('bag')}${state.shopping.length?`<span aria-hidden="true">${state.shopping.length}</span>`:''}</a>`;
  }
  function render({focus=true, scroll=true}={}) {
    const {page,params}=route();
    const now=new Date(),plan=page==='home'?homePlan(now):null;
    const pages={home:()=>home(plan,now),results:()=>results(params),compare:()=>compare(params),recipe:()=>detail(params),cook,feedback,notes,record:()=>record(params),entry:()=>entry(params),shelf,create:()=>create(params),about,family:familyPage,cabinet:cabinetPage,pantry:pantryPage,shopping:shoppingPage,tour};
    const top=['cabinet','home','notes','shelf','pantry','family'].includes(page);
    document.body.dataset.page=page;
    const titles={results:'레시피 찾기',compare:'레시피 비교',recipe:'레시피',cook:'지금 요리 중',feedback:'잘 먹었습니다',entry:'식사 기록',record:params.has('id')?'식사 기록 수정':'식사 기록하기',create:'내 레시피 적기',about:'설치와 내 기록',family:'우리 가족',cabinet:'자개 찬장',pantry:'우리 집 냉장고',shopping:'장볼 것',tour:'가족에게 알려주기'};
    const back={results:params.get('from')==='pantry'?'#pantry':'#home',compare:`#${lastResults}`,recipe:params.get('from')==='entry'?href('entry',params.get('entry')):params.get('from')==='shelf'?'#shelf':params.get('from')==='home'?'#home':`#${lastResults}`,cook:'#home',feedback:'#cook',entry:'#notes',record:params.has('id')?href('entry',params.get('id')):params.has('recipe')?href('recipe',params.get('recipe'))+'&from='+encodeURIComponent(params.get('from')||''):'#notes',create:'#shelf',about:'#home',shopping:'#pantry',tour:'#home'};
    if(page==='record'&&params.has('calendar'))back.record='#notes';
    if(params.get('from')==='spice')back.recipe=back.shopping='#cabinet?tab=spices';
    if(params.get('from')==='cabinet')back.results=back.recipe=back.shopping='#cabinet';
    const previousSearch=page==='home' && document.querySelector('#TD-01 #search-form:not([hidden])');
    document.body.classList.toggle('today-home',page==='home');
    const header=document.querySelector('#header');
    header.classList.toggle('brand-header',top);
    document.body.classList.toggle('moon-screen',page==='cabinet');
    header.innerHTML=top?brandHeader(page,params,Boolean(previousSearch))
      :`<a class="icon-button" href="${back[page]||'#home'}" aria-label="이전 화면">${icon('back')}</a><div class="header-title">${titles[page]||'우리집 한끼'}</div><a class="icon-button" href="#home" aria-label="요리 찾기 홈">${icon('search')}</a>`;
    const expandedStep=!scroll&&document.querySelector('.step-history[open]');
    const moonPosition=!scroll&&moon.snapshot();
    const keepDoorsOpen=!scroll&&(document.querySelector('.inlay.is-open')||
      (page==='cabinet'&&document.querySelector('.scan-review, .scan-progress')));
    document.querySelector('#main').innerHTML=`${readError?`<p class="storage-warning" role="alert">${esc(readError)}</p>`:''}${(pages[page]||notFound)()}`;
    const main = document.querySelector('#main');
    if(expandedStep&&main.querySelector('.step-history'))main.querySelector('.step-history').open=true;
    if(previousSearch){
      const form=main.querySelector('#search-form');
      form.hidden=false;
      form.elements.query.value=previousSearch.elements.query.value;
    }
    for (const chip of main.querySelectorAll('[data-action="pantry-quick"]')) {
      chip.insertAdjacentHTML('afterbegin',ingredientImage(chip.dataset.value,false));
    }
    if(page==='home'){
      if(plan.lead&&!plan.more)header.insertAdjacentHTML('beforeend',bookmark(plan.lead.recipe,0));
      const cover=main.querySelector('.lead-photo');
      if(cover){
        function showPhoto(){
          const image=cover.querySelector('img');
          const fallback=()=>{
            const template=cover.querySelector('template');
            cover.replaceChildren(template.content);
          };
          if(!image||image.complete&&!image.naturalWidth)return fallback();
          if(image.complete)return window.FoodPhotos.framePhoto(image);
          image.addEventListener('load',()=>window.FoodPhotos.framePhoto(image),{once:true});
          image.addEventListener('error',fallback,{once:true});
        }
        showPhoto();
      }
      connectHome();
    }
    moon.mount(moonPosition);
    if(keepDoorsOpen)setDoors(main.querySelector('.inlay'),true);
    window.FoodPhotos.observe(main);
    const active=['notes','entry','feedback','record'].includes(page)?'notes':['shelf','create'].includes(page)?'shelf':['shopping','cabinet'].includes(page)?'pantry':['family','pantry'].includes(page)?page:'home';
    for(const link of document.querySelectorAll('.desktop-links a')){
      if(link.hash==='#'+(active==='pantry'?'cabinet':active))link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
    }
    document.querySelector('#navigation').innerHTML=[['home','bowl','오늘 한끼'],['pantry','pantry','냉장고'],['shelf','recipes','레시피북'],['notes','notes','식사 기록'],['family','family','우리 가족']].map(([key,symbol,label])=>`<a href="#${key==='pantry'?'cabinet':key}" ${active===key?'aria-current="page"':''}><span class="nav-icon">${icon(symbol)}</span>${label}</a>`).join('');
    document.title=`${titles[page]||({notes:'식사 기록',shelf:'레시피북'}[page])||'오늘 한끼'} · 우리집 한끼`;
    if (scroll) window.scrollTo({top:0,behavior:'instant'});
    if(scroll&&main.querySelector('.recipe-sheet')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      main.querySelector('.recipe-sheet').animate([{transform:'translateY(48px)',opacity:.5},{transform:'translateY(0)',opacity:1}],
        {duration:280,easing:'cubic-bezier(.16,1,.3,1)'});
    }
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
    if(event.target.id==='shopping-name')shoppingInput=event.target.value;
    if(event.target.id==='pantry-edit-quantity'&&pantryEdit)pantryEdit.quantity=event.target.value;
    if(event.target.id==='pantry-edit-useby'&&pantryEdit)pantryEdit.useBy=event.target.value;
    if(event.target.closest('#family-form')){
      updateFamilyField(event.target);
      const faceFor=event.target.dataset.faceFor;
      if(faceFor!=null){
        const text=event.target.value.trim(),face=F.faceFromText(text);
        const m=getFamilyDraft().members[Number(faceFor)];
        if(face){m.avatar=face;refreshPortraits(faceFor,m);}
        document.querySelector(`#face-match-${faceFor}`).textContent=!text?'':face?F.AVATARS[face]+' 선택됨 · 그림만 저장해요':'위에서 가장 닮은 캐릭터를 골라 주세요.';
        return;
      }
      const i=event.target.dataset.member;
      if(i!=null){
        const m=getFamilyDraft().members[Number(i)],row=document.querySelector(`#member-toggle-${i}`);
        row.querySelector('strong').textContent=m.name||'이름 입력';
        row.querySelector('small').textContent=memberSummary(m)+' 수정';
        if(['age','ageAvatar'].includes(event.target.dataset.memberKey))refreshPortraits(i,m);
      }
      event.target.removeAttribute('aria-invalid');
      const error=document.querySelector('#family-error');
      if(error)error.textContent='';
    }
    if(event.target.dataset.leftKey)commit({feedback:{...state.feedback,pantryLeft:{...(state.feedback.pantryLeft||{}),[event.target.dataset.leftKey]:event.target.value.slice(0,60)}}});
    if(event.target.dataset.eaterNote)commit({feedback:{...state.feedback,familyNotes:{...(state.feedback.familyNotes||{}),[event.target.dataset.eaterNote]:event.target.value}}});
    if(event.target.id==='actual' && state.active) {
      const okay=commit({active:{...state.active,actual:event.target.value}});
      document.querySelector('#actual-status').textContent=okay?'저장됨':'저장하지 못했어요. 이 화면을 닫기 전에 내용을 복사해 주세요.';
    }
    if(event.target.closest('#recipe-form') && event.target.type!=='file'){draftFromForm();event.target.removeAttribute('aria-invalid');const error=document.querySelector(`#${event.target.name}-error`);if(error)error.textContent='';}
    if(event.target.name==='next'){
      const words=event.target.value.split('·').map(w=>w.trim());
      for(const b of event.target.form.querySelectorAll('[data-action="quick-note"]'))b.setAttribute('aria-pressed',String(words.includes(b.dataset.value)));
    }
    if(event.target.closest('#feedback-form') && event.target.name) commit({feedback:{...state.feedback,[event.target.name]:event.target.value}});
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&document.querySelector('.recipe-sheet'))go('home');
    if(event.key==='Escape' && event.target.closest('#TD-01 #search-form')){
      const toggle=document.querySelector('[data-action="toggle-search"]');
      toggle.click();
      toggle.focus();
    }
  });
  document.addEventListener('click', event => {
    const button=event.target.closest('[data-action]'); if(!button) return;
    const {action,id:rid,value,delta}=button.dataset;
    if(action==='next-dish')return rotateDish(1,button);
    if(action==='toggle-search'){
      const form=document.querySelector('#TD-01 #search-form');
      form.hidden=!form.hidden;
      button.setAttribute('aria-expanded',String(!form.hidden));
      if(!form.hidden)form.elements.query.focus();
      // WebKit may retain focus on a hidden search field without dispatching focusout.
      else if(sharedPending){
        form.elements.query.blur();
        showShared();
        document.querySelector('[data-action="toggle-search"]').focus({preventScroll:true});
      }
      return;
    }
    if(action==='fold-shelf'){
      if(foldedShelves.has(value))foldedShelves.delete(value);else foldedShelves.add(value);
      refreshControl(button);return;
    }
    if(action==='due-filter'){
      pantryLimit=Number(value);pantryOpen=null;pantryEdit=null;foldedShelves.clear();
      refreshControl(button);
      const box=document.querySelector('.inlay.food');
      setDoors(box,true);
      if(box&&box.getBoundingClientRect().top<0)box.scrollIntoView({block:'start'});
      return;
    }
    if(action==='peek'||action==='cabinet-open'||action==='close-doors'){
      const box=button.closest('.inlay');
      const close=action==='close-doors'||(action==='cabinet-open'&&box.classList.contains('is-open'));
      if(close){box.dataset.dismissed='1';scrollIntent=0;}
      setDoors(box,!close,true);
      return;
    }
    if(action==='previous-shelf'||action==='next-shelf'){
      const rail=button.closest('.inlay').querySelector('.cabinet-contents');
      rail.scrollBy({left:rail.clientWidth*(action==='next-shelf'?1:-1),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      return;
    }
    if(action==='cabinet-add'||action==='pantry-add-open'){
      pantryLimit=0;foldedShelves.clear();pantryOpen=null;pantryEdit=null;pantryAdding=true;
      refreshControl(button,'#pantry-name',true);
      setDoors(document.querySelector('.inlay.food'),true);
      return;
    }
    if(action==='pantry-search'){
      pantrySort=true;
      go(button.closest('.food-cabinet')?'results?from=cabinet':'results?from=pantry');
      return;
    }
    if(action==='pantry-tab'){
      pantryAdding=false;
      go(value==='staples'?'cabinet?tab=spices':'pantry');
      return;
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
      const r=recipe(route().params.get('id')),pantry=recipePantry();
      if(!r)return;
      const adjusted=withChoice(r,mealTip(r));
      const {missing,shortages}=P.match(adjusted,pantry,servings);
      const amounts=Object.fromEntries(adjusted.ingredients.map(i=>[P.key(i.name),ingredientAmount(i,adjusted)]));
      const names=action==='shopping-add'?[button.dataset.name]:missing.filter(n=>!S.has(state.shopping,n));
      const result=S.add(state.shopping,names,{for:title,pantry,shortages,amounts});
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
      const topUp=state.pantry.ingredients.filter(i=>i.quantity&&shoppingSelected.has(P.key(i.name)));
      const result=S.bought(state.shopping,state.pantry,names);
      if(commit({shopping:result.list,pantry:result.pantry})){shoppingSelected.clear();render({focus:false,scroll:false});toast(result.moved.length<names.length?'공간이 부족한 항목은 목록에 남겼어요.':topUp.length?'구매 완료 · 냉장고에서 남은 양을 고쳐 주세요.':`${result.moved.length}개 구매 완료`);}
      return;
    }

    if(action==='pantry-add-close'){
      pantryAdding=false;
      refreshControl(button,'[data-action="pantry-add-open"], .moon-tabs [data-action="cabinet-add"]',true);
      return;
    }
    if(action==='pantry-edit'){
      const item=state.pantry.ingredients[Number(button.dataset.index)];
      if(item){
        pantryEdit={key:P.key(item.name),quantity:item.quantity,useBy:item.useBy||''};
        refreshControl(button,'#pantry-edit-quantity');
        document.querySelector('.food .fridge-panel')?.scrollIntoView({block:'nearest'});
      }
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
      if(item&&savePantry({ingredients:items})){pantryUndo={item,index};if(pantryEdit?.key===P.key(item.name))pantryEdit=null;pantryOpen=null;refreshControl(button,'.undo-row button',true);}
    }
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
    if(action==='cancel-family'){
      resetFamilyDraft();
      render();
      return;
    }
    if(action==='choose-face'){
      const index=Number(button.dataset.index);
      const member=getFamilyDraft().members[index];
      member.avatar=value;
      refreshPortraits(index,member);
      button.closest('fieldset').querySelector('.face-query').value='';
      document.querySelector(`#face-match-${index}`).textContent='';
      return;
    }
    if(action==='allergen'){const m=getFamilyDraft().members[Number(button.dataset.index)];m.allergens=m.allergens.includes(value)?m.allergens.filter(x=>x!==value):[...m.allergens,value];m.allergyStatus='specified';refreshControl(button);}
    if(action==='edit-member'||action==='member-done'){
      const member=getFamilyDraft().members[Number(button.dataset.index)];
      familyOpen=familyOpen===member.id?null:member.id;
      const selector=`#member-toggle-${button.dataset.index}`;
      refreshControl(button,selector);
      document.querySelector('#family-form').scrollIntoView({block:'start',behavior:'instant'});
    }
    if(action==='add-member'&&getFamilyDraft().members.length<6){const m={id:id(),avatar:availableFace(familyDraft.members),name:'',kind:'adult',age:null,allergens:[],allergyStatus:'unknown',note:''};familyDraft.members.push(m);familyOpen=m.id;refreshControl(button,`#member-name-${familyDraft.members.length-1}`,true);}
    if(action==='remove-member'){const f=getFamilyDraft(),index=Number(button.dataset.index);familyUndo={member:f.members[index],index};f.members.splice(index,1);familyOpen=null;refreshControl(button,f.members.length?`#member-toggle-${Math.min(index,f.members.length-1)}`:'[data-action="add-member"]',true);}
    if(action==='undo-member'&&familyUndo){const f=getFamilyDraft();if(f.members.length>=6){toast('가족은 6명까지 넣을 수 있어요.');return;}f.members.splice(Math.min(familyUndo.index,f.members.length),0,familyUndo.member);familyOpen=familyUndo.member.id;familyUndo=null;refreshControl(button,`#member-name-${f.members.findIndex(m=>m.id===familyOpen)}`,true);}
    if(action==='copy-preview'||action==='share-preview')sharePreview(action==='share-preview');
    if(action==='bookmark') {
      const saved=state.saved.includes(rid)?state.saved.filter(x=>x!==rid):[...state.saved,rid];
      if(commit({saved})){
        const added=saved.includes(rid),{page,params}=route();
        if(added&&['home','recipe'].includes(page)&&params.get('from')!=='shelf')shelfTab='saved';
        button.setAttribute('aria-pressed',String(added));
        button.setAttribute('aria-label',added?'저장 취소':'레시피 저장');
        if(page==='shelf')refreshControl(button,!added&&shelfTab==='saved'?'.book-tabs [aria-selected="true"]':null);
        toast(added?'레시피북에 저장했어요.':'저장을 취소했어요.');
      }
    }
    if(action==='compare-select') {selectedCompare=rid;render({focus:false,scroll:false});document.querySelector(`[data-action="compare-select"][data-id="${CSS.escape(rid)}"]`)?.focus({preventScroll:true});}
    if(action==='servings') {servings=Math.max(1,Math.min(8,servings+Number(delta)));render({focus:false,scroll:false});document.querySelector(`[data-action="servings"][data-delta="${delta}"]`)?.focus({preventScroll:true});}
    if(action==='see-tip'){
      const step=document.getElementById('changed-step');
      if(step)step.querySelector('details').open=true;
      step?.focus({preventScroll:true});step?.scrollIntoView({block:'center'});return;
    }
    if(action==='choose-tip'){
      const r=recipe(route().params.get('id')),tip=r&&mealTip(r);
      if(!tip)return;
      chosenTip=value==='family'?tip.entry.id:'';
      if(button.closest('#changed-step')){
        render({scroll:false,focus:false});
        document.querySelector('#changed-step button')?.focus({preventScroll:true});
      }else refreshControl(button,`.tip-choices [data-value="${value}"]`);
      return;
    }
    if(action==='start') {
      const r=recipe(rid);if(!r)return;
      const tip=mealTip(r);
      start(withChoice(r,tip));
    }
    if(action==='recook') {const e=state.entries.find(e=>e.id===rid);if(e){const r=e.recipeSnapshot||recipe(e.recipeId);if(r)start(r,route().page==='home'?homeServings(r):e.servings,'',e);}}
    if(action==='step' && state.active) {const max=state.active.recipeSnapshot.steps.length-1;if(commit({active:{...state.active,step:Math.max(0,Math.min(max,state.active.step+Number(delta)))}}))render();}
    if(action==='use-up'){if(commit({feedback:{...state.feedback,pantryUse:{...(state.feedback.pantryUse||{}),[button.dataset.key]:value}}}))refreshControl(button,value==='left'?`#left-${CSS.escape(button.dataset.key)}`:undefined);}
    if(action==='rate') {if(commit({feedback:{...state.feedback,rating:value}})){document.querySelectorAll('[data-action="rate"]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.value===value)));document.querySelector('#rating-error').textContent='';}}
    if(action==='taste') {let tags=state.feedback.tags||[];tags=tags.includes(value)?tags.filter(t=>t!==value):[...tags,value];if(value==='간이 딱 좋아요' && tags.includes(value))tags=tags.filter(t=>!['조금 달아요','조금 짜요','싱거워요'].includes(t));else if(['조금 달아요','조금 짜요','싱거워요'].includes(value) && tags.includes(value))tags=tags.filter(t=>t!=='간이 딱 좋아요' && !(value==='싱거워요'&&t==='조금 짜요') && !(value==='조금 짜요'&&t==='싱거워요'));if(commit({feedback:{...state.feedback,tags}}))document.querySelectorAll('[data-action="taste"]').forEach(el=>el.setAttribute('aria-pressed',String(tags.includes(el.dataset.value))));}
    if(action==='quick-note'){
      const input=button.form.elements.next;
      const parts=input.value.split('·').map(w=>w.trim()).filter(Boolean);
      const add=!parts.includes(value);
      const text=(add?[...parts,value]:parts.filter(w=>w!==value)).join(' · ');
      if(text.length>input.maxLength){toast('메모를 조금 줄여주세요.');return;}
      input.value=text;input.dispatchEvent(new Event('input',{bubbles:true}));return;
    }
    if(action==='record-month'){
      notesMonth=value;notesDay='';
      refreshControl(button,`[aria-label="${button.getAttribute('aria-label')}"]`);return;
    }
    if(action==='record-day'||action==='record-all'){
      notesDay=value&&notesDay!==value?value:'';
      refreshControl(button,value?null:'[data-action="record-day"][aria-pressed]');return;
    }
    if(action==='book-more'){bookLimit+=12;refreshControl(button,`.saved-item:nth-child(${bookLimit-11}) a`,true);return;}
    if(action==='shelf-tab') {shelfTab=value;bookLimit=12;history.replaceState(history.state,'','#shelf?tab='+value);render({focus:false,scroll:false});document.querySelector(`.book-tabs [data-value="${value}"]`)?.focus({preventScroll:true});}
    if(action==='remove-meal-photo'){setMealPhoto(button.form,'');return;}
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
    if(event.target.id==='family-form'){
      event.preventDefault();const draft=getFamilyDraft();
      const invalid=draft.members.findIndex(m=>!m.name.trim()||(m.age!=null&&!F.validAge(m.age))||(m.allergyStatus==='specified'&&!m.allergens.length&&!m.note.trim()));
      if(invalid>=0){
        familyOpen=draft.members[invalid].id;
        render({focus:false,scroll:false});
        const m=draft.members[invalid],key=!m?.name.trim()?'name':m.age!=null&&!F.validAge(m.age)?'age':'allergy';
        const error=document.querySelector('#family-error');error.textContent=key==='name'?'부르는 이름을 적어주세요.':key==='age'?'나이는 0–100 사이의 정수로 적어주세요.':'피할 재료를 고르거나 식사 메모에 적어주세요.';
        const input=document.querySelector(`#member-${key}-${invalid}`);if(input){input.setAttribute('aria-invalid','true');input.setAttribute('aria-describedby','family-error');if(key==='allergy')document.querySelector(`#member-fields-${invalid} .member-note`).open=true;input.focus();}else error.focus();return;
      }
      const f=F.normalize({...draft,example:false});
      if(commit({family:f})){
        resetFamilyDraft();
        eaters=[];
        render();
        const saved=document.querySelector('.family-title [role=status]');
        saved.textContent='저장됨';
        setTimeout(()=>{saved.textContent='';},2500);
      }
      return;
    }
    if(event.target.id==='search-form'){event.preventDefault();const q=new FormData(event.target).get('query').trim();if(q)go(`results?q=${encodeURIComponent(q)}`);}
    if(event.target.getAttribute('aria-busy')==='true'){event.preventDefault();return;}
    if(event.target.id==='record-form'){event.preventDefault();saveRecord(event.target);return;}
    if(event.target.id==='feedback-form') {
      event.preventDefault();if(!state.active)return;
      if(!state.feedback.rating){document.querySelector('#rating-error').textContent='전체적으로 어땠는지 하나 골라주세요.';document.querySelector('[data-action="rate"]').focus();return;}
      const form=new FormData(event.target),a=state.active,e={id:id(),recipeId:a.recipeId,title:a.title,recipeSnapshot:a.recipeSnapshot,servings:a.servings,date:new Date().toISOString(),homeCooked:true,
        photo:attachedPhoto(event.target),rating:state.feedback.rating,tags:state.feedback.tags||[],actual:String(form.get('actual')||''),note:String(form.get('note')||''),next:String(form.get('next')||''),familyNotes:state.family.members.filter(m=>!(a.eaters||[]).length||a.eaters.includes(m.id)).map(m=>({name:m.name,note:state.feedback.familyNotes?.[m.id]||''}))};
      const use=state.feedback.pantryUse||{},left=state.feedback.pantryLeft||{},usedKeys=new Set(usedItems().map(i=>P.key(i.name)));let removed=0;
      const ingredients=state.pantry.ingredients.flatMap(i=>{const k=P.key(i.name);if(!usedKeys.has(k)||!use[k])return [i];if(use[k]==='left')return [{...i,quantity:String(left[k]??i.quantity??'').trim().slice(0,60)}];removed++;return [];});
      const patch={entries:[e,...state.entries],active:null,feedback:{}};
      if(removed||ingredients.some((item,i)=>item.quantity!==state.pantry.ingredients[i]?.quantity)){
        patch.pantry=P.normalize({...state.pantry,ingredients,updatedAt:new Date().toISOString()});
      }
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
      if(commit({recipes:[r,...state.recipes.filter(item=>item.id!==r.id)],draft:{}})){shelfTab='mine';go('shelf');toast('레시피북에 저장했어요.');}
    }
  });
  document.addEventListener('toggle',event=>{
    if(event.target.isConnected&&event.target.matches?.('.step-history[open]')){
      // Keep the switch clear of the sticky action without pulling a long note past its heading.
      const box=event.target.getBoundingClientRect();
      const top=document.querySelector('.recipe-sheet .detail-title').getBoundingClientRect().bottom;
      const bottom=document.querySelector('.recipe-sheet .meal-actions').getBoundingClientRect().top;
      const offset=Math.min(box.bottom-bottom+8,box.top-top-8);
      if(box.top<bottom&&offset>0)window.scrollBy({top:offset,behavior:'instant'});
    }
    if(event.target.id==='recipe-options'&&event.target.isConnected&&state.draft.extrasOpen!==event.target.open)commit({draft:{...state.draft,extrasOpen:event.target.open}});
  },true);
  document.addEventListener('error',event=>{
    const img=event.target;
    if(img.matches?.('.family-thumb,.logged-photo'))img.remove();
  },true);
  document.addEventListener('change',async event=>{
    if(event.target.closest('#family-form')){updateFamilyField(event.target);if(['kind','allergyStatus'].includes(event.target.dataset.memberKey)||event.target.dataset.familyKey)refreshControl(event.target);}
    if(event.target.dataset.scanKey==='name'){
      const row=event.target.closest('.scan-product');
      row.querySelector('[data-food-photo]').outerHTML=ingredientImage(event.target.value,row.querySelector('[type=checkbox]').checked);
      window.FoodPhotos.observe(document.querySelector('#main'));
    }
    if(event.target.dataset.scanKey==='checked'){const found=scan.items[Number(event.target.dataset.scanIndex)];if(found){found.checked=event.target.checked;const apply=document.querySelector('#scan-apply');if(apply){apply.textContent=`${scanCount()}개 냉장고에 넣기`;apply.disabled=!scanCount();}}}
    if(event.target.id==='meal-photo'){await attachMealPhoto(event.target);return;}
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
      const reading=()=>route().page==='pantry'||(route().page==='cabinet'&&route().params.get('tab')!=='spices');
      const repaint=()=>{if(reading())render({focus:false,scroll:false});};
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
      if(reading()){repaint();document.querySelector(items.length?'#scan-check-0':'#pantry-photo')?.focus();}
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
  // Refresh the clock without replacing the form or resetting keyboard focus.
  let shelfTimer;
  function refreshShelfDate(){
    clearTimeout(shelfTimer);
    if(document.visibilityState!=='visible')return;
    const now=new Date(),next=new Date(now);
    next.setHours(now.getHours()<21?21:24,0,0,0);
    const finish=document.querySelector('.finish-time');
    if(finish)finish.textContent=Meals.dinnerTime(now,Number(finish.dataset.minutes));
    shelfTimer=setTimeout(refreshShelfDate,Math.min(next-now,60000-(+now%60000)));
    const shelf=document.querySelector('.fridge-unit[data-day], .cabinet[data-day], #TD-01[data-day], .meal-log[data-day]');
    if(shelf && shelf.dataset.day!==P.today(now))return showShared();
    if(shelf?.dataset.meal&&shelf.dataset.meal!==nextMeal(now).meal)showShared();
  }
  document.addEventListener('visibilitychange',refreshShelfDate);
  window.addEventListener('pageshow',refreshShelfDate);
  // A reload, restored tab or history entry must start at a closed door.
  function closeRestoredDoors(){
    const {page,params}=route();
    if(page!=='pantry'||!params.has('door'))return false;
    history.replaceState(history.state,'',params.get('door')==='spices'?'#cabinet?tab=spices':'#cabinet');
    return true;
  }
  closeRestoredDoors();
  window.addEventListener('pageshow',event=>{
    if(event.persisted&&closeRestoredDoors())render({focus:false});
  });
  function initialServings(params){
    const r=recipe(params.get('id'));
    return params.get('from')==='home'?homeServings(r):r?.servings||2;
  }
  window.addEventListener('hashchange',()=>{
    scrollIntent=0;
    closeRestoredDoors();
    const {page,params}=route();
    if(page==='shelf'&&['all','mine','saved','sources'].includes(params.get('tab')))shelfTab=params.get('tab');
    if(page==='cabinet'){
      pantryLimit=0;foldedShelves.clear();pantryOpen=null;pantryEdit=null;pantryAdding=false;
    }
    if(page!=='record'||!params.has('recipe'))chosenTip='';
    if(page==='recipe')servings=initialServings(params);else{shoppingNotice='';shoppingNoticeRecipe='';}
    render();
  });
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;if(route().page==='about')render({focus:false,scroll:false});});
  window.addEventListener('storage',event=>{if(event.key===KEY&&event.newValue){try{const data=JSON.parse(event.newValue);if(validState(data)){state={...blank(),...data,family:F.normalize(data.family),pantry:P.normalize(data.pantry),shopping:S.normalize(data.shopping),selections:selectionHistory(data.selections)};if(!['create','feedback','record','cook','family','pantry'].includes(route().page))render({focus:false,scroll:false});}}catch{/* Leave current data intact. */}}});

  if('serviceWorker' in navigator && ['https:','http:'].includes(location.protocol))navigator.serviceWorker.register('./sw.js').catch(()=>{/* Core app still works; installation help remains available. */});
  if(route().page==='shelf'&&['all','mine','saved','sources'].includes(route().params.get('tab')))shelfTab=route().params.get('tab');
  if(route().page==='recipe')servings=initialServings(route().params);
  render({focus:false});
  refreshShelfDate();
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
    if(route().page!=='family')resetFamilyDraft();
    showShared();
    return true;
  }
  // Redraw now when nobody is mid-word; otherwise wait until they leave the field.
  let sharedPending=false;
  function showShared(){
    if(['create','feedback','record','cook','family'].includes(route().page))return;
    const field=document.activeElement,typing=/^(INPUT|TEXTAREA|SELECT)$/.test(field?.tagName||'');
    if(typing&&(field.value||!field.id)){
      // Even at midnight the search field can keep focus while the summary updates.
      const line=document.querySelector('.today-line');
      if(line)line.textContent=nextMeal(new Date()).meal;
      sharedPending=true;
      return;
    }
    sharedPending=false;render({focus:false,scroll:false});
    if(typing)document.querySelector(`#${CSS.escape(field.id)}`)?.focus({preventScroll:true});
  }
  document.addEventListener('focusout',()=>{if(sharedPending)setTimeout(()=>{if(sharedPending)showShared();},0);});
  window.TableSync?.start({get:()=>state,apply:applyShared,
    photos:list=>{if(window.FoodPhotos.setExcluded(list))showShared();},
    ready:()=>{if(route().page==='pantry'&&!/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName||''))render({focus:false,scroll:false});}});
})();
