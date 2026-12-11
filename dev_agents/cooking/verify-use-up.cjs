// A-7 / B-1: after cooking, only the ingredients marked "다 썼어요" leave the fridge.
const {chromium,expect}=require(process.env.PLAYWRIGHT_MODULE||'/Users/hanwha/agent-builder/dev_agents/retire-together/web/node_modules/@playwright/test');
const BASE='http://127.0.0.1:4175/';
(async()=>{
 const browser=await chromium.launch({channel:'chromium-headless-shell'}),ctx=await browser.newContext({viewport:{width:375,height:667},isMobile:true,hasTouch:true}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(BASE+'#pantry');await page.locator('[data-action="pantry-add-open"]').first().click();await page.locator('#pantry-name').fill('콩나물, 쌀');await page.getByRole('button',{name:'넣기',exact:true}).click();await expect(page.locator('.pantry-list li')).toHaveCount(2);
 // Fridge → "뭐 해 먹지" → back returns to the fridge, not home.
 await page.getByRole('button',{name:'이 재료로 뭐 해 먹지'}).click();await expect(page).toHaveURL(/from=pantry/);
 // A-3: grouped results — 콩나물·쌀 makes at least one rice dish possible right now.
 await expect(page.getByRole('heading',{name:/^지금 바로 돼요/})).toBeVisible();await expect(page.locator('.pantry-group').first().locator('.candidate').first()).toContainText('콩나물');
 if(await page.getByRole('heading',{name:/^이것만 사면 돼요/}).count())await expect(page.locator('.buy-need').first()).toContainText('만 사면 돼요');
 await page.screenshot({path:'.impeccable/review/a3-groups.png',fullPage:true});await page.getByRole('link',{name:'이전 화면'}).click();await expect(page).toHaveURL(/#pantry$/);
 // Next-step button is on screen without scrolling on a small phone.
 await page.goto(BASE+'#recipe?id=sprout-beef');await page.getByRole('button',{name:'이 레시피 선택하고 기록하기'}).click();
 for(let i=0;i<2;i++){const btn=page.getByRole('button',{name:'다음 단계'});await expect(btn).toBeInViewport();await btn.click();}
 await expect(page.getByRole('link',{name:'다 만들었어요'})).toBeInViewport();await page.getByRole('link',{name:'다 만들었어요'}).click();
 // Nothing is pre-selected; save with only 콩나물 marked as used up.
 const rows=page.locator('.use-list li');await expect(rows).toHaveCount(2);
 await expect(page.locator('.use-list [aria-pressed="true"]')).toHaveCount(0);
 await rows.filter({hasText:'콩나물'}).getByRole('button',{name:'다 썼어요'}).click();
 await page.getByRole('button',{name:'또 해요',exact:true}).click();await page.getByRole('button',{name:'요리 노트에 남기기'}).click();
 await page.goto(BASE+'#pantry');await page.reload();await expect(page.locator('.pantry-list li')).toHaveCount(1);await expect(page.locator('.pantry-list')).toContainText('쌀');
 if(errors.length)throw new Error(errors.join('\n'));await browser.close();console.log('use-up ok');
})().catch(e=>{console.error(e);process.exit(1);});
