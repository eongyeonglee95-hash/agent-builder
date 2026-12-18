// Read-only smoke test against a running local board.
const {chromium} = require('../../dev_agents/retire-together/web/node_modules/@playwright/test');
const assert = require('node:assert/strict');
const base = 'http://127.0.0.1:' + (process.env.BOARD_PORT || 4176) + '/';

function expected(tasks) {
  const hidden = new Set(tasks.decisions.filter(line => line.startsWith('[칸반 접기] '))
    .flatMap(line => line.split(/\s+/)));
  const active = [...tasks.tasks, ...tasks.mine].filter(t => t.id && t.stage !== 'done' && !hidden.has(t.id));
  const ids = rows => [...new Set(rows.map(t => t.id))].sort();
  return {all:ids(active), review:ids(active.filter(t => ['review','mine'].includes(t.stage)))};
}

async function verify() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},locale:'ko-KR'});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(5000);
    await page.route('**/*', route => {
      const req = route.request();
      if (req.method() !== 'GET') errors.push(req.method());
      if (req.method() !== 'GET' || !req.url().startsWith(base)) return route.abort();
      return route.continue();
    });
    const projects = await (await page.request.get(base+'api/agents')).json();
    const rows = page.locator('.ticket');
    const actual = () => rows.evaluateAll(nodes => nodes.map(node => node.dataset.open).sort());
    const groups = page.locator('.ticket-group');
    for (const {dir} of projects) {
      const a = await (await page.request.get(base+'api/agents/'+dir)).json();
      const target=base+'#/?project='+dir;
      const render=async (view,selector)=>{
        await page.goto(target+(view?'&view='+view:''));
        await page.waitForFunction(([dir,selector])=>document.querySelector('#choose-project')?.value===dir&&document.querySelector(selector),[dir,selector]);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),dir+' '+view+' overflow');
      };
      const ids=a.tasks?expected(a.tasks).all:[];
      const collect=async selector=>page.locator(selector).evaluateAll(nodes=>nodes.map(n=>n.dataset.open).sort());
      await render('','.canvas');
      assert.deepEqual(await collect('.board-lane:not([data-lane="done"]) .issue'),ids,dir+' active board');
      assert.equal(await page.locator('.newbtn').count(),a.tasks?.editable===false?0:1);
      await render('wbs','.gantt');
      const wbs=await collect('.task-wbs');
      assert(ids.every(id=>wbs.includes(id)),dir+' WBS missing tickets');
      if(dir==='cooking'){
        const dates=await page.evaluate(()=>({
          labels:[...document.querySelectorAll('.heading-wbs .calendar span')].map(el=>el.getBoundingClientRect().x),
          rows:[...document.querySelectorAll('.schedule .calendar')].map(row=>[...row.querySelectorAll('i')].map(el=>el.getBoundingClientRect().x))
        }));
        assert(dates.rows.every(row=>row.every((n,i)=>Math.abs(n-dates.labels[i])<1)));
      }
      await render('harness',a.tasks?.editable===false?'.run-box':'.flow');
      assert.equal(await page.locator('.lower-demo').count(),dir==='cooking'?1:0);
      await page.goto(target+'&view=tickets');
      await page.waitForFunction(dir => document.querySelector('#choose-project')?.value===dir && document.querySelector('.work-views [aria-current=page]')?.textContent==='티켓', dir);
      if (!a.tasks) {
        assert.equal(await rows.count(),0);
        console.log('PASS',dir,'empty project');
        continue;
      }
      const {all,review} = expected(a.tasks);
      assert.deepEqual(await actual(),all,dir+' active tickets');
      if (!all.length) continue;
      const more = page.locator('#toggle-groups');
      if (await more.innerText()==='모두 접기') await more.click();
      await page.getByRole('button',{name:'모두 펼치기'}).click();
      await page.getByRole('button',{name:'모두 접기'}).waitFor();
      assert.equal(await page.locator('.ticket-group[open]').count(),await groups.count());
      assert(await page.evaluate(() => document.documentElement.scrollWidth<=innerWidth+1));
      const id = await rows.first().getAttribute('data-open');
      await rows.first().click();
      await page.locator('#drawer.on').waitFor();
      assert((await page.locator('#drawer .cap').innerText()).includes(id));
      await page.keyboard.press('Escape');
      await page.locator('#only-mine').check();
      assert.deepEqual(await actual(),review,dir+' review tickets');
      await page.locator('#only-mine').uncheck();
      assert.deepEqual(await actual(),all);
      await page.getByRole('button',{name:'모두 접기'}).click();
      await page.getByRole('button',{name:'모두 펼치기'}).waitFor();
      assert.equal(await page.locator('.ticket-group[open]').count(),0);
      await groups.first().locator('summary').click();
      await page.locator('.ticket:visible').first().waitFor();
      await page.getByRole('link',{name:'요약',exact:true}).click();
      await page.locator('#group-review').waitFor();
      await page.getByRole('link',{name:'티켓',exact:true}).click();
      await page.locator('.ticket:visible').first().waitFor();
      assert.equal(await page.locator('.ticket-group[open]').count(),1);
      console.log('PASS',dir,all.length,'tickets,',review.length,'for review');
    }
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}
verify().catch(e => { console.error(e);process.exitCode=1; });
