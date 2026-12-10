// Check the learner's own line before exploring other expressions.
const $ = id => document.getElementById(id);
const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text != null) node.textContent = text; return node; };
const post = (fetch, path, body) => fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(70000) });

export async function startDaily(fetch) {
  let view;
  let checking = false;
  const input = $('daily-input');
  const submit = $('daily-submit');
  const syncSubmit = () => { submit.disabled = checking || !/[a-z]{2}/i.test(input.value); };
  const justKept = new Set();
  const status = message => { $('daily-status').textContent = message || ''; };
  const keepButton = text => {
    const on = view.kept.includes(text), button = el('button', `daily-keep${on && justKept.has(text) ? ' is-popping' : ''}`, on ? '담았어요' : '담기');
    button.type = 'button'; button.setAttribute('aria-pressed', String(on));
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        const response = await post(fetch, '/api/daily/keep', { day: view.day, text, on: !on });
        if (response.ok) {
          view = await response.json();
          if (!on) justKept.add(text); else justKept.delete(text);
          render(); loadBook();
          if (!on) setTimeout(() => justKept.delete(text), 700);
        } else button.disabled = false;
      } catch { button.disabled = false; }
    });
    return button;
  };
  const row = (label, text, why) => {
    const item = el('div', 'daily-line');
    const body = el('div');
    body.append(el('p', 'daily-who', label), Object.assign(el('p', 'daily-en', text), { lang: 'en' }));
    if (why) body.append(el('p', 'daily-why', why));
    item.append(body, keepButton(text));
    return item;
  };
  function render() {
    $('daily-card').hidden = false;
    $('daily-ko').textContent = view.ko;
    $('daily-form').hidden = Boolean(view.mine);
    $('daily-result').hidden = !view.mine;
    if (!view.mine) {
      $('daily-waiting').textContent = view.waiting ? `${view.waiting}명이 먼저 썼어요. 내가 쓰면 보여요.` : '';
      return;
    }
    const mine = el('div', 'daily-mine');
    if (Number.isInteger(view.mine.note?.accuracy)) {
      const accuracy = el('div', 'daily-accuracy');
      accuracy.append(el('strong', '', `${view.mine.note.accuracy}%`), el('span', '', '뜻 전달 · AI 추정'));
      mine.append(accuracy);
    }
    mine.append(el('p', 'daily-who', '내가 쓴 문장'), Object.assign(el('p', 'daily-en', view.mine.text), { lang: 'en' }));
    const nodes = [mine];
    const note = view.mine.note;
    if (note?.better) nodes.push(row('이렇게 고쳐 써보세요', note.better, note.why));
    else if (note) mine.append(el('p', 'daily-why', `잘 썼어요 · ${note.why}`));
    if (!note) {
      const retry = el('button', 'text-button', '다시 체크');
      retry.type = 'button';
      retry.addEventListener('click', () => send(view.mine.text, retry));
      nodes.push(retry);
    }
    for (const other of view.others) nodes.push(row(other.name, other.text));
    if (view.versions) {
      const more = el('details', 'daily-versions');
      more.append(el('summary', '', '다른 표현 보기'), ...view.versions.map(item => row(item.label, item.en, item.why)));
      more.open = Boolean($('daily-result').querySelector('details[open]'));
      nodes.push(more);
    }
    $('daily-result').replaceChildren(...nodes);
  }
  async function send(text, button) {
    if (checking) return;
    checking = true;
    input.readOnly = true;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    const label = button.querySelector('span') || button;
    const idleLabel = label.textContent;
    label.textContent = button === submit ? 'Checking…' : '체크 중…';
    status('');
    try {
      const response = await post(fetch, '/api/daily', { text });
      const body = await response.json();
      if (!response.ok) return status(body.error || '보내지 못했어요. 다시 해 주세요.');
      const moveFocus = [input, button, document.body].includes(document.activeElement);
      view = body; render(); loadBook();
      if (moveFocus && $('daily-result').getClientRects().length) $('daily-result').focus({ preventScroll: true });
      status(body.failed === 'limit' ? '오늘 AI 사용 횟수를 다 썼어요. 내 문장은 저장했어요.' : body.failed ? '문장은 저장했어요. 피드백을 받으려면 다시 체크해 주세요.' : '');
    } catch { status('연결이 끊겼어요. 다시 해 주세요.'); }
    finally {
      checking = false;
      input.readOnly = false;
      label.textContent = idleLabel;
      button.removeAttribute('aria-busy');
      button.disabled = false;
      syncSubmit();
    }
  }
  async function loadBook() {
    try {
      const response = await fetch('/api/daily/book');
      if (!response.ok) return;
      const { days } = await response.json();
      $('daily-book').hidden = !days.length;
      $('daily-book-list').replaceChildren(...days.map(day => {
        const item = el('article', 'daily-day');
        item.append(el('p', 'daily-who', `${Number(day.day.slice(5, 7))}월 ${Number(day.day.slice(8))}일`), el('h3', '', day.ko), Object.assign(el('p', 'daily-en', day.mine), { lang: 'en' }));
        for (const other of day.others) item.append(Object.assign(el('p', 'daily-en daily-other', `${other.name} · ${other.text}`), { lang: 'en' }));
        for (const kept of day.kept) if (!day.others.some(other => other.text === kept.text)) item.append(Object.assign(el('p', 'daily-en daily-other', `담은 문장 · ${kept.text}`), { lang: 'en' }));
        return item;
      }));
    } catch {}
  }
  input.addEventListener('input', syncSubmit);
  input.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    if (!submit.disabled) $('daily-form').requestSubmit();
  });
  $('daily-form').addEventListener('submit', event => {
    event.preventDefault();
    if (!submit.disabled) send(input.value, submit);
  });
  try {
    const response = await fetch('/api/daily', { signal: AbortSignal.timeout(15000) });
    if (!response.ok) return;
    view = await response.json();
    render(); loadBook();
  } catch {}
}
