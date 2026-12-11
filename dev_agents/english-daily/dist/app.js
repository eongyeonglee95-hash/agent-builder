'use strict';
import { READING_ARTICLES, READING_CATEGORIES } from './reading-catalog.mjs';
import { connectDiscovery, thumbnail } from './discovery.js';
import { startSession, apiFetch as fetch, signOut, showStartupError } from './session.js';
import { CloudNotebook } from './cloud-notebook.js';
import { startDaily } from './daily.js';
import { unfinishedEntry, recallForDate, revisionPair, practiceWeek } from './learning-loop.mjs';

(async () => {
  const user = await startSession();
  if (user === false) return;
  let cloudNotebook;
  let conflictId;
  const ARTICLE_TOPICS = READING_ARTICLES.map(article => ({ id: article.id, name: article.titleKo, title: article.title, category: article.category, description: article.promptKo, questions: article.questions, article }));
  // The blank daily page: no reading, one open prompt, optional follow-ups.
  const FREE_TOPIC = { id: 'free-diary', name: '자유롭게 쓰기', title: 'My day', category: 'daily', description: '', questions: [
    ['What happened today?', '오늘 있었던 일을 편하게 써보세요. 한 문장이어도 괜찮아요.', 'Today, I…'],
    ['How did it make you feel?', '그때 기분이 어땠나요?', 'It made me feel…'],
    ['Why do you think it went that way?', '왜 그렇게 됐다고 생각하나요?', 'I think it was because…'],
    ['What will you do next?', '다음에는 무엇을 할 건가요?', 'Next time, I will…']
  ] };
  const PROMPT_TOPICS = window.WRITING_TOPICS.map(t => ({ ...t, category: 'daily' }));
  const TOPICS = [...ARTICLE_TOPICS, ...PROMPT_TOPICS, FREE_TOPIC];
  const CATEGORIES = [...READING_CATEGORIES, { id: 'daily', name: '내 일상 · 자유 작문' }];
  const STORAGE_KEY = `one-page-english.v1${user ? `:${user.id}` : ''}`;
  const $ = id => document.getElementById(id);
  const dateKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const parseDate = value => new Date(`${value}T12:00:00`);
  const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parseDate(value).valueOf()) && dateKey(parseDate(value)) === value;
  const wordCount = value => (value.match(/[A-Za-z]+(?:['’\-][A-Za-z]+)*/g) || []).length;
  const hasText = entry => entry.answers.some(answer => answer.trim());
  const countEntry = entry => entry.answers.reduce((total, answer) => total + wordCount(answer), 0);
  const keyFor = (date, topicId) => `${date}:${topicId}`;
  const rotate = (list, date) => { const d = parseDate(date), offset = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 7)) / 86400000); return list[((offset % list.length) + list.length) % list.length]; };
  let selectedDate = dateKey();
  let topic = TOPICS[0];
  let entry;
  let category = 'all';
  let store = { version: 1, entries: {}, lastTopic: {}, catalog: [], recalls: {} };
  let stage = 'write';
  let readerCollapsed = false;
  let storageHealthy = true;
  let saveTimer;
  let toastTimer;
  let coachAvailable = false;
  let coachChecked = false;
  let coachBusy = false;
  let learningHistory = [];
  let resumeEntry;
  let recallId;
  const comparisonValues = new WeakMap();
  const assessments = new Map();
  const metricNames = { grammar: '문법 정확성', vocabulary: '어휘 활용', sentence_variety: '문장 다양성', coherence: '내용 연결' };

  function installArticles(articles) {
    if (!Array.isArray(articles)) return;
    for (const article of articles) {
      if (!article || !/^article-[a-z0-9-]{1,70}$/.test(article.id) || typeof article.title !== 'string' || !CATEGORIES.some(c => c.id === article.category) || !Array.isArray(article.paragraphs) || !article.paragraphs.every(p => typeof p === 'string') || !Array.isArray(article.questions) || article.questions.length !== 4 || !article.questions.every(q => Array.isArray(q) && q.length === 3 && q.every(v => typeof v === 'string')) || !Array.isArray(article.vocabulary) || !article.vocabulary.every(v => Array.isArray(v) && v.length === 2 && v.every(t => typeof t === 'string')) || !article.source || typeof article.source.url !== 'string' || !article.source.url.startsWith('https://')) continue;
      if (TOPICS.some(t => t.id === article.id)) continue;
      const newTopic = { id: article.id, name: article.titleKo, title: article.title, category: article.category, description: article.promptKo, questions: article.questions, article };
      TOPICS.push(newTopic); ARTICLE_TOPICS.push(newTopic);
      if (!READING_ARTICLES.some(a => a.id === article.id)) store.catalog.push(article);
    }
    if (entry) { renderTopicChoices(); persist(); }
  }

  function setStage(value, { scroll = true } = {}) {
    if (value === 'read') readerCollapsed = false;
    stage = value === 'read' ? 'write' : value;
    document.body.dataset.stage = stage;
    for (const id of ['stage-write', 'stage-choose']) $(id).removeAttribute('aria-current');
    $(stage === 'choose' ? 'stage-choose' : 'stage-write').setAttribute('aria-current', 'page');
    document.querySelectorAll('[data-stage-target]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.stageTarget === stage)));
    document.body.dataset.readerCollapsed = String(readerCollapsed);
    $('study-workspace').classList.toggle('without-reading', !topic.article);
    $('toggle-reading').hidden = !topic.article;
    $('toggle-reading').firstChild.textContent = readerCollapsed ? '글 보기' : '글 접기';
    $('mode-free').hidden = !topic.article;
    // Today's sentence belongs to today's blank page, not to a reading or an older day.
    $('daily-card').dataset.away = Boolean(topic.article) || entry?.date !== dateKey();
    syncToday();
    renderSide();
    $('toggle-reading').setAttribute('aria-expanded', String(!readerCollapsed));
    $('stage-write').classList.remove('active');
    renderRecall();
    if (stage === 'review') renderCoach();
    if (scroll) window.scrollTo({ top: 0 });
  }

  function syncToday() {
    if ($('stage-write').hasAttribute('aria-current')) $('nav-today').setAttribute('aria-current', 'page'); else $('nav-today').removeAttribute('aria-current');
  }

  // The left column on a wide screen: the last seven days and every page written so far.
  let sideSignature = '';
  function renderSide() {
    if (!entry) return;
    const today = dateKey(), away = location.hash === '#history' || stage === 'choose';
    const week = practiceWeek(store.entries, store.recalls, today);
    const written = Object.values(store.entries).filter(hasText).sort((a, b) => b.date.localeCompare(a.date) || (b.updatedAt || '').localeCompare(a.updatedAt || '')).slice(0, 40);
    const rows = written.map(saved => ({ date: saved.date, topicId: saved.topicId, line: saved.answers.find(answer => answer.trim()).trim().slice(0, 80) }));
    if (!rows.some(row => row.date === today)) rows.unshift({ date: today, topicId: null, line: '' });
    for (const row of rows) row.current = !away && row.date === selectedDate && (!row.topicId || row.topicId === topic.id);
    const signature = JSON.stringify([week.map(day => day.written), rows]);
    if (signature === sideSignature) return;
    sideSignature = signature;
    $('side-week').replaceChildren();
    week.forEach(day => {
      const item = textNode($('side-week'), 'li', parseDate(day.date).toLocaleDateString('ko-KR', { weekday: 'short' }));
      item.classList.toggle('done', day.written);
      item.setAttribute('aria-label', `${day.date} ${day.written ? '작성' : '기록 없음'}`);
      if (day.date === today) item.setAttribute('aria-current', 'date');
    });
    $('side-days').replaceChildren();
    for (const row of rows) {
      const rowTopic = TOPICS.find(t => t.id === row.topicId);
      const button = textNode($('side-days'), 'button', '', 'side-day');
      button.type = 'button';
      const thumb = textNode(button, 'span', '', 'side-thumb');
      thumb.dataset.category = rowTopic?.category || 'daily';
      const candidateId = rowTopic?.article?.candidateId;
      if (candidateId) thumbnail(candidateId, { create: false }).then(url => {
        if (!url || !thumb.isConnected) return;
        const image = document.createElement('img'); image.alt = ''; image.src = url; thumb.append(image);
      });
      const text = textNode(button, 'span', '', 'side-text');
      const day = parseDate(row.date);
      textNode(text, 'strong', row.date === today ? `오늘 · ${day.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}` : day.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }));
      const line = textNode(text, 'span', row.line || '아직 안 썼어요');
      if (row.line) line.lang = 'en';
      if (row.current) button.setAttribute('aria-current', 'true');
      button.addEventListener('click', () => {
        openEntry(row.date, row.topicId || undefined);
        location.hash = 'write';
        route();
        setStage(entry.completed ? 'review' : 'write');
      });
    }
  }

  function storageError(message) {
    storageHealthy = false;
    $('storage-error').textContent = message;
    $('storage-alert').hidden = false;
    $('save-status').textContent = '자동저장 안 됨 · 글을 내려받아 주세요';
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.version !== 1 || !parsed.entries || typeof parsed.entries !== 'object' || Array.isArray(parsed.entries)) throw new Error('Invalid store');
      installArticles(parsed.catalog || []);
      if (parsed.recalls && typeof parsed.recalls === 'object' && !Array.isArray(parsed.recalls)) store.recalls = parsed.recalls;
      for (const [key, value] of Object.entries(parsed.entries)) {
        if (!value || !validDate(value.date) || !TOPICS.some(t => t.id === value.topicId) || key !== keyFor(value.date, value.topicId) || !Array.isArray(value.answers) || value.answers.length !== 4 || !value.answers.every(a => typeof a === 'string') || value.answers.some(a => a.length > 20000)) throw new Error('Invalid entry');
        store.entries[key] = {
          date: value.date, topicId: value.topicId, answers: [...value.answers], completed: value.completed === true,
          updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : null,
          firstSubmission: value.firstSubmission && Array.isArray(value.firstSubmission.answers) && value.firstSubmission.answers.length === 4 && value.firstSubmission.answers.every(a => typeof a === 'string') ? value.firstSubmission : null,
          assessmentSubmission: value.assessmentSubmission && Array.isArray(value.assessmentSubmission.answers) && value.assessmentSubmission.answers.length === 4 && value.assessmentSubmission.answers.every(a => typeof a === 'string') ? value.assessmentSubmission : null,
          visibleQuestions: Number.isInteger(value.visibleQuestions) ? Math.min(4, Math.max(1, value.visibleQuestions)) : 1,
          hintsUsed: Array.isArray(value.hintsUsed) ? value.hintsUsed.filter(i => Number.isInteger(i) && i >= 0 && i < 4) : [],
          revision: typeof value.revision === 'string' ? value.revision : '', revisionSavedAt: typeof value.revisionSavedAt === 'string' ? value.revisionSavedAt : null
        };
      }
      if (parsed.lastTopic && typeof parsed.lastTopic === 'object') {
        for (const [date, topicId] of Object.entries(parsed.lastTopic)) {
          if (validDate(date) && TOPICS.some(t => t.id === topicId)) store.lastTopic[date] = topicId;
        }
      }
      if (parsed.category === 'all' || CATEGORIES.some(c => c.id === parsed.category)) category = parsed.category;
    } catch {
      storageError('저장된 글을 읽을 수 없어요. 기존 저장 데이터는 덮어쓰지 않습니다. 지금 쓰는 글은 내려받아 보관해 주세요.');
    }
  }

  function persist() {
    clearTimeout(saveTimer);
    if (!storageHealthy) { cloudNotebook?.schedule(); return false; }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...store, category }));
      renderSide();
      $('save-status').textContent = hasText(entry) ? (cloudNotebook ? '기기에 저장됨' : '저장됨') : '';
      cloudNotebook?.schedule();
      return true;
    } catch {
      storageError('브라우저 저장 공간을 사용할 수 없어요. 입력은 계속할 수 있습니다. 글 내려받기로 현재 글을 보관해 주세요.');
      return false;
    }
  }

  function toast(message) {
    clearTimeout(toastTimer);
    $('toast').textContent = message;
    $('toast').hidden = false;
    toastTimer = setTimeout(() => { $('toast').hidden = true; }, 4000);
  }

  function defaultTopic(date) {
    // A new day opens on the blank page; a reading is something the writer picks.
    if (category === 'all') return FREE_TOPIC;
    return rotate(TOPICS.filter(t => t.category === category && t !== FREE_TOPIC), date) || FREE_TOPIC;
  }

  function openEntry(date, topicId) {
    if (entry) persist();
    selectedDate = date;
    const savedId = store.lastTopic[date];
    const preferredId = topicId || savedId;
    topic = TOPICS.find(t => t.id === preferredId && (topicId || category === 'all' || t.category === category)) || defaultTopic(date);
    if (category !== 'all' && topic.category !== category) category = 'all';
    const key = keyFor(date, topic.id);
    entry = store.entries[key] || { date, topicId: topic.id, answers: ['', '', '', ''], completed: false, updatedAt: null, firstSubmission: null, assessmentSubmission: null, hintsUsed: [] };
    store.entries[key] = entry;
    store.lastTopic[date] = topic.id;
    readerCollapsed = hasText(entry);
    $('entry-date').value = date;
    $('session-date').textContent = parseDate(date).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });
    $('entry-date').max = dateKey();
    $('paper-date').textContent = parseDate(date).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });
    $('topic-title').textContent = topic.title;
    renderTopicChoices();
    renderReading();
    renderResume();
    renderQuestions();
    updateCounts();
    renderProse();
    if (!coachBusy) $('coach-status').classList.remove('is-error');
    renderCoach();
    renderRecall();
    setStage(entry.completed ? 'review' : 'write', { scroll: false });
    persist();
  }

  function renderTopicChoices() {
    $('writing-topics').hidden = Boolean(topic.article);
    for (const button of $('writing-topics').children) {
      button.setAttribute('aria-pressed', String(button.value === topic.id));
    }
    $('category-select').value = category;
    $('topic-select').replaceChildren();
    const placeholder = textNode($('topic-select'), 'option', '글 선택');
    placeholder.value = ''; placeholder.disabled = true;
    for (const group of CATEGORIES.filter(c => category === 'all' || c.id === category)) {
      const optgroup = document.createElement('optgroup');
      optgroup.label = group.name;
      TOPICS.filter(t => t.category === group.id).forEach(t => {
        const option = textNode(optgroup, 'option', t.name);
        option.value = t.id;
      });
      $('topic-select').append(optgroup);
    }
    $('topic-select').value = '';
  }

  function renderReading() {
    const article = topic.article;
    $('reading-panel').hidden = !article;
    if (!article) return;
    $('reading-title').textContent = article.title;
    $('reading-image').hidden = true;
    if (article.candidateId) thumbnail(article.candidateId).then(url => {
      if (!url || topic.article !== article) return;
      $('reading-image').querySelector('img').src = url;
      $('reading-image').hidden = false;
    });
    const minutes = Math.max(1, Math.ceil(wordCount(article.paragraphs.join(' ')) / 100));
    $('reading-meta').textContent = `${CATEGORIES.find(c => c.id === article.category).name} · 읽기 약 ${minutes}분`;
    $('reading-body').replaceChildren();
    article.paragraphs.forEach(paragraph => textNode($('reading-body'), 'p', paragraph));
    $('reading-summary').textContent = article.summaryKo;
    document.querySelector('.reading-help').open = false;
    $('reading-vocabulary').replaceChildren();
    article.vocabulary.forEach(([expression, meaning]) => {
      const group = textNode($('reading-vocabulary'), 'div', '');
      textNode(group, 'dt', expression).lang = 'en';
      textNode(group, 'dd', meaning);
    });
    $('reading-source').href = article.source.url;
    $('reading-source').textContent = article.source.publisher;
    $('reading-source').setAttribute('aria-label', `${article.source.publisher} 원문, 새 탭`);
  }

  function renderQuestions() {
    const moreQuestion = $('more-question');
    moreQuestion.remove();
    $('questions').replaceChildren();
    entry.visibleQuestions = Math.max(entry.visibleQuestions || 1, entry.answers.reduce((n, answer, i) => answer.trim() ? i + 1 : n, 1));
    topic.questions.forEach(([english, korean, hint], index) => {
      const section = document.createElement('section');
      section.className = 'question';
      section.hidden = index >= entry.visibleQuestions;
      // Only static authored strings are used in this structure. User writing is assigned with .value/textContent.
      section.innerHTML = `<div class="question-label"><label for="answer-${index}" lang="en"></label><button class="hint-toggle" type="button" aria-expanded="false" aria-controls="hint-content-${index}">힌트</button></div><div id="hint-content-${index}" class="hint-content" hidden><p class="hint-meaning"></p><p class="hint-start" lang="en"></p></div><textarea id="answer-${index}" lang="en" spellcheck="true" maxlength="20000" placeholder="Start with one sentence…"></textarea><div class="question-tools" hidden></div>`;
      section.querySelector('label').textContent = english;
      section.querySelector('.hint-meaning').textContent = korean;
      section.querySelector('.hint-start').textContent = hint;
      const textarea = section.querySelector('textarea');
      textarea.value = entry.answers[index];
      textarea.addEventListener('input', () => {
        entry.answers[index] = textarea.value;
        entry.completed = false;
        entry.updatedAt = new Date().toISOString();
        store.entries[keyFor(selectedDate, topic.id)] = entry;
        updateCounts();
        if (storageHealthy) $('save-status').textContent = '저장 중…';
        clearTimeout(saveTimer);
        saveTimer = setTimeout(persist, 350);
      });
      section.querySelector('.hint-toggle').addEventListener('click', event => {
        const button = event.currentTarget;
        const open = button.getAttribute('aria-expanded') !== 'true';
        button.setAttribute('aria-expanded', String(open));
        section.querySelector('.hint-content').hidden = !open;
        if (open && !entry.hintsUsed.includes(index)) {
          entry.hintsUsed.push(index);
          persist();
        }
      });
      $('questions').append(section);
    });
    $('questions').children[entry.visibleQuestions - 1].querySelector('.question-tools').append(moreQuestion);
    updateQuestionAction();
  }

  function updateQuestionAction() {
    const button = $('more-question');
    button.hidden = entry.visibleQuestions >= 4 || !entry.answers[entry.visibleQuestions - 1].trim();
    button.parentElement.hidden = button.hidden;
  }

  function updateCounts() {
    updateQuestionAction();
    const count = countEntry(entry);
    $('word-count').textContent = count ? `${count}단어` : '';
    $('download-button').disabled = !hasText(entry);
    renderCoach();
  }

  function renderProse() {
    const container = $('prose-view');
    container.replaceChildren();
    const paragraphs = entry.answers.filter(answer => answer.trim());
    if (!paragraphs.length) {
      const p = document.createElement('p');
      p.className = 'prose-empty';
      p.textContent = '아직 빈 한 장이에요. 질문에 답하면 여기에 나만의 글이 모여요.';
      container.append(p);
    } else {
      paragraphs.forEach(answer => {
        const p = document.createElement('p');
        p.lang = 'en';
        p.textContent = answer.trim();
        container.append(p);
      });

    }
  }

  function renderHistory() {
    renderNotebook();
    const container = $('history-list');
    container.replaceChildren();
    const entries = Object.values(store.entries).filter(hasText).sort((a, b) => b.date.localeCompare(a.date) || (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    if (!entries.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-history';
      empty.innerHTML = '<p>아직 기록이 없어요.</p><button class="primary-button">쓰기</button>';
      empty.querySelector('button').addEventListener('click', goToday);
      container.append(empty);
      return;
    }
    entries.forEach(saved => {
      const entryTopic = TOPICS.find(t => t.id === saved.topicId);
      const button = document.createElement('button');
      button.className = 'history-item';
      const time = document.createElement('time');
      time.dateTime = saved.date;
      time.textContent = saved.date.replaceAll('-', '.');
      const title = document.createElement('span');
      const strong = document.createElement('strong');
      strong.lang = 'en';
      strong.textContent = entryTopic.title;
      const detail = document.createElement('small');
      detail.textContent = `${entryTopic.name} · ${countEntry(saved)}단어`;
      title.append(strong, detail);
      const status = document.createElement('span');
      status.className = `entry-state${saved.completed ? ' completed' : ''}`;
      status.textContent = saved.revisionSavedAt ? '다시 쓴 글' : saved.completed ? '피드백 보기' : '이어서 쓰기';
      button.append(time, title, status);
      button.addEventListener('click', () => {
        openEntry(saved.date, saved.topicId);
        location.hash = 'write';
        route();
        window.scrollTo({ top: 0 });
      });
      container.append(button);
    });
    renderLearningProgress($('history-progress'));
  }

  function textNode(parent, tag, value, className) {
    const element = document.createElement(tag);
    element.textContent = typeof value === 'string' || typeof value === 'number' ? value : '';
    if (className) element.className = className;
    parent.append(element);
    return element;
  }

  function renderLearningProgress(container) {
    container.replaceChildren();
    container.hidden = !learningHistory.length;
    if (!learningHistory.length) return;
    textNode(container, 'p', '30단어 미만은 점수 없이 기록해요. 주제·분량·힌트가 비슷한 글끼리 비교하세요.', 'progress-note');
    const scroll = textNode(container, 'div', '', 'progress-scroll');
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', '이전 글 평가 기록, 작은 화면에서는 가로로 이동할 수 있습니다');
    const table = textNode(scroll, 'table', '', 'progress-table');
    const head = document.createElement('thead');
    const row = document.createElement('tr');
    ['날짜 / 주제', '문법', '어휘', '다양성', '연결', '힌트'].forEach(label => { const th = textNode(row, 'th', label); th.scope = 'col'; });
    head.append(row); table.append(head);
    const body = document.createElement('tbody');
    learningHistory.slice(0, 8).forEach(record => {
      const tr = document.createElement('tr');
      const title = textNode(tr, 'td', '');
      textNode(title, 'span', record.date);
      textNode(title, 'small', record.title);
      for (const metric of Object.keys(metricNames)) textNode(tr, 'td', record.review?.scores?.[metric]?.score ?? '—');
      textNode(tr, 'td', record.hintsUsed?.length ? `${record.hintsUsed.length}개` : '없음');
      body.append(tr);
    });
    table.append(body);
  }

  function renderCoach() {
    if (!entry) return;
    const id = keyFor(selectedDate, topic.id);
    const assessment = assessments.get(id) || learningHistory.find(record => record.id === id);
    const review = assessment?.review;
    const originalWords = (entry.assessmentSubmission?.answers || entry.answers).reduce((n, a) => n + wordCount(a), 0);
    $('review-button').disabled = !coachAvailable || coachBusy || (!entry.completed && !entry.assessmentSubmission) || originalWords < 5 || Boolean(review);
    $('review-button').textContent = $('coach-status').classList.contains('is-error') ? '다시 요청' : 'AI 피드백';
    $('review-button').hidden = coachBusy || Boolean(review);
    $('complete-button').disabled = coachBusy || (!review && (!coachAvailable || originalWords < 5));
    $('complete-button').firstChild.textContent = review ? '피드백 보기' : '피드백 받기';
    $('writing-error').hidden = !coachChecked || coachAvailable || Boolean(review);
    $('writing-error').textContent = 'AI 연결 안 됨 · 글은 자동저장돼요.';
    if (!coachBusy && !$('coach-status').classList.contains('is-error')) {
      $('coach-status').textContent = review ? '' : !coachAvailable ? 'AI 연결 안 됨 · 잠시 후 다시 열어주세요.' : originalWords < 5 ? '영어 5단어부터 피드백을 받을 수 있어요.' : '피드백을 요청할 수 있어요.';
    }
    const result = $('coach-result');
    result.replaceChildren();
    result.hidden = !review;
    if (review) {
      textNode(result, 'p', review.summary, 'review-summary');
      if (review.scores) {
      const scoreDetails = textNode(result, 'details', '', 'score-details');
      textNode(scoreDetails, 'summary', '항목별 점수 보기');
      const table = textNode(scoreDetails, 'table', '', 'score-table');
      textNode(table, 'caption', '오늘 원문의 학습용 평가 · 각 항목 5점 기준', 'sr-only');
      const tbody = document.createElement('tbody');
      for (const [metric, label] of Object.entries(metricNames)) {
        const row = document.createElement('tr');
        const th = textNode(row, 'th', label); th.scope = 'row';
        textNode(row, 'td', `${review.scores[metric].score} / 5`, 'score-value');
        textNode(row, 'td', review.scores[metric].reason);
        tbody.append(row);
      }
      table.append(tbody);
      }
      textNode(result, 'h3', '좋았던 점');
      const strengths = textNode(result, 'ul', '', 'review-list');
      review.strengths.slice(0, 1).forEach(strength => textNode(strengths, 'li', strength));
      if (review.corrections.length) textNode(result, 'h3', '고칠 문장');
      review.corrections.slice(0, 2).forEach(correction => {
        const block = textNode(result, 'div', '', 'correction');
        textNode(block, 'p', correction.original, 'original').lang = 'en';
        textNode(block, 'p', correction.improved, 'improved').lang = 'en';
        textNode(block, 'p', correction.reason, 'reason');
      });
      const evidence = textNode(result, 'details', '', 'review-details');
      textNode(evidence, 'summary', '평가 근거');
      const scoreDetails = result.querySelector('.score-details');
      if (scoreDetails) { evidence.append(scoreDetails.querySelector('table')); scoreDetails.remove(); }
      if (review.reading_context?.reference_ids?.length && assessment.readingSources?.length) {
        textNode(evidence, 'h3', '읽은 글과 연결해 보면');
        textNode(evidence, 'p', review.reading_context.summary, 'comparison');
        const sources = textNode(evidence, 'ul', '', 'reading-references');
        assessment.readingSources.forEach(source => {
          const item = textNode(sources, 'li', '');
          const link = textNode(item, 'a', `${source.titleKo} · ${source.source.publisher}`);
          link.href = source.source.url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
        });
      }
      textNode(evidence, 'h3', '이전 글과 함께 보면');
      textNode(evidence, 'p', review.comparison.summary, 'comparison');
      const refs = assessment.references || learningHistory.filter(record => review.comparison.reference_ids.includes(record.id));
      if (refs.length) textNode(evidence, 'p', `참고한 원문: ${refs.map(ref => `${ref.date} · ${ref.title}`).join(' / ')}`, 'references');

    }
    $('revision-panel').hidden = !review;
    if (review) {
      $('revision-focus').textContent = review.next_practice.focus;
      $('revision-answer').value = entry.revision || '';
      $('revision-status').textContent = entry.revisionSavedAt ? '저장됨' : '';
      $('save-revision').disabled = !entry.revision?.trim();
    }
    renderRevisionReceipt();
  }

  function renderResume() {
    resumeEntry = selectedDate === dateKey() ? unfinishedEntry(store.entries, selectedDate) : null;
    $('resume-panel').hidden = !resumeEntry;
    if (!resumeEntry) return;
    $('resume-meta').textContent = `${parseDate(resumeEntry.date).toLocaleDateString('ko-KR', {month:'long',day:'numeric'})}에 쓰던 글`;
    $('resume-excerpt').textContent = resumeEntry.answers.filter(Boolean).join(' ').slice(0,180);
  }

  function renderRecall() {
    const previous = recallForDate(learningHistory, store.recalls, selectedDate);
    // A returning writer sees one next action; older drafts remain in history.
    $('recall-panel').hidden = !previous || Boolean(resumeEntry);
    if (!previous) return;
    const key = `${selectedDate}:${previous.id}`;
    if (recallId !== key) { $('recall-panel').open = false; $('recall-reference').open = false; }
    recallId = key;
    $('recall-focus').textContent = previous.review.next_practice.focus;
    $('recall-question').textContent = previous.review.next_practice.question;
    $('recall-answer').dataset.recallKey = key;
    $('recall-answer').value = typeof store.recalls[key] === 'string' ? store.recalls[key] : '';
    const correction = previous.review.corrections?.[0];
    $('recall-original').textContent = correction?.original || '';
    $('recall-suggestion').textContent = correction?.improved || previous.review.next_practice.hint || '';
    $('recall-reference-label').textContent = `${previous.date} 피드백 · AI 제안`;
    $('recall-status').textContent = $('recall-answer').value ? '한 문장 복습 저장됨' : '';
  }

  function renderComparison(container, pair) {
    const previous = comparisonValues.get(container);
    if (previous?.before === pair.before && previous?.after === pair.after) return;
    comparisonValues.set(container, { before: pair.before, after: pair.after });
    container.replaceChildren();
    const spread = textNode(container, 'div', '', 'comparison-pair');
    for (const [label, value] of [['처음 쓴 글', pair.before], ['내가 다시 쓴 글', pair.after]]) {
      const side = textNode(spread, 'section', '');
      textNode(side, 'h4', label);
      const prose = textNode(side, 'p', value, 'comparison-prose'); prose.lang = 'en';
      prose.tabIndex = 0; prose.setAttribute('role', 'region'); prose.setAttribute('aria-label', label);
    }
  }

  function renderRevisionReceipt() {
    const pair = revisionPair(entry);
    $('revision-receipt').hidden = !pair;
    if (pair) renderComparison($('receipt-comparison'), pair);
  }

  function renderNotebook() {
    const days = practiceWeek(store.entries, store.recalls, dateKey());
    const written = days.filter(day => day.written).length, recalled = days.filter(day => day.recalled).length;
    const revised = Object.values(store.entries).filter(saved => saved.date >= days[0].date && saved.date <= dateKey() && revisionPair(saved)).length;
    $('practice-summary').hidden = !written && !recalled;
    $('practice-count').textContent = [`${written}일치 작문`, revised ? `수정본 ${revised}편` : '', recalled ? `복습 ${recalled}일` : ''].filter(Boolean).join(' · ');
    $('practice-days').replaceChildren();
    days.forEach(day => {
      const item = textNode($('practice-days'), 'li', '');
      item.classList.toggle('has-practice', day.written || day.recalled);
      const time = textNode(item, 'time', parseDate(day.date).toLocaleDateString('ko-KR',{weekday:'short'})); time.dateTime = day.date;
      textNode(item, 'span', parseDate(day.date).getDate(), 'practice-day');
      const state = day.revised ? '다시 씀' : day.written ? '작성' : day.recalled ? '복습' : '—';
      textNode(item, 'span', state, 'practice-state');
      item.setAttribute('aria-label', `${day.date} ${state === '—' ? '기록 없음' : state}`);
      if (day.date === dateKey()) item.setAttribute('aria-current','date');
    });
    const pairs = Object.values(store.entries).filter(saved => saved.date <= dateKey()).map(revisionPair).filter(Boolean).sort((a,b) => b.date.localeCompare(a.date));
    const corrections = learningHistory.filter(record => record.date <= dateKey()).flatMap(record => (record.review?.corrections || []).map(correction => ({...correction,date:record.date})));
    const seen = new Set(), unique = corrections.filter(correction => { if (seen.has(correction.improved)) return false; seen.add(correction.improved); return true; });
    $('sentence-notebook').hidden = !pairs.length && !unique.length;
    $('notebook-comparison').hidden = !pairs.length;
    $('notebook-date').textContent = pairs[0]?.date || '';
    $('sentence-notebook-title').textContent = pairs.length ? '내 문장의 변화' : '내 글에서 모은 표현';
    if (pairs.length) renderComparison($('notebook-comparison'), pairs[0]);
    $('sentence-collection').hidden = !unique.length;
    $('sentence-count').textContent = `${unique.length}개`;
    $('sentence-list').replaceChildren();
    unique.slice(0,12).forEach(correction => {
      const row = textNode($('sentence-list'), 'article', '', 'saved-expression');
      textNode(row, 'p', correction.improved, 'expression-text').lang = 'en';
      textNode(row, 'p', correction.reason, 'expression-reason');
      textNode(row, 'p', `${correction.date} · AI 제안`, 'expression-date');
    });
    if (unique.length > 12) textNode($('sentence-list'), 'p', '최근 12개 표현 · 이전 표현은 해당 글의 피드백에서 볼 수 있어요.', 'progress-note');
  }

  async function connectCoach() {
    try {
      const response = await fetch('/api/status', { signal: AbortSignal.timeout(5000) });
      if (!response.ok) throw new Error('offline');
      coachAvailable = (await response.json()).available === true;
      const history = await fetch('/api/history', { signal: AbortSignal.timeout(5000) });
      if (history.ok) learningHistory = (await history.json()).history || [];
    } catch { coachAvailable = false; }
    coachChecked = true;
    renderCoach();
    renderRecall();
    renderLearningProgress($('history-progress'));
    renderNotebook();
  }

  function route() {
    const history = location.hash === '#history';
    $('write-view').hidden = history;
    $('history-view').hidden = !history;
    $('stage-write').classList.remove('active');
    document.querySelectorAll('[data-stage-target]').forEach(button => button.setAttribute('aria-pressed', String(!history && button.dataset.stageTarget === stage)));
    $('nav-history').classList.toggle('active', history);
    $('stage-write').removeAttribute('aria-current');
    $('stage-choose').removeAttribute('aria-current');
    $('nav-history').removeAttribute('aria-current');
    $(history ? 'nav-history' : stage === 'choose' ? 'stage-choose' : 'stage-write').setAttribute('aria-current', 'page');
    syncToday();
    if (history) {
      persist();
      renderHistory();
    }
    renderSide();
  }

  function goToday() {
    openEntry(dateKey());
    location.hash = 'write';
    route();
    setStage(entry.completed ? 'review' : 'write');
    window.scrollTo({ top: 0 });
  }

  function changeDate(date) {
    if (!validDate(date) || date > dateKey()) {
      $('entry-date').value = selectedDate;
      toast('오늘 또는 지난 날짜를 선택해 주세요.');
      return;
    }
    openEntry(date);
    location.hash = 'write';
    route();
  }

  [{ id: 'all', name: '골고루 읽기 · 모든 분야' }, ...CATEGORIES].forEach(t => {
    const option = document.createElement('option');
    option.value = t.id;
    option.textContent = t.name;
    $('category-select').append(option);
  });
  loadStore();
  for (const prompt of [FREE_TOPIC, ...PROMPT_TOPICS]) {
    const button = textNode($('writing-topics'), 'button', prompt.label || prompt.title);
    button.type = 'button';
    button.value = prompt.id;
    button.setAttribute('aria-controls', 'questions');
    button.addEventListener('click', () => {
      if (topic.id !== prompt.id) openEntry(selectedDate, prompt.id);
      setStage('write', { scroll: false });
      $('answer-0').focus({ preventScroll: true });
    });
  }
  if (user) {
    try {
      const readings = await fetch('/api/readings', { signal: AbortSignal.timeout(20000) });
      if (!readings.ok) throw new Error('읽을거리를 불러오지 못했어요. 새로고침해 주세요.');
      installArticles((await readings.json()).articles);
      const showConflict = (remote, local) => {
        if (document.body.dataset.auth !== 'ready') return;
        conflictId = remote.id;
        const reference = local || remote.value;
        $('conflict-context').textContent = remote.id.startsWith('recall:') ? '지난 표현 복습' : `${reference?.date || ''} · ${TOPICS.find(t => t.id === reference?.topicId)?.title || reference?.topicId || ''}`;
        const prose = value => {
          if (remote.id.startsWith('recall:')) return value?.text || '(비어 있음)';
          const parts = ['작성한 글', value?.answers?.filter(Boolean).join('\n\n') || '(비어 있음)', '고쳐 쓴 글', value?.revision || '(비어 있음)'];
          for (const [field, label] of [['firstSubmission', '처음 작성한 원문'], ['assessmentSubmission', '평가를 요청한 원문']]) {
            if (JSON.stringify(local?.[field]) !== JSON.stringify(remote.value?.[field])) parts.push(label, value?.[field]?.answers?.filter(Boolean).join('\n\n') || '(없음)');
          }
          if (JSON.stringify(local?.hintsUsed) !== JSON.stringify(remote.value?.hintsUsed)) parts.push('힌트를 본 질문', value?.hintsUsed?.map(i => i + 1).join(', ') || '(없음)');
          return parts.join('\n\n');
        };
        $('conflict-local').textContent = prose(local);
        $('conflict-server').textContent = prose(remote.value);
        $('sync-resolve').hidden = false;
        if (!$('sync-conflict').open) {
          $('sync-conflict').showModal();
          $('conflict-title').focus({ preventScroll: true });
          $('sync-conflict').scrollTop = 0;
          $('sync-conflict').querySelector('.conflict-options').scrollTop = 0;
        }
      };
      cloudNotebook = new CloudNotebook(STORAGE_KEY, {
        read: () => store,
        apply: (id, value) => {
          if (id.startsWith('recall:')) { store.recalls[id.slice(7)] = value?.text || ''; if (entry) renderRecall(); }
          else {
            if (value) { store.entries[id] = value; store.lastTopic[value.date] = value.topicId; } else delete store.entries[id];
            if (entry && keyFor(entry.date, entry.topicId) === id) openEntry(entry.date, entry.topicId);
          }
        },
        status: message => { $('save-status').textContent = message; },
        conflict: showConflict
      });
      const lastTopicOnDevice = { ...store.lastTopic };
      await cloudNotebook.load();
      Object.assign(store.lastTopic, lastTopicOnDevice);
      $('sync-resolve').addEventListener('click', () => { const [id, remote] = cloudNotebook.blocked.entries().next().value || []; if (id) showConflict(remote, cloudNotebook.records().get(id)); });
      for (const [id, useServer] of [['conflict-use-server', true], ['conflict-use-local', false]]) $(id).addEventListener('click', () => {
        cloudNotebook.resolve(conflictId, useServer); $('sync-conflict').close(); $('sync-resolve').hidden = true; persist();
      });
      $('sign-out').addEventListener('click', async () => { persist(); await cloudNotebook.flush(); await signOut(); });
      $('export-data').addEventListener('click', async () => {
        $('export-data').disabled = true;
        try {
          await cloudNotebook.flush();
          let serverData, serverAvailable = false;
          try {
            const response = await fetch('/api/export', { signal: AbortSignal.timeout(20000) });
            if (response.ok) { serverData = await response.json(); serverAvailable = true; }
          } catch {}
          const backup = { format: 'one-page-backup-v1', exportedAt: new Date().toISOString(), server: serverData || null, deviceNotebook: { ...store, category }, hasPendingChanges: cloudNotebook.pending };
          const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })), link = document.createElement('a');
          link.href = url; link.download = `one-page-${dateKey()}.json`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
          $('account-status').textContent = serverAvailable ? '서버 기록과 이 기기의 초안을 함께 내려받았어요.' : '서버 연결이 안 되어 이 기기의 초안만 내려받았어요.';
        } catch { $('account-status').textContent = '내려받기를 완료하지 못했어요. 다시 시도해 주세요.'; }
        finally { $('export-data').disabled = false; }
      });
    } catch { showStartupError(); return; }
  }
  document.body.dataset.auth = 'ready';
  startDaily(fetch);
  openEntry(selectedDate);
  cloudNotebook?.schedule(0);
  route();
  // On a desktop the page opens ready to type; phones keep the keyboard closed.
  if (stage === 'write' && location.hash !== '#history' && matchMedia('(hover:hover) and (min-width:761px)').matches) $('answer-0').focus({ preventScroll: true });
  document.querySelectorAll('[data-stage-target]').forEach(button => button.addEventListener('click', () => { location.hash = 'write'; route(); persist(); setStage(button.dataset.stageTarget); }));
  $('category-select').addEventListener('change', event => {
    category = event.target.value;
    renderTopicChoices();
    persist();
  });
  $('toggle-reading').addEventListener('click', () => {
    readerCollapsed = !readerCollapsed;
    setStage('write', { scroll: false });
    if (readerCollapsed) $('answer-0').focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  });
  $('nav-today').addEventListener('click', event => { event.preventDefault(); goToday(); });
  $('mode-free').addEventListener('click', () => {
    if (topic !== FREE_TOPIC) openEntry(selectedDate, FREE_TOPIC.id);
    setStage('write', { scroll: false });
    $('answer-0').focus({ preventScroll: true });
  });
  $('strip-more').addEventListener('click', () => $('stage-choose').click());
  $('topic-select').addEventListener('change', event => {
    openEntry(selectedDate, event.target.value);
    setStage(topic.article && !hasText(entry) ? 'read' : 'write');
  });
  $('entry-date').addEventListener('change', event => changeDate(event.target.value));
  $('resume-writing').addEventListener('click', () => { if (resumeEntry) { openEntry(resumeEntry.date, resumeEntry.topicId); setStage('write'); $('answer-0').focus(); } });
  $('review-back').addEventListener('click', () => setStage('write'));
  $('more-question').addEventListener('click', () => {
    entry.visibleQuestions = Math.min(4, (entry.visibleQuestions || 1) + 1);
    renderQuestions(); updateCounts(); persist();
    $(`answer-${entry.visibleQuestions - 1}`).focus();
  });
  document.querySelector('.brand').addEventListener('click', goToday);
  $('complete-button').addEventListener('click', () => {
    if (!hasText(entry) || coachBusy) return;
    entry.completed = true;
    entry.updatedAt = new Date().toISOString();
    if (!entry.firstSubmission) {
      entry.firstSubmission = { answers: [...entry.answers], submittedAt: entry.updatedAt, hintsUsed: [...entry.hintsUsed], ...(topic.article ? { articleId: topic.article.id, articleVersion: topic.article.version } : {}) };
    }
    const saved = persist();
    updateCounts();
    setStage('review');
    if (!saved) toast('자동저장 실패 · 글을 내려받아 주세요.');
    requestReview();
  });
  $('review-button').addEventListener('click', requestReview);
  async function requestReview() {
    const currentId = keyFor(selectedDate, topic.id);
    if (assessments.has(currentId) || learningHistory.some(record => record.id === currentId)) return;
    if (!coachAvailable || coachBusy || (!entry.completed && !entry.assessmentSubmission)) return;
    const candidate = entry.assessmentSubmission?.answers || entry.answers;
    if (candidate.some(answer => answer.length > 10000) || candidate.map(answer => answer.trim()).filter(Boolean).join('\n\n').length > 18000) {
      $('coach-status').classList.add('is-error');
      $('coach-status').textContent = '평가할 글을 답변당 10,000자, 전체 18,000자 이하로 줄여 주세요. 평가용 원문은 아직 고정하지 않았어요.';
      return;
    }
    if (candidate.reduce((total, answer) => total + wordCount(answer), 0) < 5) return;
    if (!entry.assessmentSubmission) {
      entry.assessmentSubmission = { answers: [...entry.answers], title: topic.title, submittedAt: new Date().toISOString(), hintsUsed: [...entry.hintsUsed], ...(topic.article ? { articleId: topic.article.id, articleVersion: topic.article.version } : {}) };
      persist();
    }
    const target = { date: selectedDate, topicId: topic.id, title: entry.assessmentSubmission.title || topic.title, answers: [...entry.assessmentSubmission.answers], hintsUsed: [...entry.assessmentSubmission.hintsUsed] };
    if (entry.assessmentSubmission.articleId) {
      target.articleId = entry.assessmentSubmission.articleId;
      target.articleVersion = entry.assessmentSubmission.articleVersion;
    }
    coachBusy = true;
    $('coach-status').classList.remove('is-error');
    $('coach-status').textContent = '피드백을 만드는 중…';
    renderCoach();
    try {
      const response = await fetch('/api/coach/review', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(target), signal: AbortSignal.timeout(240000) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || '평가를 완료하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
      assessments.set(result.entryId, result);
      learningHistory = result.history || learningHistory;
    } catch (error) {
      if (currentId !== keyFor(selectedDate, topic.id)) return;
      $('coach-status').classList.add('is-error');
      $('coach-status').textContent = error.name === 'TimeoutError' ? '평가가 오래 걸리고 있어요. 새로고침하면 완료된 평가를 확인할 수 있어요.' : error.message === 'Failed to fetch' ? '코치와 연결하지 못했어요. 작성한 글은 그대로 보존돼요.' : error.message;
    } finally { coachBusy = false; renderCoach(); renderRecall(); }
  }
  $('download-button').addEventListener('click', () => {
    if (!hasText(entry)) return;
    let content = `${topic.title}\n${selectedDate} · ${countEntry(entry)} words\n\n${entry.answers.filter(a => a.trim()).join('\n\n')}\n`;
    if (topic.article) content += `\n--- 연결된 읽을거리 · 학습용 재구성 ---\n분야: ${CATEGORIES.find(c => c.id === topic.category).name}\n${topic.article.paragraphs.join('\n\n')}\n출처: ${topic.article.source.publisher}\n${topic.article.source.url}\n읽기 자료: ${topic.article.id} v${topic.article.version}\n`;
    if (entry.firstSubmission) {
      content += `\n--- 첫 완료 시 원문 (비교용) ---\n${entry.firstSubmission.answers.filter(a => a.trim()).join('\n\n')}\n\n첫 완료 시 힌트를 연 질문: ${entry.firstSubmission.hintsUsed.map(i => i + 1).join(', ') || '없음'}\n`;
    }
    if (entry.assessmentSubmission) content += `\n--- AI 평가 요청 시 원문 ---\n${entry.assessmentSubmission.answers.filter(a => a.trim()).join('\n\n')}\n`;
    if (entry.revision?.trim()) content += `\n--- 피드백 후 고쳐 쓴 문장 ---\n${entry.revision.trim()}\n`;
    const url = URL.createObjectURL(new Blob(['\uFEFF', content], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `one-page-${selectedDate}-${topic.id}.txt`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('내려받았어요.');
  });
  window.addEventListener('beforeprint', renderProse);
  window.addEventListener('hashchange', route);
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') persist(); });
  let revisionSaveTimer;
  async function saveRevision(target, content) {
    if (!content.trim()) return;
    const id = keyFor(target.date, target.topicId);
    try {
      const response = await fetch('/api/coach/revision', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ entryId: id, content }), signal: AbortSignal.timeout(10000) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (target.revision === content) {
        target.revisionSavedAt = result.updatedAt; persist();
        if (target === entry) { $('revision-status').textContent = '저장됨'; renderRevisionReceipt(); }
      }
    } catch { if (target === entry) $('revision-status').textContent = '브라우저에 저장됨 · 서버 연결 대기 중'; }
  }
  $('revision-answer').addEventListener('input', event => {
    entry.revision = event.target.value; entry.revisionSavedAt = null;
    renderRevisionReceipt();
    const saved = persist();
    $('revision-status').textContent = saved ? '저장 중…' : '저장 공간을 확인해 주세요.';
    clearTimeout(revisionSaveTimer);
    if (saved) revisionSaveTimer = setTimeout(() => saveRevision(entry, entry.revision), 650);
  });
  $('revision-answer').addEventListener('blur', () => {
    clearTimeout(revisionSaveTimer);
    if (entry.revision?.trim() && !entry.revisionSavedAt) saveRevision(entry, entry.revision);
  });
  $('recall-answer').addEventListener('input', event => { const key = event.target.dataset.recallKey; if (key) { store.recalls[key] = event.target.value; $('recall-status').textContent = persist() ? '한 문장 복습 저장됨' : '브라우저 저장 안 됨'; } });
  connectDiscovery({ installArticles, currentTopic: () => topic.id, openArticle: article => { category = 'all'; openEntry(selectedDate, article.id); location.hash = 'write'; route(); setStage('read'); } });
  connectCoach();
})();
