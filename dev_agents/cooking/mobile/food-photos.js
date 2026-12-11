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
    tomato: ['방울토마토', '대추방울토마토'], 'soy-sauce': ['간장', '진간장', '국간장'],
    milk: ['우유', '흰우유'], apple: ['사과']
  };
  for (const [file, names] of Object.entries(groups)) {
    for (const name of names) ingredients.set(name, market + file + '.jpg');
  }
  const key = name => String(name || '').normalize('NFKC').replace(/\s+/g, '').toLowerCase();
  const tableDishes=new Map(Object.entries({
    간장두부조림:'soy-tofu', 고등어구이:'grilled-mackerel', 김치양배추볶음:'kimchi-cabbage',
    된장국:'doenjang-soup', 된장두부찌개:'tofu-stew', 소고기미역국:'seaweed-soup',
    달걀볶음밥:'egg-rice', 계란볶음밥:'egg-rice', 닭고기볶음밥:'chicken-rice', 콩나물밥:'sprout-rice'
  }));
  function tableSample(name) {
    const file=tableDishes.get(key(name));
    return file?'assets/tableware/'+file+'.jpg':'';
  }
  function preset(kind, name) {
    const k = key(name);
    if (kind === 'ingredient') return ingredients.get(k) || '';
    return tableSample(name) || (k === '간장닭조림' ? 'assets/soy-chicken-thumb.jpg' : '');
  }
  const api = { key, preset, tableSample, basket: market + 'basket.jpg' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FoodPhotos = api;
})(typeof window !== 'undefined' ? window : null);
