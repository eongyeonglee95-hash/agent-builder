const assert = require('node:assert/strict');
const {chromium, expect} = require(process.env.PLAYWRIGHT_MODULE || '../retire-together/web/node_modules/@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const base = process.env.PANTRY_TEST_URL || 'http://127.0.0.1:4175/';
const ingredients = [
  {name:'소고기', useBy:'2026-12-19', quantity:'200g'},
  {name:'양파', useBy:'2026-12-17'},
  {name:'우유', useBy:'2026-12-11'},
  {name:'닭다리살', useBy:'2026-12-15'},
  {name:'대파', addedAt:'2026-12-07'},
  {name:'당근'},
  {name:'달걀', useBy:'2026-12-09'},
].map(item => ({place:'fridge', ...item}));

async function run(browser,width) {
  const context = await browser.newContext({
    viewport:{width,height:844},isMobile:true,hasTouch:true,timezoneId:'Asia/Seoul',serviceWorkers:'block'
  });
  try {
    // Only static app files come from the target. Never read or change a household's data.
    await context.route('**/api/**', route => {
      const config = new URL(route.request().url()).pathname === '/api/config';
      return route.fulfill({json:config ? {sharing:false,login:false,signedIn:true} : {}});
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-12-11T12:00:00+09:00'));
    await page.addInitScript(ingredients => {
      const key = 'today-table-mobile-v1';
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
        version:1, recipes:[], entries:[], saved:[], pantry:{ingredients,staples:[]}
      }));
    }, ingredients);
    await page.goto(base+'#pantry');
    // B-18: each shelf is sorted by date. Date filters keep the underlying locations.
    const fridge = page.getByRole('region',{name:'냉장실',exact:true});
    const upper = page.locator('.fridge-comp-upper');
    const lower = page.locator('.fridge-comp-lower');
    const freezer = page.locator('section[aria-labelledby="shelf-freezer"]');
    await expect(page.locator('[aria-labelledby^="shelf-d"],[aria-labelledby="shelf-over"]')).toHaveCount(0);
    await expect(upper.locator('.fridge-name')).toHaveText(['달걀','우유']);
    await expect(lower.locator('.fridge-name')).toHaveText(['대파','닭다리살','양파','소고기','당근']);
    await expect(fridge.locator('.fridge-tag')).toHaveText(['기한 지남','오늘','예상 D-3','D-4','D-6','D-8','']);
    await expect(fridge.getByRole('button',{name:'달걀',exact:true})).toHaveAccessibleDescription('2일 지남');
    await expect(page.locator('.fridge-chip')).toHaveCount(7);
    const filters=page.getByRole('group',{name:'남은 기한'}).getByRole('button');
    await expect(filters).toHaveText(['전체 7','오늘~3일 2','오늘~7일 4']);
    await filters.nth(1).click();
    await expect(fridge.locator('.fridge-name')).toHaveText(['우유','대파']);
    await filters.nth(2).click();
    await expect(fridge.locator('.fridge-name')).toHaveText(['우유','대파','닭다리살','양파']);
    await filters.first().click();
    const scallions = fridge.getByRole('button',{name:'대파',exact:true});
    await expect(scallions).toHaveAccessibleDescription('예상 3일 남음');
    await expect(fridge.getByRole('button',{name:'당근',exact:true})).toHaveAccessibleDescription('기한 미확인');
    const layout = await page.locator('.fridge-chip').evaluateAll(async chips => {
      await Promise.all(chips.map(chip => chip.querySelector('img').decode()));
      return chips.every(chip => {
        const tag = chip.querySelector('.fridge-tag').getBoundingClientRect();
        const photo = chip.querySelector('img').getBoundingClientRect();
        const box = chip.getBoundingClientRect();
        return tag.top >= photo.bottom && tag.left >= box.left && tag.right <= box.right && photo.width > 0 && photo.width <= 56;
      }) && document.documentElement.scrollWidth <= innerWidth;
    });
    assert.ok(layout,'Labels and photos fit at '+width);
    if (process.env.PANTRY_SCREENSHOTS) {
      fs.mkdirSync(process.env.PANTRY_SCREENSHOTS,{recursive:true});
      await page.screenshot({path:path.join(process.env.PANTRY_SCREENSHOTS,'shelves-'+width+'.png')});
    }
    await scallions.click();
    await expect(page.locator('.fridge-panel')).toContainText('예상 기한 12월 14일');

    const beef = fridge.getByRole('button',{name:'소고기',exact:true});
    await beef.click();
    await expect(page.locator('.fridge-panel')).toContainText('200g');
    await page.getByRole('button',{name:'소고기 양·날짜 고치기'}).click();
    assert.ok((await page.locator('#pantry-edit-useby').boundingBox()).width>=200,'Full date visible on small screens');
    await page.locator('#pantry-edit-useby').fill('2026-12-12');
    await page.locator('#pantry-edit-form [type=submit]').click();
    await expect(lower.locator('.fridge-name')).toHaveText(['소고기','대파','닭다리살','양파','당근']);
    await page.getByRole('group',{name:'소고기 보관 장소'}).getByRole('button',{name:'상부칸'}).click();
    await page.reload();
    await expect(upper.locator('.fridge-name')).toHaveText(['달걀','우유','소고기']);
    await beef.click();
    await expect(fridge.getByRole('button',{name:'소고기',exact:true})).toHaveAccessibleDescription('1일 남음');
    await page.getByRole('group',{name:'소고기 보관 장소'}).getByRole('button',{name:'냉동'}).click();
    await page.reload();
    await expect(freezer.locator('.fridge-name')).toHaveText(['소고기']);
    await freezer.getByRole('button',{name:'소고기',exact:true}).click();
    await expect(page.getByRole('button',{name:'냉동',exact:true})).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('.fridge-panel')).toContainText('포장에 적힌 기한 12월 12일');
    await page.clock.setFixedTime(new Date('2026-12-12T09:00:00+09:00'));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(freezer.getByRole('button',{name:'소고기',exact:true})).toHaveAccessibleDescription('오늘까지');
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
}

(async () => {
  const browser = await chromium.launch({channel:'chromium-headless-shell'});
  try { await Promise.all([320,390,430].map(width => run(browser,width))); }
  finally { await browser.close(); }
  console.log('PASS: 320/390/430px pantry shelves, dates, photos, edit, move and day change');
})().catch(error => {console.error(error);process.exitCode=1;});
