/* The browser and server consult the same photo shelf before requesting any artwork. */
(function (root) {
  const market = 'assets/market/';
  const policyKey = 'hankki-photo-exclusions-v1';
  let excluded = new Set();
  let replacements = new Map();
  if (typeof window !== 'undefined') {
    try { setExcluded(JSON.parse(window.localStorage.getItem(policyKey) || '[]')); } catch {}
  }
  const allowed = src => excluded.has(src) ? '' : replacements.get(src) || src;
  function setExcluded(policy) {
    const list=Array.isArray(policy)?policy:policy?.excluded;
    if (!Array.isArray(list) || list.some(src=>typeof src!=='string')) return false;
    const pairs=Object.entries(policy.replacements||{}).filter(([src,url])=>
      /^(assets\/|api\/thumbnails\/|https:\/\/www\.foodsafetykorea\.go\.kr\/)/.test(src)&&
      typeof url==='string'&&/^api\/photo-published\/[a-f0-9]{32}\.webp$/.test(url));
    if (excluded.size===list.length && list.every(src=>excluded.has(src)) &&
      replacements.size===pairs.length && pairs.every(([src,url])=>replacements.get(src)===url)) return false;
    excluded=new Set(list);
    replacements=new Map(pairs);
    try { window.localStorage.setItem(policyKey,JSON.stringify({excluded:list,replacements:Object.fromEntries(pairs)})); } catch {}
    return true;
  }
  // Resolve after allowed(): an excluded or replaced small photo must never reappear.
  let sizes;
  function largeSource(src) {
    if (!src?.startsWith('https://www.foodsafetykorea.go.kr/')) return '';
    sizes ??= new Map((root?.TABLE_PUBLIC_RECIPES || []).filter(r=>r.photoLarge).map(r=>[r.photo,r.photoLarge]));
    return sizes.get(src) || '';
  }
  const ingredients = new Map();
  const groups = {
    rice: ['쌀', '백미'], beef: ['소고기', '쇠고기'], chicken: ['닭다리살'], radish: ['무'],
    tofu: ['두부', '부침두부', '찌개두부'], eggs: ['달걀', '계란', '유정란'],
    scallions: ['대파'], onion: ['양파'], potato: ['감자'], carrot: ['당근'],
    garlic: ['마늘', '통마늘'], cucumber: ['오이', '백오이', '다다기오이'],
    mushroom: ['버섯', '표고', '표고버섯'], sprouts: ['콩나물'], cabbage: ['배추', '알배추'],
    tomato: ['토마토', '방울토마토', '대추방울토마토'], 'soy-sauce': ['간장', '진간장', '국간장'],
    milk: ['우유', '흰우유'], apple: ['사과']
  };
  for (const [file, names] of Object.entries(groups)) {
    for (const name of names) ingredients.set(name, market + file + '.jpg');
  }
  const key = name => String(name || '').normalize('NFKC').replace(/\s+/g, '').toLowerCase();
  const surfaceNames=['apricot','sage','sky'];
  const tableDishes=new Map(Object.entries({
    간장두부조림:['soy-tofu','apricot'], 고등어구이:['grilled-mackerel','sage'], 김치양배추볶음:['kimchi-cabbage','sky'],
    표고버섯쇠고기찜:['shiitake-beef','apricot'], 콩나물부추볶음:['sprout-chives','sage'],
    된장국:['doenjang-soup','sage'], 소고기미역국:['seaweed-soup','apricot'],
    달걀볶음밥:['egg-rice','sky'], 닭고기볶음밥:['chicken-rice','apricot'], 콩나물밥:['sprout-rice','sage']
  }));
  const tableKey=name=>key(name).replace(/^계란볶음밥$/,'달걀볶음밥').replace(/^배추된장국$/,'된장국');
  function tableSample(name) {
    const sample=tableDishes.get(tableKey(name));
    return sample?'assets/tableware/'+sample[0]+'.jpg':'';
  }
  function tableSurface(name) {
    const dish=tableKey(name), sample=tableDishes.get(dish);
    if (sample) return sample[1];
    // Keep a dish on the same surface when the recommendation order changes.
    let hash=0;
    for (const character of dish) hash=(Math.imul(hash,31)+character.codePointAt(0))>>>0;
    return surfaceNames[hash%surfaceNames.length];
  }
  function preset(kind, name) {
    const k = key(name);
    if (kind === 'ingredient') return ingredients.get(k) || '';
    return tableSample(name) || (k === '간장닭조림' ? 'assets/soy-chicken-thumb.jpg' : '');
  }
  const localPublicPhotos = new Set(['fsk-37','fsk-137','fsk-873','fsk-216','fsk-329']);
  const hasLocalPhoto = id => localPublicPhotos.has(id);
  function thumbnail(r, photo) {
    if (r.public && hasLocalPhoto(r.id)) return 'assets/market/'+r.id+'.jpg';
    return r.sample || r.photo==='assets/soy-chicken.png' ? 'assets/soy-chicken-thumb.jpg' : photo;
  }
  // TD-01 uses only curated originals or an explicitly published replacement.
  // Listing photos are source IDs for review, never automatic covers.
  const homeRecipes = new Map([['house-grilled-chicken','assets/home/chicken.jpg']]);
  const homeFiles = Array.from(homeRecipes.values());
  function homeCandidate(dish, thumbnail) {
    return tableSample(dish) || thumbnail || '';
  }
  function homeSource(dishKey, dish, thumbnail, recipeId) {
    if (homeRecipes.has(recipeId)) return homeRecipes.get(recipeId);
    const source = homeCandidate(dish,thumbnail);
    return replacements.has(source) ? source : '';
  }
  function framePhoto(img, source) {
    const frame = img.parentElement;
    if (!frame || !img.naturalWidth) return;
    const src = source || img.getAttribute('src');
    if (src === 'assets/home/chicken.jpg' || src === root?.TABLE_SAMPLE_COVER) {
      frame.classList.add('original-portrait');
      return;
    }
    const portrait=src.startsWith('api/photo-published/')&&img.naturalHeight>img.naturalWidth;
    const [left,top,right,bottom] = portrait?[0,10,100,82]:[0,0,100,100];
    const style = frame.style;
    style.setProperty('--subject-x', (left + right) / 2 + '%');
    style.setProperty('--subject-y', (top + bottom) / 2 + '%');
    // The serving must fit both the available width and the space above the caption.
    style.setProperty('--fit-width', 96 / ((right - left) / 100) + 'cqw');
    style.setProperty('--fit-height', 68 / ((bottom - top) / 100) * img.naturalWidth / img.naturalHeight + 'cqh');
    style.setProperty('--scene', 'url(' + JSON.stringify(img.getAttribute('src')) + ')');
  }
  const api = { key, preset, tableSample, tableSurface, hasLocalPhoto, thumbnail, homeCandidate, homeSource, homeFiles, largeSource, framePhoto, allowed, setExcluded, basket: market + 'basket.jpg' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FoodPhotos = api;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : null);
