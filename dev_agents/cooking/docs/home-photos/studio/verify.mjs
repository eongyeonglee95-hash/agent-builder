import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {once} from 'node:events';
const require=createRequire(import.meta.url);
const pw=require(process.env.PLAYWRIGHT_MODULE||'../../../../retire-together/web/node_modules/@playwright/test');
const testDir=mkdtempSync(join(tmpdir(),'hankki-local-review-'));
const port=process.env.STUDIO_TEST_PORT||'4286';
const url='http://127.0.0.1:'+port;
const server=spawn(process.execPath,[fileURLToPath(new URL('./server.mjs',import.meta.url))],{env:{...process.env,STUDIO_PORT:port,STUDIO_TEST_DIR:testDir},stdio:['ignore','pipe','inherit']});
try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Test server exited')})]);
  const records=await (await fetch(url+'/api/catalog')).json();
  assert.equal(records.length,33);
  assert(!records.some(x=>x.id==='house-grilled-chicken'));
  assert.equal((await fetch(url+'/api/choice',{method:'POST'})).status,403);
  assert.equal((await fetch(url+'/api/photo-admin/generate',{method:'POST'})).status,405);
  assert.equal((await fetch(url+'/server.mjs')).status,404);
  const engine=pw[process.env.BROWSER||'chromium'];
  const b=await engine.launch();
  try{
    const p=await b.newPage({viewport:{width:1366,height:900},locale:'ko-KR'});
    p.setDefaultTimeout(4500);
    await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.picked=t}}}));
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const ensure=async count=>{
      await p.mouse.move(0,0);
      const widths=await p.locator('#compare img').evaluateAll(imgs=>Promise.all(imgs.map(async i=>{await i.decode();return i.naturalWidth})));
      assert.equal(widths.length,count);
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      return widths;
    };
    const shot=async name=>{if(process.argv[2])await p.screenshot({path:join(process.argv[2],name+'.png'),fullPage:true,animations:'disabled'})};
    await p.goto(url+'/admin/photos#seaweed-wtable');
    await p.locator('#compare img').first().waitFor();
    await ensure(4);await shot('desktop');
    for(const mode of ['#fit','#normal']){
      await p.click(mode);
      for(const w of [320,430,1440,390]){
        await p.selectOption('#size',String(w));const widths=await ensure(4);
        assert.equal(widths[1],w===1440?480:w);assert.equal(widths[1],widths[3]);
        if(mode==='#fit'&&w===320)await shot('adjusted');
      }
    }
    for(const width of [320,390,430,768,1024,1440]){
      await p.setViewportSize({width,height:844});await ensure(4);
      if(width===390)await shot('mobile');
    }
    await p.locator('.new .images button').first().click();await p.locator('#zoom[open]').waitFor();
    await p.click('#zoomImage');await p.keyboard.press('Escape');
    for(const row of records){
      await p.selectOption('#menu',row.id);await ensure(row.photos.length===1?2:4);
    }
    await p.selectOption('#menu','seaweed-wtable');
    await p.click('#fit');await p.locator('.choices').getByText('새 후보 선택',{exact:true}).click();
    await p.fill('#note','테스트');await p.click('#save');await p.locator('#copy').waitFor();
    await p.reload();await p.click('#copy');
    assert.match(await p.evaluate(()=>window.picked),/새 후보 선택 · 여백 조정 화면 · 테스트/);
    assert.equal(await p.locator('#fit').getAttribute('aria-pressed'),'true');
    await p.locator('.choices').getByText('새 후보 선택',{exact:true}).click();await p.fill('#note','');await p.click('#save');
    await p.locator('#status').getByText('선택을 지웠어요.').waitFor();
    const tabs=p.locator('#batch button');
    const select=p.locator('.choices button');
    const ledger=async()=>await (await fetch(url+'/api/catalog')).json();
    const payload=records.slice(0,3).map((m,i)=>({key:m.key,pick:'기존 유지',layout:'current',note:String(i),previous:i===0?m.choice?.time||null:null}));
    const post=body=>fetch(url+'/api/choices',{method:'POST',headers:{'content-type':'application/json',origin:url},body:JSON.stringify(body)});
    assert.equal((await post([])).status,400);
    const prev=await ledger();
    payload[0].previous=prev[0].choice.time;
    assert.equal((await post([...payload,{...payload[2]}])).status,400);
    assert.equal((await post([...payload.slice(0,2),{...payload[2],previous:'stale'}])).status,409);
    assert.equal((await post([...payload.slice(0,2),{...payload[2],note:'가'.repeat(241)}])).status,400);
    assert.deepEqual(await ledger(),prev);
    await p.setViewportSize({width:1366,height:900});
    for(let i=0;i<3;i++){
      await tabs.nth(i).click();await ensure(4);
      await p.click(i===1?'#normal':'#fit');
      await shot('menu-'+i);
      await select.nth(i).click();await p.fill('#note','의견 '+i);
    }
    assert.match(await p.innerText('#save'),/3개 함께 저장/);
    assert.deepEqual(await ledger(),prev);
    await p.selectOption('#menu',records.find(r=>r.photos.length===1).id);await ensure(2);
    await tabs.first().click();await p.reload();
    await p.locator('#save:not(:disabled)').waitFor();
    assert.match(await p.innerText('#save'),/3개 함께 저장/);
    await p.click('#script>summary');await p.click('#copyPrompt');
    assert.equal(await p.evaluate(()=>window.picked),records[0].nextPrompt);
    assert.match(records[0].nextPrompt,/약 30도/);
    assert.equal(await p.locator('#prompt h3').count(),8);
    await p.click('#originalBrief');await p.click('#copyPrompt');
    assert.equal(await p.evaluate(()=>window.picked),records[0].prompt);
    await p.click('#nextBrief');
    await p.click('#ref');await p.locator('#zoom img').evaluate(i=>i.decode());await p.keyboard.press('Escape');
    await p.click('#gemini summary');await shot('script');
    assert((await (await fetch(url+'/reference/seaweed.txt')).text()).includes('precisely 76%'));
    await p.click('#script>summary');
    for(const w of [320,390,430,768,1024,1440]){
      await p.setViewportSize({width:w,height:844});await ensure(4);
    }
    await p.setViewportSize({width:390,height:844});
    await tabs.nth(2).click();await ensure(4);
    assert.equal(await p.inputValue('#note'),'의견 2');
    let requests=0;
    p.on('request',r=>{if(r.method()==='POST')requests++});
    await p.click('#save');await p.locator('#copy').waitFor();
    assert.equal(requests,1);
    const results=(await ledger()).slice(0,3);
    for(let i=0;i<3;i++){
      assert.equal(results[i].choice.note,'의견 '+i);
      assert.equal(results[i].choice.layout,i===1?'current':'fit');
      assert.equal(results[i].choice.pick,await select.nth(i).innerText());
    }
    await p.reload();await p.click('#copy');
    assert.equal((await p.evaluate(()=>window.picked)).split('\n').length,3);
    assert.equal(await p.locator('#batch button[data-state="saved"]').count(),3);
    await tabs.nth(1).click();assert.equal(await p.inputValue('#note'),'의견 1');
    assert.equal(await p.getAttribute('#normal','aria-pressed'),'true');
    assert(records.every(r=>r.nextPrompt.includes('[카메라 높이와 각도]')&&!r.nextPrompt.includes('undefined')));
    await p.goto(url+'/admin/photos?prompt=next#fsk-37');
    await p.locator('#script[open]').waitFor();
    await p.getByText('된장을 옅게 푼 구수한 국물 자체가 중심이다.',{exact:false}).waitFor();
    await ensure(4);await shot('mobile-prompt');
    await p.setViewportSize({width:1366,height:900});await shot('broth');
    await p.click('#script>summary');
    for(let i=3;i<6;i++){
      await tabs.nth(i).click();await ensure(4);await shot('dish'+(i+1));
      await p.click('#script>summary');await p.click('#originalBrief');
      await p.click('#copyPrompt');assert.equal(await p.evaluate(()=>window.picked),records[i].prompt);
      await p.click('#script>summary');
    }
    console.log('PASS three drafts, refresh, one atomic write, saved choices, prompt + reference, invalid/stale batches');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine.name(),'33 original pairs, 4 sizes, zoom, note, save, reload, copy and undo');
  }finally{await b.close()}
}finally{
  server.kill();rmSync(testDir,{recursive:true,force:true});
}
