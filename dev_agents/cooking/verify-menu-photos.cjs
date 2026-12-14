// Bring the two reported dishes and one public source photo into the real recommendation feed.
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
    for (const recipe of records) {
      const card = page.getByRole('link',{name:recipe.dish+' 레시피 보기',exact:true});
      const img = card.locator('.recipe-thumb img');
      await img.scrollIntoViewIfNeeded();
      const sample = filenames[recipe.id];
      await expect(img).toHaveAttribute('src',sample ? 'assets/tableware/'+sample+'.jpg' : recipe.photo);
      if (sample) await expect(card.locator('.thumb-credit')).toHaveText('AI 예시');
      await expect(card.locator('.recipe-thumb')).toHaveClass(/photo-ready/);
      const result = await img.evaluate(el => {
        const style = getComputedStyle(el);
        return [el.naturalWidth>0,style.maskImage,style.transform,style.objectFit,getComputedStyle(el.parentNode).backgroundImage];
      });
      assert.deepEqual(result,[true,'none','none','cover','none'],recipe.dish);
      if (!sample) await expect(img).toHaveCSS('object-position','50% 100%');
    }
    for (const recipe of records.filter(r => filenames[r.id])) {
      await page.goto(base+'#results?q='+encodeURIComponent(recipe.dish));
      const image=page.locator('a.candidate-main').filter({hasText:recipe.dish}).first().locator('img');
      await expect(image).toHaveAttribute('src','assets/tableware/'+filenames[recipe.id]+'.jpg');
    }
    await page.goto(base+'#home');
    await page.route(source.photo,route => route.abort());
    await page.reload();
    const failed = page.getByRole('link',{name:source.dish+' 레시피 보기',exact:true}).locator('.recipe-thumb');
    await failed.scrollIntoViewIfNeeded();
    await expect(failed).toHaveClass(/image-failed/);
    assert.match(await failed.evaluate(el => getComputedStyle(el).backgroundImage),/surfaces\.jpg/);
    console.log('PASS: both new dish photos, intact public source without a mask or second dish, and empty-tableware fallback');
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode=1;});
