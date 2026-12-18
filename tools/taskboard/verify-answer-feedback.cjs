const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {once} = require('node:events');
const {spawn} = require('node:child_process');
const {chromium, expect} = require(process.env.PLAYWRIGHT_MODULE || '../../dev_agents/retire-together/web/node_modules/@playwright/test');

async function verify() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(),'answer-feedback-'));
  const tool = path.join(root,'tools/taskboard');
  const project = path.join(root,'dev_agents/cooking');
  const checksDir = path.join(project,'reviews/.checks');
  let server, browser;
  try {
    await fs.mkdir(tool,{recursive:true});
    await fs.mkdir(checksDir,{recursive:true});
    for (const file of ['server.mjs','reviews.mjs','index.html']) await fs.copyFile(path.join(__dirname,file),path.join(tool,file));
    await fs.writeFile(path.join(project,'TASKS.md'),'# QA\n## 진행 중\n| # | 할 일 | 담당 | 상태 | 건드리는 파일 | 단계 |\n|---|---|---|---|---|---|\n| D-3 | 답변 검수 | Codex | 확인해 주세요 | QA | 판정 |\n## 완료\n');
    const source = JSON.parse(await fs.readFile(path.join(__dirname,'../../dev_agents/cooking/reviews/D-3.json')));
    const review = {...source,checks:source.checks.slice(0,3),screenshots:[]};
    const reviewFile = path.join(project,'reviews/D-3.json');
    await fs.writeFile(reviewFile,JSON.stringify(review));
    const [one,two,three] = review.checks;
    const savedFile = path.join(checksDir,'D-3.json');
    await fs.writeFile(savedFile,JSON.stringify({revision:review.revision,checked:{[one.id]:true}}));

    const net = require('node:net'), socket = net.createServer();
    socket.listen(0,'127.0.0.1');await once(socket,'listening');
    const port = socket.address().port;await new Promise(done=>socket.close(done));
    const base = 'http://127.0.0.1:'+port;
    server=spawn(process.execPath,[path.join(tool,'server.mjs')],{env:{...process.env,BOARD_PORT:String(port)},stdio:['ignore','pipe','inherit']});
    await once(server.stdout,'data');
    const post=input=>fetch(base+'/api/agents/cooking/reviews/D-3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:review.revision,...input})});
    const state=async()=>JSON.parse(await fs.readFile(savedFile,'utf8'));
    for(const reason of [undefined,'   ','x'.repeat(1201)])assert.equal((await post({checkId:two.id,checked:false,reason})).status,400);
    browser=await chromium.launch();
    const page=await browser.newPage({viewport:{width:390,height:844}});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto(base+'/#/agent/cooking?tab=tasks&open=D-3');
    const form=id=>page.locator('.answer-feedback[data-answer-id="'+id+'"]');
    const counts=page.locator('.review-counts'), reason=id=>form(id).locator('textarea'), submit=id=>form(id).locator('[type=submit]');
    await expect(counts).toContainText('PASS 1 · FAIL 0 · 미판정 2');
    await page.getByRole('button',{name:'사유 추가 · 1개'}).click();
    await expect(reason(one.id)).toBeFocused();
    await reason(one.id).fill('재료가 등록되지 않았다고 설명해 줬다.');
    await submit(one.id).click();
    await expect(page.locator('[data-review-jump=reason]')).toHaveCount(0);
    await form(two.id).locator('[data-verdict=fail]').click();
    await expect(submit(two.id)).toBeDisabled();
    const comment = '두부는 있지만 면을 사야 한다.\n더 간단한 메뉴를 원한다.';
    await reason(two.id).fill(comment);
    await page.reload();await expect(reason(two.id)).toHaveValue(comment);
    await expect(counts).toContainText('PASS 1 · FAIL 0 · 미판정 2');
    await submit(two.id).click();await expect(counts).toContainText('PASS 1 · FAIL 1 · 미판정 1');
    await page.reload();await expect(reason(two.id)).toHaveValue(comment);
    let data=await state();
    assert.equal(data.feedback[two.id].reason,comment);assert.equal(data.feedback[two.id].answer,two.answer);
    assert.equal(data.feedback[two.id].context,two.context);assert.equal(data.feedback[two.id].question,two.label);
    const runner=path.join(__dirname,'../../dev_agents/cooking/scripts/capture-meal-review.mjs');
    const run=require('node:util').promisify(require('node:child_process').execFile);
    const {stdout}=await run(process.execPath,[runner,'--feedback'],{env:{...process.env,BOARD_PORT:String(port)}});
    const report=JSON.parse(stdout);
    assert.equal(report.missingReasons,0);
    assert.deepEqual(report.cases.map(item=>item.verdict),['FAIL','PASS']);
    assert.equal(report.cases[0].reason,comment);
    await page.getByRole('button',{name:'FAIL 보기'}).click();
    await form(two.id).locator('[data-verdict=pass]').click();await reason(two.id).fill('수정한 판정 사유');
    await submit(two.id).click();await expect(counts).toContainText('PASS 2 · FAIL 0 · 미판정 1');
    await expect(page.locator('[data-review-complete]')).toBeDisabled();
    await post({checkId:three.id,checked:true,reason:'집에 있는 재료를 먼저 쓴다.'});
    const api=await(await fetch(base+'/api/agents/cooking')).json();
    assert.equal(api.reviews['D-3'].feedback[two.id].verdict,'PASS');
    for(const width of [320,390,1280]){
      await page.setViewportSize({width,height:844});
      assert.ok(await page.locator('#drawer').evaluate(el=>el.scrollWidth===el.clientWidth));
    }
    assert.deepEqual(errors,[]);
    await fs.writeFile(reviewFile,JSON.stringify({...review,revision:'second-pass'}));
    assert.equal((await post({checkId:two.id,checked:true,reason:'stale'})).status,409);
    await post({revision:'second-pass',checkId:three.id,checked:false,reason:'다시 검토'});
    data=await state();assert.equal(data.history[review.revision][two.id].reason,'수정한 판정 사유');
    assert.deepEqual(data.checked,{[three.id]:false});
    console.log('PASS · 기존 판정, 사유 필수, 초안, 제출·수정·재조회, 이전 답변 묶음 보관, 화면 너비 3종');
  }finally{
    await browser?.close();server?.kill();await fs.rm(root,{recursive:true,force:true});
  }
}
verify().catch(error=>{console.error(error);process.exitCode=1;});
