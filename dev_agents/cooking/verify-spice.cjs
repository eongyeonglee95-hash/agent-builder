// Both the current stock and an empty jar survive purchase and sync.
const {run,assert,expect}=require('./verify-cabinet.cjs');
const P=require('./mobile/pantry.js'),S=require('./mobile/shopping.js'),Sync=require('./mobile/sync.js');
const staples=['소금','설탕','간장','참기름','고추장','된장','후추','식초','맛술'];
const ingredients='콩나물 두부 우유 달걀 닭다리살 배추 오이 토마토 버섯 대파 당근 쌀 감자 양파'.split(' ').map(name=>({name,quantity:''}));
const fixture={version:1,recipes:[],entries:[],saved:[],shopping:[],pantry:{ingredients,staples,spiceStock:[{name:'간장',level:'low'}]}};

function models(){
  const pantry=P.normalize(fixture.pantry);
  assert.equal(P.spiceLevel(P.normalize(P.setSpice(pantry,'간장','mid')),'간장'),'mid');
  const depleted=P.setSpice(pantry,'간장','out');
  const recipe={ingredients:[{name:'간장'},{name:'설탕'}]};
  assert.deepEqual(P.match(recipe,depleted).missing,['간장']);
  assert.deepEqual(P.normalize(JSON.parse(JSON.stringify(depleted))),depleted);
  assert.deepEqual(P.merge(P.empty(),depleted),depleted);
  assert.equal(P.setSpice(pantry,'두부','full'),null);
  const result=S.bought([{name:'간장'}],depleted,['간장']);
  assert.deepEqual(result.pantry.staples,staples);
  assert.equal(result.pantry.spiceStock,undefined);
  assert.deepEqual(result.pantry.ingredients,ingredients);
  const base=Sync.SPECS.pantry.base(pantry);
  const local={...pantry,staples:['후추',...staples.filter(n=>n!=='후추')]};
  const remote=P.setSpice(P.setSpice(pantry,'설탕','low'),'굴소스','full');
  const merged=Sync.SPECS.pantry.merge(base,local,remote);
  assert.equal(merged.staples[0],'후추');
  assert.ok(merged.staples.includes('굴소스'));
  assert.equal(P.spiceLevel(merged,'설탕'),'low');
  assert.deepEqual(P.normalize({staples:['소금'],ingredients:[],updatedAt:null}),{staples:['소금'],ingredients:[],updatedAt:null});
}

models();
run(async({p,$,tap,fr,stock,start,shot,frame})=>{
  const edit=async name=>{await fr('menu');await fr('search');await tap(`[aria-label="${name} 수정"]`)};
  await start(fixture.pantry,'#cabinet?tab=spices');
  const size=await frame();
  await expect($('.tile')).toHaveCount(9);
  await fr('menu');await tap('[data-filter="1"]');
  await expect($('.tile')).toHaveCount(1);await expect($('.attention')).toHaveText('조금 남음');
  await edit('간장');await shot('level');await fr('buy');await tap('[data-field=level][data-value="3"]');await fr('save');
  assert.deepEqual((await stock()).shopping.map(x=>x.name),['간장']);
  assert(!(await stock()).pantry.staples.includes('간장'));
  await tap('.tile[aria-label^="간장 "]');await tap('.extra a');
  await tap('.shopping-select');await tap('[data-action=shopping-bought]');
  await tap('#header [aria-label="이전 화면"]');
  await expect($('.fr-jars')).toBeVisible();
  assert.deepEqual((await stock()).pantry.staples,staples);
  assert.equal((await stock()).pantry.spiceStock,undefined);
  await edit('고추장');await fr('pin');
  assert.equal((await stock()).pantry.staples[0],'고추장');
  await start({ingredients:[],staples:[]},'#spice');
  await expect($('.tile')).toHaveCount(0);
  await fr('add');await fr('bulk');await fr('details');await fr('save');
  assert.equal((await stock()).pantry.staples.length,24);
  await fr('undo');assert.deepEqual((await stock()).pantry.staples,[]);
  const jars=Array.from({length:40},(_,i)=>'양념'+String.fromCharCode(44032+i));
  await start({ingredients:[],staples:jars,spiceStock:jars.map(name=>({name,level:'low'}))},'#cabinet?tab=spices');
  assert.deepEqual(await frame(),size);
  await expect($('.attention')).toHaveCount(40);await expect($('.page')).toHaveCount(3);
  await expect($('.page').first().locator('.tile')).toHaveCount(16);
  const grid=await $('.page').first().evaluate(el=>[...el.children].map(tile=>{
    const box=tile.getBoundingClientRect(),label=tile.querySelector('.attention').getBoundingClientRect();
    return [Math.round(box.left),Math.round(box.top),label.bottom<=box.bottom+1,box.width>=44&&box.height>=44];
  }));
  assert.equal(new Set(grid.map(r=>r[0])).size,4);
  assert.equal(new Set(grid.map(r=>r[1])).size,4);
  assert(grid.every(r=>r[2]&&r[3]));
  await shot('jars');await tap('[data-page="2"]');
  await expect($('.page').last()).toBeInViewport();
  await fr('menu');await tap('[data-filter="1"]');
  await expect($('.category .filter')).toHaveText('부족한 양념');
  await shot('jars-filtered');await fr('clear-filter');
  await fr('add');await tap('[data-choose=간장]');await fr('details');await fr('save');
  await expect($('#fridge-sheet [role=alert]')).toContainText('40개');
  assert.deepEqual((await stock()).pantry.staples,jars);
}).catch(e=>{console.error(e);process.exitCode=1});
