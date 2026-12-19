// Only visible, confirmed items may start generation. The server owns the durable cache.
(() => {
  const photos = window.FoodPhotos;
  const courses = {sidePlate:'반찬',soupPot:'국',riceBowl:'한끼'};
  const results = new Map();
  const pending = new Map();
  const retryAfter = new Map();
  const waiting = new Set();
  let active = 0;
  function load(box) {
    const {kind, name} = box.dataset;
    const key = kind + '/' + photos.key(name);
    const lookupOnly = box.hasAttribute('data-lookup-photo');
    const jobKey = (lookupOnly ? 'lookup/' : 'create/') + key;
    const existing = results.get(key);
    if (existing) { show(box, existing); return; }
    if (retryAfter.get(jobKey) > Date.now()) return;
    let job = pending.get(jobKey);
    if (!job) {
      const course = kind === 'dish' ? courses[box.closest('[data-vessel]')?.dataset.vessel] : undefined;
      job = fetch('api/thumbnails', {
        method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({kind, name, lookupOnly, course})
      }).then(async response => {
        if (!response.ok) throw Error(String(response.status));
        const {url} = await response.json();
        if (!url && lookupOnly) return '';
        if (!/^api\/thumbnails\/[0-9a-f]{64}\.webp$/.test(url) && url !== photos.preset(kind,name)) throw Error('invalid');
        results.set(key, url);
        return url;
      }).catch(error => {
        if (error.message !== '401') retryAfter.set(jobKey, Date.now() + 60000);
        return '';
      }).finally(() => pending.delete(jobKey));
      pending.set(jobKey, job);
    }
    return job.then(url => { if (url && box.isConnected) show(box, url); });
  }
  function show(box, url) {
    url=photos.allowed(url);
    if (!url) return;
    const img = box.querySelector('img');
    if (!img || img.getAttribute('src') === url) return;
    img.src = url;
    img.alt = box.dataset.name + ' AI 예시 사진';
    box.classList.remove('image-failed');
    const label = box.querySelector('.thumb-credit');
    if (label) label.textContent = 'AI 예시';
  }
  function drain() {
    while (active < 2 && waiting.size) {
      const box = waiting.values().next().value;
      waiting.delete(box);
      if (!box.isConnected || document.querySelector('#gate')) continue;
      active++;
      Promise.resolve(load(box)).finally(() => { active--; drain(); });
    }
  }
  const observer = typeof IntersectionObserver !== 'undefined' && new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) { waiting.delete(entry.target); continue; }
      observer.unobserve(entry.target);
      waiting.add(entry.target);
    }
    drain();
  });
  photos.observe = main => {
    if (observer) observer.disconnect();
    waiting.clear();
    for (const box of main.querySelectorAll('[data-generate-photo], [data-lookup-photo]')) {
      if (observer) observer.observe(box);
      else waiting.add(box);
    }
    if (!observer) drain();
  };
  document.addEventListener('load', event => {
    const img = event.target;
    if (img.tagName === 'IMG' && img.getAttribute('src') !== photos.basket) {
      img.closest('.menu-visual .recipe-thumb')?.classList.add('photo-ready');
    }
  },true);
  document.addEventListener('error', event => {
    const img = event.target;
    if (img.tagName !== 'IMG') return;
    // Intercept before the home or recipe error handler. Retry the approved thumbnail once.
    if (img.dataset.photoFallback) {
      const small = img.dataset.photoFallback;
      delete img.dataset.photoFallback;
      if (photos.allowed(small) === small) {
        event.stopPropagation();
        img.src = small;
        return;
      }
    }
    const box = img.closest('[data-food-photo]');
    if (!box || img.getAttribute('src') === photos.basket) return;
    const preset = photos.allowed(photos.preset(box.dataset.kind, box.dataset.name));
    const replacement = preset && img.getAttribute('src') !== preset ? preset : photos.basket;
    box.classList.remove('photo-ready');
    box.classList.add('image-failed');
    img.src = replacement;
    img.alt = replacement === photos.basket ? '기본 장바구니 사진' : box.dataset.name + ' 예시 사진';
    const label = box.querySelector('.thumb-credit');
    if (label) label.textContent = replacement === photos.basket ? '기본 이미지' : 'AI 예시';
  },true);
})();
