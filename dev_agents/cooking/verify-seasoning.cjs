// Seasoning friends on the staples screen: bulk add, undo, remove from shelf, custom staple, 320px fit.
const {chromium,expect}=require(process.env.PLAYWRIGHT_MODULE||'/Users/hanwha/agent-builder/dev_agents/retire-together/web/node_modules/@playwright/test');
const assert=require('node:assert/strict');
const SE=require('./mobile/seasoning.js');
const BASE=process.env.BASE_URL||'http://127.0.0.1:4175/',KEY='today-table-mobile-v1';
assert.equal(SE.ITEMS.length,24);
assert.deepEqual(SE.addAll(['간장']).slice(0,2),['간장','소금']);
assert.equal(SE.addAll(Array.from({length:39},(_,i)=>'x'+i)).length,40);
assert.ok(SE.find('다진마늘'));
(async()=>{
  const browser=await chromium.launch({channel:'chromium-headless-shell'}),errors=[];
  const page=await browser.newPage({viewport:{width:390,height:844}});page.on('pageerror',e=>errors.push(e.message));
  await page.goto(BASE+'#pantry');if(!(await page.locator('#pantry-name').count()))await page.locator('[data-action="pantry-add-open"]').first().click();await page.locator('#pantry-name').fill('두부');await page.locator('#pantry-form [type=submit]').click();
  await page.getByRole('button',{name:/^양념/}).click();
  await expect(page.locator('.spice-card')).toHaveCount(24);
  const before=await page.locator('.spice-shelf-item').count();
  await page.getByRole('button',{name:'한 번에 다 담기'}).click();
  await expect(page.locator('.spice-shelf-item')).toHaveCount(24);
  await expect(page.locator('.spice-card[aria-pressed="false"]')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'되돌리기'})).toBeFocused();
  await page.getByRole('button',{name:'되돌리기'}).click();
  await expect(page.locator('.spice-shelf-item')).toHaveCount(before);
  await page.getByRole('button',{name:'한 번에 다 담기'}).click();
  await page.getByRole('button',{name:'굴소스 빼기'}).click();
  await expect(page.locator('.spice-card[data-value="굴소스"]')).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('.spice-card[data-value="굴소스"]')).toBeFocused();
  await page.locator('.spice-card[data-value="굴소스"]').click();
  await expect(page.locator('.spice-shelf-item[data-value="굴소스"]')).toHaveCount(1);
  await page.locator('#staple-name').fill('올리브유');await page.getByRole('button',{name:'양념 추가',exact:true}).click();
  await expect(page.locator('.custom-spices .spice-card[data-value="올리브유"]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.spice-shelf-item[data-value="올리브유"] .spice-c')).toHaveCount(1);
  await expect(page.locator('.spice-shelf-head span')).toHaveText('25가지');
  const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).pantry.staples,KEY);
  assert.ok(saved.includes('굴소스')&&saved.includes('올리브유')&&saved.includes('다시마'));
  await page.reload();await page.getByRole('button',{name:/^양념/}).click().catch(()=>{});
  for(const w of [320,430]){await page.setViewportSize({width:w,height:800});const over=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(over<=0,`overflow at ${w}: ${over}`);}
  assert.deepEqual(errors,[]);await browser.close();console.log('PASS: seasoning friends — bulk add, undo, shelf remove, re-add, custom staple, saved, no overflow.');
})().catch(e=>{console.error(e);process.exit(1);});
