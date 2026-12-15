// Local fixtures only. Run with node verify-seasonal-home.cjs, or add --browser for the 4189 preview.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const R=require('./mobile/recommendations'),P=require('./mobile/pantry');
const recipesIn=file=>{
  const ctx={window:{}};
  vm.runInNewContext(fs.readFileSync('mobile/'+file+'.js','utf8'),ctx);
  return JSON.parse(JSON.stringify(Object.values(ctx.window)[0]));
};
const publicRecipes=recipesIn('public-recipes');
const r=(dish,...names)=>({dish,title:dish,id:dish,ingredients:names.map(name=>({name}))});
const now=new Date(2026,11,15,18);
const stock=[{name:'두부',useBy:'2026-12-15'},{name:'계란'},{name:'대파',useBy:'2026-12-18'},{name:'소고기',useBy:'2026-12-14'}];
const tofu=r('두부조림','두부','대파','간장'),egg=r('달걀찜','달걀','물');
const plan=(recipes,opts={})=>R.homePlan({recipes,now,pantry:{ingredients:stock},...opts});
const out=plan([egg,tofu,r('소고기두부국','두부','쇠고기'),r('돼지고기 숙주덮밥','대파','돼지고기','숙주'),r('두부찌개','두부','김치','버섯','마늘')]);
assert.deepEqual(out.picks.map(p=>p.item.dish),['두부조림','달걀찜']);
assert.equal(out.picks[0].reasons[0].label,'두부·대파 소진');
assert.equal(out.picks[1].item.stock.missing.length,0);
assert.equal(out.ready.length,0);
assert.equal(R.fridgeScore([{left:0},{left:3}],1),25);
assert.equal(R.fridgeScore([{left:-1},{left:null},{left:5}],0),0);
assert.equal(plan([tofu,egg],{mealDate:new Date(2026,11,16)}).picks[0].item.dish,'달걀찜');
assert(!plan([tofu],{pantry:{ingredients:[{name:'두부',addedAt:'2026-12-01'}]}}).picks.length);
assert.equal(plan([tofu,egg],{entries:[{recipeId:tofu.id,date:new Date(2026,11,14,16).toISOString()}]}).picks.length,1);
assert.equal(plan([tofu,egg],{active:{recipeId:egg.id}}).picks.length,1);
assert(!plan([tofu,egg],{pantry:P.empty()}).picks.length);
const dup=plan([egg,tofu,{...egg,id:'other',title:'계란찜',dish:'계란찜'}]);
assert.equal(new Set(dup.picks.map(p=>p.item.key)).size,2);
const recipeVariants=plan([tofu,{...egg,id:'missing',ingredients:[{name:'달걀'},{name:'치즈'}]},egg]);
assert.equal(recipeVariants.picks[1].item.recipe.id,egg.id);
for(let month=0;month<12;month++){
  const {seasonal}=plan(publicRecipes,{now:new Date(2026,month,15,18),eligible:[],pantry:P.empty()});
  assert.equal(seasonal.month,month+1);
  assert(seasonal.missing.includes(seasonal.ingredient));
  assert(seasonal.item.dish.includes(seasonal.ingredient));
  assert(seasonal.item.recipe.photo);
}
const winter=plan(publicRecipes,{eligible:[]}).seasonal;
assert.equal(winter.ingredient,'굴');
assert(!winter.missing.includes('두부'));
const nextMonth=plan(publicRecipes,{eligible:[],mealDate:new Date(2027,0,1)}).seasonal;
assert.equal(nextMonth.month,1);
const other=plan(publicRecipes,{eligible:[],pantry:{ingredients:[{name:'굴'}]}}).seasonal;
assert.notEqual(other.ingredient,'굴');
const noShell=plan(publicRecipes,{eligible:[],family:{members:[{allergens:['조개류'],allergyStatus:'specified'}]}}).seasonal;
assert.notEqual(noShell.ingredient,'굴');
assert.equal(plan([r('굴소스볶음','굴소스','두부')]).seasonal,null);
console.log('PASS pantry, dates, exclusions, dish variants, 12 months and missing seasonal ingredient');
if(process.argv.includes('--browser'))browserCheck().catch(e=>{console.error(e);process.exitCode=1});

async function browserCheck(){
  const engine=process.env.BROWSER||'chromium';
  const {expect,[engine]:browserType}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
  const browser=await browserType.launch();
  const site='http://127.0.0.1:4189/',key='today-table-mobile-v1';
  try{
    for(const width of [390,320,430,1280]){
      const mobile=width<600,errors=[];
      const p=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:{width,height:844},serviceWorkers:'block',locale:'ko-KR',timezoneId:'Asia/Seoul'});
      p.setDefaultTimeout(5000);
      p.on('pageerror',e=>errors.push(e.message));
      await p.clock.setFixedTime(new Date('2026-12-15T18:00:00+09:00'));
      await p.route('**/*',route=>{
        const request=route.request(),url=request.url();
        const allowed=url.startsWith(site)||url.startsWith('https://www.foodsafetykorea.go.kr/uploadimg/');
        return request.method()==='GET'&&allowed?route.continue():route.abort();
      });
      const card=p.locator('.lead-dish:visible'),season=p.locator('.seasonal');
      const click=loc=>mobile?loc.tap():loc.click();
      const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
      const capture=async name=>{
        await p.evaluate(()=>document.fonts.ready);
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        if(process.env.CAPTURE&&[390,320].includes(width))
          await p.screenshot({path:process.env.CAPTURE+'/'+name+'-'+width+'.png',animations:'disabled'});
      };
      const photos=async()=>{
        await expect.poll(()=>p.locator('.lead-dish:visible img,.seasonal img').evaluateAll(imgs=>
          imgs.filter(img=>img.complete&&img.naturalWidth&&!img.src.endsWith('basket.jpg')).length),{timeout:15000}).toBe(2);
      };
      await p.goto(site+'index.html#home');
      await expect(card).toHaveCount(1);
      await expect(card).toContainText('간장두부조림');
      await expect(card.locator('.pick-toggle')).toHaveText('1 / 2');
      await expect(season).toContainText('12월 제철 · 굴');
      await expect(season.locator('.season-bag')).toContainText('6개');
      await photos();
      await capture('first');
      const area=await card.locator('.lead-photo').boundingBox();
      if(mobile&&engine==='chromium'){
        const session=await p.context().newCDPSession(p);
        for(let i=0;i<=6;i++)await session.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:area.x+area.width*(.84-i*.1),y:area.y+area.height/2}]});
        await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await session.detach();
      }else await click(card.locator('.pick-toggle'));
      await expect(card).toContainText('달걀볶음밥');
      await expect(card.locator('.pick-toggle')).toHaveText('2 / 2');
      await photos();
      assert.deepEqual(await card.locator('.lead-photo').boundingBox(),area);
      await capture('second');
      await click(card.locator('.decision a'));
      await expect(p.locator('.detail-title')).toContainText('달걀볶음밥');
      await p.goBack();
      await expect(card).toContainText('달걀볶음밥');
      await click(card.locator('.pick-toggle'));
      await expect(card).toContainText('간장두부조림');
      await click(season.locator('.season-link'));
      await expect(p.locator('.detail-title')).toContainText('굴 두부 국');
      await p.goBack();
      await click(season.locator('.season-bag'));
      await expect(season.locator('.season-bag')).toContainText('장볼 것 보기');
      const list=(await read()).shopping;
      assert.deepEqual(list.map(i=>i.name),['굴','실파','김','새우젓','다시마 육수','홍고추']);
      await click(season.locator('.season-bag'));
      await expect(p.locator('.shopping-item')).toHaveCount(6);
      await p.reload();
      await capture('cart');
      await p.goto(site+'index.html#home');
      await expect(season.locator('.season-bag')).toContainText('장볼 것 보기');
      assert.deepEqual((await read()).shopping,list);
      await p.evaluate(k=>{
        const data=JSON.parse(localStorage.getItem(k));
        data.pantry.ingredients=data.pantry.ingredients.filter(i=>i.name!=='달걀');
        localStorage.setItem(k,JSON.stringify(data));
      },key);
      await p.reload();
      await expect(card).toHaveCount(1);await expect(p.locator('.pick-toggle')).toHaveCount(0);
      await p.evaluate(k=>{
        const data=JSON.parse(localStorage.getItem(k));data.pantry={ingredients:[],staples:[]};
        localStorage.setItem(k,JSON.stringify(data));
      },key);
      await p.reload();
      await expect(p.locator('.fridge-picks')).toHaveCount(0);
      await expect(p.locator('.seasonal-first')).toBeVisible();
      assert.deepEqual(errors,[]);
      console.log('PASS',engine,width);
      await p.close();
    }
  }finally{await browser.close()}
}
