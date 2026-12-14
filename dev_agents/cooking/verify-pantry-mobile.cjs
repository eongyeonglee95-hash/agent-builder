const {chromium,expect}=require(process.env.PLAYWRIGHT_MODULE||'/Users/hanwha/agent-builder/dev_agents/retire-together/web/node_modules/@playwright/test');
const openChip=async(pg,n)=>{const c=pg.locator('.fridge-chip',{hasText:n}).first();if(await c.getAttribute('aria-expanded')!=='true')await c.click();};
const addOpen=async pg=>{if(!(await pg.locator('#pantry-name').count()))await pg.locator('[data-action="pantry-add-open"]').first().click();return pg;};
async function quantity(page,name,amount) {
 await openChip(page,name);
 await page.getByRole('button',{name:name+' 양·날짜 고치기'}).click();
 await page.locator('#pantry-edit-quantity').fill(amount);
 await page.locator('#pantry-edit-form [type=submit]').click();
 await expect(page.locator('.fridge-panel')).toContainText(amount);
}
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const BASE='http://127.0.0.1:4175/',KEY='today-table-mobile-v1',OUT=path.join(__dirname,'.impeccable/review');
async function capture(page,name){await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}'});await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo({top:0,behavior:"instant"});});await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await page.screenshot({path:path.join(OUT,name+'.png'),fullPage:true});await page.screenshot({path:path.join(OUT,name+'-viewport.png')});}
(async()=>{
 const browser=await chromium.launch({channel:'chromium-headless-shell'}),context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(BASE+'#pantry');await expect(page.getByText('냉장고가 비어 있어요',{exact:true})).toBeVisible();await capture(page,'v3-pantry-empty');
 await (await addOpen(page)).locator('#pantry-name').fill('콩나물');await page.locator('#pantry-form [type=submit]').click();await quantity(page,'콩나물','반 봉지');
 await quantity(page,'콩나물','1봉지');await expect(page.locator('.fridge-chip')).toHaveCount(1);
 await addOpen(page);await page.locator('[data-action="pantry-quick"][data-value="쌀"]').click();
 await page.locator('.spice-closed').click();await page.locator('.moon-add').click();
 const soy=page.locator('[data-moon="pick"][data-value="간장"]');await soy.click();await expect(soy).toBeFocused();
 await page.keyboard.press('Enter');await expect(soy).toHaveAttribute('aria-pressed','false');await page.keyboard.press('Enter');await expect(soy).toHaveAttribute('aria-pressed','true');
 await page.locator('#moon-name').fill('올리브유');await page.locator('#moon-add button').click();
 await expect(page.locator('.pick[data-value="올리브유"]')).toHaveAttribute('aria-pressed','true');await page.locator('[data-moon="save"]').click();
 await page.reload();await expect(soy).toHaveCount(0);await expect(page.locator('.shelf-jar[data-moon="jar"][data-value="간장"]')).toBeVisible();
 await page.goBack();await expect(page.locator('.fridge-chip')).toHaveCount(2);
 await expect(page.locator('.spice-closed')).toContainText('2가지');await expect(page.locator('.moon-cupboard')).toHaveCount(0);await capture(page,'v3-pantry-filled');
 await page.locator('.spice-closed').click();await expect(page.locator('.open-shelves [data-moon="jar"] .jar-name')).toHaveText(['간장','올리브유']);
 await expect(page.locator('.open-shelves .quick-jar .jar-name')).toHaveText(['소금','설탕','참기름','고추장']);
 await page.goBack();await page.getByRole('button',{name:'이 재료로 뭐 해 먹지'}).click();await expect(page.getByRole('heading',{name:'냉털 메뉴'})).toBeVisible();
 await page.locator('#search').fill('콩나물밥');await page.locator('#search-form button').click();await expect(page.locator('.candidate')).toHaveCount(5);await expect(page.locator('.candidate .recipe-thumb img')).toHaveCount(5);await expect(page.locator('.candidate-ingredients')).toHaveCount(5);await expect(page.locator('.candidate-time')).toHaveCount(5);
 const first=page.locator('.candidate').first();await expect(first.locator('.pantry-have')).toContainText('콩나물');await expect(first.locator('.pantry-have')).toContainText('쌀');await expect(page.locator('.pantry-sort')).toBeVisible();await page.locator('.pantry-sort').click();await expect(page.locator('.pantry-sort')).toBeFocused();
 for(const img of await page.locator('.candidate img').all()){await img.scrollIntoViewIfNeeded();await expect.poll(()=>img.evaluate(i=>i.complete&&i.naturalWidth>0)).toBe(true);}await capture(page,'v3-results');
 await first.locator('.candidate-main').click();await expect(page.locator('.recipe-thumb-large img')).toBeVisible();await expect(page.locator('.pantry-match-full')).toContainText('간장');await capture(page,'v3-detail');
 // B-9 레시피: 우리집 레시피는 재료마다 있는지 표시하고, 비교 상자는 빼요.
 await page.goto(BASE+'#recipe?id=house-kimchijjim');await expect(page.locator('.ing-count')).toContainText(/\d+개 중 \d+개 있어요/);await expect(page.locator('.ingredients li.ing-no').first()).toBeVisible();await expect(page.locator('.pantry-match-full')).toHaveCount(0);
 // An allergy conflict still excludes the dish even when its ingredient is owned.
 await page.goto(BASE+'#family');await page.locator('#member-toggle-2').click();await page.locator('#member-allergy-2').selectOption('specified');await page.locator('[data-action="allergen"][data-index="2"][data-value="대두"]').click();await page.getByRole('button',{name:'가족 입맛 저장하기'}).click();await page.goto(BASE+'#results?q=콩나물밥');await expect(page.locator('.candidate:not(.candidate-excluded)')).toHaveCount(0);
 await page.goto(BASE+'#pantry');await openChip(page,'콩나물');await page.getByRole('button',{name:'콩나물 다 썼어요'}).click();await expect(page.locator('.fridge-chip')).toHaveCount(1);await page.reload();await expect(page.locator('.fridge-unit')).not.toContainText('콩나물');
 // User text is escaped, and backup carries pantry without overwriting an existing quantity.
 await (await addOpen(page)).locator('#pantry-name').fill('<img src=x onerror=alert(1)>');await page.getByRole('button',{name:'넣기',exact:true}).click();await expect(page.locator('.fridge img[onerror]')).toHaveCount(0);
 await page.goto(BASE+'#about');const dp=page.waitForEvent('download');await page.getByRole('button',{name:'내 기록 백업하기'}).click();const download=await dp,backup=await download.path();const exported=JSON.parse(fs.readFileSync(backup,'utf8'));assert.ok(exported.pantry.staples.includes('간장'));
 const restoredContext=await browser.newContext({viewport:{width:390,height:844}}),restored=await restoredContext.newPage();await restored.goto(BASE+'#pantry');await (await addOpen(restored)).locator('#pantry-name').fill('쌀');await restored.getByRole('button',{name:'넣기',exact:true}).click();await quantity(restored,'쌀','2kg');await restored.goto(BASE+'#about');restored.on('dialog',d=>d.accept());await restored.locator('#backup-file').setInputFiles(backup);await expect.poll(()=>restored.evaluate(k=>JSON.parse(localStorage.getItem(k)).pantry.staples.includes('간장'),KEY)).toBe(true);await restored.goto(BASE+'#pantry');await openChip(restored,'쌀');await expect(restored.locator('.fridge-panel')).toContainText('2kg');
 // Recipe text is usable while images are deliberately held; no generated delay in app code.
 const slowContext=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});let release;const hold=new Promise(r=>release=r);await slowContext.route('**/assets/*.jpg',async route=>{await hold;await route.continue();});const slow=await slowContext.newPage();const started=Date.now();await slow.goto(BASE+'#results?q=콩나물밥',{waitUntil:'domcontentloaded'});await expect(slow.locator('.candidate')).toHaveCount(5);await expect(slow.locator('.candidate-ingredients').first()).toContainText('콩나물');console.log('Text candidates available while images are held:',Date.now()-started,'ms (local only)');await capture(slow,'v3-images-pending');release();await expect.poll(()=>slow.locator('.candidate img').first().evaluate(i=>i.complete&&i.naturalWidth>0)).toBe(true);
 const brokenContext=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await brokenContext.route('**/assets/*.jpg',r=>r.abort());const broken=await brokenContext.newPage();await broken.goto(BASE+'#results?q=콩나물밥');await expect(broken.locator('.image-failed').first()).toBeVisible();await expect(broken.locator('.candidate-time').first()).toContainText('30분');await capture(broken,'v3-image-failure');
 for(const [width,height] of [[320,740],[375,812],[430,932],[844,390],[1440,1000]]){await slow.setViewportSize({width,height});for(const dest of ['pantry','results?q=콩나물밥','home']){await slow.goto(BASE+'#'+dest);assert.ok(await slow.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${dest} overflows ${width}`);}await capture(slow,'v3-home-'+width);}
 await page.goto(BASE+'#pantry');await page.evaluate(()=>navigator.serviceWorker.ready);await context.setOffline(true);await page.reload();await expect(page.getByRole('heading',{name:'우리집 냉장고',exact:true})).toBeVisible();await expect(page.locator('.fridge-unit')).toContainText('쌀');await context.setOffline(false);
 const failContext=await browser.newContext();await failContext.addInitScript(()=>Storage.prototype.setItem=function(){throw new DOMException('Quota exceeded','QuotaExceededError');});const fail=await failContext.newPage();await fail.goto(BASE+'#pantry');await (await addOpen(fail)).locator('#pantry-name').fill('콩나물');await fail.getByRole('button',{name:'넣기',exact:true}).click();await expect(fail.locator('#pantry-name')).toHaveValue('콩나물');await expect(fail.locator('.fridge-unit')).toHaveCount(0);await expect(fail.locator('#toast')).toContainText('저장 공간이 부족');
 assert.deepEqual(errors,[]);await browser.close();console.log('PASS: pantry add/update/remove, staples, keyboard focus, reload, recipe images/time/ingredients, owned ingredients, allergy precedence, XSS, backup merge, text before images, image failure, responsive layouts, offline, failed-save preservation.');
})().catch(e=>{console.error(e);process.exit(1);});
