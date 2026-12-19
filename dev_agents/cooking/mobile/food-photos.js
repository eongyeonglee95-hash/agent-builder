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
    된장국:['doenjang-soup','sage'], 된장두부찌개:['tofu-stew','sky'], 소고기미역국:['seaweed-soup','apricot'],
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
  const examples = new Map([
    ['간장닭다리구이','assets/home/chicken.jpg'], ['소고기버섯솥밥','assets/beef-pot-rice.webp'],
    ['배추된장국','assets/home/cabbage-soup.jpg'], ['달걀볶음밥','assets/home/egg-rice.jpg']
  ]);
  const localPublicPhotos = new Set(['fsk-37','fsk-137','fsk-873','fsk-216','fsk-329']);
  const hasLocalPhoto = id => localPublicPhotos.has(id);
  function thumbnail(r, photo) {
    if (r.public && hasLocalPhoto(r.id)) return 'assets/market/'+r.id+'.jpg';
    return r.sample || r.photo==='assets/soy-chicken.png' ? 'assets/soy-chicken-thumb.jpg' : photo;
  }
  // Bounds of the main serving in the original photograph, as percentages.
  // Key by file, not dish name. A new family photo must not inherit someone else's crop.
  const bounds = new Map([
    ['assets/beef-pot-rice.webp', [45,6,90,96]],
    ['assets/home/cabbage-soup.jpg', [12,7,89,96]],
    ['assets/home/egg-rice.jpg', [14,9,87,96]],
    ['https://www.foodsafetykorea.go.kr/uploadimg/20230309/20230309031030_1678342230794.jpg', [15,45,75,86]]
  ]);
  // TD-01: different recipes with the same title can have different toppings.
  // All these full-frame portraits were reviewed together. Keep framing keyed by file.
  const homeRecipes = new Map([
    'house-beef-galbijjim', 'house-yukgaejang', 'fsk-651', 'house-suyuk', 'house-kimchijjim',
    'house-dakbokkeumtang', 'house-jjimdak', 'house-gamjatang', 'house-galbitang', 'house-jangjorim',
    'house-pork-galbijjim', 'house-baeksuk', 'house-dakhanmari', 'house-bossam', 'soy-tofu-10000',
    'seaweed-wtable', 'sprout-cooker', 'fsk-37', 'fsk-137', 'fsk-28',
    'fsk-38', 'fsk-181', 'fsk-271', 'fsk-274', 'fsk-275',
    'fsk-276', 'fsk-278', 'fsk-280', 'fsk-282', 'fsk-387',
  ].map(id => [id, 'assets/home/recipes/' + id + '.webp']));
  const homeFiles = Array.from(homeRecipes.values());
  for (const file of homeFiles) bounds.set(file, [1,12,98,80]);
  // The cabbage leaves rise higher than the rim.
  bounds.set(homeRecipes.get('house-bossam'), [1,10,98,80]);

  function homeSource(dishKey, dish, thumbnail, recipeId) {
    return homeRecipes.get(recipeId) || examples.get(dishKey) || tableSample(dish) || thumbnail;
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
    const [left,top,right,bottom] = bounds.get(src) || (portrait?[0,10,100,82]:[0,0,100,100]);
    const style = frame.style;
    style.setProperty('--subject-x', (left + right) / 2 + '%');
    style.setProperty('--subject-y', (top + bottom) / 2 + '%');
    // The serving must fit both the available width and the space above the caption.
    style.setProperty('--fit-width', 96 / ((right - left) / 100) + 'cqw');
    style.setProperty('--fit-height', 68 / ((bottom - top) / 100) * img.naturalWidth / img.naturalHeight + 'cqh');
    style.setProperty('--scene', 'url(' + JSON.stringify(img.getAttribute('src')) + ')');
  }
  const api = { key, preset, tableSample, tableSurface, hasLocalPhoto, thumbnail, homeSource, homeFiles, largeSource, framePhoto, allowed, setExcluded, basket: market + 'basket.jpg' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FoodPhotos = api;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : null);
