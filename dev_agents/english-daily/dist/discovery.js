import { apiFetch as fetch } from './session.js';
import { EDITORIAL_COVERS } from './editorial-covers.mjs';
const $ = id => document.getElementById(id);
const node = (parent, tag, text, className) => { const el = document.createElement(tag); el.textContent = text; if (className) el.className = className; parent.append(el); return el; };
const shortTitle = value => {
  const title = String(value || '').replace(/\s+/g, ' ').trim();
  const lead = title.split(/\s(?:—|–|\|)\s|:\s/)[0].replace(/[.,;!?]+$/, '').trim();
  if (lead.length <= 68) return lead;
  const words = lead.split(' ');
  if (words.length <= 10) return lead;
  return `${words.slice(0, 9).join(' ')}…`;
};
const categoryLabels = { psychology:'Mind & life', science:'Science', technology:'Tech', culture:'Culture', entertainment:'Pop culture', travel:'Travel', food:'Food', life:'Living' };
const categoryName = id => categoryLabels[id] || id;
const icon = (parent, path) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
  const shape = document.createElementNS(svg.namespaceURI, 'path'); shape.setAttribute('d', path); svg.append(shape); parent.append(svg);
};
async function request(path, body) {
  const response = await fetch(path, { ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(path.includes('/prepare') ? 150000 : 65000) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || '요청을 완료하지 못했어요. 다시 시도해 주세요.');
  return result;
}
// Article images: fetched once per session, created on demand a few at a time, and never required.
const thumbnails = new Map();
const lanes = [Promise.resolve(), Promise.resolve()];
let lane = 0, creating = true, failures = 0;
export const thumbnailShape = id => EDITORIAL_COVERS[id]?.shape ?? [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 3;
async function storedThumbnail(id) {
  const response = await fetch(`/api/thumbnail?id=${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(20000) });
  return response.ok ? URL.createObjectURL(await response.blob()) : null;
}
export function thumbnail(id, { create = true } = {}) {
  if (EDITORIAL_COVERS[id]) return Promise.resolve(EDITORIAL_COVERS[id].file);
  const known = thumbnails.get(id);
  if (known && (known.create || !create)) return known.url;
  const url = (async () => {
    const stored = await storedThumbnail(id);
    if (stored || !create || !creating) return stored;
    const turn = lane++ % lanes.length;
    return lanes[turn] = lanes[turn].then(async () => {
      if (!creating) return null;
      const response = await fetch('/api/thumbnails/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }), signal: AbortSignal.timeout(90000) });
      // Daily limit, missing key or an unsupported environment: stop asking for this visit.
      if (!response.ok) { if (response.status !== 400 || ++failures >= 3) creating = false; return null; }
      failures = 0;
      return storedThumbnail(id);
    }).catch(() => null);
  })().catch(() => null);
  thumbnails.set(id, { url, create });
  return url;
}
const thumbnailWatcher = 'IntersectionObserver' in window ? new IntersectionObserver(entries => entries.forEach(entry => {
  if (!entry.isIntersecting) return;
  thumbnailWatcher.unobserve(entry.target);
  showThumbnail(entry.target);
}), { rootMargin: '200px' }) : null;
function showThumbnail(frame) {
  thumbnail(frame.dataset.thumbnailId).then(url => {
    if (!frame.isConnected) return;
    const image = frame.querySelector('img');
    image.style.objectPosition = EDITORIAL_COVERS[frame.dataset.thumbnailId]?.position || '50% 50%';
    const missing = () => { frame.classList.add('no-image'); frame.closest('.article-row')?.classList.add('without-image'); };
    if (!url) { missing(); return; }
    image.addEventListener('error', missing, { once: true });
    image.addEventListener('load', () => frame.classList.add('has-image'), { once: true });
    image.src = url;
  });
}
// Row-first masonry keeps recommendation and keyboard order intact. Observe
// content height so fonts, Korean hooks and a resized viewport cannot overlap.
const masonry = 'ResizeObserver' in window ? new ResizeObserver(entries => {
  for (const { target } of entries) {
    target.style.gridRowEnd = `span ${Math.ceil(target.getBoundingClientRect().height) + 28}`;
  }
}) : null;
// Korean one-liners for cards: shown when stored, otherwise asked for a dozen at a time and never required.
const hookWaiting = new Map();
let hookTimer, hooksOff = false;
async function flushHooks() {
  while (hookWaiting.size && !hooksOff) {
    const ids = [...hookWaiting.keys()].slice(0, 12);
    const targets = ids.map(id => [id, hookWaiting.get(id)]);
    ids.forEach(id => hookWaiting.delete(id));
    try {
      const { hooks } = await request('/api/hooks', { ids });
      for (const [id, elements] of targets) if (hooks[id]) elements.forEach(element => showHook(element, hooks[id]));
    } catch { hooksOff = true; hookWaiting.clear(); }
  }
}
function showHook(element, text) {
  if (!element.isConnected) return;
  element.textContent = text;
  element.parentElement.classList.add('has-hook');
}
function hook(parent, article) {
  const element = node(parent, 'p', '', 'article-hook');
  if (article.hookKo) showHook(element, article.hookKo);
  else if (!hooksOff) {
    hookWaiting.set(article.id, [...(hookWaiting.get(article.id) || []), element]);
    clearTimeout(hookTimer); hookTimer = setTimeout(flushHooks, 80);
  }
  return element;
}
export function connectDiscovery({ installArticles, currentTopic, openArticle }) {
  let state, view = 'recommended', page = 0, generating = null, listingVersion = 0, searchTimer;
  let readingTopic = '';
  let formInitialized = false, preferencesSaving = false;
  let shown = [];
  const names = (list, id) => list?.find(item => item.id === id)?.name || id;
  function error(message) { $('discovery-error').textContent = message; $('discovery-error').hidden = !message; }
  function listStatus() {
    if (generating) return;
    $('discovery-status').textContent = '';
  }
  function preferenceSummary() {
    const selected = state.preferences.categories.map(id => names(state.categories, id));
    const categories = selected.length ? `${selected.slice(0, 2).join(' · ')}${selected.length > 2 ? ` 외 ${selected.length - 2}` : ''}` : '모든 분야';
    $('preferences-summary').textContent = `${categories} · ${state.preferences.difficulty === 'standard' ? '조금 더 길게' : '쉽게 읽기'}`;
  }
  async function keepFeedbackFocus(button, selector, task) {
    const focused = document.activeElement === button;
    const group = button.closest('.article-row') ? '.article-row' : '.calibration-choice';
    const index = [...document.querySelectorAll(group)].indexOf(button.closest(group));
    const action = button.dataset.feedbackAction;
    let moved = false;
    const focusMoved = event => { if (event.target !== button) moved = true; };
    const pointerMoved = event => { if (!button.contains(event.target)) moved = true; };
    const windowBlurred = () => { moved = true; };
    document.addEventListener('focusin', focusMoved, true);
    document.addEventListener('pointerdown', pointerMoved, true);
    window.addEventListener('blur', windowBlurred);
    try { await task(); }
    finally {
      document.removeEventListener('focusin', focusMoved, true);
      document.removeEventListener('pointerdown', pointerMoved, true);
      window.removeEventListener('blur', windowBlurred);
      if (focused && !moved && [button, document.body].includes(document.activeElement)) {
        const neighbors = [...document.querySelectorAll(group)];
        const neighbor = neighbors[Math.min(Math.max(index, 0), neighbors.length - 1)];
        const fallback = group === '.article-row' ? neighbor?.querySelector(`[data-feedback-action="${action}"]`) : neighbor;
        (document.querySelector(selector) || fallback || document.querySelector('[data-discovery-view][aria-pressed=true]'))?.focus({ preventScroll: true });
      }
    }
  }
  function renderPreferences() {
    preferenceSummary();
    $('open-preferences').disabled = preferencesSaving;
    if (formInitialized) return;
    for (const [key, container, options] of [['categories', 'preference-categories', state.categories], ['publishers', 'preference-publishers', state.publishers]]) {
      $(container).replaceChildren();
      options.forEach(option => {
        const label = node($(container), 'label', '');
        const input = document.createElement('input'); input.type = 'checkbox'; input.name = key; input.value = option.id; input.checked = state.preferences[key].includes(option.id); label.append(input, document.createTextNode(option.name));
      });
    }
    $('preference-keywords').value = state.preferences.keywords.join(', ');
    $('preference-excluded').value = state.preferences.excluded.join(', ');
    $('preference-difficulty').value = state.preferences.difficulty;
    formInitialized = true;
  }
  function renderCalibration() {
    $('calibration-list').replaceChildren();
    state.calibration.forEach(article => {
      const button = node($('calibration-list'), 'button', article.title, 'calibration-choice');
      button.dataset.candidateId = article.id;
      button.type = 'button'; button.lang = 'en'; button.setAttribute('aria-pressed', String(article.interest === 1));
      button.disabled = preferencesSaving;
      let busy = false;
      button.addEventListener('click', async () => {
        if (busy) return;
        busy = true; button.setAttribute('aria-busy', 'true');
        await keepFeedbackFocus(button, `.calibration-choice[data-candidate-id="${article.id}"]`, async () => {
          try { $('calibration-status').textContent = ''; await request('/api/feedback', { id: article.id, interest: article.interest === 1 ? 0 : 1 }); await load(); $('calibration-status').textContent = '취향 반영됨'; }
          catch (e) { $('calibration-status').textContent = e.message; }
          finally { busy = false; button.removeAttribute('aria-busy'); }
        });
      });
    });
  }
  async function feedback(article, patch) {
    try { error(''); await request('/api/feedback', { id: article.id, ...patch }); page = 0; await load(); }
    catch (e) { error(e.message); }
  }
  function renderArticles(articles, append = false) {
    if (!append) {
      $('article-list').querySelectorAll('.article-row').forEach(row => {
        masonry?.unobserve(row);
        thumbnailWatcher?.unobserve(row.querySelector('.article-thumb'));
      });
      $('article-list').replaceChildren(); shown = [];
    }
    $('article-list').classList.toggle('masonry-ready', Boolean(masonry));
    shown.push(...articles);
    if (!shown.length) {
      let message = '조건에 맞는 글이 없어요. 관심 설정을 바꿔보세요.';
      if ($('article-search').value.trim()) message = '검색 결과가 없어요. 다른 검색어를 입력해 주세요.';
      else if (readingTopic) message = view === 'saved' ? '이 분야에 저장한 글이 없어요.' : '아직 이 분야의 글이 없어요.';
      else if (view === 'saved') message = '읽고 싶은 글을 저장하면 여기에 모여요.';
      node($('article-list'), 'p', message, 'discovery-status');
    }
    for (const article of articles) {
      const row = node($('article-list'), 'article', '', 'article-row');
      row.dataset.candidateId = article.id;
      row.dataset.category = article.category;
      const frame = node(row, 'div', '', 'article-thumb');
      frame.dataset.thumbnailId = article.id; frame.dataset.shape = thumbnailShape(article.id);
      const image = document.createElement('img'); image.alt = ''; image.decoding = 'async'; frame.append(image);
      node(frame, 'span', categoryName(article.category), 'category-overlay');
      if (thumbnailWatcher) thumbnailWatcher.observe(frame); else showThumbnail(frame);
      // Keep headlines short and in English; category is the quick visual cue.
      const heading = node(row, 'h2', ''); heading.lang = 'en';
      const prepare = node(heading, 'button', '', 'prepare-reading');
      prepare.title = article.title;
      const title = node(prepare, 'span', shortTitle(article.title));
      prepare.setAttribute('aria-label', `학습 글 읽기: ${article.title}`);
      icon(prepare, 'M5 12h14m-6-6 6 6-6 6');
      const meta = node(row, 'p', '', 'article-meta');
      const original = node(meta, 'a', names(state.publishers, article.publisher)); original.href = article.url; original.target = '_blank'; original.rel = 'noopener noreferrer'; original.setAttribute('aria-label', `${article.title} 원문, 새 탭`);
      if (article.summary) node(row, 'p', article.summary, 'article-summary').lang = 'en';
      prepare.disabled = Boolean(generating);
      prepare.addEventListener('click', async () => {
        if (generating) return;
        generating = article.id;
        const date = $('entry-date').value;
        row.setAttribute('aria-busy', 'true');
        document.querySelectorAll('.prepare-reading').forEach(button => { button.disabled = true; });
        title.textContent = '학습 글 준비 중…';
        error('');
        $('discovery-status').textContent = '학습 글 준비 중…';
        try {
          const result = await request('/api/readings/prepare', { candidateId: article.id });
          installArticles([result.article]);
          $('discovery-status').textContent = '준비됨';
          if (row.isConnected && !$('article-list').hidden && document.body.dataset.stage === 'choose' && $('entry-date').value === date) openArticle(result.article);
        } catch (e) {
          error(e.name === 'TimeoutError' ? '준비가 오래 걸리고 있어요. 잠시 뒤 다시 선택해 주세요.' : e.message);
        }
        finally { generating = null; row.removeAttribute('aria-busy'); title.textContent = shortTitle(article.title); document.querySelectorAll('.prepare-reading').forEach(button => { button.disabled = false; }); listStatus(); }
      });
      for (const [action, label, active, patch] of [
        ['save', article.saved ? '저장됨' : '저장', article.saved, { saved: !article.saved }]
      ]) {
        const button = node(row, 'button', '', 'icon-button article-save');
        icon(button, 'M6 4h12v17l-6-4-6 4V4Z');
        button.dataset.feedbackAction = action;
        button.setAttribute('aria-pressed', String(active));
        button.setAttribute('aria-label', `${label}: ${article.title}`);
        button.title = label;
        let busy = false;
        button.addEventListener('click', async () => {
          if (busy) return;
          busy = true; button.setAttribute('aria-busy', 'true');
          await keepFeedbackFocus(button, `.article-row[data-candidate-id="${article.id}"] [data-feedback-action="${action}"]`, async () => {
            try { await feedback(article, patch); }
            finally { busy = false; button.removeAttribute('aria-busy'); }
          });
        });
      }
      masonry?.observe(row);
    }
  }
  // Under the blank page: a few pictures to write about instead, never required.
  function renderStrip() {
    $('strip-list').querySelectorAll('.article-thumb').forEach(frame => thumbnailWatcher?.unobserve(frame));
    $('strip-list').replaceChildren();
    const picks = [...state.recommendations, ...state.calibration.filter(a => !state.recommendations.some(b => b.id === a.id))].slice(0, 4);
    for (const article of picks) {
      const card = node($('strip-list'), 'button', '', 'strip-card');
      card.type = 'button'; card.dataset.category = article.category;
      const frame = node(card, 'span', '', 'article-thumb');
      frame.dataset.thumbnailId = article.id;
      frame.dataset.categoryName = names(state.categories, article.category);
      const image = document.createElement('img'); image.alt = ''; image.decoding = 'async'; frame.append(image);
      if (thumbnailWatcher) thumbnailWatcher.observe(frame); else showThumbnail(frame);
      const band = node(card, 'span', '', 'article-meta');
      node(band, 'span', names(state.categories, article.category)); node(band, 'span', names(state.publishers, article.publisher));
      hook(card, article);
      const title = node(card, 'strong', article.title); title.lang = 'en';
      card.addEventListener('click', async () => {
        if (generating) return;
        generating = article.id;
        const date = $('entry-date').value;
        const previousTopic = currentTopic();
        card.setAttribute('aria-busy', 'true');
        title.textContent = '학습 글 준비 중…';
        $('strip-status').textContent = '';
        try {
          const result = await request('/api/readings/prepare', { candidateId: article.id });
          installArticles([result.article]);
          if (document.body.dataset.stage === 'write' && $('entry-date').value === date && currentTopic() === previousTopic) openArticle(result.article);
        } catch (e) {
          $('strip-status').textContent = e.name === 'TimeoutError' ? '준비가 오래 걸리고 있어요. 잠시 뒤 다시 선택해 주세요.' : e.message;
        } finally { generating = null; card.removeAttribute('aria-busy'); title.textContent = article.title; }
      });
    }
  }
  async function renderList(append = false) {
    const version = ++listingVersion;
    const query = $('article-search').value.trim();
    const nextPage = append ? page + 1 : 0;
    const list = $('article-list');
    const more = $('more-articles');
    error('');
    if (!$('reading-topics').childElementCount && state.categories.length) {
      for (const { id } of [{ id: '' }, ...state.categories]) {
        const button = node($('reading-topics'), 'button', id ? categoryName(id) : 'All topics');
        button.type = 'button';
        button.value = id;
        button.setAttribute('aria-controls', 'article-list');
      }
      $('reading-topics').hidden = false;
    }
    for (const button of $('reading-topics').children) button.setAttribute('aria-pressed', String(button.value === readingTopic));
    document.querySelectorAll('[data-discovery-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.discoveryView === view)));
    if (view === 'recommended' && !query) {
      renderArticles(state.recommendations);
      list.hidden = false;
      list.removeAttribute('aria-busy');
      more.hidden = true;
      listStatus();
    } else {
      if (!append) { list.hidden = true; more.hidden = true; }
      list.setAttribute('aria-busy', 'true');
      more.disabled = true;
      $('discovery-status').textContent = '불러오는 중…';
      try {
        const result = await request(`/api/candidates?${new URLSearchParams({ view: view === 'saved' ? 'saved' : 'all', category: readingTopic, q: query, page: String(nextPage) })}`);
        if (version !== listingVersion) return;
        page = nextPage;
        list.hidden = false;
        renderArticles(result.articles, append);
        more.hidden = !result.more;
        $('discovery-status').textContent = `${result.total}편`;
      } catch (e) {
        if (version === listingVersion) { listStatus(); error(e.message); }
      } finally {
        if (version === listingVersion) { list.removeAttribute('aria-busy'); more.disabled = false; }
      }
    }
  }
  async function load() {
    state = await request('/api/discovery');
    renderPreferences(); renderCalibration(); renderStrip(); await renderList();
  }
  async function refresh() {
    $('refresh-feeds').disabled = true;
    $('discovery-status').textContent = '새 기사를 가져오는 중…';
    error('');
    try { state = await request('/api/feeds/refresh', {}); renderPreferences(); renderCalibration(); renderStrip(); await renderList(); }
    catch (e) { listStatus(); error('새 기사를 가져오지 못했어요. 저장된 글은 계속 사용할 수 있어요.'); }
    finally { $('refresh-feeds').disabled = false; }
  }
  $('refresh-feeds').addEventListener('click', refresh);
  $('open-preferences').addEventListener('click', () => {
    if (!state) return;
    formInitialized = false; renderPreferences();
    $('preferences-status').textContent = ''; $('calibration-status').textContent = '';
    $('preferences-status').classList.remove('is-error');
    $('preference-details').open = false;
    $('preferences-panel').showModal();
    $('preferences-title').focus({ preventScroll: true });
    document.querySelector('.preferences-body').scrollTop = 0;
  });
  $('close-preferences').addEventListener('click', () => $('preferences-panel').close());
  function setSearch(open) {
    $('article-search-panel').hidden = !open;
    $('toggle-search').setAttribute('aria-expanded', String(open));
    if (open) $('article-search').focus();
    else {
      clearTimeout(searchTimer); $('article-search').value = ''; page = 0;
      $('toggle-search').focus(); if (state) renderList();
    }
  }
  $('toggle-search').addEventListener('click', () => setSearch($('article-search-panel').hidden));
  $('article-search').addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); setSearch(false); } });
  $('reading-topics').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    readingTopic = button.value;
    if (readingTopic && view === 'recommended') view = 'all';
    renderList();
  });
  document.querySelectorAll('[data-discovery-view]').forEach(button => button.addEventListener('click', () => {
    view = button.dataset.discoveryView;
    if (view === 'recommended') readingTopic = '';
    if (state) renderList();
  }));
  $('article-search').addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => { page = 0; if (state) renderList(); }, 300); });
  $('more-articles').addEventListener('click', () => renderList(true));
  $('preferences-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (preferencesSaving) return;
    const split = value => value.split(',').map(v => v.trim()).filter(Boolean);
    const values = name => [...document.querySelectorAll(`#preferences-form input[name="${name}"]:checked`)].map(input => input.value);
    const payload = { categories: values('categories'), publishers: values('publishers'), keywords: split($('preference-keywords').value), excluded: split($('preference-excluded').value), difficulty: $('preference-difficulty').value };
    preferencesSaving = true;
    $('open-preferences').disabled = true;
    $('preferences-form').querySelectorAll('input,select,button').forEach(control => { control.disabled = true; });
    $('preferences-status').classList.remove('is-error');
    $('preferences-status').textContent = '저장 중…';
    $('calibration-status').textContent = '';
    let saved = false;
    try {
      const result = await request('/api/preferences', payload);
      state.preferences = result.preferences; preferenceSummary();
      $('preferences-status').textContent = '저장됨'; saved = true;
    } catch (e) { $('preferences-status').textContent = e.message; $('preferences-status').classList.add('is-error'); }
    finally {
      preferencesSaving = false; $('open-preferences').disabled = false;
      $('preferences-form').querySelectorAll('input,select,button').forEach(control => { control.disabled = false; });
      if (saved) $('preferences-panel').close();
    }
    if (saved) {
      page = 0;
      try { await load(); } catch { error('관심 설정은 저장됐어요. 추천을 다시 불러오려면 새 글 확인을 눌러 주세요.'); }
    }
  });
  (async () => {
    try {
      const catalog = await request('/api/readings');
      installArticles(catalog.articles);
      await load();
      if (state.stale) await refresh();
    } catch {
      $('discovery-status').textContent = '기사 연결 안 됨';
      error('서버 연결을 확인해 주세요. 보관한 읽기와 작문은 계속 사용할 수 있어요.');
    }
  })();
}
