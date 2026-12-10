const {chromium,expect}=require(process.argv[2]||'@playwright/test');
const assert=require('node:assert/strict');
(async()=>{
 const {READING_ARTICLES,READING_CATEGORIES}=await import('../dist/reading-catalog.mjs');
 const base=process.env.TEST_URL||'http://127.0.0.1:4180',browser=await chromium.launch();let aiCalls=0;
 const now=new Date(),date=n=>new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()+n,12)).toISOString().slice(0,10),today=date(0);
 const make=(offset,extra={})=>({date:date(offset),topicId:READING_ARTICLES[0].id,answers:['I goes to a quiet cafe before work.','','',''],hintsUsed:[],...extra});
 const id=e=>`${e.date}:${e.topicId}`;
 const first=make(-3,{completed:true,assessmentSubmission:{answers:['I goes to a quiet cafe before work.','','','']},revision:'I go to a quiet cafe before work.',revisionSavedAt:date(-3)+'T12:00:00Z'});
 const recent=make(-2,{completed:true,assessmentSubmission:{answers:['I enjoys the morning.','','','']}});
 const review={summary:'검증용 피드백',strengths:['검증용 장점'],corrections:[{original:first.answers[0],improved:'I go to a quiet cafe before work.',reason:'검증용: I 다음에는 go를 써요.'}],next_practice:{focus:'현재형으로 내 일상 쓰기',question:'What do you do before work?',hint:'I go…'},comparison:{summary:'검증용',reference_ids:[]}};
 const history=[recent,first].map(e=>({id:id(e),date:e.date,title:'Synthetic learning example',review}));
 async function setup(entries,rows){
  const context=await browser.newContext({viewport:{width:1440,height:1000},timezoneId:'Asia/Seoul',locale:'ko-KR',reducedMotion:'reduce'});
  await context.addInitScript(state=>{if(!localStorage.getItem('one-page-english.v1'))localStorage.setItem('one-page-english.v1',JSON.stringify(state));},{version:1,entries:Object.fromEntries(entries.map(e=>[id(e),e])),lastTopic:{},catalog:[],recalls:{}});
  await context.route('**/api/**',r=>{const path=new URL(r.request().url()).pathname,reply=json=>r.fulfill({json});
   if(path==='/api/auth/config')return reply({enabled:false});
   if(path==='/api/status')return reply({available:true});
   if(path==='/api/history')return reply({history:rows});
   if(path==='/api/readings')return reply({articles:[]});
   if(path==='/api/discovery')return reply({preferences:{categories:[],publishers:[],keywords:[],excluded:[],difficulty:'easy'},categories:READING_CATEGORIES,publishers:[],calibration:[],recommendations:[],sources:[],total:0,stale:false});
   if(path.startsWith('/api/coach/'))aiCalls++;
   if(path.startsWith('/api/thumbnail')||path==='/api/hooks'||path==='/api/daily')return r.fulfill({status:404,json:{error:'fixture'}});
   throw Error('Unmocked '+path);
  });
  const page=await context.newPage();page.setDefaultTimeout(10000);const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base);await expect(page.locator('#answer-0')).toBeVisible();await page.evaluate(()=>document.fonts.ready);return{page,context,errors};
 }
 try{
  const unfinished=make(-1),resume=await setup([unfinished],[]);
  await expect(resume.page.locator('#resume-excerpt')).toContainText(unfinished.answers[0]);await expect(resume.page.locator('#recall-panel')).toBeHidden();
  await resume.page.screenshot({path:'.impeccable/review/learning-resume-desktop.png',fullPage:true});
  await resume.page.setViewportSize({width:390,height:844});await resume.page.screenshot({path:'.impeccable/review/learning-resume-mobile.png',fullPage:true});
  await resume.page.locator('#resume-writing').focus();await resume.page.keyboard.press('Enter');await expect(resume.page.locator('#answer-0')).toBeFocused();await expect(resume.page.locator('#answer-0')).toHaveValue(unfinished.answers[0]);await expect(resume.page.locator('#reading-panel')).toBeHidden();
  assert.equal(await resume.page.inputValue('#entry-date'),date(-1));assert.deepEqual(resume.errors,[]);await resume.context.close();
  const learning=await setup([first,recent],history),page=learning.page;
  await expect(page.locator('#recall-panel')).toBeVisible();await expect(page.locator('#resume-panel')).toBeHidden();
  await page.screenshot({path:'.impeccable/review/learning-return-desktop.png',fullPage:true});
  await page.locator('#recall-title').focus();await page.keyboard.press('Enter');await expect(page.locator('#recall-question')).toBeVisible();await expect(page.locator('#recall-suggestion')).toBeHidden();
  await page.fill('#recall-answer','I go to a quiet cafe before work.');await expect(page.locator('#recall-status')).toContainText('복습 저장됨');
  const key=await page.locator('#recall-answer').getAttribute('data-recall-key');assert.equal(key,`${today}:${id(first)}`);
  await page.reload();await page.locator('#recall-title').click();await expect(page.locator('#recall-answer')).toHaveValue('I go to a quiet cafe before work.');assert.equal(await page.locator('#recall-answer').getAttribute('data-recall-key'),key);
  await page.locator('#recall-reference>summary').click();await expect(page.locator('#recall-reference-label')).toContainText('AI 제안');
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:'.impeccable/review/learning-recall-mobile.png',fullPage:true});
  await page.click('#nav-history');await expect(page.locator('#practice-days>li')).toHaveCount(7);await expect(page.locator('#practice-count')).toHaveText('2일치 작문 · 수정본 1편 · 복습 1일');
  await expect(page.locator('#notebook-comparison')).toContainText(first.revision);await expect(page.locator('#notebook-comparison')).toContainText(first.answers[0]);
  await page.locator('#sentence-collection>summary').click();await expect(page.locator('.saved-expression')).toHaveCount(1);await expect(page.locator('.expression-date')).toContainText('AI 제안');
  await page.screenshot({path:'.impeccable/review/learning-history-mobile.png',fullPage:true});
  for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:1000});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'history overflow '+width);}
  await page.screenshot({path:'.impeccable/review/learning-history-desktop.png',fullPage:true});
  await page.click('.brand');await page.setViewportSize({width:320,height:844});await expect(page.locator('#reading-panel')).toBeHidden();assert.ok((await page.locator('#answer-0').boundingBox()).y<844);await page.screenshot({path:'.impeccable/review/learning-focus-320.png',fullPage:true});
  const lines=Array.from({length:14},(_,i)=>`A short line ${i+1}.`).join('\n');assert.ok(lines.length<600);
  const long=make(-1,{completed:true,assessmentSubmission:{answers:[lines,'','','']},revision:lines+'\nMy own ending.',revisionSavedAt:date(-1)+'T12:00:00Z'});
  const scrollCase=await setup([long],history);await scrollCase.page.setViewportSize({width:320,height:844});await scrollCase.page.click('#nav-history');
  const prose=scrollCase.page.locator('#notebook-comparison .comparison-prose').first();await expect(prose).toBeVisible();await prose.focus();await expect(prose).toBeFocused();await scrollCase.page.keyboard.press('End');
  await expect.poll(()=>prose.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
  assert.equal(await scrollCase.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await scrollCase.context.close();
  assert.deepEqual(learning.errors,[]);assert.equal(aiCalls,0);console.log('Passed: unfinished return, mobile focus, spaced personal recall, reload stability, actual revision evidence, deduplicated AI suggestions, seven-day activity, keyboard/320–1440 layouts. No paid AI calls.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
