// Test both opt-in workflows on a throwaway repository. No account or real CLI.
const {fixture}=require('./verify-hub.cjs');
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('../../dev_agents/retire-together/web/node_modules/@playwright/test');
async function test(){
  const root=await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(),'direct-test-')));
  let browser,proc;
  try {
    const {base,child}=await fixture(root,{direct:true});proc=child;
    const token=(await (await fetch(base)).text()).match(/name="board-session" content="([^"]+)"/)[1];
    const headers={'content-type':'application/json','x-board-session':token};
    const endpoint=d=>base+'api/agents/'+d;
    const read=async d=>(await fetch(endpoint(d))).json();
    const post=async (d,data,op='harness')=>fetch(endpoint(d)+'/'+op,{method:'POST',headers,body:JSON.stringify(data)});
    const waitForJob=async(d,id,state)=>{
      for(let i=0;i<90;i++){
        const j=(await read(d)).hub.jobs[id];
        if(j?.state===state)return j;
        assert.notEqual(j?.state,'failed',j?.reason);
        await new Promise(resolve=>setTimeout(resolve,120));
      }
      throw Error('timeout '+d+' '+state);
    };
    assert.equal((await read('demo')).hub.direct,false);
    assert.equal((await post('demo',{id:'B-1',action:'run'})).status,403);
    browser=await chromium.launch();
    const page=await browser.newPage({viewport:{width:1320,height:860}});
    page.setDefaultTimeout(9000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
    for(const [dir,id] of [['cooking','B-1'],['retire-together','RB-STATUS']]){
      const a=await read(dir),retire=dir==='retire-together';
      const file=f=>path.join(root,'dev_agents',dir,f);
      const txt=f=>fs.readFile(file(f),'utf8');
      const task=k=>a.tasks.tasks.find(t=>t.id===k);
      const preset=a.hub.presets[id],source=preset.files[0];
      const run=k=>({action:'run',id:k,version:task(k).version,head:a.head,attempts:2,...preset});
      const start=run(id);
      assert.equal(a.hub.direct,true);
      assert.equal((await post(dir,{...start,head:'old'})).status,409);
      assert.equal((await post(dir,{...start,version:'old'})).status,409);
      assert.equal((await post(dir,{...start,files:['../bad.js']})).status,409);
      assert.ok((await post(dir,{action:'pause'})).ok);
      assert.equal((await post(dir,start)).status,409);
      assert.ok((await post(dir,{action:'resume'})).ok);
      const backlog=retire&&await txt('docs/BACKLOG.md');
      if(retire){
        assert.equal((await post(dir,{id,to:'test'},'move')).status,403);
        for(const k of ['WAIT-1','MANUAL-1'])assert.equal((await post(dir,run(k))).status,409);
        assert.equal((await post(dir,{...start,files:['data/example.txt']})).status,409);
      }
      assert.deepEqual((await read(dir)).hub.jobs,{});
      await page.goto(base+'#/?project='+dir);
      await page.click('.issue[data-open="'+id+'"]');
      const result=page.waitForResponse(r=>r.url()===endpoint(dir)+'/harness'&&r.request().method()==='POST');
      await page.click('#drawer [data-do=run][data-ticket="'+id+'"]');
      const res=await result;assert.equal(res.status(),200,await res.text());
      assert.equal((await post(dir,start)).status,409);
      if(retire)assert.equal((await post(dir,run('REG-POOL-LINK'))).status,409);
      const job=await waitForJob(dir,id,'verified');
      assert.equal(job.attempt,2);
      assert.deepEqual(Object.keys((await read(dir)).hub.jobs),[id]);
      assert.equal(await txt(source),'const x = 1;\n');
      const patch=await fetch(endpoint(dir)+'/patch/'+id+'?key='+job.key,{headers});
      assert.equal(patch.status,200);
      assert.match((await patch.json()).patch,/\+const x = 3;/);
      const apply={action:'apply',id,key:job.key,patchHash:job.patchHash};
      assert.equal((await post(dir,{...apply,patchHash:'old'})).status,409);
      assert.ok((await post(dir,apply)).ok);
      assert.equal(await txt(source),'const x = 3;\n');
      assert.equal((await post(dir,start)).status,409);
      if(retire)assert.equal(await txt('docs/BACKLOG.md'),backlog);
      else assert.equal((await read(dir)).tasks.tasks.find(t=>t.id===id).stage,'review');
      console.log('PASS',dir,'one click, guards, independent QA and retry, manual apply');
    }
    assert.deepEqual(errors,[]);
  }finally{
    await browser?.close();proc?.kill();
    await fs.rm(root,{recursive:true,force:true});
  }
}
test().catch(e=>{console.error(e);process.exitCode=1});
