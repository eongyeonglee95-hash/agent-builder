// Synthetic images and mocked scans: no paid API calls or family data.
const {chromium,expect}=require(process.env.PLAYWRIGHT_MODULE||'/Users/hanwha/agent-builder/dev_agents/retire-together/web/node_modules/@playwright/test');
const fs=require('node:fs');
const BASE=process.env.TEST_BASE||'http://127.0.0.1:4178/';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=','base64');
const file=n=>({name:`receipt-${n}.png`,mimeType:'image/png',buffer:png});
(async()=>{
 const browser=await chromium.launch({channel:'chromium-headless-shell'});
 try{
  const context=await browser.newContext({viewport:{width:375,height:812},serviceWorkers:'block'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  let calls=0,responses=[];
  await page.route('**/api/pantry/scan',async route=>{
   calls++; const answer=responses.shift()||{items:[{name:'두부',quantity:'1모'}]};
   await new Promise(resolve=>setTimeout(resolve,100));
   await route.fulfill({status:answer.error?502:200,contentType:'application/json',body:JSON.stringify(answer)});
  });
  await page.goto(BASE+'#pantry');
  await expect(page.locator('#scan-label')).toHaveText('사진 넣기');
  await expect(page.locator('#pantry-photo')).toHaveAttribute('multiple','');
  await page.locator('#pantry-photo').setInputFiles(Array.from({length:6},(_,n)=>file(n)));
  await expect(page.getByText('사진은 한 번에 5장까지 골라 주세요.',{exact:true})).toBeVisible();
  if(calls)throw Error('Over-limit selection called API');
  responses=[{items:[{name:'두부',quantity:'1모'}]},{error:true,message:'사진을 읽지 못했어요.'},{items:[{name:'두부',quantity:'2모'},{name:'대파',quantity:'1단'}]}];
  await page.locator('#pantry-photo').setInputFiles([file(1),file(2),file(3)]);
  await expect(page.locator('#pantry-photo')).toBeDisabled();
  await expect(page.getByRole('status').filter({hasText:'사진 1 / 3'})).toBeVisible();
  await expect(page.locator('.scan-list li')).toHaveCount(2);
  await expect(page.locator('.scan-review')).toContainText('2번 사진');
  await expect(page.locator('.scan-review')).toContainText('겹친 재료');
  await expect(page.locator('[data-scan-index="0"][data-scan-key="quantity"]')).toHaveValue('1모');
  await page.locator('[data-scan-index="0"][data-scan-key="quantity"]').fill('3모');
  await page.locator('#scan-check-1').uncheck();
  fs.mkdirSync('.impeccable/review',{recursive:true});
  for(const width of [320,390,1440]){
   await page.setViewportSize({width,height:900});await page.evaluate(()=>scrollTo(0,0));
   if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Horizontal overflow '+width);
   await page.screenshot({path:`.impeccable/review/multi-photo-${width}.png`,fullPage:true});
  }
  responses=[{items:[{name:'달걀',quantity:'6개'}]}];
  await page.locator('#pantry-photo').setInputFiles([file(4)]);
  await expect(page.locator('.scan-list li')).toHaveCount(3);
  await expect(page.locator('[data-scan-index="0"][data-scan-key="quantity"]')).toHaveValue('3모');
  await expect(page.locator('#scan-check-1')).not.toBeChecked();
  await page.locator('#scan-apply').click();
  await expect(page.locator('.fridge-chip')).toHaveCount(2);
  await page.reload();await page.locator('.fridge-chip').filter({hasText:'두부'}).click();await expect(page.locator('.fridge-panel')).toContainText('3모');
  await expect(page.locator('#scan-label')).toHaveText('사진 넣기');
  responses=[{error:true,message:'오늘 사진 읽기 횟수를 모두 썼어요.'}];
  await page.locator('#pantry-photo').setInputFiles([file(5)]);
  await expect(page.getByRole('status').filter({hasText:'오늘 사진 읽기 횟수'})).toBeVisible();
  await expect(page.locator('#pantry-photo')).toBeEnabled();
  // Broken image skipped; the following valid photo still succeeds.
  responses=[{items:[{name:'양파',quantity:'1개'}]}];
  await page.locator('#pantry-photo').setInputFiles([{name:'broken.png',mimeType:'image/png',buffer:Buffer.from('bad')},file(6)]);
  await expect(page.locator('.scan-list li')).toHaveCount(1);
  await expect(page.locator('.scan-review')).toContainText('1번 사진');
  await page.locator('[data-action="scan-cancel"]').click();
  await expect(page.locator('.fridge-chip')).toHaveCount(2);
  if(errors.length)throw Error(errors.join('\n'));
  console.log('multi-photo ok: limit, sequential progress, partial/all failures, deduplication, append, edits, save/reload, cancel, 320/390/1440');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
