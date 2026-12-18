// End-to-end test. A disposable Git repo and a fake CLI with an isolated HOME. No paid calls.
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {spawn,execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {chromium}=require('../../dev_agents/retire-together/web/node_modules/@playwright/test');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function fixture(root,{direct=false}={}){
  const tool=path.join(root,'tools/taskboard');
  const project=path.join(root,'dev_agents/demo');
  await fs.mkdir(project,{recursive:true});
  await fs.mkdir(path.join(root,'dev_agents/sample'),{recursive:true});
  await fs.mkdir(path.join(root,'dev_agents/legacy/docs'),{recursive:true});
  await fs.writeFile(path.join(root,'dev_agents/legacy/docs/BACKLOG.md'),'### EX-1 · P1 · Read only\n- [ ] Step');
  await fs.mkdir(tool,{recursive:true});
  await fs.mkdir(path.join(root,'tools/harness'));
  for(const file of ['index.html','tasks.mjs','server.mjs','hub.mjs','reviews.mjs','desk.js','desk.css','../harness/engine.mjs','../harness/live.mjs']){
    await fs.copyFile(path.join(__dirname,file),path.join(tool,file));
  }
  const md='# 임시 프로젝트\n## 진행 중\n| # | 할 일 | 담당 | 상태 | 건드리는 파일 | 단계 |\n|---|---|---|---|---|---|\n| B-1 | 화면 검사 | Codex | 만드는 중 | ui.js | ✓ 1 → 2 |\n| B-2 | 앱 확인 | Codex | 만드는 중 | two.js | 1 → 2 |\n## 할 일\n\n## 순서\n\n## 결정\n\n## 완료\n';
  await fs.writeFile(path.join(project,'TASKS.md'),md);
  await fs.writeFile(path.join(project,'app.js'),'const x = 1;\n');
  await fs.writeFile(path.join(project,'ui.js'),'const x = 1;\n');
  if(direct){
    const cooking=path.join(root,'dev_agents/cooking'),retire=path.join(root,'dev_agents/retire-together');
    for(const folder of [cooking,...['docs','web/src','data','tests/fixtures'].map(f=>path.join(retire,f))]){
      await fs.mkdir(folder,{recursive:true});
    }
    await fs.writeFile(path.join(cooking,'TASKS.md'),md.replace('ui.js','app.js'));
    await fs.writeFile(path.join(retire,'docs/BACKLOG.md'),[
      '## 임시 백로그','### RB-STATUS · P1 · 상태 확인','- [ ] 상태 검사',
      '### REG-POOL-LINK · P1 · 등록','- [ ] 등록 검사',
      '### WAIT-1 · P2 [보류] · 보류','- [ ] 확인',
      '### MANUAL-1 · P2 · 직접 확인','- [사용자] 직접 하기'
    ].join('\n'));
    for(const [dir,id,file] of [[cooking,'B-1','app.js'],[retire,'RB-STATUS','web/src/app.js']]){
      await fs.writeFile(path.join(dir,file),'const x = 1;\n');
      await fs.writeFile(path.join(dir,'harness.plan.json'),JSON.stringify({
        project:path.basename(dir),jobs:[{id,role:'ui',writes:[file],check:'가상 자료로 검사'}]
      }));
    }
    await fs.writeFile(path.join(retire,'data/example.txt'),'fake');
    await fs.writeFile(path.join(retire,'tests/fixtures/account.py'),'# fake');
  }
  const git=(...args)=>execFileSync('git',['-c','core.hooksPath=/dev/null','-c','user.name=Test','-c','user.email=test@example.org','-c','commit.gpgsign=false',...args],{cwd:root});
  git('init','-q');
  git('add','dev_agents');
  git('commit','-qm','Fixture');
  await fs.mkdir(path.join(root,'bin'));
  await fs.writeFile(path.join(root,'bin/codex'),`#!${process.execPath}
const fs=require('fs');
const args=process.argv;
const prompt=fs.readFileSync(0,'utf8');
const qa=args.includes('read-only');
const out=args[args.indexOf('-o')+1];
const first=out.endsWith('-1.json');
if(fs.existsSync('data/example.txt')||fs.existsSync('tests/fixtures/account.py'))throw Error('Unexpected personal data directory');
const dest=fs.existsSync('web/src/app.js')?'web/src/app.js':'app.js';
if(!qa)fs.writeFileSync(prompt.includes('outside')?'outside.js':dest,'const x = '+(first?2:3)+';\\n');
const passed=!(qa&&first);
setTimeout(()=>fs.writeFileSync(out,JSON.stringify({passed,evidence:passed?'독립 검사 예시':'첫 회차 보완'})),prompt.includes('slow')?9000:80);
`,{mode:0o700});
  const child=spawn(process.execPath,[path.join(tool,'server.mjs')],{
    env:{HOME:root,PATH:path.join(root,'bin')+':/usr/bin:/bin',BOARD_PORT:'0'},cwd:root,stdio:['ignore','pipe','inherit']});
  const base=await new Promise((resolve,reject)=>{
    child.stdout.once('data',d=>resolve(String(d).match(/http:\/\/127\.0\.0\.1:\d+\//)[0]));
    child.once('exit',()=>reject(Error('test server failed')));
  });
  return {base,child,project};
}
module.exports={fixture};
async function test(){
  const root=await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(),'demo-hub-')));
  let browser,server;
  try{
    const {base,child,project}=await fixture(root);server=child;
    const token=(await (await fetch(base)).text()).match(/name="board-session" content="([^"]+)"/)[1];
    const url=dir=>base+'api/agents/'+dir;
    const board=async(dir='demo')=>(await fetch(url(dir))).json();
    const post=async(op,data,dir='demo',headers={})=>fetch(url(dir)+'/'+op,
      {method:'POST',headers:{'Content-Type':'application/json','x-board-session':token,...headers},body:JSON.stringify(data)});
    const must=async promise=>{
      const response=await promise;
      assert(response.ok,response.status+' '+await response.clone().text());
      return response.status===204?null:response.json();
    };
    const byId=async id=>(await board()).tasks.tasks.find(t=>t.id===id);
    const job=async id=>(await board()).hub.jobs[id];
    const until=async(id,state)=>{
      for(let i=0;i<70;i++){
        const r=await job(id);
        if(r.state===state)return r;
        if(r.state==='failed')throw Error(r.reason);
        await wait(120);
      }
      throw Error('timeout '+id+' '+state);
    };
    const create={action:'create',category:'A',owner:'Codex',title:'첫 개발',files:'app.js',note:'메모',steps:['한 단계','두 단계'],group:'첫 사용',start:'2026-12-17',end:'2026-12-20',priority:'높음',after:[]};
    const change=(id,to)=>must(post('move',{id,to}));
    for(let i=0;i<10;i++){
      const to=i%2===0?'test':'build';
      await Promise.all([change('B-1',to),change('B-2',to)]);
      const d=await board();
      assert.equal(d.tasks.tasks.filter(t=>t.stage===to).length,2);
    }
    console.log('PASS 10 concurrent move pairs');
    assert.equal((await post('wbs',create,'legacy')).status,403);
    assert.equal((await post('wbs',create,'demo',{origin:'https://untrusted.test'})).status,403);
    assert.equal((await post('harness',{action:'pause'},'demo',{'x-board-session':'bad'})).status,403);
    await must(post('wbs',create,'sample'));
    await must(post('harness',{action:'pause'},'sample'));
    assert.equal((await board()).hub.paused,false);
    const {id}=await must(post('wbs',create));
    await must(post('wbs',{...create,after:[id],title:'두 번째'}));
    const t=await byId(id);
    const update={...create,action:'edit',id,version:t.version};
    assert.equal((await post('wbs',{...update,after:['A-2']})).status,409);
    assert.equal((await post('wbs',{...update,end:'2026-02-30'})).status,400);
    await must(post('wbs',{...update,owner:'개발',steps:['✓ 입력','확인']}));
    assert.equal((await post('wbs',update)).status,409);
    await change(id,'build');await change(id,'todo');
    const back=await byId(id);
    assert.equal(back.note,create.note);
    assert.equal(back.files,create.files);
    assert.deepEqual(back.steps,['✓ 입력','확인']);
    assert.equal(back.plan.owner,'개발');
    assert.equal(back.groupName,'첫 사용');
    console.log('PASS WBS creation, project isolation, dependency cycle, invalid date, stale edit, lossless move');
    const request=async(id,goal='test',files=['app.js'])=>post('harness',{action:'request',id,version:(await byId(id)).version,goal,role:'data',files});
    const action=async(id,action,opts={})=>post('harness',{action,id,attempts:2,key:(await job(id)).key,head:(await board()).head,...opts});
    await must(request('A-2'));
    assert.equal((await action('A-2','start')).status,409);
    assert.equal((await request(id,'oops',['../TASKS.md'])).status,409);
    await must(request(id));
    await must(post('harness',{action:'pause'}));
    assert.equal((await action(id,'start')).status,409);
    await must(post('harness',{action:'resume'}));
    await must(action(id,'start'));
    assert.equal((await action(id,'start')).status,409);
    const r=await until(id,'verified');
    assert.equal(r.attempt,2);
    assert.equal(await fs.readFile(path.join(project,'app.js'),'utf8'),'const x = 1;\n');
    assert.equal((await action(id,'apply',{patchHash:'incorrect'})).status,409);
    const patch=await must(fetch(url('demo')+'/patch/'+id+'?key='+r.key,{headers:{'x-board-session':token}}));
    assert.match(patch.patch,/\+const x = 3;/);
    await must(action(id,'apply',{patchHash:r.patchHash}));
    assert.equal(await fs.readFile(path.join(project,'app.js'),'utf8'),'const x = 3;\n');
    assert.equal((await byId(id)).stage,'review');
    assert.equal((await action('A-2','start')).status,409);
    await change(id,'done');
    assert.equal((await byId(id)).stage,'done');
    assert.equal((await byId(id)).note,create.note);
    assert.equal((await action('A-2','start')).status,409);
    await must(action('A-2','cancel'));
    console.log('PASS dependency wait, pause, double start, isolated development, QA failure, retry, diff hash, local Git apply, manual completion, dirty scope');
    await must(request('B-1','outside',['ui.js']));
    await must(action('B-1','start'));
    const failed=await until('B-1','failed');
    assert.match(failed.reason,/지정한 파일/);
    await must(request('B-1','slow',['ui.js']));
    await must(action('B-1','start'));
    await until('B-1','building');
    await must(action('B-1','cancel'));
    await until('B-1','cancelled');
    console.log('PASS outside-scope result rejected, cancellation');
    browser=await chromium.launch();
    const page=await browser.newPage({viewport:{width:1366,height:860}});
    page.setDefaultTimeout(5000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
    await page.goto(base+'#/?project=demo');
    await page.locator('.issue[data-open="B-2"]').dragTo(page.locator('[data-lane=test]'));
    await page.locator('[data-lane=test] .issue[data-open="B-2"]').waitFor();
    await page.click('.newbtn');
    await page.fill('input[name=title]','작은 화면 확인');
    await page.fill('[name=group]','이번 주');
    await page.fill('[name=start]','2026-12-28');
    await page.fill('[name=end]','2026-12-29');
    await page.fill('[name=steps]','첫 단계\n두 번째 단계');
    await page.click('dialog [type=submit]');
    await page.waitForSelector('#drawer.on');
    await page.click('#drawer [data-do=edit]');
    await page.fill('[name=owner]','화면');
    await page.click('dialog [type=submit]');
    await page.waitForSelector('dialog',{state:'hidden'});
    await page.keyboard.press('Control+b');
    await page.waitForSelector('.tickets');
    await page.click('.work-views a[href$="wbs"]');
    await page.fill('#find-ticket','작은 화면');
    assert.equal(await page.locator('.task-wbs:visible').count(),1);
    await page.click('.task-wbs:visible');
    await page.click('#drawer [data-do=request]');
    await page.fill('[name=files]','ui.js');
    await page.click('dialog [type=submit]');
    await page.waitForSelector('.run-box [data-do=start]');
    await page.reload();
    await page.waitForSelector('.run-box [data-do=start]');
    assert.deepEqual(errors,[]);
    console.log('PASS drag, create ticket, edit owner, shortcut, filter, drawer, durable harness request');
  } finally{
    await browser?.close();
    server?.kill();
    await fs.rm(root,{recursive:true,force:true});
  }
}
if(require.main===module)test().catch(err=>{console.error(err);process.exitCode=1});

