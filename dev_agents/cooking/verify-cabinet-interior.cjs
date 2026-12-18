// B-63: the cabinet, navigation and main actions stay put across all inventory sizes.
const {run,stamp,expect,assert}=require('./verify-cabinet.cjs');
const names=Object.keys(require('node:vm').runInNewContext(require('node:fs').readFileSync('sites-source/hankki-pair/dist/food.js','utf8')+'\nartwork'));
run(async({p,$,tap,fr,stock,start,shot,frame,width})=>{
  let size;
  for(const n of [0,1,4,13,40,100]){
    const ingredients=names.slice(0,n).map((name,j)=>({name,quantity:'',useBy:stamp(j===1?1:7)}));
    await start({ingredients,staples:[]});
    const actual=await frame();
    if(!size)size=actual;
    assert.deepEqual(actual,size);
    await expect($('.tile')).toHaveCount(n);
    await expect($('.page')).toHaveCount(Math.ceil(n/9));
    await expect($('.page').first().locator('.tile')).toHaveCount(Math.min(n,9));
    if(!n){
      await shot('empty');await fr('add');
      await $('.query input').fill('직접 만든 동치미');await tap('.direct');await fr('details');await fr('save');
      assert.equal((await stock()).pantry.ingredients[0].name,'직접 만든 동치미');
    }
    if(n===100){
      assert.equal(await $('.cutout').count(),100);
      await shot('hundred');await fr('pages');await tap('[data-page="11"]');
      await expect($('.page').last()).toBeInViewport();await expect($('.page-no')).toHaveText('12 / 12');
      await shot('last');
      await fr('search');await $('.query input').fill('사과');await tap('.look');
      await expect($('.tile[aria-label^="사과 "]')).toBeInViewport();
      await fr('add');await $('.query input').fill('피스타치오');await tap('.direct');await fr('details');await fr('save');
      await expect($('#fridge-sheet [role=alert]')).toContainText('100개');
      assert.equal((await stock()).pantry.ingredients.length,100);
      await fr('close');
    }
  }
  await start({ingredients:[
    {name:'콩나물',useBy:stamp(-1)},{name:'토마토',useBy:stamp(1),quantity:'한 팩'},
    {name:'두부',addedAt:stamp(-3)},{name:'엄마가 보내주신 아주 긴 이름의 직접 만든 반찬',quantity:'한 통',place:'freezer'}
  ],staples:[]});
  await expect($('.tile').first()).toContainText('기한 지남');await expect($('.tile').nth(2)).toContainText('예상 내일까지');
  await tap('.tile');await expect($('#sheet-title')).toHaveText('재고 수정');await fr('close');
  await fr('filter');await tap('[data-filter="4"]');await expect($('.tile')).toHaveCount(2);
  await tap('.switch');await expect($('.feature-title h3')).toHaveText('토마토');await shot('tomato');
  await tap('[data-focus][aria-label="콩나물"]');await expect($('[data-fr=cook]')).toHaveText('기한 확인하기');
  await fr('cook');await expect($('#sheet-title')).toHaveText('재고 수정');await fr('close');
  if(width===390){
    await tap('[data-focus][aria-label="토마토"]');await tap('[data-edit]');
    const other=await p.context().newPage();await other.goto(p.url());
    await other.evaluate(()=>{
      const k='today-table-mobile-v1',s=JSON.parse(localStorage.getItem(k));
      s.pantry.ingredients[1].quantity='세 팩';localStorage.setItem(k,JSON.stringify(s));
    });
    await other.close();await fr('save');
    await expect($('#fridge-sheet [role=alert]')).toContainText('재고가 바뀌었어요');
    assert.equal((await stock()).pantry.ingredients[1].quantity,'세 팩');
  }
}).catch(e=>{console.error(e);process.exitCode=1});
