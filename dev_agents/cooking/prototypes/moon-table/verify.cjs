// Run from dev_agents/cooking with the local cooking preview on 4176.
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'../../../retire-together/web/node_modules/@playwright/test');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const boardOnly=process.argv[2]==='--board';
const rev=boardOnly?'':process.argv[2];
if(rev&&!/^[\w-]+$/.test(rev))throw new Error('revision');
const out=rev?path.resolve(__dirname,'../../reviews/B-19',rev):'/private/tmp/moon19';
fs.mkdirSync(out,{recursive:true});
const base='http://127.0.0.1:4176/prototypes/moon-table/';
async function test(engine,width,height){
  const settings=engine===chromium?{channel:'chromium-headless-shell'}:
    {executablePath:process.env.WEBKIT_PATH||undefined};
  const browser=await engine.launch({headless:true,...settings});
  try{
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,deviceScaleFactor:1,reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    await page.route('**/*',r=>r.request().method()==='GET'&&(r.request().url().startsWith('http://127.0.0.1:4176/')||r.request().url().startsWith('file:'))?r.continue():r.abort());
    page.setDefaultTimeout(3500);
    const open=async id=>{await page.goto(base+(id?'?phone='+id:''));await page.waitForSelector('.screen')};
    const tap=async k=>{await page.locator('[data-act="'+k+'"]:not([inert]):visible').first().click()};
    const shot=async name=>{
      await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))});
      const sizes=await page.locator('.phone').evaluateAll(phones=>phones.map(p=>[p.clientWidth,p.scrollWidth,p.clientHeight,p.scrollHeight]));
      for(const [w,sw] of sizes)assert.ok(sw<=w+1,name+' '+sizes);
      if(width>=1200||width===390||width===320&&['d','open','a','b','c','add','spice','spices','mobile'].includes(name)){
        await page.screenshot({path:path.join(out,name+'-'+width+'.png'),fullPage:width>1000});
      }
      if(sizes.some(a=>a[3]>a[2])||width>=1200)console.log(name,sizes);
    };
      const closed=async()=>{await page.locator('.case:not(.open) .shelves[inert]').waitFor({state:'attached'});};
    if(width>1000) {
      await open();await shot('compare');
      await page.locator('#ideas').click();await page.locator('dialog a').click();
      await page.locator('#panel-use').waitFor();
      await page.goto(require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href+'#d');
      await page.locator('#panel-d .case').waitFor();
      await tap('door');await page.locator('.open').waitFor();
    } else {
      await page.addInitScript(()=>localStorage.setItem('hankki.moon-table.demo.v1.open','true'));
      await open('d');await closed();await shot('d');
      await page.emulateMedia({reducedMotion:'no-preference'});
      await tap('door');
      await page.waitForFunction(()=>getComputedStyle(document.querySelector('.doors span')).opacity==='0');
      await page.emulateMedia({reducedMotion:'reduce'});
      await shot('open');
      const dims=await page.locator('.case').boundingBox();
      assert.ok(Math.abs(dims.width-dims.height)<1);
      assert.ok(await page.locator('.foot button').evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight));
      await tap('add');await shot('add');
      await tap('up');await page.selectOption('#deadline','3일 남음');await tap('store');
      await shot('added');await page.reload();await closed();await tap('door');
      assert.match(await page.locator('.shelves').innerText(),/2공기/);
      await tap('item:tofu');await tap('match');await shot('picked');
      assert.match(await page.locator('.copy').innerText(),/찬장에 다 있어요/);
      await tap('back');await closed();await tap('quick:tofu');await page.locator('.view-found').waitFor();
      await tap('back');await tap('door');await tap('edit');await tap('down');await tap('store');
      assert.match(await page.locator('.shelves').innerText(),/0.5모/);
      await tap('match');assert.equal(await page.locator('[data-act=pair]').count(),0);
      await open('spice');await closed();await shot('spice');await tap('door');await shot('spices');
      await tap('season:3');await page.reload();await closed();await tap('door');
      assert.match(await page.locator('.spice-line').innerText(),/설탕/);
      await tap('section:food');await closed();await tap('door');await tap('section:spice');await closed();
      await open('a');await shot('a');await tap('plan');await shot('plan');await tap('other');await tap('both');
      await tap('ate');await tap('none');await tap('after');assert.equal(await page.locator('[data-act=tomorrow]').count(),0);
      await open('b');await shot('b');await tap('item:egg');await tap('item:rice');await tap('item:leek');await shot('full');
      await tap('match');await shot('egg');await tap('cook:egg');await tap('ate');
      await open('c');await shot('c');await tap('note');await shot('spoon');await tap('ate');await tap('rate:1');
      await tap('home');await page.reload();await page.locator('.writing').waitFor();assert.match(await page.locator('.writing').innerText(),/딱 좋다/);
      await open('use');await tap('item:tofu');await shot('jar');await tap('match');await shot('tofu');
      await tap('pair');await tap('plan');await tap('both');await tap('ate');await shot('remaining');
      await tap('after');await tap('rate:0');await shot('return');
      await tap('repeat');assert.match(await page.locator('ol').innerText(),/1.5숟갈/);
    }
    if(width<1000){
      await page.goto(base+'#d');await closed();await tap('door');
      await page.locator('.switcher a[href="#b"]').click();await page.locator('#panel-b').waitFor();
      await page.locator('.switcher a[href="#d"]').click();await page.locator('#panel-d').waitFor();
      await closed();await shot('mobile');
    }
    assert.deepEqual(errors,[]);console.log('PASS',engine.name(),width);
  }finally{await browser.close()}
}
(async()=>{
  if(boardOnly)return reviewBoard();
  await appReview();
  await test(chromium,1580,990);
  await test(chromium,390,844);
  const safari=fs.existsSync(process.env.WEBKIT_PATH||webkit.executablePath());
  await test(safari?webkit:chromium,320,640);
  await test(safari?webkit:chromium,430,932);
})().catch(e=>{console.error(e);process.exitCode=1});

async function reviewBoard(){
  const browser=await chromium.launch({channel:'chromium-headless-shell'});
  try {
    const page=await browser.newPage({viewport:{width:1314,height:980}});
    const board='http://127.0.0.1:4178/';
    await page.route('**/*',r=>r.request().method()==='GET'&&r.request().url().startsWith(board)?r.continue():r.abort());
    const dir=path.join(__dirname,'../../reviews/B-19/2026-12-14-moonlight');
    const caption=['식재료 · 달밤의 학','문을 열고 먼저 쓸 재료 고르기','양념 찬장 · 모란과 나비'];
    const strip=['d','open','spice'].map((name,i)=>{
      const src='data:image/png;base64,'+fs.readFileSync(path.join(dir,name+'-390.png')).toString('base64');
      return '<section><h2><i>0'+(i+1)+'</i>'+caption[i]+'</h2><img src="'+src+'"></section>';
    }).join('');
    await page.setContent('<meta charset="utf-8"><style>body{margin:0;background:#eeece3;color:#12352e;display:flex;justify-content:center;gap:28px}section{width:390px}h2{font:600 20px/1.2 "Apple SD Gothic Neo",sans-serif;height:94px;letter-spacing:-1px;margin:0;display:flex;align-items:center;gap:15px}i{font:italic 25px Georgia;color:#876238}img{display:block;border-radius:18px;width:390px;outline:1px solid #193a2d1a}</style>'+strip);
    await page.evaluate(()=>Promise.all([...document.images].map(x=>x.decode())));
    await page.screenshot({path:path.join(dir,'cupboard.png')});
    await page.goto(board+'#/agent/cooking?tab=tasks');
    await page.locator('.task[data-id="B-19"]').first().click({timeout:6000});
    const items=page.locator('.review-section a[href*="/B-19/"]');
    const report=JSON.parse(fs.readFileSync(path.join(dir,'../../B-19.json'),'utf8'));
    assert.equal(await items.count(),report.screenshots.length);
    for(const el of await items.all()){
      const response=await page.request.get(new URL(await el.getAttribute('href'),board).href);
      assert.equal(response.status(),200);assert.equal(response.headers()['content-type'],'image/png');
    }
    const opened=page.waitForEvent('popup',{timeout:4500});
    await items.first().click({timeout:4500});
    const img=await opened;await img.waitForLoadState();assert.ok(await img.locator('img').evaluate(i=>i.naturalWidth>1000));
    assert.equal(await page.locator('input[data-review-check]:checked').count(),0);
    console.log('PASS B-19',await items.count(),'images, user checks untouched');
  }finally{await browser.close()}
}


async function appReview(){
  const browser=await chromium.launch({channel:'chromium-headless-shell'});
  try{
    for(const width of [390,320,430]){
      const page=await browser.newPage({viewport:{width,height:width===320?690:844},hasTouch:true,isMobile:true});
      page.setDefaultTimeout(5500);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      const base='http://127.0.0.1:4185/';
      await page.route('**/*',r=>r.request().method()==='GET'&&r.request().url().startsWith(base)?r.continue():r.abort());
      await page.goto(base+'#pantry');
      const frame=page.frameLocator('iframe');
      const door=frame.locator('.spice-closed');
      await door.waitFor();
      const art=frame.locator('.lacquer');
      await art.evaluate(async el=>{
        await document.fonts.ready;
        const url=getComputedStyle(el,'::before').backgroundImage.split('"')[1];
        const image=new Image();image.src=url;await image.decode();
      });
      const shot=async name=>{
        const overflow=await frame.locator('html').evaluate(h=>h.scrollWidth>innerWidth+1);
        assert.equal(overflow,false);
        await page.locator('iframe').screenshot({path:path.join(out,'app-'+name+'-'+width+'.png')});
      };
      await shot('closed');
      assert.equal(await frame.locator('.spice-shelf-item').count(),0);
      await art.tap();
      await frame.locator('.inlay.is-open .inlay-shelf').first().waitFor();
      assert.equal(await frame.locator('.spice-card').count(),0);
      await shot('peek');
      await door.tap();
      const salt=frame.locator('.spice-card[data-value="설탕"]');
      await salt.waitFor();
      await frame.locator('.editing').evaluate(el=>Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished)));
      await shot('open');
      await salt.click();await page.reload();await door.waitFor();
      assert.equal(await frame.locator('.spice-shelf-item').count(),0);
      await door.click();await salt.waitFor();assert.equal(await salt.getAttribute('aria-pressed'),'true');
      await frame.locator('[data-action="staple-all"]').click();
      assert.equal(await frame.locator('.spice-shelf-item').count(),24);
      await frame.locator('[data-action="staple-undo"]').click();
      assert.equal(await frame.locator('.spice-shelf-item').count(),4);
      await frame.locator('[data-action="pantry-tab"][data-value="ingredients"]').click();
      await door.waitFor();
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('PASS mobile application',width);
    }
  }finally{await browser.close()}
}
