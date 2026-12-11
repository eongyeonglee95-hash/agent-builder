const { chromium, expect } = require(process.argv[2] || '@playwright/test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');

(async () => {
  const { READING_ARTICLES, READING_CATEGORIES } = await import('../dist/reading-catalog.mjs');
  const { PUBLISHERS } = await import('../lib/feeds.mjs');
  const articles = READING_ARTICLES.map((a, i) => ({id:`fixture-${i}`, title:a.title, summary:a.paragraphs[0], url:a.source.url, category:a.category, publisher:'nasa', interest:0, saved:false}));
  articles[0].title = 'Why a quiet walk can change the way you think about a busy day';
  articles[1].title = 'What happens when we make a little more room for curiosity?';
  articles[2].title = 'The small rituals that make an unfamiliar place feel like home';
  let preferences = {categories:['psychology','travel'], publishers:['guardian'], keywords:['quiet mornings'], excluded:['politics'], difficulty:'easy'};
  let failSave = false, failRefresh = false, holdSave = false, releaseSave, savedPayload;
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce',locale:'ko-KR'});
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const boot = () => ({preferences,categories:READING_CATEGORIES,publishers:PUBLISHERS,calibration:articles,recommendations:articles.slice(0,3),total:articles.length,stale:false});
  await page.route('**/api/**', async route => {
    const req=route.request(), url=new URL(req.url()), body=req.method()==='POST'?req.postDataJSON():null;
    const reply=json=>route.fulfill({json});
    switch(url.pathname) {
      case '/api/auth/config':return reply({enabled:false});
      case '/api/status':return reply({available:false});
      case '/api/history':return reply({history:[]});
      case '/api/readings':return reply({articles:[]});
      case '/api/discovery':return reply(boot());
      case '/api/preferences':
        if(failSave)return route.fulfill({status:503,json:{error:'검증용 저장 오류 · 다시 저장해 주세요.'}});
        if(holdSave)await new Promise(resolve=>{releaseSave=resolve});
        preferences=body; savedPayload=body; return reply({preferences});
      case '/api/feedback':Object.assign(articles.find(a=>a.id===body.id),body);return reply({ok:true});
      case '/api/candidates': {
        const category=url.searchParams.get('category');
        const found=articles.filter(a=>(!category||category===a.category)&&(url.searchParams.get('view')!=='saved'||a.saved)&&a.title.toLowerCase().includes((url.searchParams.get('q')||'').toLowerCase()));
        return reply({articles:found,total:found.length,more:false});
      }
      case '/api/feeds/refresh':return failRefresh?route.fulfill({status:503,json:{error:'fixture'}}):reply(boot());
      case '/api/thumbnail':case '/api/hooks':case '/api/daily':return route.fulfill({status:404,json:{error:'fixture'}});
      case '/api/thumbnails/generate':return route.fulfill({status:429,json:{error:'fixture'}});
      default:throw new Error(`Unexpected API request: ${url.pathname}`);
    }
  });
  await fs.mkdir('.impeccable/review',{recursive:true});
  const capture = async name => { await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:`.impeccable/review/discovery-${name}.png`,fullPage:true}); };
  const open = () => page.click('#open-preferences');
  const submit = () => page.click('#preferences-form [type=submit]');
  try {
    await page.goto(process.env.TEST_URL||'http://127.0.0.1:4180');await page.click('#stage-choose');await page.evaluate(()=>document.fonts.ready);
    await expect(page.locator('.article-row')).toHaveCount(3);await expect(page.locator('#article-search')).toBeHidden();
    await expect(page.locator('#preferences-summary')).toContainText('심리·생각');await capture('desktop');
    const topics = page.getByRole('group', { name: 'Reading topics' });
    await topics.getByRole('button', { name: 'Food', exact:true }).click();
    await expect(page.locator('[data-discovery-view=all]')).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('.article-row')).toHaveCount(articles.filter(a=>a.category==='food').length);
    await expect(page.locator('.article-row:not([data-category=food])')).toHaveCount(0);
    await page.click('[data-discovery-view=saved]');
    await expect(page.locator('#article-list')).toContainText('이 분야에 저장한 글이 없어요.');
    await page.click('[data-discovery-view=recommended]');
    await expect(topics.getByRole('button', { name: 'All topics' })).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('.article-row')).toHaveCount(3);
    assert.ok((await page.locator('.article-row').last().boundingBox()).y < 850, 'All three recommendations start within the desktop viewport');
    await open();await expect(page.locator('#preferences-title')).toBeFocused();await expect(page.locator('#preference-keywords')).toBeHidden();await capture('preferences-desktop');
    await page.uncheck('input[name=categories][value=psychology]');await page.keyboard.press('Escape');await expect(page.locator('#open-preferences')).toBeFocused();
    await open();await expect(page.locator('input[name=categories][value=psychology]')).toBeChecked();
    await page.selectOption('#preference-difficulty','standard');failSave=true;await submit();
    await expect(page.locator('#preferences-status')).toContainText('검증용 저장 오류');await expect(page.locator('#preferences-panel')).toBeVisible();
    await capture('preferences-error-desktop');
    await expect(page.locator('#preference-difficulty')).toHaveValue('standard');failSave=false;holdSave=true;await submit();
    await expect.poll(()=>typeof releaseSave).toBe('function');await expect(page.locator('#preference-difficulty')).toBeDisabled();
    await page.keyboard.press('Escape');await expect(page.locator('#open-preferences')).toBeDisabled();releaseSave();holdSave=false;
    await expect(page.locator('#open-preferences')).toBeEnabled();await expect(page.locator('#preferences-summary')).toContainText('조금 더 길게');
    assert.deepEqual(savedPayload,{categories:['psychology','travel'],publishers:['guardian'],keywords:['quiet mornings'],excluded:['politics'],difficulty:'standard'},'Basic settings preserve collapsed advanced preferences');
    await open();await page.locator('#preference-details>summary').click();await expect(page.locator('#preference-keywords')).toHaveValue('quiet mornings');
    await page.fill('#preference-keywords','books, nature');await page.fill('#preference-excluded','');await submit();await expect(page.locator('#preferences-panel')).not.toBeVisible();await expect(page.locator('#open-preferences')).toBeFocused();
    assert.deepEqual(savedPayload.keywords,['books','nature']);assert.deepEqual(savedPayload.excluded,[]);
    await page.setViewportSize({width:390,height:844});await capture('mobile');await open();await capture('preferences-mobile');
    await page.setViewportSize({width:320,height:700});await page.locator('#preference-details>summary').click();await page.locator('.calibration-panel>summary').click();
    const choiceInView=async locator=>{const box=await locator.boundingBox(),body=await page.locator('.preferences-body').boundingBox();assert.ok(box.y-4>=body.y&&box.y+box.height+4<=body.y+body.height,'The focused title and outline stay fully visible after selection');};
    const firstChoice=page.locator('.calibration-choice').first();await firstChoice.focus();await page.keyboard.press('Space');await expect(firstChoice).toBeFocused();await expect(firstChoice).toHaveAttribute('aria-pressed','true');await expect(page.locator('#calibration-status')).toHaveText('취향 반영됨');await choiceInView(firstChoice);await capture('calibration-first-320');
    const choice=page.locator('.calibration-choice').last();await choice.focus();await page.keyboard.press('Space');await expect(choice).toBeFocused();await expect(choice).toHaveAttribute('aria-pressed','true');
    await choiceInView(choice);await capture('calibration-last-320');
    await capture('advanced-320');
    const footer=await page.locator('.preference-actions').boundingBox();assert.ok(footer.y+footer.height<=700,'Save stays visible while advanced settings scroll');
    await page.keyboard.press('Escape');await expect(page.locator('#open-preferences')).toBeFocused();
    await page.click('[data-discovery-view=saved]');await expect(page.locator('#article-list')).toContainText('저장하면');
    await page.click('[data-discovery-view=recommended]');const bookmark=page.locator('.article-save').first();await bookmark.focus();await page.keyboard.press('Space');await expect(bookmark).toBeFocused();await expect(bookmark).toHaveAttribute('aria-pressed','true');
    await page.click('[data-discovery-view=saved]');await expect(page.locator('.article-row')).toHaveCount(1);
    await page.click('#toggle-search');await expect(page.locator('#article-search')).toBeFocused();await page.fill('#article-search','no-match-fixture');await expect(page.locator('.article-row')).toHaveCount(0);await expect(page.locator('#article-list')).toContainText('검색 결과가 없어요');await capture('search-empty-320');
    await page.keyboard.press('Escape');await expect(page.locator('#article-search')).toBeHidden();await expect(page.locator('#toggle-search')).toBeFocused();await expect(page.locator('.article-row')).toHaveCount(1);
    await page.click('[data-discovery-view=recommended]');failRefresh=true;await page.click('#refresh-feeds');await expect(page.locator('#discovery-error')).toBeVisible();await expect(page.locator('#discovery-status')).not.toContainText('가져오는 중');failRefresh=false;
    await page.click('#refresh-feeds');await expect(page.locator('#discovery-error')).toBeHidden();
    for(const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:844});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`Library overflow at ${width}`);
      await open();assert.equal(await page.locator('#preferences-panel').evaluate(el=>el.scrollWidth<=el.clientWidth),true,`Dialog overflow at ${width}`);await page.keyboard.press('Escape');
    }
    await page.reload();await page.click('#stage-choose');await open();await expect(page.locator('#preference-difficulty')).toHaveValue('standard');await page.locator('#preference-details>summary').click();await expect(page.locator('#preference-keywords')).toHaveValue('books, nature');
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({status:'passed',checks:['compact library','basic and advanced preference preservation','cancel and keyboard focus','save failure and pending-save close','persisted settings reload','calibration focus','bookmark and saved view','search clear and Escape','refresh failure recovery','320–1440 layouts'],live_api_calls:0}));
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
