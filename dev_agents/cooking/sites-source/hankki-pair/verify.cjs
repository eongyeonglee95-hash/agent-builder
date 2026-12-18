// From cooking: node sites-source/hankki-pair/verify.cjs [capture directory]
const {join}=require('node:path');
const assert=require('node:assert/strict');
const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../../../retire-together/web/node_modules/@playwright/test');
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
const out=process.argv[2],base=process.env.BASE_URL||'http://127.0.0.1:4286/';
assert(['localhost','127.0.0.1'].includes(new URL(base).hostname));
async function check(browser,width,height){
  const mobile=width<860,errors=[];
  const p=await browser.newPage({viewport:{width,height},locale:'ko-KR',hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
  p.setDefaultTimeout(10000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await p.route('**/*',r=>r.request().method()==='GET'&&new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  const $=s=>p.locator(s);
  const click=s=>mobile?$(s).first().tap():$(s).first().click();
  const sample=async selector=>{if(mobile)await click('.counter');await click(selector)};
  const mode=async id=>{
    if(mobile)await click(`[href="#${id}"]`);
    await expect($(`.${id} .screen`)).toBeVisible();
  };
  const shot=async label=>{
    if(!out||![1390,390,320].includes(width))return;
    await p.evaluate(async()=>{
      await document.fonts.ready;
      const urls=new Set(['assets/moon-tide.png',...Array.from(document.querySelectorAll('.cutout'),el=>el.style.backgroundImage.split('"')[1])]);
      await Promise.all([...urls].map(url=>{const img=new Image();img.src=url;return img.decode()}));
      await Promise.all([...document.images].map(i=>i.decode()));
    });
    await p.screenshot({path:join(out,`${engine.name()}-${width}-${label}.png`),animations:'disabled'});
  };
  await p.goto(base,{waitUntil:'networkidle'});
  const action=(name,scope='dialog')=>click(`${scope} [data-action="${name}"]`);
  const pane=k=>`[data-panel="${k}"]`;
  const kind=(k,n)=>click(`${pane(k)} [data-kind="${n}"]`);
  const title=s=>expect($('#sheet-title')).toHaveText(s);
  const query=s=>$('dialog input[type="search"]').fill(s);
  const choose=name=>click(`dialog [data-choose="${name}"]`);
  const sizes={};
  const checkLayout=async(k,step)=>{
    const panel=$(pane(k));
    const size=await panel.evaluate(el=>{
      const rect=s=>el.querySelector(s).getBoundingClientRect();
      return [rect('.screen').height,rect('.actions .primary').top,rect('.actions .primary').bottom,document.documentElement.scrollHeight];
    });
    assert(size[2]<=height+1&&size[3]<=height+1,`${width} ${k} ${step} page height ${size}`);
    if(!sizes[k])sizes[k]=size;
    assert.deepEqual(size,sizes[k]);
    const bad=await panel.evaluate(el=>[...el.querySelectorAll('.rail,.page,.tile,.heading,.heading h3,.primary,.feature,.screen,.caption,.category,.feature-title,.picks,.actions')].filter(x=>x.scrollHeight>x.clientHeight+2||(!x.classList.contains('rail')&&x.scrollWidth>x.clientWidth+2)).map(x=>[x.className,x.textContent.slice(0,15),x.scrollHeight-x.clientHeight,x.scrollWidth-x.clientWidth]));
    assert.deepEqual(bad,[],`${k} ${step} ${width} ${JSON.stringify(bad.slice(0,10))}`);
  };
  if(!mobile)await shot('compare');
  await action('shut','.door');await shot('closed');await click('.cabinet');
  for(const n of [13,40,100]){
    await sample(`[data-count="${n}"]`);
    for(const k of ['door','today']){
      await mode(k);
      await checkLayout(k,n);
      if(k==='door'){
        const photos=await $('.door .cutout').evaluateAll(els=>els.map(e=>e.style.cssText));
        assert.equal(new Set(photos).size,n);
      }
      if(n!==40&&mobile)await shot(k+n);
      await kind(k,1);
      await expect($(`${pane(k)} .jar`)).toHaveCount(9);
      await checkLayout(k,'jars');
      await kind(k,0);
    }
  }
  await mode('door');
  await action('pages','.door');await click('[data-page="11"]');
  await expect($('.door .page-no span')).toHaveText('12 / 12');
  await click('.door [data-select="99"]');
  await expect($('.door [data-select="99"]')).toHaveAttribute('aria-pressed','true');
  await action('search','.door');await query('옥수수');await click('.look');await expect($('.door .located')).toContainText('옥수수');
  await action('add','.door');await query('아보카도');await click('.direct');await action('details');
  await action('save');await expect($('.door .tile')).toHaveCount(101);await checkLayout('door','101');
  await expect($('.door .tile').first().locator('.bowl')).toBeVisible();
  await click('.door .tile');await action('cook','.door');
  await expect($('dialog .empty')).toBeVisible();await action('all');
  await expect($('dialog details')).toHaveCount(16);await action('close');
  await sample('[data-action=reset]');await action('restore');
  await sample('[data-count="13"]');
  await action('filter','.door');await click('[data-filter="2"]');await expect($('.door .tile')).toHaveCount(1);
  await action('filter','.door');await click('[data-filter="0"]');
  await click('.door [data-select="3"]');
  await kind('door',1);await click('.door [data-select="101"]');
  await checkLayout('door','combined');
  await expect($('.door [data-action=cook]')).toContainText('두부 + 고추장');
  await shot('combined');
  await action('cook','.door');await expect($('details b')).toHaveText('고추장 두부조림');
  await click('summary');await shot('recipe');await action('close');
  await action('search','.door');await query('고추장');await click('dialog [data-edit="101"]');
  await title('재고 수정');await shot('level');await click('[data-value="3"]');await action('save');
  await expect($('.door [data-select="101"]')).toContainText('다 씀');
  await click('.door [data-select="101"]');await click('[data-value="0"]');await action('save');
  await kind('door',0);
  await expect($('.door [data-select="3"]')).toHaveAttribute('aria-pressed','true');
  await click('.door [data-select="3"]');
  await action('add','.door');await choose('소고기');await choose('양파');await shot('batch');
  await action('details');await $('fieldset [data-field="qty"]').first().fill('300g');
  await $('fieldset [data-field="date"]').first().fill('2030-01-03');
  await $('fieldset [data-field="date"]').first().blur();
  await shot('review');await action('back');await click('[data-addkind="1"]');await choose('들기름');
  await action('details');await expect($('fieldset')).toHaveCount(3);await expect($('input[data-field=qty]').first()).toHaveValue('300g');
  await action('save');await expect($('.door .tile')).toHaveCount(15);
  await mode('today');await expect($('.today [data-kind="1"]')).toContainText('10');
  await action('add','.today');await choose('사과');await shot('quick');await action('save');
  await expect($('.feature-title h4')).toHaveText('사과');
  await checkLayout('today','new');
  await action('add','.today');await query('사과');await choose('사과');await title('재고 수정');
  await $('input[data-field="qty"]').fill('3개');await action('save');
  await expect($('.feature-title button')).toContainText('3개');
  await expect($('.today [data-kind="0"]')).toContainText('16');
  await click('.feature-title button');await action('delete');await action('confirm');
  await expect($('.today [data-kind="0"]')).toContainText('15');
  await action('search','.today');await query('두부');await click('.look');await shot('tofu');
  await kind('today',1);await click('.today [data-select="101"]');await shot('paired');
  await action('cook','.today');await expect($('details b')).toHaveText('고추장 두부조림');await action('close');
  await click('.include');await expect($('.include')).toHaveAttribute('aria-pressed','false');
  await action('add','.today');await query('매실청');await choose('매실청');await action('details');await click('[data-value="2"]');await action('save');
  await expect($('.today [data-kind="1"]')).toContainText('11');
  await p.reload();await mode('door');
  await expect($('.door [data-kind="1"]')).toContainText('11');
  await sample('[data-action=reset]');await action('restore');
  await expect($('.door .tile')).toHaveCount(13);
  if(width===390){
    await p.goto(base+'#batch');await title('재료 추가');await action('close');
    await p.goto(base+'#quick');await title('한 가지 바로 담기');await action('close');
    await p.goto(base+'#spices');await expect($('.door .jar')).toHaveCount(9);
    await p.goto(base+'#closed');await expect($('.cabinet')).toBeVisible();
    await p.goto(base+'#today');await kind('today',0);
    if(engine===chromium){
      await click('[data-focus="2"]');
      const r=await $('.feature').boundingBox(),cdp=await p.context().newCDPSession(p);
      for(let i=0;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:r.x+r.width*(.9-i*.1),y:r.y+r.height/2}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await expect($('.feature-title h4')).toHaveText('두부');
    }
  }
  if(!mobile){
    await p.goto(base+'#spices');await expect($('.door .jar')).toHaveCount(9);await shot('spices');
    await action('expand','.door');await expect($('section')).toHaveCount(1);
    await action('expand','.door');await expect($('section')).toHaveCount(2);
  }
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  console.log('PASS',engine.name(),width,height,JSON.stringify(sizes));await p.close();
}
(async()=>{
  const browser=await engine.launch();
  try{for(const [w,h] of [[1390,898],[390,844],[320,640],[375,667],[1000,840],[1280,738],[430,932],[360,740],[375,792]])await check(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
