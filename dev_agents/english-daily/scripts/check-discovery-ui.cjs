const { chromium, expect } = require(process.argv[2] || '@playwright/test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');

(async () => {
  const base = process.env.TEST_URL || 'http://127.0.0.1:4180';
  const { READING_ARTICLES } = await import('../dist/reading-catalog.mjs');
  const bootstrap = await (await fetch(`${base}/api/discovery`)).json();
  assert.ok(bootstrap.total > 0, 'Collect RSS before this UI check');
  const candidates = [...new Map([...bootstrap.calibration, ...bootstrap.recommendations].map(a => [a.id, a])).values()];
  let preferences = { categories: [], publishers: [], keywords: [], excluded: [], difficulty: 'easy' };
  let history = [], submitted, revision, failPrepare = true, offline = false, pendingRevision, feedbackDelay = 0;
  const lesson = { ...READING_ARTICLES[0], id: 'article-rss-browser-fixture-easy', title: 'Browser verification reading', titleKo: '브라우저 검증용 읽기', candidateId: candidates[0].id };
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  const page = await context.newPage();
  const errors = [];
  const output = path.resolve('.impeccable/review');
  await fs.mkdir(output, { recursive: true });
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/api/**', async route => {
    const request = route.request(), url = new URL(request.url()), body = request.method() === 'POST' ? request.postDataJSON() : null;
    const reply = json => route.fulfill({ json });
    switch (url.pathname) {
      case '/api/status': return reply({ available: true });
      case '/api/history': return reply({ history });
      case '/api/readings': return reply({ articles: [] });
      case '/api/discovery':
        if (offline) return route.abort();
        return reply({ ...bootstrap, preferences, stale: false, calibration: candidates.slice(0, 10), recommendations: candidates.filter(a => a.interest !== -1).slice(0, 3) });
      case '/api/preferences': preferences = body; return reply({ preferences });
      case '/api/feedback': await new Promise(resolve => setTimeout(resolve, feedbackDelay)); Object.assign(candidates.find(a => a.id === body.id), body); return reply({ ok: true });
      case '/api/candidates': {
        const list = candidates.filter(a => (url.searchParams.get('view') !== 'saved' || a.saved) && a.title.toLowerCase().includes((url.searchParams.get('q') || '').toLowerCase()));
        return reply({ articles: list, total: list.length, more: false });
      }
      case '/api/readings/prepare':
        if (failPrepare) return route.fulfill({ status: 422, json: { error: '검증용: 본문을 가져오지 못했어요. 다른 글을 골라주세요.' } });
        return reply({ article: lesson, cached: false });
      case '/api/coach/review': {
        submitted = body;
        const priorDate = new Date(`${body.date}T12:00:00Z`); priorDate.setUTCDate(priorDate.getUTCDate() - 1);
        const review = {
          summary: '검증용 피드백입니다. 사용자 능력 평가가 아닙니다.',
          scores: Object.fromEntries(['grammar', 'vocabulary', 'sentence_variety', 'coherence'].map(key => [key, { score: 3, reason: '검증용 예시' }])),
          strengths: ['검증용 예시'], corrections: Array.from({ length: 3 }, () => ({ original: 'I like walk.', improved: 'I like walking.', reason: '검증용 예시' })),
          next_practice: { focus: '검증용: 좋아하는 활동', question: 'What do you enjoy doing outside?', hint: 'I enjoy…' },
          comparison: { summary: '검증용 비교', comparable: false, reference_ids: [] }, reading_context: { summary: '검증용 출처', reference_ids: [] }
        };
        const record = { id: `${body.date}:${body.topicId}`, date: body.date, title: body.title, words: 40, topicId: body.topicId, review, hintsUsed: [] };
        history = [record, { ...record, id: `${priorDate.toISOString().slice(0, 10)}:small-change`, date: priorDate.toISOString().slice(0, 10) }];
        return reply({ entryId: record.id, review, history });
      }
      case '/api/coach/revision':
        revision = body;
        await new Promise(resolve => { pendingRevision = resolve; });
        return reply({ updatedAt: new Date().toISOString() });
      default: throw new Error(`Unmocked API request: ${url.pathname}`);
    }
  });
  try {
    await page.goto(base);
    await page.click('#stage-choose');
    await expect(page.locator('.article-row')).toHaveCount(3);
    await page.locator('#preferences-panel > summary').click();
    await page.check('input[name=categories][value=psychology]');
    await page.check('input[name=publishers][value=sciencedaily]');
    await page.fill('#preference-keywords', '창의성, AI');
    await page.fill('#preference-excluded', 'war');
    await page.selectOption('#preference-difficulty', 'standard');
    await page.click('#preferences-form [type=submit]');
    await expect(page.locator('#preferences-status')).toHaveText('저장됨');
    assert.deepEqual(preferences.keywords, ['창의성', 'AI']);
    await page.locator('.calibration-panel > summary').click();
    await expect(page.locator('.calibration-choice')).toHaveCount(10);
    await page.locator('.calibration-choice').first().focus();
    for (const selected of ['true', 'false', 'true']) {
      await page.keyboard.press('Space');
      await expect(page.locator('.calibration-choice').first()).toHaveAttribute('aria-pressed', selected);
      await expect(page.locator('.calibration-choice').first()).toBeFocused();
    }
    await page.reload();
    await page.click('#stage-choose');
    await expect(page.locator('input[name=categories][value=psychology]')).toBeChecked();
    assert.equal(await page.inputValue('#preference-difficulty'), 'standard');
    const row = page.locator('.article-row').first();
    await row.getByRole('button', { name: /^영어가 어려워요:/ }).focus();
    await page.keyboard.press('Space');
    await expect(row.getByRole('button', { name: /^영어가 어려워요:/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(row.locator('[data-feedback-action=hard]')).toBeFocused();
    feedbackDelay = 150;
    await page.keyboard.press('Space');
    await page.focus('#article-search');
    await expect(row.locator('[data-feedback-action=hard]')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#article-search')).toBeFocused();
    feedbackDelay = 0;
    await row.locator('[data-feedback-action=hard]').focus();
    await page.keyboard.press('Space');
    await expect(row.locator('[data-feedback-action=hard]')).toHaveAttribute('aria-pressed', 'true');
    await expect(row.locator('[data-feedback-action=hard]')).toBeFocused();
    assert.equal(candidates[0].interest, 1, 'Difficulty feedback must keep the liked topic');
    await row.getByRole('button', { name: /^읽고 싶어요:/ }).click();
    await page.click('[data-discovery-view=saved]');
    await expect(page.locator('.article-row')).toHaveCount(1);
    await page.fill('#article-search', 'no-such-article-xyz');
    await expect(page.locator('.article-row')).toHaveCount(0);
    await page.fill('#article-search', '');
    await expect(page.locator('.article-row')).toHaveCount(1);
    await page.click('.prepare-reading');
    await expect(page.locator('#discovery-error')).toBeVisible();
    assert.equal(await page.getAttribute('body', 'data-stage'), 'choose');
    failPrepare = false;
    await page.click('.prepare-reading');
    await expect(page.locator('#reading-title')).toHaveText(lesson.title);
    assert.equal(await page.isVisible('#discovery-panel'), false);
    await page.click('#start-writing');
    assert.equal(await page.isVisible('#reading-panel'), false);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'answer-0');
    const original = 'I like walking outside because it gives me time to think. Last week I walked with a friend and found a quiet park near my home. Next time I want to try a different route and notice something new.';
    await page.fill('#answer-0', original);
    await page.click('#complete-button');
    await page.click('#review-button');
    await expect(page.locator('#revision-panel')).toBeVisible();
    assert.equal(submitted.articleId, lesson.id);
    assert.equal(await page.locator('.correction').count(), 2);
    assert.equal(await page.isVisible('.score-table'), false);
    await page.fill('#revision-answer', 'I enjoy walking in the park.');
    await page.click('#save-revision');
    await expect.poll(() => Boolean(pendingRevision)).toBe(true);
    await page.fill('#revision-answer', 'I enjoy walking beside the river.');
    pendingRevision(); pendingRevision = null;
    await expect(page.locator('#save-revision')).toBeEnabled();
    await expect(page.locator('#revision-status')).toHaveText('초안 저장됨');
    await page.click('#save-revision');
    await expect.poll(() => Boolean(pendingRevision)).toBe(true);
    pendingRevision(); pendingRevision = null;
    await expect(page.locator('#revision-status')).toHaveText('고친 문장 저장됨');
    assert.equal(revision.content, 'I enjoy walking beside the river.');
    await page.locator('#toast').waitFor({ state: 'hidden' });
    await page.mouse.move(0, 0);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(output, 'revision-desktop.png'), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(output, 'revision-mobile.png'), fullPage: true });
    await page.click('#stage-write');
    await expect(page.locator('#recall-panel')).toBeVisible();
    await page.locator('#recall-panel > summary').click();
    await page.fill('#recall-answer', 'I enjoy exploring new places.');
    await page.reload();
    await page.click('#stage-write');
    await expect(page.locator('#recall-answer')).toHaveValue('I enjoy exploring new places.');
    await page.click('#stage-choose');
    await page.locator('#preferences-panel > summary').click();
    await page.mouse.move(0, 0);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(output, 'preferences-mobile.png'), fullPage: true });
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true, `Preferences overflow: ${width}`);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(output, 'preferences-desktop.png'), fullPage: true });
    assert.equal(await page.locator('.article-summary').filter({ hasText: /Archive Submissions Index Search Calendar/ }).count(), 0);
    const removedId = await page.locator('.article-row').first().getAttribute('data-candidate-id');
    await page.locator('.article-row').first().locator('[data-feedback-action=dislike]').focus();
    await page.keyboard.press('Space');
    await expect(page.locator(`.article-row[data-candidate-id="${removedId}"]`)).toHaveCount(0);
    await expect(page.locator('.article-row').first().locator('[data-feedback-action=dislike]')).toBeFocused();
    await page.click('[data-discovery-view=saved]');
    await expect(page.locator('.article-row')).toHaveCount(1);
    await page.locator('.article-row [data-feedback-action=save]').focus();
    await page.keyboard.press('Space');
    await expect(page.locator('.article-row')).toHaveCount(0);
    await expect(page.locator('[data-discovery-view=saved]')).toBeFocused();
    offline = true;
    await page.reload();
    await page.click('#stage-write');
    assert.equal(await page.inputValue('#answer-0'), original, 'Dynamic lesson draft restores without server catalog');
    await page.click('#stage-review');
    await expect(page.locator('#revision-answer')).toHaveValue('I enjoy walking beside the river.');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('one-page-english.v1')));
    assert.equal(saved.entries[`${submitted.date}:${lesson.id}`].assessmentSubmission.answers[0], original);
    assert.deepEqual(errors, []);
    for (const endpoint of ['preferences', 'feedback', 'feeds/refresh', 'readings/prepare', 'coach/revision']) {
      const result = await context.request.post(`${base}/api/${endpoint}`, { headers: { Origin: 'https://unrelated.example' }, data: {} });
      assert.equal(result.status(), 403);
    }
    console.log(JSON.stringify({ status: 'passed', checks: ['keyboard focus across repeated feedback, removal and explicit navigation', 'publisher navigation omitted', 'preferences and calibration', 'separate interest/difficulty feedback', 'saved/search/empty views', 'source error recovery', 'focused reading and writing', 'two visible corrections', 'revision race and original preservation', 'next-day recall persistence', 'dynamic draft with catalog offline', '320–1440px preferences', 'cross-origin mutation blocked'], live_api_calls: 0 }));
  } finally { if (pendingRevision) pendingRevision(); await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
