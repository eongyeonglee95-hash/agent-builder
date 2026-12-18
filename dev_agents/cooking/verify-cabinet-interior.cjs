// B-63: the cabinet, navigation and main actions stay put across all inventory sizes.
const {run,stamp,expect,assert}=require('./verify-cabinet.cjs');
const names=Object.keys(require('node:vm').runInNewContext(require('node:fs').readFileSync('sites-source/hankki-pair/dist/food.js','utf8')+'\nartwork'));
run(async({p,$,tap,fr,stock,start,shot,frame,width})=>{
  let size;
  for(const n of [0,1,4,13,16,17,40,100]){
    const ingredients=names.slice(0,n).map((name,j)=>({name,quantity:'',useBy:stamp(j===1?1:7)}));
    await start({ingredients,staples:[]});
    const actual=await frame();
    if(!size)size=actual;
    assert.deepEqual(actual,size);
    await expect($('.tile')).toHaveCount(n);
    await expect($('.page')).toHaveCount(Math.ceil(n/16));
    await expect($('.page').first().locator('.tile')).toHaveCount(Math.min(n,16));
    if(n){
      await p.evaluate(()=>document.fonts.ready);
      const issues=await $('.page').evaluateAll(pages=>pages.flatMap(page=>{
        const tiles=[...page.children],first=tiles[0].getBoundingClientRect();
        return tiles.flatMap((tile,i)=>{
          const box=tile.getBoundingClientRect(),photo=tile.querySelector('.photo').getBoundingClientRect();
          const name=tile.querySelector('b');
          const col=i%4,row=Math.floor(i/4);
          if(Math.abs(box.x-first.x-col*first.width)>1||Math.abs(box.y-first.y-row*first.height)>1)return ['position '+name.innerText];
          if(Math.min(box.width,box.height)<44||photo.width>box.width*.8||photo.top<box.top-1)return ['size '+name.innerText];
          if(name.scrollWidth>name.clientWidth+1||name.getBoundingClientRect().bottom>box.bottom+1)return ['label '+name.innerText];
          return [];
        });
      }));
      assert.deepEqual(issues,[]);
    }
    if(!n){
      await shot('empty');await fr('add');
      await $('.query input').fill('직접 만든 동치미');await tap('.direct');await fr('details');await fr('save');
      assert.equal((await stock()).pantry.ingredients[0].name,'직접 만든 동치미');
    }
    if(n===100){
      assert.equal(await $('.cutout').count(),100);
      await shot('hundred');await fr('menu');await tap('[data-filter="3"]');
      await expect($('.category .filter')).toHaveText('실온');
      await fr('menu');await expect($('[data-filter="3"]')).toHaveAttribute('aria-pressed','true');
      await tap('[data-filter="0"]');await fr('pages');
      await expect($('.jump')).toHaveCount(7);
      await expect($('.jump').last()).toContainText(names.slice(96).join(' · '));
      await tap('[data-page="6"]');
      await expect($('.page').last()).toBeInViewport();await expect($('.page-no')).toHaveText('7 / 7');
      await shot('last');
      await fr('menu');await fr('search');await $('.query input').fill('새우');await tap('.look');
      await expect($('.tile[aria-label^="새우 "]')).toBeInViewport();
      await expect($('.page-no')).toHaveText('2 / 7');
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
  await shot('dates');
  assert(await $('.tile .attention').evaluateAll(labels=>labels.every(label=>
    label.scrollWidth<=label.clientWidth+1&&label.getBoundingClientRect().bottom<=label.closest('.tile').getBoundingClientRect().bottom+1)));
  await tap('.tile');await expect($('#sheet-title')).toHaveText('재고 수정');await fr('close');
  await fr('menu');await tap('[data-filter="4"]');await expect($('.tile')).toHaveCount(2);
  await expect($('[data-kind="0"] small')).toHaveText('2');
  await shot('filtered');await fr('menu');await fr('today');await expect($('.feature-title h3')).toHaveText('토마토');await shot('tomato');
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
