const { chromium, expect } = require(process.argv[2] || '@playwright/test');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'Asia/Seoul', reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  let calls = 0, original;
  await page.route('**/api/status', r => r.fulfill({ json: { available: true } }));
  await page.route('**/api/history', r => r.fulfill({ json: { history: [] } }));
  await page.route('**/api/coach/review', r => {
    calls++; original = r.request().postDataJSON();
    return r.fulfill({ json: { entryId: `${original.date}:${original.topicId}`, history: [], review: {
      mode: 'practice', scores: null, summary: '검증용 짧은 글 피드백. 실제 학습자 평가가 아닙니다.', strengths: ['검증용: 산책의 느낌을 설명했어요.'],
      corrections: [{ original: 'I goes for a walk.', improved: 'I go for a walk.', reason: '검증용: I와 go를 함께 써요.' }],
      next_practice: { focus: '검증용: 내 행동을 현재형으로 써보기', question: 'What do you do before work?', hint: 'I go…' }, comparison: { summary: '짧은 글은 점수로 비교하지 않아요.', comparable: false, reference_ids: [] }
    } } });
  });
  await page.route('**/api/coach/revision', r => r.fulfill({ json: { updatedAt: new Date().toISOString() } }));
  try {
    await page.goto(process.env.TEST_URL || 'http://127.0.0.1:4180');
    await expect(page.locator('#reading-panel')).toBeVisible();
    await expect(page.locator('.question:visible')).toHaveCount(1);
    await expect(page.locator('#library-view')).toBeHidden();
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.evaluate(() => document.fonts.check('20px Newsreader')), true);
    await page.screenshot({ path: '.impeccable/review/easy-desktop.png', fullPage: true, animations: 'disabled' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: '.impeccable/review/easy-mobile.png', fullPage: true, animations: 'disabled' });
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    }
    await page.setViewportSize({ width: 320, height: 844 });
    await page.screenshot({ path: '.impeccable/review/easy-320.png', fullPage: true, animations: 'disabled' });
    await page.click('#start-writing');
    await page.evaluate(() => scrollTo(0,0));
    await page.screenshot({ path: '.impeccable/review/easy-focus-mobile.png', fullPage: true, animations: 'disabled' });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await expect(page.locator('#reading-panel')).toBeHidden();
    await expect(page.locator('#answer-0')).toBeFocused();
    const text = 'I goes for a walk. It helps me think. I feel calm afterward.';
    await page.fill('#answer-0', text);
    await page.click('#back-to-reading');
    await expect(page.locator('#reading-panel')).toBeVisible();
    await expect(page.locator('#answer-0')).toHaveValue(text);
    await page.click('#complete-button');
    await expect(page.locator('#review-button')).toBeEnabled();
    await page.click('#review-button');
    await expect(page.locator('#revision-panel')).toBeVisible();
    await expect(page.locator('.score-details')).toHaveCount(0);
    await expect(page.locator('.correction')).toHaveCount(1);
    await page.fill('#revision-answer', 'I go for a walk every morning.');
    await page.click('#save-revision');
    await expect(page.locator('#revision-status')).toHaveText('고친 문장 저장됨');
    await page.locator('#toast').waitFor({state:'hidden'});
    await page.evaluate(() => scrollTo(0,0));
    await page.screenshot({ path: '.impeccable/review/easy-feedback.png', fullPage: true, animations: 'disabled' });
    assert.deepEqual(original.answers, [text, '', '', '']); assert.equal(calls, 1);
    await page.click('#review-back');
    await page.click('#more-question');
    await expect(page.locator('#answer-1')).toBeFocused();
    await page.fill('#answer-1', 'I walked near my home yesterday.');
    await page.reload();
    await expect(page.locator('.question:visible')).toHaveCount(2);
    await expect(page.locator('#answer-1')).toHaveValue('I walked near my home yesterday.');
    for (let i = 2; i < 4; i++) { await page.click('#more-question'); await page.fill(`#answer-${i}`, 'Another saved answer.'); }
    await expect(page.locator('#more-question')).toBeHidden();
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('one-page-english.v1')); for (const e of Object.values(s.entries)) delete e.visibleQuestions; localStorage.setItem('one-page-english.v1', JSON.stringify(s)); });
    await page.reload();
    await expect(page.locator('.question:visible')).toHaveCount(4);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('one-page-english.v1')));
    const e = saved.entries[`${original.date}:${original.topicId}`];
    assert.deepEqual(e.assessmentSubmission.answers, [text, '', '', '']);
    assert.equal(e.revision, 'I go for a walk every morning.');
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ status:'passed', checks:['immediate reading and one question','responsive spread and local font','collapse and restore article','short unscored feedback','revision separate from original','progressive questions and keyboard focus','old four-answer drafts restore'],live_api_calls:0 }));
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exit(1)});
