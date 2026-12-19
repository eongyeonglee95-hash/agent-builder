const {chromium, expect} = require(process.env.PLAYWRIGHT_MODULE || '../retire-together/web/node_modules/@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ROOT = __dirname;
const BASE = process.env.TEST_BASE || 'http://127.0.0.1:4175/';
const KEY = 'today-table-mobile-v1';
const OUTPUT = path.join(ROOT,'.impeccable/review');
const errors=[];
async function capture(page, name) {
  const freeze=await page.addStyleTag({content:'*,*::before,*::after{transition:none!important;animation:none!important}'});
  await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo({top:0,behavior:'instant'});});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await page.screenshot({path:path.join(OUTPUT,`${name}.png`),fullPage:true});
  await page.screenshot({path:path.join(OUTPUT,`${name}-viewport.png`),fullPage:false});
  await freeze.evaluate(el=>el.remove());
}
const check = async (page, name) => {
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
  assert.equal(overflow,false,`${name}: horizontal overflow`);
};
(async()=>{
  const browser=await chromium.launch({headless:true,channel:'chromium-headless-shell'});
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(BASE); await expect(page.getByRole('heading',{name:'오늘의 추천'})).toBeVisible();
  // Render the project-native vector icon into installation assets.
  const svg=fs.readFileSync(path.join(ROOT,'mobile/assets/icon.svg'),'utf8');
  for(const size of [192,512]){
    const png=await page.evaluate(async({svg,size})=>{
      const img=new Image();img.src='data:image/svg+xml;base64,'+btoa(svg);await img.decode();
      const c=document.createElement('canvas');c.width=c.height=size;c.getContext('2d').drawImage(img,0,0,size,size);return c.toDataURL('image/png').split(',')[1];
    },{svg,size});
    fs.writeFileSync(path.join(ROOT,`mobile/assets/icon-${size}.png`),Buffer.from(png,'base64'));
  }
  await page.reload(); await page.evaluate(()=>document.fonts.ready);
  await check(page,'home'); await expect(page.locator('.lead-dish')).toHaveCount(1); await expect(page.locator('.pick-position i')).toHaveCount(5); await capture(page,'mobile');
  await page.getByRole('button',{name:'요리 검색'}).click();await page.locator('#search').fill('간장닭조림');await page.locator('#search-form [type=submit]').click();
  await expect(page.getByRole('link',{name:/3개 나란히 보기/})).toBeVisible();
  await page.getByRole('link',{name:/3개 나란히 보기/}).click();
  await expect(page.getByRole('table')).toBeVisible(); await check(page,'comparison');
  await capture(page,'compare');
  await page.getByRole('button',{name:'윤기 나는 간장 닭조림 선택'}).click();
  await page.getByRole('link',{name:'고른 레시피 자세히 보기'}).click();
  await expect(page.getByRole('heading',{name:'윤기 나는 간장 닭조림'})).toBeVisible();
  await page.getByRole('button',{name:'인분 늘리기'}).click();
  await expect(page.getByText('600g',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'레시피 저장',exact:true}).click();
  await page.getByRole('button',{name:'이 레시피로 만들기'}).click();
  await page.getByLabel('레시피와 다르게 했나요?').fill('설탕은 반만 넣었어요.');
  await page.getByRole('button',{name:'다음 단계'}).click();
  await page.reload(); await expect(page.getByLabel('레시피와 다르게 했나요?')).toHaveValue('설탕은 반만 넣었어요.');
  await expect(page.getByRole('heading',{name:'닭고기 굽기'})).toBeVisible();
  await page.getByRole('button',{name:'다음 단계'}).click();await page.getByRole('button',{name:'다음 단계'}).click();
  await page.getByRole('link',{name:'다 만들었어요'}).click();
  await page.getByRole('button',{name:'요리 노트에 남기기'}).click();
  await expect(page.getByText('전체적으로 어땠는지 하나 골라주세요.')).toBeVisible();
  await page.getByRole('button',{name:'또 해요',exact:true}).click();
  await page.getByRole('button',{name:'조금 달아요',exact:true}).click();
  await page.getByLabel('먹고 나서 한 줄').fill('둘 다 맛있게 먹었어요. 다음에는 조금 덜 달게.');
  await capture(page,'feedback');
  await page.getByRole('button',{name:'요리 노트에 남기기'}).click();
  await expect(page.getByText('기록 저장됨',{exact:true})).toBeVisible();
  await expect(page.getByText('지난번보다 단맛 재료를 조금 줄이고, 맛을 본 뒤 추가해 보세요.',{exact:true})).toBeVisible();
  await page.reload(); await expect(page.getByText('설탕은 반만 넣었어요.',{exact:true})).toBeVisible();
  await capture(page,'entry');
  await page.getByRole('button',{name:'이 기록 참고해서 다시 만들기'}).click();
  await expect(page.getByText('이번에는 이렇게 해봐요')).toBeVisible();
  await page.goto(BASE+'#create');
  await page.getByRole('button',{name:'내 레시피 저장',exact:true}).click();
  await expect(page.getByText('요리 이름을 적어주세요.',{exact:true})).toBeVisible();
  await page.getByLabel('요리 이름',{exact:true}).fill('우리 집 달걀볶음밥');
  await page.locator('#recipe-options > summary').click();await page.getByLabel('한 줄 소개').fill('남은 밥으로 만드는 한 접시');
  await page.getByLabel('재료와 분량').fill('밥 2공기\n달걀 3개\n간장 1큰술');
  await page.getByLabel('만드는 순서',{exact:true}).fill('달걀을 풀어요.\n밥과 달걀을 볶아요.\n간장으로 간을 맞춰요.');
  await page.locator('#recipe-photo').setInputFiles(path.join(ROOT,'mobile/assets/soy-chicken.png'));
  await expect(page.getByAltText('내가 고른 요리 사진')).toBeVisible();
  await expect(page.getByLabel('모두에게 공개')).toHaveCount(0);
  await page.reload();await expect(page.getByLabel('요리 이름',{exact:true})).toHaveValue('우리 집 달걀볶음밥');
  await capture(page,'create');
  await page.getByRole('button',{name:'내 레시피 저장',exact:true}).click();
  await expect(page.getByRole('heading',{name:'우리 집 달걀볶음밥'})).toBeVisible();
  await page.getByRole('link',{name:/우리 집 달걀볶음밥/}).click();
  await expect(page.getByText('밥 2공기',{exact:true})).toBeVisible();
  await page.getByRole('link',{name:'레시피 수정하기'}).click();
  await page.getByLabel('요리 이름',{exact:true}).fill('우리 집 파달걀볶음밥');
  await page.getByRole('button',{name:'수정한 레시피 저장'}).click();
  await expect(page.getByRole('heading',{name:'우리 집 파달걀볶음밥'})).toBeVisible();
  await page.goto(BASE+'#home');await page.getByRole('button',{name:'요리 검색'}).click();await page.getByRole('searchbox').fill('볶음밥');await page.getByRole('button',{name:'레시피 찾기',exact:true}).click();
  await expect(page.getByRole('heading',{name:'우리 집 파달걀볶음밥'})).toBeVisible();
  await page.getByRole('searchbox').fill('없는 요리');await page.getByRole('button',{name:'레시피 찾기',exact:true}).click();
  await expect(page.getByRole('heading',{name:'검색 결과 없음'})).toBeVisible();
  // XSS is treated as text and never executable.
  await page.goto(BASE+'#create');await page.getByLabel('요리 이름',{exact:true}).fill('<img src=x onerror=alert(1)>');
  await page.getByLabel('재료와 분량').fill('<script>alert(1)</script>');await page.getByLabel('만드는 순서',{exact:true}).fill('잘 섞기');
  await page.getByRole('button',{name:'내 레시피 저장',exact:true}).click();await expect(page.getByRole('heading',{name:'<img src=x onerror=alert(1)>'})).toBeVisible();
  const stored=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
  assert.equal(stored.recipes.length,2);assert.equal(stored.entries.length,1);assert.equal(stored.entries[0].servings,3);assert.equal(stored.saved.length,1);
  // A specific older entry must keep its own advice through a recook and reload.
  const olderId=stored.entries[0].id;
  await page.evaluate(({key,olderId})=>{const s=JSON.parse(localStorage.getItem(key));const older=s.entries.find(e=>e.id===olderId);older.next='이전 기록: 간장은 마지막에 조금씩 넣기';s.entries.unshift({...older,id:'newer-record',next:'최신 기록: 마늘을 더 넣기',date:new Date().toISOString()});s.active=null;localStorage.setItem(key,JSON.stringify(s));},{key:KEY,olderId});
  await page.reload();await page.goto(BASE+'#entry?id='+olderId);await page.getByRole('button',{name:'이 기록 참고해서 다시 만들기'}).click();await page.reload();
  await expect(page.getByText('이전 기록: 간장은 마지막에 조금씩 넣기',{exact:true})).toBeVisible();
  await expect(page.getByText('최신 기록: 마늘을 더 넣기',{exact:true})).toHaveCount(0);
  await capture(page,'recook-older');
  // Backup export and import into an independent browser context.
  await page.goto(BASE+'#about');const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'내 기록 백업하기'}).click();const download=await downloadPromise;const backup=await download.path();
  const fresh=await browser.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true});const second=await fresh.newPage();second.on('pageerror',error=>errors.push(error.message));await second.goto(BASE+'#about');second.on('dialog',d=>d.accept());await second.locator('#backup-file').setInputFiles(backup);
  await expect.poll(()=>second.evaluate(key=>JSON.parse(localStorage.getItem(key)||'{}').entries?.length,KEY)).toBe(2);
  // Cache and offline navigation.
  await page.goto(BASE);await page.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));return reg.scope;});
  await context.setOffline(true);await page.reload();await expect(page.getByRole('heading',{name:'오늘의 추천'})).toBeVisible();await context.setOffline(false);
  // Screenshot every required viewport with clean user state.
  const shots=await browser.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true});const clean=await shots.newPage();await clean.goto(BASE);await check(clean,'375');await capture(clean,'mobile-375');
  await clean.setViewportSize({width:430,height:932});await check(clean,'430');await capture(clean,'mobile-430');
  await clean.setViewportSize({width:844,height:390});await check(clean,'landscape');await capture(clean,'landscape');
  await clean.setViewportSize({width:1440,height:1000});await check(clean,'desktop');await capture(clean,'desktop');
  await clean.setViewportSize({width:320,height:740});await clean.emulateMedia({reducedMotion:'reduce'});await clean.goto(BASE+'#compare');await check(clean,'320 comparison');
  await clean.evaluate(()=>document.documentElement.style.fontSize='20px');await check(clean,'large text');
  // Public-source candidates and family criteria, independent of earlier notes.
  const familyContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const familyPage=await familyContext.newPage();familyPage.on('pageerror',e=>errors.push(e.message));
  await familyPage.goto(BASE+'#results?q='+encodeURIComponent('콩나물밥'));
  await expect(familyPage.locator('.candidate')).toHaveCount(5);await capture(familyPage,'v2-results');
  await familyPage.getByRole('button',{name:'한 번에 짓는 밥솥 콩나물밥 비교 선택'}).click();
  const compareToggle=familyPage.locator('[data-action="toggle-compare"][data-id="sprout-cooker"]');
  await expect(compareToggle).toBeFocused();await familyPage.keyboard.press('Enter');await expect(compareToggle).toHaveAttribute('aria-pressed','false');await expect(compareToggle).toBeFocused();await familyPage.keyboard.press('Enter');await expect(compareToggle).toHaveAttribute('aria-pressed','true');
  await familyPage.getByRole('button',{name:'달래장을 곁들이는 냄비 콩나물밥 비교 선택'}).click();
  await familyPage.getByRole('button',{name:'선택한 2개 비교하기'}).click();await expect(familyPage.getByRole('table')).toBeVisible();await capture(familyPage,'v2-compare');
  await familyPage.getByRole('link',{name:'고른 레시피 자세히 보기'}).click();await expect(familyPage.getByRole('link',{name:'원문 레시피 열기',exact:true})).toHaveAttribute('href','https://www.10000recipe.com/recipe/7078149');await capture(familyPage,'v2-detail');
  await familyPage.goto(BASE+'#family');await require('./scripts/register-test-family.cjs')(familyPage);await expect(familyPage.locator('#member-age-2')).toHaveValue('7');
  await familyPage.getByRole('button',{name:'함께 먹는 사람 추가'}).click();await expect(familyPage.locator('#member-name-3')).toBeFocused();
  await familyPage.locator('[data-action="remove-member"][data-index="3"]').click();await expect(familyPage.locator('#member-toggle-2')).toBeFocused();await familyPage.locator('#member-toggle-2').click();
  await familyPage.locator('#member-kind-2').selectOption('adult');await expect(familyPage.locator('#member-kind-2')).toBeFocused();
  await familyPage.locator('#member-kind-2').selectOption('child');await expect(familyPage.locator('#member-kind-2')).toBeFocused();await familyPage.locator('#member-age-2').fill('7');
  await familyPage.locator('#member-allergy-2').selectOption('specified');
  await expect(familyPage.locator('#member-allergy-2')).toBeFocused();
  await familyPage.locator('[data-action="allergen"][data-index="2"][data-value="대두"]').click();
  const soyChip=familyPage.locator('[data-action="allergen"][data-index="2"][data-value="대두"]');
  await expect(soyChip).toBeFocused();await familyPage.keyboard.press('Enter');await expect(soyChip).toBeFocused();await expect(soyChip).toBeVisible();await expect(soyChip).toHaveAttribute('aria-pressed','false');await familyPage.keyboard.press('Enter');await expect(soyChip).toHaveAttribute('aria-pressed','true');
  await familyPage.locator('#member-toggle-0').click();await familyPage.locator('#member-fields-0 .member-note summary').click();await familyPage.locator('#member-note-0').fill('양념은 따로 담기');
  await familyPage.getByRole('button',{name:'가족 입맛 저장하기'}).click();await familyPage.reload();
  await familyPage.goto(BASE+'#results?q='+encodeURIComponent('콩나물밥'));
  await expect(familyPage.locator('.candidate:not(.candidate-excluded)')).toHaveCount(0);
  await expect(familyPage.getByText('우리 가족이 먹을 수 있는 메뉴가 없어요.',{exact:false})).toBeVisible();
  await familyPage.locator('.excluded-list summary').click();await capture(familyPage,'v2-excluded');
  await familyPage.getByRole('link',{name:/한 번에 짓는 밥솥 콩나물밥/}).click();
  await expect(familyPage.getByRole('button',{name:'제외 재료가 있어 선택할 수 없어요'})).toBeDisabled();
  await familyPage.goto(BASE+'#results?q='+encodeURIComponent('콩나물밥'));await familyPage.getByRole('button',{name:'아이',exact:true}).click();
  await expect(familyPage.getByRole('button',{name:'아이',exact:true})).toBeFocused();
  await expect(familyPage.locator('.candidate:not(.candidate-excluded)')).toHaveCount(5);
  await familyPage.getByRole('button',{name:'30분 안에',exact:true}).click();await expect(familyPage.getByRole('button',{name:'30분 안에',exact:true})).toBeFocused();await expect(familyPage.locator('.candidate:not(.candidate-excluded)')).toHaveCount(3);
  await familyPage.getByRole('link',{name:/한 번에 짓는 밥솥 콩나물밥/}).click();
  await familyPage.getByRole('button',{name:'이 레시피 선택하고 기록하기'}).click();await expect(familyPage.getByRole('link',{name:'고른 원문 레시피 열기'})).toBeVisible();
  await familyPage.getByRole('button',{name:'다음 단계'}).click();await familyPage.getByRole('button',{name:'다음 단계'}).click();await familyPage.getByRole('link',{name:'다 만들었어요'}).click();
  await expect(familyPage.getByLabel('아이',{exact:true})).toHaveCount(0);await familyPage.locator('.feedback-extra summary').click();await familyPage.getByLabel('나',{exact:true}).fill('양념 따로 하니 좋았어요.');await familyPage.getByRole('button',{name:'또 해요',exact:true}).click();await familyPage.getByRole('button',{name:'요리 노트에 남기기'}).click();
  await expect(familyPage.getByRole('heading',{name:'나의 한 줄'})).toBeVisible();await capture(familyPage,'v2-family-note');
  await familyPage.goto(BASE+'#family');await capture(familyPage,'v2-family');
  await familyPage.goto(BASE+'#tour');await familyPage.evaluate(()=>{navigator.share=async data=>{window.capturedShare=data;};});await familyPage.getByRole('button',{name:'주소 보내기'}).click();
  const shared=await familyPage.evaluate(()=>window.capturedShare);assert.equal(shared.url,'https://today-table-mobile-hw-1207.eongyeonglee95.chatgpt.site/#tour');assert.ok(!JSON.stringify(shared).includes('대두'));await capture(familyPage,'v2-tour');
  for(const width of [320,375,430,844,1440]){await familyPage.setViewportSize({width,height:width===844?390:900});for(const dest of ['results?q=콩나물밥','family','tour']){await familyPage.goto(BASE+'#'+dest);await check(familyPage,`v2 ${dest} ${width}`);}}
  await familyContext.setOffline(true);await familyPage.goto(BASE+'#results?q=콩나물밥');await familyPage.reload();await expect(familyPage.getByRole('heading',{name:'“콩나물밥” 레시피'})).toBeVisible();await familyContext.setOffline(false);
  // Simulate failed writes: UI must not announce success or discard the draft.
  const fail=await browser.newContext({viewport:{width:390,height:844}});await fail.addInitScript(()=>Storage.prototype.setItem=function(){throw new DOMException('Quota exceeded','QuotaExceededError');});const failPage=await fail.newPage();await failPage.goto(BASE+'#recipe?id=sprout-cooker');await failPage.getByRole('button',{name:'레시피 저장',exact:true}).click();await expect(failPage.getByRole('status')).toContainText('저장 공간이 부족');
  assert.deepEqual(errors,[]);
  await browser.close();
  console.log('PASS: search, empty state, compare, servings, bookmark, cook resume, feedback validation, persistence, recook, photo upload, draft, create/edit, XSS escaping, backup/restore, offline reload, 320/375/390/430/844/1440 layouts, reduced motion, storage failure, 9 recipes from 4 providers, family exclusions, selected eaters, member notes, clean sharing URL, repeated keyboard controls and member add/remove focus.');
})().catch(error=>{console.error(error);process.exit(1);});
