// From cooking: node sites-source/hankki-fridge/verify.cjs [capture directory]
const {join}=require('node:path');
const assert=require('node:assert/strict');
const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../../../retire-together/web/node_modules/@playwright/test');
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
const out=process.argv[2],base=process.env.BASE_URL||'http://127.0.0.1:4286/';
assert(['localhost','127.0.0.1'].includes(new URL(base).hostname));
async function check(browser,width,height){
  const mobile=width<1000,errors=[];
  const p=await browser.newPage({viewport:{width,height},locale:'ko-KR',hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
  p.setDefaultTimeout(10000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await p.route('**/*',r=>r.request().method()==='GET'&&new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  const $=s=>p.locator(s);
  const click=s=>mobile?$(s).first().tap():$(s).first().click();
  const sample=async selector=>{if(mobile)await click('.counter');await click(selector)};
  const mode=async id=>{
    if(mobile)await click(`[data-tab=${id}]`);
    await expect($(`.${id} .screen`)).toBeVisible();
  };
  const shot=async label=>{
    if(!out)return;
    await p.evaluate(async()=>{
      await document.fonts.ready;
      const urls=new Set(['assets/moon-tide.png',...Array.from(document.querySelectorAll('.cutout'),el=>el.style.backgroundImage.split('"')[1])]);
      await Promise.all([...urls].map(url=>{const img=new Image();img.src=url;return img.decode()}));
      await Promise.all([...document.images].map(i=>i.decode()));
    });
    await p.screenshot({path:join(out,`${engine.name()}-${width}-${label}.png`),animations:'disabled'});
  };
  await p.goto(base,{waitUntil:'networkidle'});
  await shot('closed');
  await click('.cabinet');
  const sizes={};
  for(const n of [13,40,100]){
    await sample(`[data-count="${n}"]`);
    for(const id of ['door','pearl','today']){
      await mode(id);
      const panel=$(`.${id}`);
      const b=await panel.evaluate(el=>{
        const rect=s=>el.querySelector(s).getBoundingClientRect();
        return [rect('.screen').height,rect('.actions .primary').top,rect('.actions .primary').bottom,document.documentElement.scrollHeight];
      });
      assert(b[2]<=height+1&&b[3]<=height+1,`${width} ${id} page height ${b}`);
      if(!sizes[id])sizes[id]=b;
      assert.deepEqual(b,sizes[id]);
      const bad=await panel.evaluate(el=>[...el.querySelectorAll('.rail,.page,.tile,.row,.switches,.heading,.heading h3,.primary,.feature,.screen,.desc,.filters,.feature-title,.picks')].filter(x=>x.scrollHeight>x.clientHeight+2||(!x.classList.contains('rail')&&x.scrollWidth>x.clientWidth+2)).map(x=>[x.className,x.textContent.slice(0,15),x.scrollHeight-x.clientHeight,x.scrollWidth-x.clientWidth]));
      assert.deepEqual(bad,[],`${id} ${n} ${width} ${JSON.stringify(bad.slice(0,10))}`);
      if(id!=='today'){
        const pictures=await panel.locator('.cutout').evaluateAll(els=>els.map(e=>e.style.cssText));
        assert.equal(new Set(pictures).size,n);
      }
      if(n!==40&&(mobile||id==='door'))await shot(id+n);
    }
    if(n!==13)continue;
    await mode('door');
    await click('.door [data-item="0"]');await click('.door [data-item="1"]');
    await click('.door [data-action=find]');await click('summary');
    await expect($('details[open] b')).toHaveText('토마토 달걀볶음');
    await shot('recipe');await click('[data-action=dismiss]');
    await click('.door [data-place="냉동"]');await expect($('.tile')).toHaveCount(1);
    await shot('frozen');await click('.door [data-place="전체"]');
    await click('[data-page="1"]');await expect($('[data-page="1"]')).toHaveAttribute('aria-pressed','true');
    await shot('last');
    await click('[data-action=shut]');await expect($('.ivory')).toHaveAttribute('inert','');await click('.cabinet');
    await mode('pearl');
    await expect($('.stock [aria-pressed=true]')).toHaveCount(2);
    await click('.pearl [data-action=clear]');await click('[data-limit="3"]');
    await expect($('.stock .row')).toHaveCount(4);await shot('soon');
    await click('[data-action=sort]');await expect($('.stock .row b').first()).toHaveText('두부');
    await click('.pearl [data-action=search]');await $('input').fill('없는 재료');await expect($('.empty')).toBeVisible();
    await $('input').fill('달걀');await click('dialog .row');await click('dialog [data-action=find]');
    await expect($('dialog details')).toHaveCount(3);await click('[data-action=dismiss]');
    await mode('today');
    await click('.picks [data-item="2"]');await expect($('.feature-title h4')).toHaveText('오이');
    await shot('cucumber');
    if(engine===chromium&&width===390){
      const cdp=await p.context().newCDPSession(p),r=await $('.feature').boundingBox();
      for(let i=0;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:r.x+r.width*(.9-i*.1),y:r.y+r.height/2}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await expect($('.feature-title h4')).toHaveText('두부');
    }else await click('.picks [data-item="3"]');
    await shot('tofu');await click('[data-action=cook]');await expect($('details').first()).toBeVisible();await click('[data-action=dismiss]');
  }
  await mode('door');await click('[data-action=pages]');await click('[data-page="11"]');
  await expect($('[data-action=pages] span')).toHaveText('12 / 12');
  await click('.rail .tile:last-of-type[data-item="99"]');await expect($('.door .primary')).toHaveText('1가지로 요리 찾기');
  await mode('today');await click('[data-action=browse]');
  await $('input').fill('치커리');await click('dialog .row');await click('[data-action=cook]');
  await expect($('dialog .empty')).toBeVisible();await click('[data-action=show-all]');
  await expect($('dialog details')).toHaveCount(15);await click('[data-action=dismiss]');
  await click('[data-action=browse]');
  await expect($('dialog .row')).toHaveCount(100);
  await $('input').fill('옥수수');await shot('search');await click('dialog .row');
  await expect($('.feature-title h4')).toHaveText('옥수수');await click('[data-action=cook]');
  await expect($('details b')).toHaveText('옥수수 치즈구이');await click('[data-action=dismiss]');
  await sample('[data-action=reset]');
  if(!mobile){
    await click('.pearl [data-action=expand]');await expect($('.concept:visible')).toHaveCount(1);
    await click('.pearl [data-action=expand]');await expect($('.concept:visible')).toHaveCount(3);
  }
  await p.goto(base+'#ivory');
  await expect($('.ivory')).not.toHaveAttribute('inert','');
  await expect($('.door .tile')).toHaveCount(13);
  await p.goto(base+'#inside');
  await expect($('.concept:visible')).toHaveCount(mobile?1:3);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  console.log('PASS',engine.name(),width,height,JSON.stringify(sizes));await p.close();
}
(async()=>{
  const browser=await engine.launch();
  try{for(const [w,h] of [[1390,898],[390,844],[320,640],[375,667],[1000,840],[1280,738],[430,932],[360,740],[375,792]])await check(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
