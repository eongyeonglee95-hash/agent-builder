// Family mode end to end against a real server on a throwaway data folder. No AI key, so no paid calls.
const { chromium, expect } = require(process.argv[2] || '@playwright/test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

(async () => {
  const port = 4193, base = `http://127.0.0.1:${port}`, passcode = `check-${Date.now()}`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'one-page-family-'));
  const server = spawn(process.execPath, ['server.mjs'], { cwd: path.join(__dirname, '..'), stdio: 'ignore', env: { ...process.env, PORT: String(port), DATA_DIR: dir, FAMILY_PASSCODE: passcode, FAMILY_MEMBERS: '지은,민호', OPENAI_API_KEY: '', SUPABASE_URL: '', DATABASE_URL: '', NODE_ENV: 'test' } });
  const browser = await chromium.launch();
  try {
    for (let i = 0; ; i++) { try { if ((await fetch(`${base}/healthz`)).ok) break; } catch {} if (i > 50) throw new Error('server did not start'); await new Promise(done => setTimeout(done, 200)); }
    assert.equal((await fetch(`${base}/api/daily`, { headers: { host: `127.0.0.1:${port}` } })).status, 401, 'nothing is readable without signing in');
    const reading = { preferences: { categories: [], publishers: [], keywords: [], excluded: [], difficulty: 'easy' }, categories: [], publishers: [], calibration: [], recommendations: [], sources: [] };
    async function person(index, viewport) {
      const context = await browser.newContext({ viewport, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
      // Keep the article feeds out of this check; everything else is the real server.
      await context.route('**/api/discovery', route => route.fulfill({ json: reading }));
      await context.route('**/api/candidates**', route => route.fulfill({ json: { articles: [], total: 0, more: false } }));
      const page = await context.newPage();
      await page.goto(base);
      await expect(page.locator('#family-form')).toBeVisible();
      await expect(page.locator('#login-form')).toBeHidden();
      if (!index) {
        await page.fill('#family-passcode', 'not-the-code');
        await page.click('#family-submit');
        await expect(page.locator('#auth-status')).toHaveText('암호가 맞지 않아요.');
      }
      await page.fill('#family-passcode', passcode);
      await page.click('#family-submit');
      await expect(page.locator('#family-members button')).toHaveText(['지은', '민호']);
      await page.locator('#family-members button').nth(index).click();
      await expect(page.locator('#daily-card')).toBeVisible();
      return page;
    }
    const wife = await person(0, { width: 1440, height: 900 });
    await expect(wife.locator('#daily-ko')).not.toBeEmpty();
    await expect(wife.getByRole('button', { name: 'Check', exact: true })).toBeDisabled();
    await expect(wife.locator('#daily-waiting')).toBeEmpty();
    await wife.fill('#daily-input', 'This is my first line.');
    await wife.locator('#daily-input').press('Enter');
    await expect(wife.locator('.daily-mine .daily-en')).toHaveText('This is my first line.');
    await expect(wife.locator('#daily-status')).toHaveText('문장은 저장했어요. 피드백을 받으려면 다시 체크해 주세요.');
    await expect(wife.locator('#daily-form')).toBeHidden();

    const husband = await person(1, { width: 390, height: 844 });
    await expect(husband.locator('#daily-waiting')).toHaveText('1명이 먼저 썼어요. 내가 쓰면 보여요.');
    await expect(husband.locator('#daily-result')).toBeHidden();
    assert.equal(await husband.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no sideways scroll on a phone');
    await husband.fill('#daily-input', 'Mine is different.');
    await husband.click('#daily-submit');
    const line = husband.locator('.daily-line').filter({ hasText: 'This is my first line.' });
    await expect(line.locator('.daily-who')).toHaveText('지은');
    await line.locator('.daily-keep').click();
    await expect(husband.locator('.daily-line .daily-keep')).toHaveText('담았어요');

    await wife.reload();
    await expect(wife.locator('.daily-line').filter({ hasText: 'Mine is different.' }).locator('.daily-who')).toHaveText('민호');
    await expect(wife.locator('.daily-keep[aria-pressed=true]')).toHaveCount(0);

    // Each person's notebook is their own.
    const topic = name => wife.getByRole('group', { name: 'Writing topics' }).getByRole('button', { name, exact: true });
    await topic('Food').click();
    await expect(wife.locator('label[for=answer-0]')).toHaveText('What is a meal you still remember?');
    await wife.fill('#answer-0', 'Only I can read this diary.');
    await topic('Places').click();
    await expect(wife.locator('#answer-0')).toHaveValue('');
    await wife.waitForTimeout(1500);
    await wife.reload();
    await expect(topic('Places')).toHaveAttribute('aria-pressed', 'true');
    await topic('Food').click();
    await expect(wife.locator('#answer-0')).toHaveValue('Only I can read this diary.');
    await husband.reload();
    await expect(husband.locator('#answer-0')).toHaveValue('');
    await husband.goto(`${base}/#history`);
    await husband.locator('#daily-book summary').click();
    await expect(husband.locator('.daily-day')).toContainText('지은 · This is my first line.');
    await husband.locator('.account-panel summary').click();
    await expect(husband.locator('#account-email')).toHaveText('민호');
    await husband.click('#sign-out');
    await expect(husband.locator('#family-form')).toBeVisible();
    assert.deepEqual(fs.readdirSync(dir).filter(name => name.endsWith('.sqlite')).sort(), ['daily.sqlite', 'm1.sqlite', 'm2.sqlite']);
    console.log('family UI checks passed');
  } finally {
    await browser.close();
    server.kill();
    fs.rmSync(dir, { recursive: true, force: true });
  }
})().catch(error => { console.error(error); process.exit(1); });
