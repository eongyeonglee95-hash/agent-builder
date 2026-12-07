'use strict';
import { READING_ARTICLES, READING_CATEGORIES } from './reading-catalog.mjs';
import { connectDiscovery } from './discovery.js';

(() => {
  const ARTICLE_TOPICS = READING_ARTICLES.map(article => ({ id: article.id, name: article.titleKo, title: article.title, category: article.category, description: article.promptKo, questions: article.questions, article }));
  const TOPICS = [...ARTICLE_TOPICS, ...window.WRITING_TOPICS.map(t => ({ ...t, category: 'daily' }))];
  const CATEGORIES = [...READING_CATEGORIES, { id: 'daily', name: '내 일상 · 자유 작문' }];
  const STORAGE_KEY = 'one-page-english.v1';
  const $ = id => document.getElementById(id);
  const kinds = ['기본 질문 · 가볍게 시작하기', '연결 질문 · 경험 떠올리기', '연결 질문 · 생각 넓혀보기', '연결 질문 · 한 걸음 더'];
  const dateKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const parseDate = value => new Date(`${value}T12:00:00`);
  const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parseDate(value).valueOf()) && dateKey(parseDate(value)) === value;
  const wordCount = value => (value.match(/[A-Za-z]+(?:['’\-][A-Za-z]+)*/g) || []).length;
  const hasText = entry => entry.answers.some(answer => answer.trim());
  const countEntry = entry => entry.answers.reduce((total, answer) => total + wordCount(answer), 0);
  const keyFor = (date, topicId) => `${date}:${topicId}`;
  let selectedDate = dateKey();
  let topic = TOPICS[0];
  let entry;
  let preview = false;
  let showKorean = true;
  let category = 'all';
  let store = { version: 1, entries: {}, lastTopic: {}, catalog: [], recalls: {} };
  let stage = 'write';
  let readerCollapsed = false;
  let storageHealthy = true;
  let saveTimer;
  let toastTimer;
  let coachAvailable = false;
  let coachBusy = false;
  let learningHistory = [];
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
    $('back-to-reading').hidden = !topic.article || !readerCollapsed;
    $('stage-write').classList.remove('active');
    renderRecall();
    if (stage === 'read') $('reading-details').open = true;
    if (stage === 'review') renderCoach();
    if (scroll) window.scrollTo({ top: 0 });
  }

  function storageError(message) {
    storageHealthy = false;
    $('storage-error').textContent = message;
    $('storage-error').hidden = false;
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
      showKorean = parsed.showKorean !== false;
      if (parsed.category === 'all' || CATEGORIES.some(c => c.id === parsed.category)) category = parsed.category;
    } catch {
      storageError('저장된 글을 읽을 수 없어요. 기존 저장 데이터는 덮어쓰지 않습니다. 지금 쓰는 글은 내려받아 보관해 주세요.');
    }
  }

  function persist() {
    clearTimeout(saveTimer);
    if (!storageHealthy) return false;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...store, showKorean, category }));
      $('save-status').textContent = hasText(entry) ? '저장됨' : '자동저장';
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
    const epoch = Date.UTC(2026, 11, 7);
    const d = parseDate(date);
    const offset = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - epoch) / 86400000);
    const choices = category === 'all' ? ARTICLE_TOPICS : TOPICS.filter(t => t.category === category);
    return choices[((offset % choices.length) + choices.length) % choices.length];
  }

  function openEntry(date, topicId) {
    if (entry) persist();
    selectedDate = date;
    const savedId = store.lastTopic[date];
    const saved = store.entries[keyFor(date, savedId)];
    const savedTopic = TOPICS.find(t => t.id === savedId);
    const preferredId = topicId || ((savedTopic?.article || (saved && hasText(saved))) ? savedId : null);
    topic = TOPICS.find(t => t.id === preferredId && (topicId || category === 'all' || t.category === category)) || defaultTopic(date);
    if (category !== 'all' && topic.category !== category) category = 'all';
    const key = keyFor(date, topic.id);
    entry = store.entries[key] || { date, topicId: topic.id, answers: ['', '', '', ''], completed: false, updatedAt: null, firstSubmission: null, assessmentSubmission: null, hintsUsed: [] };
    store.entries[key] = entry;
    store.lastTopic[date] = topic.id;
    readerCollapsed = false;
    $('entry-date').value = date;
    $('session-date').textContent = parseDate(date).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });
    $('entry-date').max = dateKey();
    $('next-day').disabled = date >= dateKey();
    $('paper-date').textContent = parseDate(date).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });
    $('topic-title').textContent = topic.title;
    $('topic-description').textContent = topic.description;
    renderTopicChoices();
    renderReading();
    $('show-korean').checked = showKorean;
    renderQuestions();
    updateCounts();
    renderProse();
    setPreview(preview);
    if (!coachBusy) $('coach-status').classList.remove('is-error');
    renderCoach();
    renderRecall();
    setStage(entry.completed ? 'review' : 'write', { scroll: false });
    persist();
  }

  function renderTopicChoices() {
    $('category-select').value = category;
    $('topic-select').replaceChildren();
    for (const group of CATEGORIES.filter(c => category === 'all' || c.id === category)) {
      const optgroup = document.createElement('optgroup');
      optgroup.label = group.name;
      TOPICS.filter(t => t.category === group.id).forEach(t => {
        const option = textNode(optgroup, 'option', t.name);
        option.value = t.id;
      });
      $('topic-select').append(optgroup);
    }
    $('topic-select').value = topic.id;
  }

  function renderReading() {
    const article = topic.article;
    $('reading-panel').hidden = !article;
    $('back-to-reading').hidden = !article;
    $('writing-category').textContent = CATEGORIES.find(c => c.id === topic.category).name;
    if (!article) return;
    $('reading-details').open = true;
    $('reading-title').textContent = article.title;
    const words = wordCount(article.paragraphs.join(' '));
    $('reading-meta').textContent = `${CATEGORIES.find(c => c.id === article.category).name} · ${words} words · 약 ${Math.max(1, Math.ceil(words / 65))}분 읽기`;
    $('reading-body').replaceChildren();
    article.paragraphs.forEach(paragraph => textNode($('reading-body'), 'p', paragraph));
    $('reading-summary').textContent = article.summaryKo;
    document.querySelector('.reading-translation').open = false;
    $('reading-vocabulary').replaceChildren();
    article.vocabulary.forEach(([expression, meaning]) => {
      const group = textNode($('reading-vocabulary'), 'div', '');
      textNode(group, 'dt', expression).lang = 'en';
      textNode(group, 'dd', meaning);
    });
    $('reading-source').href = article.source.url;
    $('reading-source').textContent = `${article.source.publisher} · ${article.source.title} (원문, 새 탭)`;
    $('reading-source-date').textContent = article.source.publishedAt ? ` · ${article.source.publishedAt}` : '';
  }

  function renderQuestions() {
    $('questions').replaceChildren();
    entry.visibleQuestions = Math.max(entry.visibleQuestions || 1, entry.answers.reduce((n, answer, i) => answer.trim() ? i + 1 : n, 1));
    topic.questions.forEach(([english, korean, hint], index) => {
      const section = document.createElement('section');
      section.className = 'question';
      section.hidden = index >= entry.visibleQuestions;
      // Only static authored strings are used in this structure. User writing is assigned with .value/textContent.
      section.innerHTML = `<div class="question-label"><span class="question-number" aria-hidden="true">${index + 1}.</span><label for="answer-${index}"><span lang="en"></span><span class="korean"></span></label></div><div class="answer-meta"><span class="question-kind"></span><span id="count-${index}" class="answer-count">0 words</span></div><textarea id="answer-${index}" lang="en" spellcheck="true" maxlength="20000" aria-describedby="count-${index}" placeholder="Start with a thought…"></textarea><details class="hint"><summary><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>막힐 때, 첫 문장 힌트</summary><p><span lang="en"></span><span class="hint-description">이 문장을 나의 이야기로 이어 써보세요.</span></p></details>`;
      section.querySelector('label span[lang=en]').textContent = english;
      section.querySelector('.korean').textContent = korean;
      section.querySelector('.korean').hidden = !showKorean;
      section.querySelector('.question-kind').textContent = kinds[index];
      section.querySelector('.hint p span[lang=en]').textContent = hint;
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
      section.querySelector('details').addEventListener('toggle', event => {
        if (event.target.open && !entry.hintsUsed.includes(index)) {
          entry.hintsUsed.push(index);
          persist();
        }
      });
      $('questions').append(section);
    });
  }

  function updateCounts() {
    const count = countEntry(entry);
    const answered = entry.answers.filter(answer => answer.trim()).length;
    entry.answers.forEach((answer, index) => {
      $(`count-${index}`).textContent = `${wordCount(answer)} words`;
    });
    $('word-count').textContent = count;
    $('word-progress').value = Math.min(3, entry.answers.join(' ').split(/[.!?]+/).filter(s => /[a-z]/i.test(s)).length);
    $('word-progress').setAttribute('aria-valuetext', `${count}단어`);
    $('answered-count').textContent = answered > 1 ? `${answered}개 답변` : '';
    $('goal-message').textContent = '세 문장부터';
    $('count-note').textContent = /[가-힣]/.test(entry.answers.join(' ')) ? '한국어 메모는 단어 수에서 제외돼요.' : '';
    $('complete-button').disabled = !hasText(entry) || entry.completed;
    $('complete-button').firstChild.textContent = entry.completed ? '작성 완료' : '오늘 글 마치기';
    $('completion-label').hidden = !entry.completed;
    $('download-button').disabled = !hasText(entry);
    $('print-button').disabled = !hasText(entry);
    $('history-count').textContent = Object.values(store.entries).filter(hasText).length;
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

  function setPreview(value) {
    preview = value;
    renderProse();
    $('questions').hidden = value;
    $('more-question').hidden = value || entry.visibleQuestions >= 4;
    $('prose-view').hidden = !value;
    $('paper').classList.toggle('reading', value);
    $('edit-button').classList.toggle('selected', !value);
    $('preview-button').classList.toggle('selected', value);
    $('edit-button').setAttribute('aria-pressed', String(!value));
    $('preview-button').setAttribute('aria-pressed', String(value));
  }

  function animatePaper() {
    $('paper').classList.remove('view-enter');
    requestAnimationFrame(() => $('paper').classList.add('view-enter'));
  }

  function renderHistory() {
    const container = $('history-list');
    container.replaceChildren();
    const entries = Object.values(store.entries).filter(hasText).sort((a, b) => b.date.localeCompare(a.date) || (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    if (!entries.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-history';
      empty.innerHTML = '<h2>나의 첫 페이지가 될 곳.</h2><p>오늘 한 문장만 써보세요.<br>입력한 글이 날짜별로 여기에 모여요.</p><button class="primary-button">첫 문장 쓰기</button>';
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
      detail.textContent = `${entryTopic.name} · ${countEntry(saved)} words`;
      title.append(strong, detail);
      const status = document.createElement('span');
      status.className = `entry-state${saved.completed ? ' completed' : ''}`;
      status.textContent = saved.completed ? '작성 완료' : '이어서 쓰기';
      button.append(time, title, status);
      button.addEventListener('click', () => {
        openEntry(saved.date, saved.topicId);
        location.hash = 'write';
        route();
        $('topic-title').scrollIntoView({ block: 'start' });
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
    textNode(container, container.id === 'history-progress' ? 'h2' : 'h3', '쌓이는 학습 기록');
    textNode(container, 'p', '짧은 글은 표현 연습으로 기록해요. 점수는 30단어 이상인 원문에만 남기며, 주제·분량·힌트 사용을 함께 비교해야 해요.', 'progress-note');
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
    $('review-button').textContent = coachBusy ? '코치가 살펴보는 중…' : review ? '피드백 완료' : '피드백 받기';
    if (!coachBusy && !$('coach-status').classList.contains('is-error')) {
      $('coach-status').textContent = !coachAvailable ? '코치 연결을 기다리고 있어요. 작문과 저장은 계속 사용할 수 있어요.' : review ? '평가를 요청한 원문을 기준으로 읽었어요. 이후 수정한 글과 따로 보관돼요.' : !entry.completed && !entry.assessmentSubmission ? '글을 마친 뒤 원문 평가를 요청해 보세요.' : originalWords < 5 ? '영어 다섯 단어 이상 쓰면 표현 피드백을 받을 수 있어요.' : '원문이 준비됐어요. 이전 기록이 있다면 함께 참고할게요.';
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
      textNode(result, 'h3', '계속 가져가면 좋은 점');
      const strengths = textNode(result, 'ul', '', 'review-list');
      review.strengths.slice(0, 1).forEach(strength => textNode(strengths, 'li', strength));
      if (review.corrections.length) textNode(result, 'h3', '다시 써보면 좋은 문장');
      review.corrections.slice(0, 2).forEach(correction => {
        const block = textNode(result, 'div', '', 'correction');
        textNode(block, 'p', correction.original, 'original').lang = 'en';
        textNode(block, 'p', correction.improved, 'improved').lang = 'en';
        textNode(block, 'p', correction.reason, 'reason');
      });
      const evidence = textNode(result, 'details', '', 'review-details');
      textNode(evidence, 'summary', '평가 근거 · 이전 글');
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
    renderLearningProgress($('coach-progress'));
  }

  function renderRecall() {
    const previous = learningHistory.find(record => record.date < selectedDate && record.review?.next_practice?.question);
    $('recall-panel').hidden = !previous;
    if (!previous) return;
    const key = `${selectedDate}:${previous.id}`;
    $('recall-question').textContent = previous.review.next_practice.question;
    $('recall-answer').dataset.recallKey = key;
    $('recall-answer').value = typeof store.recalls[key] === 'string' ? store.recalls[key] : '';
    $('recall-status').textContent = $('recall-answer').value ? '저장됨' : '';
  }

  async function connectCoach() {
    try {
      const response = await fetch('/api/status', { signal: AbortSignal.timeout(5000) });
      if (!response.ok) throw new Error('offline');
      coachAvailable = (await response.json()).available === true;
      const history = await fetch('/api/history', { signal: AbortSignal.timeout(5000) });
      if (history.ok) learningHistory = (await history.json()).history || [];
    } catch { coachAvailable = false; }
    renderCoach();
    renderRecall();
    renderLearningProgress($('history-progress'));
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
    if (history) {
      persist();
      renderHistory();
    }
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
    animatePaper();
  }

  [{ id: 'all', name: '골고루 읽기 · 모든 분야' }, ...CATEGORIES].forEach(t => {
    const option = document.createElement('option');
    option.value = t.id;
    option.textContent = t.name;
    $('category-select').append(option);
  });
  loadStore();
  openEntry(selectedDate);
  route();
  document.querySelectorAll('[data-stage-target]').forEach(button => button.addEventListener('click', () => { location.hash = 'write'; route(); persist(); setStage(button.dataset.stageTarget); }));
  $('open-local-reading').addEventListener('click', () => setStage(topic.article ? 'read' : 'write'));
  $('category-select').addEventListener('change', event => {
    category = event.target.value;
    openEntry(selectedDate);
    animatePaper();
  });
  $('start-writing').addEventListener('click', () => {
    readerCollapsed = true;
    setStage('write');
    setPreview(false);
    $('answer-0').focus({ preventScroll: true });
    $('paper').scrollIntoView({ block: 'start' });
  });
  $('back-to-reading').addEventListener('click', () => {
    setStage('read');
    $('reading-details').open = true;
    $('reading-details').querySelector('summary').focus({ preventScroll: true });
    $('reading-panel').scrollIntoView({ block: 'start' });
  });
  $('topic-select').addEventListener('change', event => {
    openEntry(selectedDate, event.target.value);
    setStage(topic.article && !hasText(entry) ? 'read' : 'write');
    animatePaper();
  });
  $('entry-date').addEventListener('change', event => changeDate(event.target.value));
  $('previous-day').addEventListener('click', () => { const d = parseDate(selectedDate); d.setDate(d.getDate() - 1); changeDate(dateKey(d)); });
  $('next-day').addEventListener('click', () => { const d = parseDate(selectedDate); d.setDate(d.getDate() + 1); changeDate(dateKey(d)); });
  $('today-button').addEventListener('click', goToday);
  $('back-to-today').addEventListener('click', goToday);
  $('review-back').addEventListener('click', () => setStage('write'));
  $('more-question').addEventListener('click', () => {
    entry.visibleQuestions = Math.min(4, (entry.visibleQuestions || 1) + 1);
    renderQuestions(); updateCounts(); setPreview(false); persist();
    $(`answer-${entry.visibleQuestions - 1}`).focus();
  });
  document.querySelector('.brand').addEventListener('click', goToday);
  $('edit-button').addEventListener('click', () => { setPreview(false); animatePaper(); });
  $('preview-button').addEventListener('click', () => { persist(); setPreview(true); animatePaper(); });
  $('show-korean').addEventListener('change', event => {
    showKorean = event.target.checked;
    document.querySelectorAll('.korean').forEach(el => { el.hidden = !showKorean; });
    persist();
  });
  document.querySelectorAll('#step-list a').forEach((link, index) => {
    link.addEventListener('click', event => {
      event.preventDefault();
      location.hash = 'write';
      route();
      setPreview(false);
      $(`answer-${index}`).focus();
    });
  });
  $('complete-button').addEventListener('click', () => {
    if (!hasText(entry)) return;
    entry.completed = true;
    entry.updatedAt = new Date().toISOString();
    if (!entry.firstSubmission) {
      entry.firstSubmission = { answers: [...entry.answers], submittedAt: entry.updatedAt, hintsUsed: [...entry.hintsUsed], ...(topic.article ? { articleId: topic.article.id, articleVersion: topic.article.version } : {}) };
    }
    const saved = persist();
    updateCounts();
    setStage('review');
    if (!saved) toast('자동저장이 안 되어 글을 내려받아 주세요.');
  });
  $('review-button').addEventListener('click', async () => {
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
    $('coach-status').textContent = '원문을 읽고 이전 기록과 함께 살펴보고 있어요. 잠시 기다려 주세요.';
    renderCoach();
    try {
      const response = await fetch('/api/coach/review', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(target), signal: AbortSignal.timeout(240000) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || '평가를 완료하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
      assessments.set(result.entryId, result);
      learningHistory = result.history || learningHistory;
      toast('원문 평가를 남겼어요. 다음 연습을 확인해 보세요.');
    } catch (error) {
      $('coach-status').classList.add('is-error');
      $('coach-status').textContent = error.name === 'TimeoutError' ? '평가가 오래 걸리고 있어요. 새로고침하면 완료된 평가를 확인할 수 있어요.' : error.message === 'Failed to fetch' ? '코치와 연결하지 못했어요. 작성한 글은 그대로 보존돼요.' : error.message;
    } finally { coachBusy = false; renderCoach(); }
  });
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
    toast('글을 텍스트 파일로 내려받았어요.');
  });
  $('print-button').addEventListener('click', () => { renderProse(); persist(); window.print(); });
  window.addEventListener('beforeprint', renderProse);
  window.addEventListener('hashchange', route);
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') persist(); });
  $('revision-answer').addEventListener('input', event => {
    entry.revision = event.target.value; entry.revisionSavedAt = null;
    $('revision-status').textContent = persist() ? '초안 저장됨' : '브라우저 저장 안 됨'; $('save-revision').disabled = !entry.revision.trim();
  });
  $('save-revision').addEventListener('click', async () => {
    const target = entry, id = keyFor(entry.date, entry.topicId), content = entry.revision || '';
    $('save-revision').disabled = true;
    try {
      const response = await fetch('/api/coach/revision', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ entryId: id, content }), signal: AbortSignal.timeout(10000) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (target.revision === content) {
        target.revisionSavedAt = result.updatedAt; persist();
        if (target === entry) $('revision-status').textContent = '고친 문장 저장됨';
      }
    } catch { if (target === entry) $('revision-status').textContent = '서버 저장 실패 · 브라우저 초안은 유지돼요.'; }
    finally { if (target === entry) $('save-revision').disabled = !entry.revision?.trim(); }
  });
  $('recall-answer').addEventListener('input', event => { const key = event.target.dataset.recallKey; if (key) { store.recalls[key] = event.target.value; $('recall-status').textContent = persist() ? '저장됨' : '브라우저 저장 안 됨'; } });
  connectDiscovery({ installArticles, openArticle: article => { category = 'all'; openEntry(selectedDate, article.id); location.hash = 'write'; route(); setStage('read'); } });
  connectCoach();
})();
