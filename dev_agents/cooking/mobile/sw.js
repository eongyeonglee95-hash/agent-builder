const CACHE = 'table-preview-v22';
const FILES = ['./', './index.html', './styles.css', './data.js', './catalogue.js', './weekend-recipes.js', './public-recipes.js', './family.js', './pantry.js', './app.js', './sync.js', './recommendations.js', './manifest.webmanifest', './assets/icon.svg', './assets/icon-192.png', './assets/icon-512.png', './assets/soy-chicken.png', './assets/sprout-rice.png', './assets/sprout-rice-thumb.jpg', './assets/soy-chicken-thumb.jpg', './assets/sprout-beef.jpg', './assets/sprout-radish.jpg', './assets/sprout-dallae.jpg', './assets/egg-rice.jpg', './assets/soy-tofu.jpg', './assets/seaweed-soup.jpg'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('table-preview-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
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
