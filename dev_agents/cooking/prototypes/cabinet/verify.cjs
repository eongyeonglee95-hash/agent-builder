// From dev_agents/cooking, start preview.py and run node prototypes/cabinet/verify.cjs [output]
const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../../../retire-together/web/node_modules/@playwright/test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const root='http://127.0.0.1:4198/',out=process.argv[2];
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
async function test(){
  if(out)fs.mkdirSync(out,{recursive:true});
  const b=await engine.launch();
  try{
    const p=await b.newPage({viewport:{width:393,height:884},locale:'ko-KR',isMobile:true,hasTouch:true});
    p.setDefaultTimeout(3800);
    const errors=[], $=s=>p.locator(s);
    p.on('pageerror',err=>errors.push(err.message));
    await p.route('**/*',route=>route.request().url().startsWith(root)&&route.request().method()==='GET'?route.continue():route.abort());
    const stable=()=>p.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.images].map(i=>i.decode()));
      await Promise.allSettled(document.getAnimations().map(a=>a.finished));
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    });
    const shot=async name=>{
      await stable();
      assert(await p.evaluate(()=>['body','main','.cabinet'].every(s=>{
        const el=document.querySelector(s);
        return el.scrollWidth<=el.clientWidth+1;
      })),name+' overflow');
      if(out)await p.screenshot({path:out+'/'+engine.name()+'-'+name+'.png'});
    };
    for(const [w,h] of [[393,884],[320,640],[390,844],[430,932]]){
      await p.setViewportSize({width:w,height:h});
      await p.emulateMedia({reducedMotion:w===320?'reduce':'no-preference'});
      await p.goto(root+'fridge.html'+(w===390?'?name=pantry':''));
      await expect($('h1')).toHaveText(w===390?'우리집 찬장':'냉장고');
      const tofu=$('.stock [data-pick=두부]'),soy=$('[data-pick=진간장]'),tray=$('#front');
      await expect(tofu).toBeEnabled();
      await shot('initial-'+w);
      await tofu.tap();
      await expect($('#priority [data-pick=두부]')).toHaveAttribute('aria-pressed','true');
      await tray.tap({position:{x:18,y:25}});
      await stable();
      assert(await p.evaluate(()=>document.querySelector('#front').getBoundingClientRect().bottom<=document.querySelector('footer').getBoundingClientRect().top+1),'drawer front out of reach '+w);
      assert(await p.evaluate(()=>document.querySelector('main').scrollTop<=1),'first shelf should stay visible '+w);
      await soy.tap();
      await expect($('#cook')).toHaveText('선택한 2가지로 추천받기');
      await shot('tray-'+w);
      await tray.tap();
      await stable();
      await expect(tofu).toHaveAttribute('aria-pressed','true');
      await $('#close-doors').tap();
      await shot('closed-'+w);
      await $('#doors').tap({position:{x:22,y:30}});
      await stable();
      await expect(tofu).toHaveAttribute('aria-pressed','true');
      await $('#cook').tap();
      await expect($('#choices')).toContainText('두부조림');
      await shot('menu-'+w);
      await $('#dismiss').tap();
      await $('#add').tap();
      await $('[data-add=달걀]').tap();
      await expect($('.stock button')).toHaveCount(7);
      await $('#add').tap();
      await $('[data-add=설탕]').tap();
      await stable();
      await expect($('.jar')).toHaveCount(7);
      await expect(soy).toHaveAttribute('aria-pressed','true');
      await p.keyboard.press('Escape');
      await expect(tray).toHaveAttribute('aria-expanded','false');
      console.log('PASS',engine.name(),w,'opening, selection, close, re-open, recommendation and add');
    }
    await p.setViewportSize({width:1150,height:930});
    await p.goto(root+'#fridge');
    const frame=p.frameLocator('iframe');
    await frame.locator('.stock [data-pick=두부]').click();
    await $('aside button').last().click();
    await expect(frame.locator('h1')).toHaveText('우리집 찬장');
    await expect(frame.locator('#cook')).toContainText('1가지');
    await $('aside button').first().click();
    await expect(frame.locator('h1')).toHaveText('냉장고');
    assert.deepEqual(errors,[]);
    console.log('PASS desktop name switch');
  }finally{await b.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1});
