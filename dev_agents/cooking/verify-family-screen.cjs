// Run after node prototypes/hankki/preview.mjs --stitch. No operational API requests.
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
const base='http://127.0.0.1:4197/',output=process.argv[2];
const key='today-table-mobile-v1';
async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,locale:'ko-KR',reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  page.setDefaultTimeout(4000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const req=r.request();
    if(req.url()===base+'api/config')return r.fulfill({json:{sharing:false}});
    if(!req.url().startsWith(base)||req.method()!=='GET'||req.url().startsWith(base+'api/'))return r.abort();
    return r.continue();
  });
  const $=s=>page.locator(s);
  const tap=s=>$(s).tap();
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).family,key);
  const portraits=()=>$('.family-cast .portrait').evaluateAll(all=>all.map(el=>el.dataset.face));
  const shot=async name=>{
    await page.evaluate(()=>document.fonts.ready);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' horizontal overflow');
    if(output)await page.screenshot({path:path.join(output,engine.name()+'-'+width+'-'+name+'.png')});
  };
  await page.goto(base+'index.html#family');
  await expect($('.member-toggle')).toHaveCount(4);
  assert.deepEqual(await portraits(),['bob','glasses','curls','buns']);
  await page.evaluate(()=>Promise.all(['portraits','table'].map(name=>{
    const image=new Image();
    image.src='assets/family/'+name+'.webp';
    return image.decode();
  })));
  await expect($('#navigation a[aria-current]')).toHaveText('우리 가족');
  await expect($('.registration-footer')).toHaveCount(0);
  await expect($('.family-title button')).toHaveCSS('font-size','13px');
  assert((await $('.family-title button').boundingBox()).height>=44);
  await expect($('.app-shell')).toHaveCSS('background-color','rgb(243, 244, 251)');
  // All portraits must share a row above their own names and leave space for the table.
  const seats=async count=>{
    const people=await $('.family-cast .member-toggle').evaluateAll(all=>all.map(button=>{
      const face=button.querySelector('.portrait').getBoundingClientRect();
      const label=button.querySelector('.member-name').getBoundingClientRect();
      return {top:face.top,left:face.left,right:face.right,gap:label.top-face.bottom};
    }));
    assert.equal(people.length,count);
    assert(people.every((p,i)=>Math.abs(p.top-people[0].top)<1&&p.gap>=32&&(!i||p.left>=people[i-1].right-1)),JSON.stringify(people));
  };
  await seats(4);
  await shot('family');
  if(height>=568){
    const tools=await $('.family-choice').last().boundingBox(),nav=await $('#navigation').boundingBox();
    assert(tools.y+tools.height<nav.y,'tools visible above tabs');
  }
  const initial=await saved();
  await tap('#member-toggle-0');
  await expect($('.member-fields:visible')).toHaveCount(1);
  await expect($('.family-faces:visible button')).toHaveCount(8);
  for(const s of ['.family-faces:visible button','#member-kind-0','#member-allergy-0','.family-choice label']){
    assert(await $(s).evaluateAll(nodes=>nodes.every(n=>n.offsetHeight>=44&&n.offsetWidth>=44)),s+' tap size');
  }
  await shot('edit');
  await tap('[data-index="0"][data-value="knot"]');
  assert.equal((await portraits())[0],'knot');
  await tap('[data-action="cancel-family"]');
  assert.deepEqual(await saved(),initial);
  assert.equal((await portraits())[0],'bob');
  await tap('#family-maxMinutes-0');
  await expect($('#navigation')).toBeHidden();
  await tap('#family-equipment-3');
  await tap('#member-toggle-2');
  await tap('[data-index="2"][data-value="cap"]');
  await $('#member-allergy-2').selectOption('specified');
  await tap('#family-form [type=submit]');
  await expect($('#family-error')).toContainText('피할 재료를 고르거나');
  await expect($('#member-note-2')).toBeVisible();
  if(width===390)await shot('validation');
  const soy='[data-index="2"][data-value="대두"]';
  await tap(soy);
  await expect($(soy)).toHaveCSS('color','rgb(255, 255, 255)');
  await expect($(soy)).toHaveCSS('background-color','rgb(41, 90, 86)');
  await $('#member-allergy-2').evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));
  await shot('allergens');
  await tap('#member-fields-2 .member-note summary');
  await $('#member-note-2').fill('양념은 따로 담기');
  await tap('#family-form [type=submit]');
  await expect($('#navigation')).toBeVisible();
  await page.reload();
  await expect($('#family-maxMinutes-0')).toBeChecked();
  await expect($('#family-equipment-3')).toBeChecked();
  const after=await saved();
  assert.equal(after.members[2].avatar,'cap');
  assert.deepEqual(after.members[2].allergens,['대두']);
  await expect($('.family-overview')).toContainText('양념은 따로 담기');
  await shot('saved');
  await tap('#member-toggle-0');
  await tap('[data-index="0"][data-action="remove-member"]');
  assert.deepEqual(await portraits(),['glasses','cap','buns']);
  await tap('[data-action="undo-member"]');
  assert.deepEqual(await portraits(),['bob','glasses','cap','buns']);
  for(const i of [4,5]){
    await tap('[data-action="add-member"]');
    await expect($('#member-name-'+i)).toBeFocused();
    await $('#member-name-'+i).fill(i===4?'길게쓴이름'.repeat(4):'여섯째');
  }
  await expect($('[data-action="add-member"]')).toBeDisabled();
  await shot('six');
  await tap('[data-action="cancel-family"]');
  assert.deepEqual(await saved(),after);
  for(const [i,face,name] of [[4,'grandma','할머니'],[5,'grandpa','할아버지']]){
    await tap('[data-action="add-member"]');
    await tap('[data-index="'+i+'"][data-value="'+face+'"]');
    await $('#member-name-'+i).fill(name);
    if(i===4){
      await tap('#member-fields-4 .member-note summary');
      await $('#member-note-4').fill('국은 싱겁게');
    }
  }
  await tap('#family-form [type=submit]');
  await page.reload();
  await expect($('.member-toggle')).toHaveCount(6);
  assert.deepEqual((await portraits()).slice(-2),['grandma','grandpa']);
  assert.deepEqual((await saved()).members.slice(-2).map(m=>[m.name,m.kind]),[['할머니','adult'],['할아버지','adult']]);
  await expect($('.family-overview')).toContainText('국은 싱겁게');
  await seats(6);
  await shot('grandparents');
  await tap('#navigation [href="#notes"]');
  await expect($('body')).toHaveAttribute('data-page','notes');
  await expect($('.app-shell')).toHaveCSS('background-color','rgb(255, 255, 255)');
  assert.deepEqual(errors,[]);
  console.log('PASS',engine.name(),width,height,'portraits, controls, validation, persistence, delete/undo, cancel, tabs');
  await page.close();
}
(async()=>{
  const browser=await engine.launch();
  try{for(const [w,h] of [[390,844],[320,568],[375,667],[430,932],[844,390],[1440,1000]])await check(browser,w,h);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
