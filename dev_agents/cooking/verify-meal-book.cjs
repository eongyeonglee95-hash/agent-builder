// node prototypes/hankki/preview.mjs, then node verify-meal-book.cjs [new capture directory]
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const root='http://127.0.0.1:4185/',key='today-table-mobile-v1',out=process.argv[2];
const dish='소고기 버섯솥밥',rice='house-beef-pot-rice';
async function run(engine){
  const b=await engine.launch();
  try{
    const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block',locale:'ko-KR',
      timezoneId:'Asia/Seoul',isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4600);
    await p.route('**/*',r=>{
      const u=r.request().url();
      if(u===root+'api/config')return r.fulfill({json:{sharing:false}});
      return u.startsWith(root)&&!u.startsWith(root+'api/')&&r.request().method()==='GET'?r.continue():r.abort();
    });
    await p.clock.setFixedTime(new Date('2026-12-14T18:35:00+09:00'));
    const $=q=>p.locator(q),click=q=>$(q).click(),tab=t=>click('#navigation a[href="#'+t+'"]');
    const data=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const reset=async s=>{await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,s]);await p.reload()};
    const start=async name=>{
      await p.goto(root+'index.html#'+name);
      await expect($('body')).toHaveAttribute('data-page',name.split('?')[0]);
    };
    const shot=async name=>{
      await p.evaluate(async()=>{await document.fonts.ready;await Promise.allSettled([...document.images].filter(i=>i.getBoundingClientRect().top<innerHeight).map(i=>i.decode()))});
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),engine.name()+' '+name+' overflow');
      if(out&&name)await p.screenshot({path:out+'/'+engine.name()+'-'+name+'.png',animations:'disabled'});
    };
    await start('home');
    const initial=await data();
    for(const [width,height] of [[320,740],[375,812],[430,932],[844,390],[1440,980],[390,844]]){
      await p.setViewportSize({width,height});
      for(const page of ['home','shelf','notes','record']){
        await start(page);
        await shot([320,390,430].includes(width)?page+'-'+width:null);
        if(page==='shelf'){
          const top=await $('.book-tabs button').evaluateAll(btns=>btns.map(btn=>btn.offsetTop));
          assert.equal(new Set(top).size,1,'tab wrap '+width);
        }
      }
    }
    console.log(engine.name(),'layout OK');
    await start('home');
    await expect($('#navigation a')).toHaveText(['오늘 한끼','냉장고','레시피북','식사 기록','우리 가족']);
    await expect($('.meal-pager')).toHaveCount(0);
    const showRice=async()=>{
      await expect($('.pick-position')).toBeVisible();
      const n=await $('.pick-position i').count();
      for(let i=0;i<n;i++){
        if(await $('.lead-dish h2').filter({hasText:dish}).count())return;
        await click('[data-action=next-dish]');
      }
      throw Error('Missing rice recommendation');
    };
    await showRice();
    await expect($('.home-memory')).toContainText(/콩나물밥 때처럼\s*양념장 따로/);
    await shot('home-rice');
    await click('.decision a');await click('.detail-title [data-action=bookmark]');await click('.sheet-close');await tab('shelf');
    await expect($('.book-tabs [aria-selected=true]')).toHaveText('저장한 레시피');
    await expect($('.saved-item h3').first()).toHaveText(dish);
    if(out)await expect($('#toast.visible')).toHaveCount(0);
    await shot('saved');await p.reload();
    assert((await data()).saved.includes(rice));
    await click('.book-tabs [data-value=sources]');
    await expect($('.book-refs a')).toHaveCount(2);
    await expect($('.book-refs a').first()).toHaveAttribute('href',/^https:\/\/www\.youtube\.com/);
    await shot('sources');
    await click('.book-tabs [data-value=mine]');await expect($('.shelf-empty')).toBeVisible();
    await click('.book-tabs [data-value=all]');await click('[data-action=book-more]');
    await expect($('.saved-item')).toHaveCount(24);
    await click('.book-tabs [data-value=saved]');
    await $('.saved-item a').first().click();
    await expect($('.meal-tip')).toContainText('12월 13일 · 콩나물밥');
    await shot('detail');
    await click('[data-action=see-tip]');
    await expect($('#changed-step>p')).toContainText('비벼요');
    await expect($('#changed-step details')).toHaveAttribute('open','');await shot('compare');
    await click('#changed-step button');
    await expect($('#changed-step>p')).toContainText('작은 종지');
    await shot('choice');
    await click('.tip-choices [data-value=base]');await expect($('#changed-step>p')).toContainText('비벼요');
    await click('.tip-choices [data-value=family]');
    assert.deepEqual((await data()).entries,initial.entries);
    await click('[data-action=start]');
    await expect($('.progress-header')).toBeVisible();
    const active=await data();
    assert.equal(active.entries.length,initial.entries.length);
    await p.reload();
    for(let i=0;i<4;i++)await click('[data-action=step][data-delta="1"]');
    await expect($('.cooking-step')).toContainText('작은 종지');await shot('cooking');
    await click('a[href="#feedback"]');
    await click('[data-action=rate][data-value=good]');
    await click('[data-action=quick-note][data-value="양념장 따로"]');
    await click('#feedback-form button[type=submit]');
    await expect($('.saved-confirm')).toBeVisible();
    const saved=await data();
    assert.equal(saved.entries.length,initial.entries.length+1);assert.equal(saved.active,null);
    assert.equal(saved.entries[0].recipeSnapshot.steps.at(-1).familyTip,'양념장 따로');
    assert.deepEqual(saved.pantry,active.pantry);
    await tab('notes');await click('[data-action=record-day][data-value="2026-12-14"]');
    await expect($('.entry h3')).toHaveText(dish);await shot('day');
    await click('.entry');await click('[data-action=recook]');
    await expect($('.progress-header')).toContainText(dish);
    await tab('home');
    assert(!await $('.lead-dish,.alternatives .dish-copy').filter({hasText:dish}).count());
    await reset(initial);
    await tab('notes');
    await click('.meal-entry .icon-button >> nth=0');
    await $('#meal-next').fill('양념장을 따로 내지 말기');
    await click('#record-form button[type=submit]');
    await expect($('.entry h3')).toHaveText('콩나물밥');
    assert.equal((await data()).entries.length,initial.entries.length);
    await tab('home');await expect($('.home-feed')).not.toContainText('양념장 따로');
    await start('recipe?id='+rice);
    await expect($('.meal-tip')).toHaveCount(0);await expect($('.steps-list li').last()).toContainText('비벼요');
    await click('.meal-actions .log-recipe');
    await expect($('#meal-name')).toHaveValue(dish);
    await tab('notes');await click('[data-action=record-day][data-value="2026-12-09"]');
    await click('.meal-add');
    await expect($('[name=day]')).toHaveValue('2026-12-09');
    await $('#meal-name').fill('버섯밥');
    await click('.rating input[value=good]');
    await click('[data-action=quick-note][data-value="양념장 따로"]');
    await click('[data-action=quick-note][data-value="양념장 따로"]');
    await expect($('#meal-next')).toHaveValue('');
    await click('[data-action=quick-note][data-value="양념장 따로"]');
    if(out)await expect($('#toast.visible')).toHaveCount(0);
    await shot('filled');
    await click('#record-form button[type=submit]');
    await expect($('.entry h3').filter({hasText:'버섯밥'})).toBeVisible();
    const manual=await data();
    assert.equal(manual.entries.length,initial.entries.length+1);
    assert(!manual.active);assert.deepEqual(manual.pantry,active.pantry);
    await tab('home');await showRice();await expect($('.home-memory')).toContainText(/버섯밥 때처럼\s*양념장 따로/);
    await p.reload();await showRice();await expect($('.home-memory')).toContainText(/버섯밥 때처럼\s*양념장 따로/);
    await tab('notes');await $('.entry').filter({hasText:'버섯밥'}).click();
    await expect($('[data-action=recook]')).toHaveCount(0);
    p.once('dialog',d=>d.accept());await click('[data-action=delete-entry]');
    await expect($('.meal-log')).toBeVisible();await tab('home');
    await expect($('.home-feed')).not.toContainText('버섯밥 때처럼');
    await reset(initial);
    await start('recipe?id='+rice+'&from=home');
    await click('.step-history summary');
    await click('.step-history [role=switch]');
    await click('.recipe-sheet .log-recipe');
    await expect($('[name=apply]')).toBeChecked();
    await click('.rating input[value=good]');
    await click('#record-form button[type=submit]');
    await expect($('.entry h3')).toHaveText(dish);
    assert.equal((await data()).entries[0].recipeSnapshot.steps.at(-1).familyTip,'양념장 따로');
    const ruleTest=await p.evaluate(()=>{
      const lookup=id=>window.TABLE_HOUSE_RECIPES.find(r=>r.id===id);
      const note=(id,next,title='두부조림')=>{
        const entry={rating:'good',date:new Date().toISOString(),title,next,
          recipeSnapshot:{title,ingredients:[{name:'간장'},{name:'대파'}]}};
        return window.TableMeals.suggestion({...lookup(id),house:true},[entry],lookup)?.step;
      };
      return [note('house-grilled-chicken','덜 짜게'),note('preview-cabbage','채소 잘게 썰기'),
        note('preview-tofu','덜 짜게'),note('house-beef-pot-rice','양념장 따로','두부조림')??null,
        note('house-beef-pot-rice','양념장은 따로 두니 아이도 잘 먹었어요.','콩나물밥')];
    });
    assert.deepEqual(ruleTest,[2,0,1,null,4]);
    await tab('home');
    await reset({...initial,family:{members:[{name:'나',kind:'adult',allergyStatus:'specified',allergens:['쇠고기']}]}});
    await expect($('.home-feed')).not.toContainText(dish);
    await start('recipe?id='+rice);await expect($('[data-action=start]')).toBeDisabled();
    await reset({...initial,entries:[],saved:[]});await tab('notes');
    await expect($('.meal-calendar [data-meal]')).toHaveCount(0);
    await shot('empty');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine.name(),'save, sources, recipe, base/choice, resume, cook, calendar, edit, backdate, delete, exclusion.');
  }finally{await b.close()}
}
(async()=>{if(out)fs.mkdirSync(out,{recursive:true});await run(process.env.BROWSER==="webkit"?webkit:chromium)})().catch(e=>{console.error(e);process.exitCode=1});
