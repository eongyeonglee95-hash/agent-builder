// TD-01 stays text-only without family photos. Catalogue imagery remains labeled on search results.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {chromium, expect} = require(process.env.PLAYWRIGHT_MODULE || '../retire-together/web/node_modules/@playwright/test');
const base = process.env.TEST_BASE || 'http://127.0.0.1:4175/';
const catalog = {window:{}};
vm.runInNewContext(fs.readFileSync('mobile/public-recipes.js','utf8'),catalog);
const records = catalog.window.TABLE_PUBLIC_RECIPES.filter(r => ['fsk-579','fsk-722','fsk-38'].includes(r.id));
const ingredients = [...new Set(records.flatMap(r => r.ingredients.map(i => i.name)))].map(name => ({name}));
const filenames = {'fsk-579':'sprout-chives','fsk-722':'shiitake-beef'};

(async () => {
  const browser = await chromium.launch({channel:'chromium-headless-shell'});
  try {
    const context = await browser.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Seoul',serviceWorkers:'block'});
    await context.route('https://**/*', route => route.abort());
    await context.route('**/api/**', route => route.fulfill({json:
      new URL(route.request().url()).pathname === '/api/config' ? {sharing:false,login:false,signedIn:true} : {}
    }));
    const source = records.find(r => r.id === 'fsk-38');
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO5BaboAAAAASUVORK5CYII=','base64');
    await context.route(source.photo, route => route.fulfill({contentType:'image/png',body:png}));
    await context.addInitScript(ingredients => {
      localStorage.setItem('today-table-mobile-v1',JSON.stringify({version:1,entries:[],saved:[],recipes:[],pantry:{ingredients,staples:[]}}));
    },ingredients);
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date('2026-12-12T12:00:00+09:00'));
    await page.goto(base+'#home');
    await expect(page.locator('.lead-dish')).toHaveCount(1);
    await expect(page.locator('.home-feed img,.home-feed .thumb-credit')).toHaveCount(0);
    for (const recipe of records) {
      await page.goto(base+'#results?q='+encodeURIComponent(recipe.dish));
      const card=page.locator('a.candidate-main[href*="id='+recipe.id+'"]').first();
      const img=card.locator('img');
      await img.scrollIntoViewIfNeeded();
      const sample=filenames[recipe.id];
      await expect(img).toHaveAttribute('src',sample?'assets/tableware/'+sample+'.jpg':recipe.photo);
      if(sample)await expect(card.locator('.thumb-credit')).toHaveText('AI 예시');
      else await expect(card.locator('.thumb-credit')).toHaveCount(0);
      await img.evaluate(el=>el.decode());
      assert.deepEqual(await img.evaluate(el=>[el.naturalWidth>0,getComputedStyle(el).maskImage,getComputedStyle(el).transform]),[true,'none','none']);
    }
    await page.route(source.photo,route=>route.abort());
    await page.goto(base+'#results?q='+encodeURIComponent(source.dish));
    await page.reload();
    const failed=page.locator('a.candidate-main[href*="id='+source.id+'"] .recipe-thumb').first();
    await failed.scrollIntoViewIfNeeded();
    await expect(failed).toHaveClass(/image-failed/);
    await expect(failed.locator('img')).toHaveAttribute('src','assets/market/basket.jpg');
    await page.goto(base+'#home');
    await expect(page.locator('.home-feed img')).toHaveCount(0);
    console.log('PASS family-only home, labeled samples, source photo and failure in search');
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode=1;});
