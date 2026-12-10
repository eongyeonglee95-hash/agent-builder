const { chromium, expect } = require(process.argv[2] || '@playwright/test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');

(async () => {
  const base = process.env.TEST_URL || 'http://127.0.0.1:4180';
  const { READING_ARTICLES, READING_CATEGORIES } = await import('../dist/reading-catalog.mjs');
  const { PUBLISHERS } = await import('../lib/feeds.mjs');
  const articles = READING_ARTICLES.map((a, i) => ({ id:`candidate-${i}`,title:a.title,url:a.source.url,summary:a.paragraphs[0],category:a.category,publisher:'nasa',tags:['science'],interest:0,hard:false,saved:false }));
  const lesson = { ...READING_ARTICLES[0],id:'article-rss-editorial-fixture',title:'A walk through the city.',titleKo:'검증용 도시 산책',candidateId:articles[0].id };
  let prefs = { categories:[],publishers:[],keywords:[],excluded:[],difficulty:'easy' };
  let history=[], calls=0, submitted, revision, failReview=false, failPrepare=true, offline=false, releaseReview, releaseRevision;
  const browser = await chromium.launch();
  const context = await browser.newContext({viewport:{width:1440,height:1000},timezoneId:'Asia/Seoul',locale:'ko-KR',reducedMotion:'reduce'});
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await fs.mkdir('.impeccable/review',{recursive:true});
  const boot=()=>({preferences:prefs,categories:READING_CATEGORIES,publishers:PUBLISHERS,calibration:articles,recommendations:articles.slice(0,3),sources:[],stale:false,total:articles.length});
  const routeApi = async r => {
    const req=r.request(),url=new URL(req.url()),body=req.method()==='POST'?req.postDataJSON():null;
    const reply=json=>r.fulfill({json});
    switch(url.pathname){
      case '/api/auth/config':return reply({enabled:false});
      case '/api/status':return reply({available:!offline});
      case '/api/history':return reply({history});
      case '/api/readings':if(offline)return r.abort();return reply({articles:[]});
      case '/api/discovery':if(offline)return r.abort();return reply(boot());
      case '/api/preferences':prefs=body;return reply({preferences:prefs});
      case '/api/feedback':Object.assign(articles.find(a=>a.id===body.id),body);return reply({ok:true});
      case '/api/candidates':{const list=articles.filter(a=>(url.searchParams.get('view')!=='saved'||a.saved)&&a.title.toLowerCase().includes((url.searchParams.get('q')||'').toLowerCase()));return reply({articles:list,total:list.length,more:false});}
      case '/api/feeds/refresh':return reply(boot());
      case '/api/readings/prepare':return failPrepare?r.fulfill({status:422,json:{error:'검증용 본문 오류 · 다른 글을 선택해 주세요.'}}):reply({article:lesson,cached:false});
      case '/api/coach/review':{
        calls++;submitted=body;
        if(failReview)return r.fulfill({status:503,json:{error:'검증용 연결 오류 · 다시 요청해 주세요.'}});
        if(releaseReview===true)await new Promise(resolve=>{releaseReview=resolve});
        const words=(body.answers.join(' ').match(/[A-Za-z]+/g)||[]).length;
        const review={summary:'검증용 피드백. 실제 사용자의 평가가 아닙니다.',mode:words<30?'practice':'rubric',scores:words<30?null:Object.fromEntries(['grammar','vocabulary','sentence_variety','coherence'].map(k=>[k,{score:3,reason:'검증용 평가'}])),strengths:['검증용: 경험을 짧게 설명했어요.'],corrections:[{original:'I goes for a walk.',improved:'I go for a walk.',reason:'검증용: I 다음에는 go를 써요.'}],next_practice:{focus:'검증용: 현재형으로 내 행동 쓰기',question:'What do you do before work?',hint:'I go…'},comparison:{summary:'조건이 다른 글은 점수만으로 비교하지 않아요.',reference_ids:[],comparable:false},reading_context:{summary:'검증용 읽기 근거',reference_ids:body.articleId?[`${body.articleId}:v1`]:[]}};
        const row={id:`${body.date}:${body.topicId}`,date:body.date,topicId:body.topicId,title:body.title,hintsUsed:body.hintsUsed,words,review,readingSources:body.articleId?[{...READING_ARTICLES.find(a=>a.id===body.articleId)||lesson}]:[]};
        history=[row,...history.filter(r=>r.id!==row.id)];return reply({entryId:row.id,review,readingSources:row.readingSources,history});
      }
      case '/api/coach/revision':revision=body;if(releaseRevision===true)await new Promise(resolve=>{releaseRevision=resolve});return reply({updatedAt:new Date().toISOString()});
      case '/api/thumbnail':case '/api/hooks':case '/api/daily':return r.fulfill({status:404,json:{error:'fixture'}});
      case '/api/thumbnails/generate':return r.fulfill({status:429,json:{error:'fixture'}});
      default:throw new Error(`Unmocked endpoint ${url.pathname}`);
    }
  };
  await context.route('**/api/**',routeApi);
  const capture=async name=>{await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:`.impeccable/review/editorial-${name}.png`,fullPage:true,animations:'disabled'});};
  const select=async id=>{await page.click('#stage-choose');if(!await page.locator('.local-library').evaluate(el=>el.open))await page.locator('.local-library>summary').click();await page.selectOption('#category-select','all');await page.selectOption('#topic-select',id);};
  const storage=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('one-page-english.v1')));
  try{
    await page.goto(base);await page.evaluate(()=>document.fonts.ready);
    // A new day opens on the blank page with pictures underneath; a reading is chosen.
    await expect(page.locator('.question:visible')).toHaveCount(1);await expect(page.locator('#reading-panel')).toBeHidden();await expect(page.locator('#picture-strip')).toBeVisible();await expect(page.locator('.side-day')).toHaveCount(1);
    await select(READING_ARTICLES[0].id);await expect(page.locator('#picture-strip')).toBeHidden();
    await expect(page.locator('.question:visible')).toHaveCount(1);await expect(page.locator('#reading-panel')).toBeVisible();
    assert.equal(await page.evaluate(()=>document.fonts.check('700 28px "Pretendard"')&&document.fonts.check('500 18px "Pretendard"')),true);
    for(const removed of ['preview-button','edit-button','print-button','previous-day','next-day','today-button','show-korean','stage-review'])assert.equal(await page.locator(`#${removed}`).count(),0);
    await capture('desktop');await page.setViewportSize({width:390,height:844});await capture('mobile');
    await page.setViewportSize({width:320,height:844});await capture('320');
    await page.click('#toggle-reading');await expect(page.locator('#reading-panel')).toBeHidden();await expect(page.locator('#answer-0')).toBeFocused();await capture('focus-mobile');
    await page.click('#toggle-reading');await expect(page.locator('#reading-panel')).toBeVisible();
    await page.setViewportSize({width:1440,height:1000});
    await page.fill('#answer-0','I like books.');await expect(page.locator('#complete-button')).toBeDisabled();
    const first='I goes for a walk. It helps me think. I feel calm afterward.';
    await page.fill('#answer-0',first);await page.locator('.hint-toggle').first().click();
    await page.click('#complete-button');await expect(page.locator('#revision-panel')).toBeVisible();assert.equal(calls,1);
    assert.deepEqual(submitted.answers,[first,'','','']);assert.deepEqual(submitted.hintsUsed,[0]);
    await expect(page.locator('#review-button')).toBeHidden();await expect(page.locator('.score-table')).toHaveCount(0);
    const assessedId=`${submitted.date}:${submitted.topicId}`;
    releaseRevision=true;await page.fill('#revision-answer','I go for a walk.');await page.click('#save-revision');await expect.poll(()=>typeof releaseRevision).toBe('function');
    await page.fill('#revision-answer','I go for a walk before work.');releaseRevision();releaseRevision=false;
    await expect(page.locator('#revision-status')).toHaveText('초안 저장됨');await page.click('#save-revision');await expect(page.locator('#revision-status')).toHaveText('고친 문장 저장됨');
    assert.equal(revision.content,'I go for a walk before work.');await expect(page.locator('#revision-receipt')).toBeVisible();await expect(page.locator('#receipt-comparison')).toContainText(first);await expect(page.locator('#receipt-comparison')).toContainText(revision.content);await capture('feedback');await page.setViewportSize({width:390,height:844});await capture('feedback-mobile');
    await page.click('#review-back');await page.fill('#answer-0',first+' I changed my draft.');await page.click('#more-question');await expect(page.locator('#answer-1')).toBeFocused();await page.fill('#answer-1','I walked near home yesterday.');
    await page.reload();await expect(page.locator('.question:visible')).toHaveCount(2);assert.deepEqual((await storage()).entries[assessedId].assessmentSubmission.answers,[first,'','','']);
    await page.click('#complete-button');await expect(page.locator('#revision-panel')).toBeVisible();assert.equal(calls,1,'Cached feedback must not buy another review');
    await page.click('#review-back');for(let i=2;i<4;i++){await page.click('#more-question');await page.fill(`#answer-${i}`,'My old answer remains here.');}
    await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('one-page-english.v1'));for(const e of Object.values(s.entries))delete e.visibleQuestions;localStorage.setItem('one-page-english.v1',JSON.stringify(s));});
    await page.reload();await expect(page.locator('.question:visible')).toHaveCount(4);
    await page.setViewportSize({width:1440,height:1000});
    for(const width of [320,390,768,1024,1440]){await page.setViewportSize({width,height:1000});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`Writing overflow ${width}`);}
    await page.click('#stage-choose');await expect(page.locator('.article-row')).toHaveCount(3);await expect(page.locator('.article-row button')).toHaveCount(6);
    await capture('library');await page.click('#open-preferences');await page.check('input[name=categories][value=psychology]');await page.selectOption('#preference-difficulty','standard');await page.locator('#preference-details>summary').click();await page.fill('#preference-keywords','창의성, AI');await page.click('#preferences-form [type=submit]');await expect(page.locator('#preferences-panel')).not.toBeVisible();await expect(page.locator('#preferences-summary')).toContainText('심리·생각');
    await page.click('#open-preferences');await page.locator('#preference-details>summary').click();await page.locator('.calibration-panel>summary').click();await page.locator('.calibration-choice').first().focus();await page.keyboard.press('Space');await expect(page.locator('.calibration-choice').first()).toBeFocused();
    await page.setViewportSize({width:390,height:844});await capture('preferences-mobile');await page.setViewportSize({width:320,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await page.click('#close-preferences');const save=page.locator('[data-feedback-action=save]').first();await save.focus();await page.keyboard.press('Space');await expect(save).toBeFocused();await expect(save).toHaveAttribute('aria-pressed','true');
    await page.click('[data-discovery-view=saved]');await expect(page.locator('.article-row')).toHaveCount(1);await page.click('#toggle-search');await page.fill('#article-search','no-match-fixture');await expect(page.locator('.article-row')).toHaveCount(0);await page.fill('#article-search','');await expect(page.locator('.article-row')).toHaveCount(1);
    await page.click('.prepare-reading');await expect(page.locator('#discovery-error')).toBeVisible();failPrepare=false;await page.click('.prepare-reading');await expect(page.locator('#reading-title')).toHaveText(lesson.title);
    await page.fill('#answer-0',first);failReview=true;await page.click('#complete-button');await expect(page.locator('#coach-status')).toContainText('검증용 연결 오류');await expect(page.locator('#review-button')).toBeVisible();assert.equal((await storage()).entries[`${submitted.date}:${lesson.id}`].answers[0],first);
    failReview=false;releaseReview=true;await page.click('#review-button');await expect.poll(()=>typeof releaseReview).toBe('function');await select('small-change');releaseReview();releaseReview=false;await page.waitForTimeout(150);await expect(page.locator('#coach-result')).toBeHidden();
    await select(lesson.id);await page.click('#complete-button');await expect(page.locator('#revision-panel')).toBeVisible();await page.click('#review-back');
    offline=true;await page.reload();await expect(page.locator('#reading-title')).toHaveText(lesson.title);await page.click('#review-back');await expect(page.locator('#answer-0')).toHaveValue(first);offline=false;await page.reload();
    await select('small-change');const paragraph='I like taking a quiet walk around my neighborhood before work because it helps me notice the small things around me. Yesterday I saw a new cafe and met a friendly neighbor near the park. ';
    for(let i=0;i<4;i++){if(i)await page.click('#more-question');await page.fill(`#answer-${i}`,paragraph.repeat(2));}
    const pdf=await page.pdf({path:'.impeccable/review/editorial-a4.pdf',format:'A4'});assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,1);
    await page.click('#complete-button');await expect(page.locator('#revision-panel')).toBeVisible();await page.locator('.review-details>summary').click();await expect(page.locator('.score-table')).toBeVisible();
    await page.click('#nav-history');await expect(page.locator('.history-item')).toHaveCount(3);await capture('history');
    const yesterday=new Date(`${submitted.date}T12:00:00`);yesterday.setDate(yesterday.getDate()-1);await page.fill('#entry-date',yesterday.toISOString().slice(0,10));await page.locator('#entry-date').dispatchEvent('change');
    await page.fill('#answer-0','Yesterday I walked along a quiet street.');await page.click('#complete-button');await expect(page.locator('#revision-panel')).toBeVisible();await page.click('.brand');await page.click('#review-back');await expect(page.locator('#recall-panel')).toBeVisible();await page.locator('#recall-panel>summary').click();await page.fill('#recall-answer','I enjoy a quiet walk.');await page.reload();await page.click('#review-back');assert.equal(await page.inputValue('#recall-answer'),'I enjoy a quiet walk.');
    assert.deepEqual(errors,[]);
    const blocked=await browser.newContext();await blocked.route('**/api/**',routeApi);await blocked.addInitScript(()=>{Object.defineProperty(Storage.prototype,'setItem',{value(){throw new Error('blocked')}})});const bp=await blocked.newPage();await bp.goto(base);await bp.fill('#answer-0','My draft is still available.');await expect(bp.locator('#storage-alert')).toBeVisible();const [download]=await Promise.all([bp.waitForEvent('download'),bp.click('#download-button')]);assert.ok((await fs.readFile(await download.path(),'utf8')).includes('My draft is still available.'));await blocked.close();
    assert.equal((await context.request.get(`${base}/.env.local`)).status(),404);
    assert.equal((await context.request.post(`${base}/api/coach/review`,{headers:{Origin:'https://unrelated.example'},data:{}})).status(),403);
    console.log(JSON.stringify({status:'passed',checks:['single-click feedback and retry','short qualitative vs longer scored feedback','immutable original and legacy answers','revision race safety','late responses stay with entry','RSS preferences/calibration/bookmarks/errors','dynamic reading offline','history/date/recall','font loading and 320–1440 layout','one-page A4 prose','storage failure export','origin and secret isolation'],live_api_calls:0}));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
