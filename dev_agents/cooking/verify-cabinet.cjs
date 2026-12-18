// Run with the app's normal mobile files or the isolated sample preview.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
const BASE=process.argv[2]||process.env.BASE_URL||'http://127.0.0.1:4197/';
const out=process.argv[3],KEY='today-table-mobile-v1';
const stamp=offset=>{const d=new Date();d.setDate(d.getDate()+offset);return require('./mobile/pantry.js').today(d)};
async function run(tests){
  const browser=await engine.launch();
  try{
    for(const [width,height] of [[390,844],[320,568],[375,667],[393,884],[430,932]]){
      const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,serviceWorkers:'block',locale:'ko-KR',timezoneId:'Asia/Seoul',reducedMotion:width===390?'no-preference':'reduce'});
      const errors=[];
      const p=await ctx.newPage();
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
      p.setDefaultTimeout(4500);
      await p.route('**/*',r=>{
        const req=r.request(),url=req.url();
        if(url===BASE+'api/config')return r.fulfill({json:{sharing:false}});
        if(req.method()!=='GET'||!url.startsWith(BASE)||url.startsWith(BASE+'api/'))return r.abort();
        return r.continue();
      });
      const $=s=>p.locator(s),tap=async s=>$(s).first().tap(),fr=a=>tap(`[data-fr="${a}"]`);
      const stock=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
      const start=async (pantry,hash='#cabinet')=>{
        if(!p.url().startsWith(BASE))await p.goto(BASE+'index.html'+hash);
        await p.evaluate(([key,pantry])=>localStorage.setItem(key,JSON.stringify({version:1,pantry,entries:[],shopping:[],saved:[],recipes:[]})),[KEY,pantry]);
        await p.goto(BASE+'index.html'+hash);
        await p.reload();await expect($('.fr-stock')).toBeVisible();
      };
      const shot=async name=>{
        await p.evaluate(async()=>{await document.fonts.ready;await Promise.allSettled([...document.images].filter(i=>i.loading!=='lazy').map(i=>i.decode()));await Promise.allSettled(document.getAnimations().map(a=>a.finished))});
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' overflow');
        if(out){
          fs.mkdirSync(out,{recursive:true});
          await p.screenshot({path:path.join(out,`${engine.name()}-${width}-${name}.png`),animations:'disabled'});
        }
      };
      const frame=async()=>{
        const props=await p.evaluate(()=>{
          const rect=s=>document.querySelector(s).getBoundingClientRect();
          return [rect('.screen').height,rect('.fr-stock .actions').top,rect('.fr-stock .actions .primary').bottom,rect('#navigation').top,document.documentElement.scrollHeight];
        });
        assert(props[2]+6<=props[3]&&props[4]===height,'dock '+width+' '+props);
        return props;
      };
      await tests({p,$,tap,fr,stock,start,shot,frame,width,height});
      assert.deepEqual(errors,[]);
      console.log('PASS',engine.name(),width,height);
      await ctx.close();
    }
  }finally{await browser.close()}
}
module.exports={run,stamp,expect,assert};

if(require.main===module)run(async({p,$,tap,fr,stock,start,shot,frame,width})=>{
  const ingredients='콩나물 두부 우유 달걀 닭다리살 배추 오이 토마토 버섯 대파 당근 쌀 감자 딸기 파프리카 새우 사과'.split(' ').map((name,n)=>({name,quantity:'',useBy:stamp([1,3,6,20,1,2,4,4,4,6,9,12,20,5,6,3,6][n])}));
  const staples='소금 설탕 간장 참기름 고추장 된장 후추 식초 맛술 고춧가루 올리브유 국간장 굴소스 참깨 다진마늘 식용유'.split(' ');
  await start({ingredients,staples,spiceStock:[{name:'간장',level:'low'}]});
  const size=await frame();
  await expect($('.page')).toHaveCount(2);await shot('all');
  await expect($('.category button')).toHaveCount(3);
  await expect($('.category [data-fr=menu]')).toHaveAccessibleName('더보기');
  await fr('menu');await shot('menu');
  await fr('shut');await expect($('#fridge-sheet')).not.toBeVisible();await expect($('.doors')).toBeVisible();await shot('door');
  await fr('open');await expect($('.doors')).toBeHidden();await expect($('[data-fr=menu]')).toBeFocused();
  await tap('[data-page="1"]');await expect($('.page').last()).toBeInViewport();
  await tap('[data-page="0"]');await tap('.tile[aria-label^="두부 "]');
  await shot('picked');
  await tap('[data-kind="1"]');await expect($('.fr-jars')).toBeVisible();
  await expect($('.page')).toHaveCount(1);await expect($('.jar')).toHaveCount(16);
  await shot('spice');await fr('menu');await shot('spice-menu');await fr('close');
  await tap('.tile[aria-label^="간장 "]');
  await expect($('[data-fr=cook]')).toContainText('두부 + 간장');
  await shot('combo');await fr('cook');
  await expect($('.dish').first()).toBeVisible();await shot('dishes');
  await tap('.dish');await expect($('body')).toHaveAttribute('data-page','recipe');
  await p.goBack();await expect($('.fr-jars')).toBeVisible();
  await tap('[data-kind="0"]');await expect($('.tile[aria-pressed=true]')).toHaveCount(1);
  await fr('menu');await fr('today');await expect($('.feature-title h3')).toHaveText('콩나물');
  await shot('today');await tap('[data-focus][aria-label=두부]');
  await expect($('[data-fr=cook]')).toContainText('두부로');
  const hero=await $('.portrait').boundingBox();
  await p.mouse.move(width*.75,hero.y+hero.height/2);await p.mouse.down();await p.mouse.move(width*.25,hero.y+hero.height/2);await p.mouse.up();
  await expect($('.feature-title h3')).not.toHaveText('두부');
  await tap('[data-kind="1"]');await expect($('.include')).toBeVisible();
  await shot('paired');await tap('.include');await expect($('.include')).toHaveAttribute('aria-pressed','false');
  await tap('[data-kind="0"]');await expect($('.feature')).toBeVisible();
  await fr('add');await tap('[data-choose="소고기"]');await shot('quick');
  await fr('save');await expect($('.feature-title h3')).toHaveText('소고기');
  await tap('.switch');await expect($('.rail')).toBeVisible();
  await fr('add');await tap('[data-choose="양파"]');await tap('[data-choose="마늘"]');
  await tap('[data-addkind="1"]');await tap('[data-choose="들기름"]');await shot('batch');
  await fr('details');await $('input[data-field=qty]').first().fill('한 망');
  await $('input[data-field=date]').first().fill(stamp(2));
  await tap('fieldset:nth-child(2) [data-value="2"]');
  await tap('[data-field=level][data-value="1"]');await shot('details');await fr('save');
  await p.reload();await expect($('.fr-stock')).toBeVisible();
  let pantry=(await stock()).pantry;
  assert.equal(pantry.ingredients.length,20);
  assert.equal(pantry.ingredients[0].quantity,'한 망');
  assert.equal(pantry.ingredients[0].useBy,stamp(2));
  assert.equal(pantry.ingredients[1].place,'freezer');
  assert(pantry.staples.includes('들기름')&&pantry.spiceStock.find(i=>i.name==='들기름').level==='mid');
  await fr('menu');await fr('search');await $('#fridge-sheet input').fill('양파');await tap('#fridge-sheet [data-edit]');
  await $('[data-field=qty]').fill('2개');await fr('save');
  assert.equal((await stock()).pantry.ingredients[0].quantity,'2개');
  await fr('add');await tap('[data-choose=양파]');await fr('delete');await fr('confirm');
  assert.equal((await stock()).pantry.ingredients.length,19);await fr('undo');
  assert.equal((await stock()).pantry.ingredients.length,20);
  await fr('menu');await tap('[data-filter="2"]');await expect($('.tile')).toHaveCount(1);
  await expect($('.category .filter')).toHaveAccessibleName('냉동 필터 해제');
  await fr('clear-filter');await expect($('.tile')).toHaveCount(20);assert.deepEqual(await frame(),size);
  await tap('[data-moon=search]');await $('.moon-search').fill('두부');await expect($('.moon-recipe').first()).toBeVisible();await tap('[data-moon=close]');
  if(width===390){
    await fr('add');await $('.query input').fill('양파, 달래, 냉이, 달래');
    await fr('paste');await expect($('.cart button')).toHaveCount(2);await fr('close');
    await fr('add');const chooser=p.waitForEvent('filechooser');await fr('scan');assert((await chooser).isMultiple());
    await fr('orders');
    if(await $('[data-action=order-example]').count()){
      await tap('[data-action=order-example]');await expect($('.scan-review')).toBeVisible();
      await tap('#scan-apply');await expect($('.fr-stock')).toBeVisible();
      assert((await stock()).pantry.ingredients.some(i=>i.name==='무'));
    }
  }
}).catch(e=>{console.error(e);process.exitCode=1});
