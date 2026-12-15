const assert=require('node:assert/strict');
const browserName=process.env.BROWSER||'chromium';
const {expect,[browserName]:engine}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const root='http://127.0.0.1:4189/';
const key='today-table-mobile-v1';
const test=async()=>{
  const browser=await engine.launch();
  try{
    for(const width of [320,390,430,1280]){
      const mobile=width<600,errors=[];
      const p=await browser.newPage({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile,timezoneId:'Asia/Seoul',locale:'ko-KR',serviceWorkers:'block'});
      p.setDefaultTimeout(4000);
      p.on('pageerror',e=>errors.push(e.message));
      await p.route('**/*',r=>r.request().method()==='GET'&&r.request().url().startsWith(root)?r.continue():r.abort());
      const get=sel=>p.locator(sel).first();
      const click=async sel=>mobile?get(sel).tap():get(sel).click();
      const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
      const shot=async(id,name)=>{
        await p.evaluate(async()=>{
          await document.fonts.ready;
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          await Promise.all([...document.images].filter(i=>i.src).map(i=>i.decode().catch(()=>{})));
        });
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflows '+width);
        if(process.env.SHOTS===String(id)&&[320,390].includes(width))
          await p.screenshot({path:'reviews/B-'+id+'/2026-12-15-local/'+name+'-'+width+'.png',animations:'disabled'});
      };
      await p.clock.setFixedTime(new Date('2026-12-15T18:00:00+09:00'));
      await p.goto(root+'index.html#home');
      await expect(get('.lead-dish')).toContainText('소고기');
      await expect(get('.decision')).toContainText('냉장고에서 확인');
      await expect(get('.shopping-dishes')).toContainText('장보면 가능');
      await expect(p.locator('.lead-dish,.alternatives').filter({hasText:/해물김치찌개|돼지고기 숙주덮밥/})).toHaveCount(0);
      await shot(31,'home');
      await get('.shopping-dishes').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
      await shot(31,'shop');
      await click('.decision a');
      await expect(get('.fridge-panel')).toContainText('소고기');
      assert.deepEqual(errors,[]);
      await p.close();
      console.log('PASS',browserName,width);
    }
  }finally{await browser.close()}
};
test().catch(e=>{console.error(e);process.exitCode=1});
