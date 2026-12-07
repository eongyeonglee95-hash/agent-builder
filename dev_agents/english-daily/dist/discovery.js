const $ = id => document.getElementById(id);
const node = (parent, tag, text, className) => { const el = document.createElement(tag); el.textContent = text; if (className) el.className = className; parent.append(el); return el; };
async function request(path, body) {
  const response = await fetch(path, { ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(path.includes('/prepare') ? 150000 : 65000) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || '요청을 완료하지 못했어요. 다시 시도해 주세요.');
  return result;
}
export function connectDiscovery({ installArticles, openArticle }) {
  let state, view = 'recommended', page = 0, generating = null, listingVersion = 0, searchTimer;
  let formInitialized = false;
  let shown = [];
  const names = (list, id) => list?.find(item => item.id === id)?.name || id;
  function error(message) { $('discovery-error').textContent = message; $('discovery-error').hidden = !message; }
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
      let busy = false;
      button.addEventListener('click', async () => {
        if (busy) return;
        busy = true; button.setAttribute('aria-busy', 'true');
        await keepFeedbackFocus(button, `.calibration-choice[data-candidate-id="${article.id}"]`, async () => {
          try { await request('/api/feedback', { id: article.id, interest: article.interest === 1 ? 0 : 1 }); await load(); }
          catch (e) { error(e.message); }
          finally { busy = false; button.removeAttribute('aria-busy'); }
        });
      });
    });
  }
  function renderSources() {
    $('feed-health-list').replaceChildren();
    state.sources.forEach(source => node($('feed-health-list'), 'li', `${source.name} · ${source.error ? '연결 실패 · 이전 목록 유지' : source.success_at ? `${source.item_count}개 · ${new Date(source.success_at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} 확인` : '아직 수집하지 않음'}`));
  }
  async function feedback(article, patch) {
    try { error(''); await request('/api/feedback', { id: article.id, ...patch }); page = 0; await load(); }
    catch (e) { error(e.message); }
  }
  function renderArticles(articles, append = false) {
    if (!append) { $('article-list').replaceChildren(); shown = []; }
    shown.push(...articles);
    if (!shown.length) node($('article-list'), 'p', view === 'saved' ? '읽고 싶은 글을 저장하면 여기에 모여요.' : '조건에 맞는 글이 없어요. 검색어나 제외 키워드를 바꿔보세요.', 'discovery-status');
    for (const article of articles) {
      const row = node($('article-list'), 'article', '', 'article-row');
      row.dataset.candidateId = article.id;
      node(row, 'h2', article.title).lang = 'en';
      const date = article.publishedAt ? article.publishedAt.slice(0, 10) : '';
      node(row, 'p', [names(state.categories, article.category), names(state.publishers, article.publisher), date, article.reason].filter(Boolean).join(' · '), 'article-meta');
      if (article.summary) node(row, 'p', article.summary.length > 220 ? `${article.summary.slice(0, 217)}…` : article.summary, 'article-summary').lang = 'en';
      const actions = node(row, 'div', '', 'article-actions');
      const prepare = node(actions, 'button', '이 글로 공부하기', 'primary-button prepare-reading');
      prepare.disabled = Boolean(generating);
      prepare.addEventListener('click', async () => {
        if (generating) return;
        generating = article.id;
        const date = $('entry-date').value;
        row.setAttribute('aria-busy', 'true');
        document.querySelectorAll('.prepare-reading').forEach(button => { button.disabled = true; });
        prepare.textContent = '학습 글 준비 중…';
        error('');
        $('discovery-status').textContent = '본문을 확인하고 읽기와 질문을 만들고 있어요.';
        try {
          const result = await request('/api/readings/prepare', { candidateId: article.id });
          installArticles([result.article]);
          $('discovery-status').textContent = '준비한 글을 보관한 읽기에 저장했어요.';
          if (document.body.dataset.stage === 'choose' && $('entry-date').value === date) openArticle(result.article);
        } catch (e) {
          $('discovery-status').textContent = `모아둔 기사 ${state.total}편`;
          error(e.name === 'TimeoutError' ? '준비가 오래 걸리고 있어요. 잠시 뒤 다시 선택해 주세요.' : e.message);
        }
        finally { generating = null; row.removeAttribute('aria-busy'); prepare.textContent = '이 글로 공부하기'; document.querySelectorAll('.prepare-reading').forEach(button => { button.disabled = false; }); }
      });
      for (const [action, label, active, patch] of [
        ['like', '더 보고 싶어요', article.interest === 1, { interest: article.interest === 1 ? 0 : 1 }],
        ['dislike', '관심 없어요', article.interest === -1, { interest: article.interest === -1 ? 0 : -1 }],
        ['hard', '영어가 어려워요', article.hard, { hard: !article.hard }],
        ['save', article.saved ? '저장됨' : '읽고 싶어요', article.saved, { saved: !article.saved }]
      ]) {
        const button = node(actions, 'button', label, 'text-button');
        button.dataset.feedbackAction = action;
        button.setAttribute('aria-pressed', String(active));
        button.setAttribute('aria-label', `${label}: ${article.title}`);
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
      const original = node(actions, 'a', '원문'); original.href = article.url; original.target = '_blank'; original.rel = 'noopener noreferrer'; original.setAttribute('aria-label', `${article.title} 원문, 새 탭`);
    }
  }
  async function renderList(append = false) {
    const version = ++listingVersion;
    const query = $('article-search').value.trim();
    document.querySelectorAll('[data-discovery-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.discoveryView === view)));
    if (view === 'recommended' && !query) {
      renderArticles(state.recommendations);
      $('more-articles').hidden = true;
      $('discovery-status').textContent = `모아둔 기사 ${state.total}편`;
    } else {
      try {
        const result = await request(`/api/candidates?${new URLSearchParams({ view: view === 'saved' ? 'saved' : 'all', q: query, page: String(page) })}`);
        if (version !== listingVersion) return;
        renderArticles(result.articles, append);
        $('more-articles').hidden = !result.more;
        $('discovery-status').textContent = `${result.total}편`;
      } catch (e) { if (version === listingVersion) error(e.message); }
    }
  }
  async function load() {
    state = await request('/api/discovery');
    renderPreferences(); renderCalibration(); renderSources(); await renderList();
  }
  async function refresh() {
    $('refresh-feeds').disabled = true;
    $('discovery-status').textContent = '새 기사를 가져오는 중…';
    error('');
    try { state = await request('/api/feeds/refresh', {}); renderPreferences(); renderCalibration(); renderSources(); await renderList(); }
    catch (e) { error('새 기사를 가져오지 못했어요. 저장된 글은 계속 사용할 수 있어요.'); }
    finally { $('refresh-feeds').disabled = false; }
  }
  $('refresh-feeds').addEventListener('click', refresh);
  document.querySelectorAll('[data-discovery-view]').forEach(button => button.addEventListener('click', () => { view = button.dataset.discoveryView; page = 0; if (state) renderList(); }));
  $('article-search').addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => { page = 0; if (state) renderList(); }, 300); });
  $('more-articles').addEventListener('click', () => { page++; renderList(true); });
  $('preferences-form').addEventListener('submit', async event => {
    event.preventDefault();
    const button = event.submitter || $('preferences-form').querySelector('[type=submit]');
    button.disabled = true;
    const split = value => value.split(',').map(v => v.trim()).filter(Boolean);
    const values = name => [...document.querySelectorAll(`#preferences-form input[name="${name}"]:checked`)].map(input => input.value);
    try {
      await request('/api/preferences', { categories: values('categories'), publishers: values('publishers'), keywords: split($('preference-keywords').value), excluded: split($('preference-excluded').value), difficulty: $('preference-difficulty').value });
      $('preferences-status').textContent = '저장됨';
      page = 0; await load();
    } catch (e) { $('preferences-status').textContent = e.message; }
    finally { button.disabled = false; }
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
