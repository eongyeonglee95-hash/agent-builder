importScripts('./food-photos.js');
const CACHE = 'table-black-jar-v1';
const FILES = ['./', './index.html', './styles.css', './market.css', './identity.css', './food-photos.js', './thumbnail-view.js', './data.js', './catalogue.js', './weekend-recipes.js', './public-recipes.js', './family.js', './pantry.js', './seasoning.js', './shopping.js', './app.js', './sync.js', './recommendations.js', './manifest.webmanifest', './assets/icon.svg', './assets/icon-192.png', './assets/icon-512.png', './assets/soy-chicken.png', './assets/sprout-rice.png', './assets/sprout-rice-thumb.jpg', './assets/soy-chicken-thumb.jpg', './assets/sprout-beef.jpg', './assets/sprout-radish.jpg', './assets/sprout-dallae.jpg', './assets/egg-rice.jpg', './assets/soy-tofu.jpg', './assets/seaweed-soup.jpg', './assets/market/apple.jpg', './assets/market/basket.jpg', './assets/market/cabbage.jpg', './assets/market/carrot.jpg', './assets/market/cucumber.jpg', './assets/market/eggs.jpg', './assets/market/garlic.jpg', './assets/market/milk.jpg', './assets/market/mushroom.jpg', './assets/market/onion.jpg', './assets/market/potato.jpg', './assets/market/scallions.jpg', './assets/market/soy-sauce.jpg', './assets/market/sprouts.jpg', './assets/market/table.jpg', './assets/market/tofu.jpg', './assets/market/tomato.jpg', './assets/market/beef.jpg', './assets/market/chicken.jpg', './assets/market/fsk-137.jpg', './assets/market/fsk-216.jpg', './assets/market/fsk-329.jpg', './assets/market/fsk-37.jpg', './assets/market/fsk-873.jpg', './assets/market/radish.jpg', './assets/market/rice.jpg'];

FILES.push('./assets/icon-black-180.png');
FILES.push('./assets/moon.svg', './assets/webfonts/BlackHanSans-logo.woff2', './assets/peony.png', './assets/moon-tide.png', './assets/cabinet-inlay.svg', './assets/webfonts/EastSeaDokdo.woff2', './assets/webfonts/Jua.woff2', './assets/webfonts/WantedSansVariable.woff2');
FILES.push('./assets/spices-a.webp','./assets/spices-b.webp','./assets/spices-c.webp','./assets/family.webp');
FILES.push('./assets/family/setting.svg',...['clean','youth','later','more'].map(name=>'./assets/family/'+name+'.webp'));
FILES.push('./porcelain.css','./assets/webfonts/PretendardVariable.woff2','./meal-book.js');
const DISH_PHOTOS = ['soy-tofu', 'grilled-mackerel', 'kimchi-cabbage', 'doenjang-soup', 'seaweed-soup', 'egg-rice', 'chicken-rice', 'sprout-rice', 'shiitake-beef', 'sprout-chives', 'surfaces'];
FILES.push(...self.FoodPhotos.homeFiles.map(file => './' + file));
FILES.push(...DISH_PHOTOS.map(name => './assets/tableware/' + name + '.jpg'));
FILES.push('./moon-spice.js','./moon-spice.css','./assets/moon-jar.png','./assets/webfonts/Paperlogy-7Bold.woff2');
FILES.push('./fridge.js','./fridge.css','./assets/fridge/bowl.svg','./assets/fridge/fresh.webp');
FILES.push(...[1,2,3,4,5].map(n=>'./assets/fridge/market-'+n+'.webp'));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('table-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const base = new URL('./', self.location.href);
  const allowed = FILES.map(path => new URL(path, base).pathname);
  if (!allowed.includes(url.pathname)) return;
  event.respondWith(fetch(event.request).then(response => {
    // Do not cache hosted authentication redirects or failures.
    if (response.ok && !response.redirected && response.type === 'basic') {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then(cache => cache.put(event.request, copy)));
    }
    return response;
  }).catch(async () => (await caches.match(event.request)) || (event.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
});
