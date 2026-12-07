const { chromium } = require(process.argv[2] || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');

(async () => {
  const baseUrl = process.env.TEST_URL || 'http://127.0.0.1:4180';
  const output = path.resolve('.impeccable/review');
  await fs.mkdir(output, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const selectTopic = async id => { await page.click('#stage-choose'); await page.selectOption('#topic-select', id); await page.click('#stage-write'); };
  try {
    const response = await page.goto(baseUrl);
    assert.equal(response.status(), 200);
    await selectTopic('small-change');
    assert.equal(await page.locator('#questions textarea').count(), 4);
    assert.equal(await page.locator('#complete-button').isDisabled(), true);
    const today = await page.inputValue('#entry-date');
    const firstText = "One habit I would like to change is checking my phone before breakfast. I often wake up and look at messages before I even get out of bed. I want to spend that time more calmly. A short walk or a glass of water would be a better start to my morning. I do not expect to change everything at once, but I think a small step every day could help me feel better.";
    const paragraphs = [
      firstText,
      "Last Monday, I spent so much time reading messages that I forgot to eat breakfast. I had to rush to work and felt tired during my first meeting. I remember looking at the clock and wondering where all the time had gone. It was a simple morning, but it helped me notice how much this habit affects my daily routine. I would like to have more control over that first hour of the day.",
      "This change is important to me because I want to feel more present in my own life. When I start my day with other people's news, I sometimes forget what I actually want to do. A quiet morning could give me time to think about my plans. It could also help me talk with my family over breakfast. I believe those small moments are more valuable than another few minutes on my phone each morning.",
      "Tomorrow, I could start by leaving my phone on the kitchen table before I go to bed. When I wake up, I will drink some water and open the window. After breakfast, I can check my messages for ten minutes. I might forget sometimes, and that is okay. I will try again the next morning instead of giving up. At the end of the week, I want to look back and see how I feel."
    ];
    await page.locator('.hint summary').first().click();
    assert.equal(await page.locator('.hint[open]').count(), 1);
    await page.locator('.hint summary').first().click();
    for (let i = 0; i < 4; i++) { if (i) await page.click('#more-question'); await page.fill(`#answer-${i}`, paragraphs[i]); }
    await page.waitForTimeout(500);
    assert.ok(Number(await page.textContent('#word-count')) >= 290);
    await page.click('#complete-button');
    await page.waitForTimeout(50);
    const storage = await page.evaluate(() => JSON.parse(localStorage.getItem('one-page-english.v1')));
    const savedKey = `${today}:small-change`;
    assert.equal(storage.entries[savedKey].firstSubmission.answers[0], firstText);
    assert.deepEqual(storage.entries[savedKey].firstSubmission.hintsUsed, [0]);
    await page.click('#stage-write');
    await page.fill('#answer-0', firstText + ' I can begin today.');
    await page.waitForTimeout(500);
    await page.reload();
    assert.equal(await page.inputValue('#answer-0'), firstText + ' I can begin today.');
    const afterEdit = await page.evaluate(() => JSON.parse(localStorage.getItem('one-page-english.v1')));
    assert.equal(afterEdit.entries[savedKey].firstSubmission.answers[0], firstText);
    assert.equal(afterEdit.entries[savedKey].completed, false);
    await selectTopic('quiet-place');
    assert.equal(await page.inputValue('#answer-0'), '');
    await page.fill('#answer-0', 'I like to visit the park near my home.');
    await selectTopic('small-change');
    assert.equal(await page.inputValue('#answer-0'), firstText + ' I can begin today.');
    await page.click('#previous-day');
    assert.notEqual(await page.inputValue('#entry-date'), today);
    await page.click('#today-button');
    assert.equal(await page.inputValue('#answer-0'), firstText + ' I can begin today.');
    await page.uncheck('#show-korean');
    assert.equal(await page.locator('.korean:visible').count(), 0);
    await page.reload();
    assert.equal(await page.isChecked('#show-korean'), false);
    await page.check('#show-korean');
    await page.click('#preview-button');
    assert.equal(await page.locator('#prose-view p[lang=en]').count(), 4);
    const pdf = await page.pdf({ path: path.join(output, 'a4-sample.pdf'), format: 'A4', printBackground: true });
    assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length, 1, 'The 300-word sample must fit on one A4 page');
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#download-button')]);
    const downloadPath = await download.path();
    assert.ok((await fs.readFile(downloadPath, 'utf8')).includes('첫 완료 시 원문'));
    await page.click('#nav-history');
    await page.locator('.history-item').first().waitFor();
    assert.equal(await page.locator('.history-item').count(), 2);
    await page.locator('.history-item').filter({ hasText: 'A small change' }).click();
    await page.click('#edit-button');
    await page.locator('#toast').waitFor({ state: 'hidden' });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(output, 'desktop-filled.png'), fullPage: true });
    const rect = await page.locator('#paper').boundingBox();
    assert.ok(rect.width >= 700 && rect.width <= 850, 'Comfortable desktop writing width');
    for (const width of [1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const dimensions = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
      assert.ok(dimensions.scroll <= dimensions.width, `Horizontal overflow at ${width}: ${JSON.stringify(dimensions)}`);
    }
    for (const width of [768, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      for (const topicId of await page.locator('#topic-select option').evaluateAll(options => options.map(option => option.value))) {
        await selectTopic(topicId);
        const fits = await page.locator('.question:visible').evaluateAll(questions => questions.every((question, index) => {
          const bounds = question.getBoundingClientRect();
          const textarea = question.querySelector('textarea').getBoundingClientRect();
          const hint = question.querySelector('summary').getBoundingClientRect();
          const next = questions[index + 1]?.getBoundingClientRect();
          return textarea.bottom <= bounds.bottom + 1 && hint.bottom <= bounds.bottom + 1 && (!next || hint.bottom <= next.top + 1);
        }));
        assert.equal(fits, true, `Vertical question overflow at ${width}/${topicId}`);
      }
      await selectTopic('small-change');
      if (width === 768) {
        await page.locator('#toast').waitFor({ state: 'hidden' });
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({ path: path.join(output, 'tablet.png'), fullPage: true });
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('#toast').waitFor({ state: 'hidden' });
    await page.screenshot({ path: path.join(output, 'mobile.png'), fullPage: true });
    assert.deepEqual(errors, []);

    const clean = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'Asia/Seoul' });
    const empty = await clean.newPage();
    await empty.goto(baseUrl);
    await empty.click('#stage-choose');
    await empty.selectOption('#topic-select', 'small-change');
    await empty.locator('#toast').waitFor({ state: 'hidden' });
    await empty.screenshot({ path: path.join(output, 'desktop.png'), fullPage: true });
    await empty.click('#nav-history');
    await empty.locator('.empty-history').waitFor();
    assert.equal(await empty.locator('.empty-history').count(), 1);
    await clean.close();

    const blocked = await browser.newContext();
    await blocked.addInitScript(() => { Object.defineProperty(Storage.prototype, 'setItem', { value() { throw new Error('Storage blocked'); } }); });
    const blockedPage = await blocked.newPage();
    await blockedPage.goto(baseUrl);
    await blockedPage.click('#stage-write');
    await blockedPage.fill('#answer-0', 'My writing survives in this open page.');
    await blockedPage.waitForTimeout(400);
    assert.equal(await blockedPage.locator('#storage-error').isVisible(), true);
    assert.equal(await blockedPage.locator('#download-button').isDisabled(), false);
    assert.ok((await blockedPage.textContent('#save-status')).includes('자동저장 안 됨'));
    await blocked.close();
    console.log(JSON.stringify({ status: 'passed', checks: ['questions', 'writing column', 'autosave and reload', 'first draft preservation', 'hint usage', 'topic isolation', 'date navigation', 'Korean toggle', 'prose preview', 'PDF export', 'text export', 'history and empty state', 'storage failure', '320–1440px overflow', 'no browser errors'], screenshots: output }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
