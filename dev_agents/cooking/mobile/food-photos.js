/* The browser and server consult the same photo shelf before requesting any artwork. */
(function (root) {
  const market = 'assets/market/';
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
  // TD-01 · PHOTO_GUIDE.md. Match the recipe, even when another dish takes its place.
  const homePhotos = new Map([
    ['preview-chicken', 'assets/home/soy-chicken.jpg'],
    ['house-beef-pot-rice', 'assets/beef-pot-rice.webp'],
    ['preview-cabbage', 'assets/home/cabbage-soup.jpg'],
    ['egg-rice-wtable', 'assets/home/egg-rice.jpg']
  ]);
  const homePhoto = recipeId => homePhotos.get(recipeId) || '';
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
  const api = { key, preset, homePhoto, tableSample, tableSurface, basket: market + 'basket.jpg' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FoodPhotos = api;
})(typeof window !== 'undefined' ? window : null);
