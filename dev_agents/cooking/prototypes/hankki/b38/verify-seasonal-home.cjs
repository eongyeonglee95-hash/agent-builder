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
  assert.equal(new Set(seasonal.map(p=>p.item.key)).size,2);
  for(const p of seasonal){
    assert.equal(p.month,month+1);
    assert(p.missing.includes(p.ingredient));
    assert(p.item.dish.includes(p.ingredient));
    assert(p.item.recipe.photo);
  }
}
const winter=plan(publicRecipes,{eligible:[]}).seasonal;
assert(!winter.find(p=>p.ingredient==='굴').missing.includes('두부'));
const nextMonth=plan(publicRecipes,{eligible:[],mealDate:new Date(2027,0,1)}).seasonal;
assert(nextMonth.every(p=>p.month===1));
const other=plan(publicRecipes,{eligible:[],pantry:{ingredients:[{name:'굴'}]}}).seasonal;
assert(other.every(p=>p.ingredient!=='굴'));
const noShell=plan(publicRecipes,{eligible:[],family:{members:[{allergens:['조개류'],allergyStatus:'specified'}]}}).seasonal;
assert(noShell.every(p=>p.ingredient!=='굴'));
assert.deepEqual(plan([r('굴소스볶음','굴소스','두부')]).seasonal,[]);
const spinach=r('시금치무침','시금치','대파'),soup=r('굴국','굴','두부','김'),fish=r('대구구이','대구','무','김','우엉');
const winterDishes=[egg,tofu,spinach,soup,fish];
const entries=[{recipeId:soup.id,date:new Date(2026,10,22,18).toISOString()}];
const four=plan(winterDishes,{entries});
assert.deepEqual([...four.picks,...four.seasonal].map(p=>p.item.dish),['두부조림','달걀찜','시금치무침','대구구이']);
assert.deepEqual(four.seasonal[0].missing,['시금치']);
assert.equal(four.seasonal[1].familiar,false);
assert.deepEqual(plan([tofu,r('달걀전','달걀','치즈')]).picks[1].item.stock.missing,['치즈']);
const react=(recipe,action,id,at=now)=>R.reaction({recipe,action,id,now:at,deck:'fridge'});
const like=react(tofu,'like','1'),unlike=react(tofu,'unlike','2'),pass=react(egg,'pass','3');
assert.deepEqual(R.normalizeReactions([null,{},like,like,{...like,id:'bad',at:'no'}]),[like]);
assert.equal(R.normalizeReactions(Array.from({length:501},(_,i)=>({...like,id:String(i)}))).length,500);
assert(R.tasteProfile([like],now).score(r('부침','두부'))>0);
assert.equal(R.tasteProfile([like,unlike],now).score(tofu),0);
assert.equal(plan([egg,{...egg,dish:'계란찜',id:'alt'},tofu],{reactions:[pass]}).picks.length,1);
const tomorrow=new Date(2026,11,16,18);
assert.equal(plan([egg],{now:tomorrow,reactions:[pass]}).picks.length,1);
assert.equal(R.tasteProfile([pass,{...pass,id:'repeat'}],tomorrow).score(egg),0);
const yesterday=react(egg,'pass','4',new Date(2026,11,14,18));
assert(R.tasteProfile([pass,yesterday],tomorrow).score(egg)<0);
assert.equal(R.tasteProfile([pass,yesterday],new Date(2027,3,1)).score(egg),0);
const seasonalPass=R.reaction({id:'5',action:'pass',recipe:spinach,now,deck:'season',featured:'시금치'});
const after=plan(winterDishes,{reactions:[seasonalPass]});
assert.deepEqual(after.seasonal.map(p=>p.ingredient),['굴','대구']);
assert.deepEqual(after.picks.map(p=>p.item.key),four.picks.map(p=>p.item.key));
console.log('PASS fridge, 12 months, shopping, new dishes, reactions, exclusions and date changes');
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
      const card=p.locator('.lead-dish:visible'),next=card.locator('.pick-toggle'),back=card.locator('.pick-back');
      const like=card.locator('[data-action=pick-like]'),skip=card.locator('[data-action=pick-pass]');
      const undo=p.locator('#toast.visible .undo-pick'),bag=card.locator('.season-bag');
      const click=loc=>mobile?loc.tap():loc.click();
      const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
      const capture=async name=>{
        await p.evaluate(()=>document.fonts.ready);
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        if(process.env.CAPTURE&&((width===390)||(width===320&&['two','three'].includes(name))||(width===1280&&name==='four')))
          await p.screenshot({path:process.env.CAPTURE+'/'+name+'-'+width+'.png',animations:'disabled'});
      };
      const photo=async()=>{
        await expect.poll(()=>card.locator('.lead-photo img').evaluate(img=>
          img.complete&&img.naturalWidth>0&&!img.src.endsWith('basket.jpg')),{timeout:15000}).toBe(true);
        await card.locator('.lead-photo img').evaluate(img=>img.decode());
      };
      await p.goto(site+'index.html?view=four#home');
      await expect(p.locator('.menu-deck')).toHaveCount(1);
      await expect(p.locator('.seasonal')).toHaveCount(0);
      await expect(card).toHaveCount(1);
      const original=await read();
      const titles=['간장두부조림','달걀볶음밥','시금치들깨무침','굴 두부 국'];
      const allTitles=p.locator('[data-deck] h2');
      await expect(allTitles).toHaveText(titles);
      let area,firstCTA;
      const sources=new Set();
      for(let i=0;i<4;i++){
        await expect(card.locator('h2')).toHaveText(titles[i]);
        await expect(next).toHaveText((i+1)+' / 4');
        await expect(card.locator('.today-line b')).toHaveText(i<2?'냉장고 털기':'12월 제철');
        await expect(like).toHaveAttribute('aria-pressed','false');
        await expect(skip).toHaveText('오늘은 패스');
        if(i<2)await expect(card.locator('.menu-why')).toContainText('소진');
        if(i===2)await expect(bag).toContainText('3개');
        if(i===3)await expect(bag).toContainText('6개');
        await photo();
        sources.add(await card.locator('.lead-photo img').getAttribute('src'));
        await capture(['one','two','three','four'][i]);
        const rect=await card.locator('.lead-photo').boundingBox();
        if(!i)area=rect;
        assert.deepEqual(rect,area);
        const cta=await card.locator('.decision a').boundingBox();
        if(!i)firstCTA=cta;
        assert(Math.abs(cta.y-firstCTA.y)<1,'CTA position changes by less than a CSS pixel');
        assert(await card.locator('button').evaluateAll(buttons=>buttons.every(b=>b.offsetHeight>=44&&b.offsetWidth>=44)));
        if(i===0&&mobile&&engine==='chromium'){
          const session=await p.context().newCDPSession(p);
          for(let j=0;j<=6;j++)await session.send('Input.dispatchTouchEvent',{type:j?'touchMove':'touchStart',touchPoints:[{x:area.x+area.width*(.84-j*.1),y:area.y+area.height/2}]});
          await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
          await session.detach();
        }else if(i===1&&!mobile)await next.press('ArrowRight');
        else await click(next);
      }
      assert.equal(sources.size,4);
      await expect(next).toHaveText('1 / 4');
      await click(back);
      await expect(next).toHaveText('4 / 4');
      await click(card.locator('.lead-photo'));
      await expect(p.locator('.detail-title')).toContainText('굴 두부 국');
      await p.goBack();
      await expect(next).toHaveText('4 / 4');
      await click(bag);
      await expect(bag).toContainText('장볼 것 보기');
      const list=(await read()).shopping;
      assert.deepEqual(list.map(i=>i.name),['굴','실파','김','새우젓','다시마 육수','홍고추']);
      await click(bag);
      await expect(p.locator('.shopping-item')).toHaveCount(6);
      await p.reload();
      await p.goto(site+'index.html?view=four#home');
      await expect(next).toHaveText('1 / 4');
      await click(back);
      await expect(bag).toContainText('장볼 것 보기');
      assert.deepEqual((await read()).shopping,list);
      await click(skip);
      await expect(allTitles).toHaveCount(4);
      await expect(card).toHaveAttribute('data-pick','season');
      assert(!(await allTitles.allInnerTexts()).includes(titles[3]));
      const event=(await read()).reactions.at(-1);
      assert.equal(event.deck,'season');assert.equal(event.featured,'굴');
      await click(undo);
      await expect(card.locator('h2')).toHaveText(titles[3]);
      await click(next);
      await click(like);
      await expect(like).toHaveAttribute('aria-pressed','true');
      await p.reload();
      await expect(like).toHaveAttribute('aria-pressed','true');
      await photo();
      await capture('liked');
      await click(next);
      await expect(like).toHaveAttribute('aria-pressed','false');
      await click(card.locator('.decision a'));
      await expect(p.locator('.detail-title')).toContainText('달걀볶음밥');
      await p.goBack();
      await expect(card.locator('h2')).toHaveText(titles[1]);
      await click(back);
      await click(like);
      await expect(like).toHaveAttribute('aria-pressed','false');
      await click(skip);
      await expect(card).toHaveAttribute('data-pick','fridge');
      await expect(card.locator('h2')).toHaveText('팽이버섯 야채볶음');
      await expect(undo).toBeVisible();
      if(width===390){await photo();await capture('pass');}
      await click(undo);
      await expect(card.locator('h2')).toHaveText(titles[0]);
      assert.deepEqual((await read()).reactions.map(e=>e.action),['like','unlike']);
      await click(skip);await p.reload();
      assert(!(await allTitles.allInnerTexts()).includes(titles[0]));
      assert.deepEqual((await read()).entries,original.entries);
      await p.evaluate(({key,original})=>{
        original.pantry.staples.push('들기름','들깨가루');
        localStorage.setItem(key,JSON.stringify(original));
      },{key,original});
      await p.reload();
      await click(next);await click(next);
      await expect(card.locator('.season-line')).toContainText('시금치만 추가');
      await click(bag);
      assert.deepEqual((await read()).shopping.map(i=>i.name),['시금치']);
      await p.evaluate(k=>{
        const data=JSON.parse(localStorage.getItem(k));data.pantry={ingredients:[],staples:[]};
        localStorage.setItem(k,JSON.stringify(data));
      },key);
      await p.reload();
      await expect(p.locator('[data-pick=fridge]')).toHaveCount(0);
      await expect(card).toHaveAttribute('data-pick','season');
      await expect(next).toHaveText('1 / 2');
      assert.deepEqual(errors,[]);
      console.log('PASS',engine,width);
      await p.close();
    }
  }finally{await browser.close()}
}
