// Family sharing: merge rules, passcode gate, and two phones staying in step.
// Starts its own server on port 4177 with a throwaway data folder.
const {chromium,expect}=require(process.env.PLAYWRIGHT_MODULE||'/Users/hanwha/agent-builder/dev_agents/retire-together/web/node_modules/@playwright/test');
const openChip=async(pg,n)=>{const c=pg.locator('.fridge-chip',{hasText:n}).first();if(await c.getAttribute('aria-expanded')!=='true')await c.click();};
const addOpen=async pg=>{if(!(await pg.locator('#pantry-name').count()))await pg.locator('[data-action="pantry-add-open"]').first().click();return pg;};
const assert=require('node:assert/strict');const {spawn}=require('node:child_process');const fs=require('node:fs');const os=require('node:os');const path=require('node:path');
const S=require('./mobile/sync.js');
const BASE='http://127.0.0.1:4177/',PASS='test-family-1234';

// 1. Merge rules
const key=x=>x.id,h=S.hash,base={a:h({id:'a',v:1}),b:h({id:'b',v:1})};
assert.deepEqual(S.mergeList(base,[{id:'a',v:1},{id:'b',v:1},{id:'c',v:1}],[{id:'a',v:1},{id:'b',v:1}],key,false).map(key),['a','b','c'],'local add kept');
assert.deepEqual(S.mergeList(base,[{id:'a',v:1}],[{id:'a',v:1},{id:'b',v:1},{id:'d',v:1}],key,false).map(key),['a','d'],'local delete + remote add');
assert.deepEqual(S.mergeList(base,[{id:'a',v:1},{id:'b',v:1}],[{id:'b',v:1}],key,false).map(key),['b'],'remote delete');
assert.deepEqual(S.mergeList(base,[{id:'a',v:2},{id:'b',v:1}],[{id:'a',v:1},{id:'b',v:3}],key,false),[{id:'a',v:2},{id:'b',v:3}],'each side keeps its own edit');
assert.deepEqual(S.mergeList(null,[{id:'x'}],[{id:'y'}],key,true).map(key),['x','y'],'first sync keeps both');
assert.equal(S.plan('family',undefined,{members:[]},3,{members:[{name:'나'}]}).data.members.length,1,'new device takes shared family');
assert.equal(S.plan('recipes',{version:2,hash:h([]),base:{}},[],2,undefined),null,'nothing to do when unchanged');

(async()=>{
  const data=fs.mkdtempSync(path.join(os.tmpdir(),'hankki-'));
  const server=spawn(process.execPath,['server.mjs'],{cwd:__dirname,env:{...process.env,PORT:'4177',FAMILY_PASSCODE:PASS,DATA_DIR:data,OPENAI_API_KEY:''},stdio:'ignore'});
  const browser=await chromium.launch();
  try{
    for(let i=0;i<40;i++){try{if((await fetch(BASE+'healthz')).ok)break;}catch{}await new Promise(r=>setTimeout(r,150));}
    // 2. Locked without the passcode
    assert.equal((await fetch(BASE+'api/versions')).status,401);
    assert.equal((await fetch(BASE+'api/state/pantry',{method:'PUT',headers:{'content-type':'application/json'},body:'{"base":0,"data":{}}'})).status,401);
    assert.equal((await fetch(BASE+'api/pantry/scan',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})).status,401);
    assert.equal((await fetch(BASE+'api/login',{method:'POST',headers:{'content-type':'application/json'},body:'{"passcode":"wrong-wrong"}'})).status,401);

    const phone=async()=>{const c=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>{throw e;});return p;};
    const enter=async p=>{await p.goto(BASE+'#pantry');await expect(p.locator('#gate')).toBeVisible();await p.locator('#gate-passcode').fill(PASS);await p.getByRole('button',{name:'들어가기'}).click();await expect(p.locator('#gate')).toHaveCount(0);};
    const a=await phone(),b=await phone();
    // wrong passcode stays on the gate
    await a.goto(BASE+'#pantry');await a.locator('#gate-passcode').fill('not-the-one');await a.getByRole('button',{name:'들어가기'}).click();await expect(a.locator('#gate-error')).toContainText('맞지 않아요');
    await enter(a);await expect(a.locator('.pantry-sync')).toHaveCount(0);
    // 3. A adds, B sees it
    await (await addOpen(a)).locator('#pantry-name').fill('두부');await a.getByRole('button',{name:'넣기',exact:true}).click();
    await (await addOpen(a)).locator('#pantry-name').fill('대파');await a.getByRole('button',{name:'넣기',exact:true}).click();
    await expect.poll(async()=>(await (await a.request.get(BASE+'api/state?sections=pantry')).json()).pantry.data?.ingredients?.length).toBe(2);
    await enter(b);await expect(b.locator('.fridge-chip')).toHaveCount(2);await expect(b.locator('.fridge-unit')).toContainText('두부');
    // A manually moved shelf must survive a sync without changing fridge storage.
    await openChip(a,'대파');
    await a.locator('[data-action="pantry-place"][data-value="upper"]').click();
    await expect.poll(async()=>(await (await a.request.get(BASE+'api/state?sections=pantry')).json()).pantry.data.ingredients.find(i=>i.name==='대파')?.shelf).toBe('upper');
    await b.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    await expect(b.locator('.fridge-comp-upper .fridge-name')).toHaveText(['두부','대파']);
    // 4. Both change the fridge before syncing again: B uses up 두부 and adds 양파, A adds 달걀
    await openChip(b,'두부');await b.getByRole('button',{name:'두부 다 썼어요'}).click();
    await (await addOpen(b)).locator('#pantry-name').fill('양파');await b.getByRole('button',{name:'넣기',exact:true}).click();
    await (await addOpen(a)).locator('#pantry-name').fill('달걀');await a.getByRole('button',{name:'넣기',exact:true}).click();
    const names=p=>p.$$eval('.fridge-name',els=>els.map(e=>e.textContent).sort());
    for(const p of [a,b,a,b]){await p.waitForTimeout(1200);await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));}
    await expect.poll(()=>names(a),{timeout:15000}).toEqual(['달걀','대파','양파']);
    await expect.poll(()=>names(b),{timeout:15000}).toEqual(['달걀','대파','양파']);
    // 5. Stays after reload, and a third device starts from the shared copy
    await a.reload();await expect(a.locator('.fridge-chip')).toHaveCount(3);await expect(a.locator('#gate')).toHaveCount(0);
    const c=await phone();await enter(c);await expect.poll(()=>names(c)).toEqual(['달걀','대파','양파']);
    // 6. Spices, order, and shopping share the same records across phones.
    const refresh=page=>page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    const read=async key=>(await (await a.request.get(BASE+'api/state?sections='+key)).json())[key]?.data;
    const action=(page,act)=>page.locator(`[data-fr="${act}"]`).click();
    const jars=page=>page.locator('.tile .jar span');
    const edit=async page=>{
      await action(page,'menu');await action(page,'search');
      await page.getByRole('button',{name:'간장 수정'}).click();
    };
    const add=async(page,names)=>{
      await action(page,'add');
      for(const name of names)await page.locator(`[data-choose="${name}"]`).click();
      await action(page,'details');await action(page,'save');
    };
    await a.locator('.spice-closed').click();
    await add(a,['소금','간장','설탕']);await edit(a);
    await a.locator('[data-field=level][data-value="2"]').click();
    await action(a,'pin');await edit(a);
    await action(a,'buy');await action(a,'close');
    await expect.poll(async()=>(await read('pantry')).spiceStock?.[0]?.level).toBe('low');
    await expect.poll(async()=>(await read('shopping'))?.[0]?.name).toBe('간장');
    await refresh(b);await b.locator('.spice-closed').click();
    await expect(jars(b)).toHaveText(['간장','소금','설탕']);
    await expect(b.locator('.attention')).toContainText('조금 남음');
    await edit(b);await b.locator('[data-field=level][data-value="3"]').click();await action(b,'save');
    await expect.poll(async()=>(await read('pantry')).staples).toEqual(['소금','설탕']);
    await refresh(a);await expect(a.locator('.attention')).toContainText('다 씀');
    await a.locator('.bag-link').click();
    await a.locator('.shopping-select').click();await a.locator('[data-action="shopping-bought"]').click();
    await expect.poll(async()=>(await read('shopping')).length).toBe(0);
    await refresh(c);await c.locator('.spice-closed').click();
    await expect(jars(c)).toHaveText(['간장','소금','설탕']);
    await expect(c.locator('.attention')).toHaveCount(0);
    assert.deepEqual((await read('pantry')).staples,['간장','소금','설탕']);
    await add(c,['고추장']);
    await expect.poll(async()=>(await read('pantry')).staples).toEqual(['간장','소금','설탕','고추장']);
    await refresh(a);
    await a.locator('#header a[aria-label="이전 화면"]').click();
    await expect(jars(a)).toHaveText(['간장','소금','설탕','고추장']);
    assert.equal((await read('pantry')).ingredients.length,3);
    console.log('verify-sync OK');
  }finally{await browser.close();server.kill();fs.rmSync(data,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1);});
