const {chromium,expect}=require(process.argv[2]||'@playwright/test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
(async()=>{
 const {READING_ARTICLES,READING_CATEGORIES}=await import('../dist/reading-catalog.mjs');
 const base=process.env.TEST_URL||'http://127.0.0.1:4180',browser=await chromium.launch();
 const records=new Map(),idFor=email=>email.startsWith('alice')?'11111111-1111-4111-8111-111111111111':'22222222-2222-4222-8222-222222222222';
 const contexts=[];let aiCalls=0;
 async function device(email){
  const context=await browser.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Seoul',locale:'ko-KR',reducedMotion:'reduce'});contexts.push(context);
  let offline=false;
  const user={id:idFor(email),aud:'authenticated',role:'authenticated',email,email_confirmed_at:new Date().toISOString(),app_metadata:{provider:'email'},user_metadata:{},identities:[],created_at:new Date().toISOString()};
  const payload={sub:user.id,aud:'authenticated',role:'authenticated',exp:Math.floor(Date.now()/1000)+3600,iat:Math.floor(Date.now()/1000)};
  const token=[{alg:'HS256',typ:'JWT'},payload].map(v=>Buffer.from(JSON.stringify(v)).toString('base64url')).join('.')+'.fixture';
  await context.route('**/auth/v1/**',r=>{
   if(r.request().url().includes('/token'))return r.fulfill({json:{access_token:token,token_type:'bearer',expires_in:3600,refresh_token:'fixture-refresh',user}});
   if(r.request().url().includes('/logout'))return r.fulfill({status:204,body:''});
   return r.fulfill({json:user});
  });
  await context.route('**/api/**',async r=>{
   const req=r.request(),path=new URL(req.url()).pathname,reply=json=>r.fulfill({json});
   if(path==='/api/auth/config')return reply({enabled:true,url:base,publishableKey:'fixture-public-key'});
   assert.equal(req.headers().authorization,`Bearer ${token}`,'private request carries current session');
   if(!records.has(user.id))records.set(user.id,new Map());const rows=records.get(user.id);
   if(path==='/api/auth/session')return reply({user});
   if(path==='/api/notebook'){
    if(req.method()==='GET')return reply({records:[...rows.values()]});
    if(offline)return r.abort();
    const body=req.postDataJSON(),old=rows.get(body.id);
    if((old?.revision||0)!==body.revision)return r.fulfill({status:409,json:{...old,conflict:true}});
    const row={...body,revision:body.revision+1};rows.set(body.id,row);return reply(row);
   }
   if(path==='/api/readings')return reply({articles:READING_ARTICLES});
   if(path==='/api/status')return reply({available:true});
   if(path==='/api/history')return reply({history:[]});
   if(path==='/api/discovery'||path==='/api/feeds/refresh')return reply({preferences:{categories:[],publishers:[],keywords:[],excluded:[],difficulty:'easy'},categories:READING_CATEGORIES,publishers:[],calibration:[],recommendations:[],sources:[],total:0,stale:false});
   if(path==='/api/candidates')return reply({articles:[],total:0,more:false});
   if(path==='/api/export')return reply({format:'fixture',data:[...rows.values()]});
   if(path.includes('/coach/')||path.includes('/prepare'))aiCalls++;
   if(path.startsWith('/api/thumbnail')||path==='/api/hooks'||path==='/api/daily')return r.fulfill({status:404,json:{error:'fixture'}});
   throw new Error(`Unmocked ${path}`);
  });
  const page=await context.newPage();page.setDefaultTimeout(10000);
  await page.goto(base);await expect(page.locator('#login-form')).toBeVisible();
  if(email.startsWith('alice'))await page.screenshot({path:'.impeccable/review/cloud-login-mobile.png',fullPage:true});
  await page.fill('#login-email',email);await page.fill('#login-password','fixture-password');await page.click('#login-submit');
  await expect(page.locator('body')).toHaveAttribute('data-auth','ready');await expect(page.locator('#answer-0')).toBeVisible();
  return{page,context,user,rows:records.get(user.id),offline:v=>{offline=v}};
 }
 try{
  const a=await device('alice@example.test');
  const initialTitle=await a.page.locator('#reading-title').textContent();
  await expect(a.page.locator('#more-question')).toBeHidden();
  const hint=a.page.locator('.hint-toggle').first();await hint.focus();await a.page.keyboard.press('Enter');await expect(hint).toHaveAttribute('aria-expanded','true');await a.page.keyboard.press('Space');await expect(hint).toHaveAttribute('aria-expanded','false');
  const first='I enjoy writing about my day before dinner.';await a.page.fill('#answer-0',first);await expect(a.page.locator('#more-question')).toBeVisible();
  await expect.poll(()=>[...a.rows.values()].find(r=>r.value.answers?.[0]===first)).toBeTruthy();
  const b=await device('bob@example.test');await expect(b.page.locator('#answer-0')).toHaveValue('');assert.equal(b.rows.size,0);
  const second=await device('alice@example.test');await expect(second.page.locator('#answer-0')).toHaveValue(first);
  const newer='I wrote this on my second device today.';await second.page.fill('#answer-0',newer);await expect.poll(()=>[...a.rows.values()].some(r=>r.value.answers?.[0]===newer)).toBeTruthy();
  await a.page.fill('#answer-0','I still have my own unsaved sentence here.');await expect(a.page.locator('#sync-conflict')).toBeVisible();await expect(a.page.locator('#conflict-server')).toContainText(newer);
  await a.page.screenshot({path:'.impeccable/review/cloud-conflict-mobile.png',fullPage:false});
  await a.page.click('#conflict-use-server');await expect(a.page.locator('#answer-0')).toHaveValue(newer);
  const serverRow=[...a.rows.values()].find(r=>r.value.answers?.[0]===newer);serverRow.value.revision='A revision from the other device.';serverRow.revision++;
  await a.page.locator('#revision-answer').evaluate(el=>{el.value='A different local revision.';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await a.page.reload();await expect(a.page.locator('#sync-conflict')).toBeVisible();await expect(a.page.locator('#conflict-context')).toContainText(initialTitle);await expect(a.page.locator('#conflict-local')).toContainText('A different local revision.');await expect(a.page.locator('#conflict-server')).toContainText('A revision from the other device.');
  await expect(a.page.locator('#conflict-title')).toBeFocused();
  assert.ok((await a.page.locator('#conflict-title').boundingBox()).y>0,'conflict heading starts in the viewport');
  await a.page.keyboard.press('Tab');await expect(a.page.locator('.conflict-options')).toBeFocused();await a.page.keyboard.press('End');
  await expect.poll(()=>a.page.locator('.conflict-options').evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
  assert.ok((await a.page.locator('#conflict-use-local').boundingBox()).y<800,'conflict actions stay in view');
  await a.page.locator('.conflict-options').evaluate(el=>{el.scrollTop=0});await a.page.locator('#conflict-title').focus();
  await a.page.screenshot({path:'.impeccable/review/cloud-conflict-mobile.png',fullPage:false});await a.page.click('#conflict-use-server');
  a.offline(true);const pending='My offline changes must survive a page reload.';await a.page.fill('#answer-0',pending);await expect(a.page.locator('#save-status')).toContainText('재시도');
  await a.page.reload();await expect(a.page.locator('#answer-0')).toHaveValue(pending);
  a.offline(false);await a.page.evaluate(()=>dispatchEvent(new Event('online')));await expect.poll(()=>[...a.rows.values()].some(r=>r.value.answers?.[0]===pending)).toBeTruthy();
  await a.page.click('#nav-history');await a.page.locator('#account-panel>summary').click();await expect(a.page.locator('#account-email')).toHaveText('alice@example.test');await a.page.screenshot({path:'.impeccable/review/cloud-account-mobile.png',fullPage:true});
  await a.page.click('.brand');a.offline(true);const unsynced='This pending local writing must be included in my backup.';await a.page.fill('#answer-0',unsynced);await expect(a.page.locator('#save-status')).toContainText('재시도');await a.page.click('#nav-history');
  const[download]=await Promise.all([a.page.waitForEvent('download'),a.page.click('#export-data')]);assert.match(download.suggestedFilename(),/one-page-.*\.json/);
  const backup=JSON.parse(await fs.readFile(await download.path(),'utf8'));assert.equal(backup.hasPendingChanges,true);assert.ok(Object.values(backup.deviceNotebook.entries).some(e=>e.answers[0]===unsynced));a.offline(false);
  await a.page.click('#sign-out');await expect(a.page.locator('#login-form')).toBeVisible();await expect(a.page.locator('#main')).toBeHidden();
  const switched=await device('alice@example.test');
  await switched.page.evaluate(()=>{document.getElementById('conflict-local').textContent='Private account comparison';document.getElementById('sync-conflict').showModal();});
  await switched.context.route('**/api/status',r=>r.fulfill({status:401,json:{error:'authentication_required'}}));
  await switched.page.evaluate(async()=>{await(await import('/session.js')).apiFetch('/api/status')});
  await expect(switched.page.locator('#sync-conflict')).not.toBeVisible();await expect(switched.page.locator('#main')).toBeHidden();
  await switched.context.unroute('**/api/status');await switched.page.reload();await expect(switched.page.locator('body')).toHaveAttribute('data-auth','ready');
  await switched.page.click('#stage-choose');await switched.page.click('#open-preferences');await expect(switched.page.locator('#preferences-panel')).toBeVisible();
  assert.equal(await switched.page.evaluate(async()=>{
    const key=Object.keys(localStorage).find(k=>k.endsWith('-auth-token')),session=JSON.parse(localStorage.getItem(key));
    session.user.id='22222222-2222-4222-8222-222222222222';session.user.email='bob@example.test';
    const claims=JSON.parse(atob(session.access_token.split('.')[1]));claims.sub=session.user.id;
    session.access_token=session.access_token.split('.')[0]+'.'+btoa(JSON.stringify(claims)).replaceAll('=','')+'.fixture';
    localStorage.setItem(key,JSON.stringify(session));
    try{await(await import('/session.js')).apiFetch('/api/notebook',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});return false;}catch{return true;}
  }),true,'a changed session cannot send the previous account draft');
  await expect(switched.page.locator('#main')).toBeHidden();await expect(switched.page.locator('#preferences-panel')).not.toBeVisible();await expect(switched.page.locator('#auth-status')).toContainText('계정이 변경');assert.equal(b.rows.size,0);
  const failed=await browser.newContext();let attempts=0;await failed.route('**/api/auth/config',r=>{attempts++;return r.abort();});const failurePage=await failed.newPage();await failurePage.goto(base);await expect(failurePage.locator('#auth-status')).toContainText('앱에 연결하지 못했어요');await expect(failurePage.locator('#login-form')).toBeHidden();await failurePage.click('#auth-retry');await expect.poll(()=>attempts).toBe(2);
  assert.equal(aiCalls,0);console.log(JSON.stringify({status:'passed',checks:['invite login','account-isolated drafts','second device restore','stale write conflict','offline pending recovery','keyboard hint','conditional question action','revision-only conflict preview and keyboard scrolling','export includes unsynced local text','startup retry','export/logout','changed-session write guard'],live_api_calls:0}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
