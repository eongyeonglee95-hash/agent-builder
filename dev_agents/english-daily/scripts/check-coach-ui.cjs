const { chromium } = require(process.argv[2] || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'Asia/Seoul' });
  const page = await context.newPage();
  const screenshots = path.resolve('.impeccable/review');
  await fs.mkdir(screenshots, { recursive: true });
  let calls = 0, submitted, records = [];
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/api/status', route => route.fulfill({ json: { available: true, mode: 'agents-api' } }));
  await page.route('**/api/history', route => route.fulfill({ json: { history: records } }));
  await page.route('**/api/coach/review', async route => {
    calls++;
    submitted = route.request().postDataJSON();
    const oldDate = new Date(submitted.date + 'T12:00:00Z'); oldDate.setUTCDate(oldDate.getUTCDate() - 1);
    const priorId = oldDate.toISOString().slice(0, 10) + ':small-change';
    const review = {
      summary: '검증용 샘플 피드백입니다. 실제 사용자의 영어 평가가 아닙니다.',
      scores: Object.fromEntries(['grammar', 'vocabulary', 'sentence_variety', 'coherence'].map(metric => [metric, { score: 3, reason: '검증용 예시: 의미는 명확하게 전달돼요. 구체적인 장면을 한 문장 더 써보세요.' }])),
      strengths: ['검증용 예시: 자신의 경험을 순서대로 설명했어요.'],
      corrections: [{ original: submitted.answers[0], improved: 'I would like to read a little every evening.', reason: '검증용 예시: 바람을 나타내는 표현을 연습해 보세요.' }],
      next_practice: { focus: '검증용 예시: 과거 경험 한 가지를 구체적으로 써봐요.', question: 'What did you enjoy reading last week?', hint: 'I enjoyed reading… because…' },
      comparison: { summary: '검증용 비교 예시입니다. 서로 다른 조건의 글은 점수만으로 실력 향상을 판단할 수 없어요.', comparable: false, reference_ids: [priorId] }
    };
    const base = { rubricVersion: 'daily-writing-v1', hintsUsed: [], words: 80, review };
    records = [
      { ...base, id: `${submitted.date}:small-change`, date: submitted.date, topicId: 'small-change', title: 'A small change, a better day.' },
      { ...base, id: priorId, date: oldDate.toISOString().slice(0, 10), topicId: 'small-change', title: 'A small change, a better day.' }
    ];
    await new Promise(resolve => setTimeout(resolve, 800));
    await route.fulfill({ json: { entryId: records[0].id, rubricVersion: 'daily-writing-v1', model: 'test-fixture', review, references: [records[1]], history: records } });
  });
  const selectTopic = async id => { await page.click('#stage-choose'); await page.selectOption('#topic-select', id); };
  try {
    await page.goto('http://127.0.0.1:4180');
    await selectTopic('small-change');
    await page.fill('#answer-0', 'I like books.');
    await page.click('#complete-button');
    assert.equal(await page.isDisabled('#review-button'), true);
    const answers = ['I would like to read every evening after work because it helps me relax.', 'Yesterday I read a short story and enjoyed learning about a different place.', 'Reading is important to me because I want to learn something new every day.', 'Tomorrow I will choose a book and read a few pages before going to bed.'];
    await page.click('#stage-write');
    for (let i = 0; i < 4; i++) { if (i) await page.click('#more-question'); await page.fill(`#answer-${i}`, answers[i]); }
    await page.click('#complete-button');
    await page.click('#review-button');
    await selectTopic('quiet-place');
    await page.waitForTimeout(1200);
    assert.equal(await page.isVisible('#coach-result'), false, 'Late results must not be attached to a different topic');
    await selectTopic('small-change');
    await page.click('#stage-review');
    assert.equal(await page.isVisible('#coach-result'), true);
    assert.deepEqual(submitted.answers, answers);
    assert.equal(calls, 1);
    assert.equal(await page.isDisabled('#review-button'), true);
    assert.equal(await page.locator('.score-table tr').count(), 4);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('one-page-english.v1')));
    const key = `${submitted.date}:small-change`;
    assert.equal(stored.entries[key].firstSubmission.answers[0], 'I like books.');
    assert.deepEqual(stored.entries[key].assessmentSubmission.answers, answers);
    await page.click('#stage-write');
    await page.fill('#answer-0', 'A later edit must not replace the original assessment submission.');
    await page.waitForTimeout(450);
    await page.reload();
    await page.click('#stage-review');
    await page.locator('#coach-result').waitFor({ state: 'visible' });
    assert.equal(calls, 1);
    await page.locator('#toast').waitFor({ state: 'hidden' });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(screenshots, 'coach-desktop.png'), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(screenshots, 'coach-mobile.png'), fullPage: true });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
    assert.deepEqual(errors, []);
    const secretPath = await context.request.get('http://127.0.0.1:4180/.env.local');
    assert.equal(secretPath.status(), 404);
    const crossOrigin = await context.request.post('http://127.0.0.1:4180/api/coach/review', { headers: { Origin: 'https://unrelated.example' }, data: {} });
    assert.equal(crossOrigin.status(), 403);
    console.log(JSON.stringify({ status: 'passed', checks: ['short draft can become assessable', 'immutable assessment original', 'late result stays with correct topic', 'four scores and history render', 'cached result reload', 'mobile overflow', 'secret path inaccessible', 'cross-origin POST denied'], live_api_calls: 0 }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
