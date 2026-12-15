const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const R=require('./mobile/recommendations.js');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync('mobile/catalogue.js','utf8'),ctx);
const catalogue=JSON.parse(JSON.stringify(ctx.window.TABLE_CATALOGUE));
const now=new Date('2026-12-09T12:00:00+09:00');
const base={recipes:catalogue,now};
const original=JSON.stringify(catalogue);
const cold=R.rank(base);assert.equal(cold.items.length,4);assert.equal(new Set(cold.items.map(x=>x.key)).size,4);
assert.equal(cold.items.find(x=>x.key==='콩나물밥').count,9);
assert.deepEqual(R.rank(base),cold,'Same date and inputs stay stable');
assert.ok(cold.items.every(x=>x.review.unknown&&!x.review.blocked),'Unknown family is not asserted safe');
const pantry={ingredients:[{name:'두부',useBy:'2026-12-09'},{name:'대파'}],staples:['소금','참기름','설탕','맛간장','후추','다진 마늘','통깨','식용유']};
const stocked=R.rank({...base,pantry});
assert.equal(stocked.items[0].dish,'간장두부조림');
assert.equal(stocked.items[0].missing.length,0);
assert.equal(stocked.items[0].score,40);
assert.ok(R.rank({...base,pantry:{staples:pantry.staples,ingredients:[]}}).items.every(i=>i.buy),'Staples alone cannot replace main ingredients');
const family=allergens=>({members:[{id:'child',name:'아이',kind:'child',age:7,allergens,allergyStatus:'specified'}],maxMinutes:30});
const blocked=R.rank({...base,family:family(['대두','달걀'])});assert.equal(blocked.items.length,0);assert.ok(blocked.blockedCount>0);
const checked=R.rank({...base,family:family(['밀'])});assert.equal(checked.items.length,4);assert.ok(checked.items.every(x=>x.review.label==='원문·제품 표시 확인'));
const preferred=R.rank({now,recipes:[15,20,30,60].map(minutes=>({id:String(minutes),title:minutes+'분 메뉴',minutes,ingredients:[{name:'감자'}]})),
  family:{members:[{id:'me',name:'나',allergyStatus:'none'}],maxMinutes:20}});
assert.ok(preferred.items.slice(0,2).every(x=>x.recipe.minutes<=20),'Time preference breaks ties');
const fixtures=['가','나','다','라','마','바','사','아'].map((dish,i)=>({id:`r${i}`,dish,title:dish,minutes:25,equipment:'팬',ingredients:[{name:'감자'}]}));
const order=R.rank({recipes:fixtures,now,limit:8});
const second=order.items[1].recipe;
const oldDate='2026-11-01T12:00:00+09:00',today=now.toISOString();
const good=R.rank({recipes:fixtures,now,entries:[{recipeId:second.id,date:oldDate,rating:'good'}],limit:8});assert.equal(good.items[0].recipe.id,second.id);
const recent=R.homePlan({recipes:fixtures,eligible:fixtures,pantry:{ingredients:[{name:'감자'}]},now,entries:[{recipeId:second.id,date:today,rating:'good'}]});
assert.equal(recent.omitted.item.recipe.id,second.id);
assert.notEqual(recent.lead.recipe.id,second.id);
const poor=R.rank({recipes:fixtures,now,entries:[{recipeId:second.id,date:oldDate,rating:'poor'}],limit:8});assert.equal(poor.items.at(-1).recipe.id,second.id);
const dated=new Set(Array.from({length:10},(_,i)=>R.rank({recipes:fixtures,now:new Date(2026,11,9+i)}).items.map(x=>x.key).join(',')));assert.ok(dated.size>1,'Day rotation changes comparable candidates');
const sparse=R.rank({recipes:[{...fixtures[0],minutes:null},{...fixtures[1],sample:true}],now});assert.equal(sparse.items.length,1);assert.equal(sparse.items[0].recipe.minutes,null);
assert.equal(JSON.stringify(catalogue),original,'Ranking does not mutate source data');
assert.equal(R.dishKey({title:'계란 볶음밥'}),R.dishKey({dish:'달걀볶음밥'}));
assert.equal(stocked.items[0].reasons[0].label,'두부 소진');
console.log('PASS unique dishes, day rotation, allergy exclusions, matched ingredients, tie breakers, feedback, recency, immutable catalogue');

// Test against local assets even when the API and all remote images are unavailable.
const {chromium,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const root='http://127.0.0.1/';
const key='today-table-mobile-v1';
(async()=>{
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Seoul',serviceWorkers:'block'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.clock.setFixedTime(now);
    let blockImages=false;
    await p.route('**/*',r=>{
      const url=new URL(r.request().url());
      if(url.origin+'/'!==root||r.request().method()!=='GET'||url.pathname.startsWith('/api/'))return r.abort();
      if(blockImages&&r.request().resourceType()==='image')return r.abort();
      return r.fulfill({path:__dirname+'/mobile'+decodeURIComponent(url.pathname)});
    });
    await p.goto(root+'index.html#home');
    const lead=p.locator('.lead-dish');
    await expect(lead).toHaveCount(0);
    await expect(p.locator('.shopping-dishes')).toBeVisible();
    const seed=async family=>{
      await p.evaluate(({key,pantry,family})=>localStorage.setItem(key,JSON.stringify({version:1,recipes:[],saved:[],entries:[],pantry,family})),{key,pantry,family});
      await p.reload();
    };
    await seed();
    await expect(lead).toContainText('간장두부조림');
    await expect(lead).toContainText('두부 소진');
    await expect(lead).not.toContainText('장보기 없이'); // Partial ingredient list.
    const search=p.getByRole('button',{name:'요리 검색'});
    await search.click();await expect(p.locator('#search')).toBeFocused();
    await p.keyboard.press('Escape');await expect(search).toBeFocused();
    await p.locator('.decision a').click();
    await expect(p.locator('.detail-title')).toContainText('간장두부조림');
    await p.getByRole('link',{name:'이전 화면',exact:true}).click();
    await expect(lead).toHaveCount(1);
    for(const [width,height] of [[320,740],[375,812],[390,844],[430,932],[844,390],[1440,1000]]){
      await p.setViewportSize({width,height});
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      for(const link of await p.locator('.decision a,.dish-row').all()){
        const box=await link.boundingBox();assert(box.width>=44&&box.height>=44);
      }
    }
    await seed(family(['대두','달걀']));
    await expect(p.locator('.home-feed')).not.toContainText('간장두부조림');
    blockImages=true;await seed();
    await expect(p.locator('.lead-photo')).toBeHidden();
    await p.locator('.decision a').focus();await expect(p.locator('.decision a')).toBeFocused();
    assert.deepEqual(errors,[]);
    console.log('PASS cold pantry and shopping, search focus, recommendation detail, 6 viewports, blocked allergens, image fallback');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
