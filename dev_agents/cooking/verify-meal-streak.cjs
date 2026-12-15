// PORT=4195 node prototypes/hankki/preview.mjs
// node verify-meal-streak.cjs [capture directory]   (BROWSER=webkit for WebKit)
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test');
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
const root='http://127.0.0.1:4195/',key='today-table-mobile-v1',out=process.argv[2];

async function run(){
  if(out)mkdirSync(out,{recursive:true});
  const browser=await engine.launch();
  try{
    const p=await browser.newPage({timezoneId:'Asia/Seoul',locale:'ko-KR',serviceWorkers:'block',
      viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(4500);
    await p.route('**/*',r=>{
      const url=r.request().url();
      if(url===root+'api/config')return r.fulfill({json:{sharing:false}});
      return url.startsWith(root)&&!url.startsWith(root+'api/')&&r.request().method()==='GET'?r.continue():r.abort();
    });
    const $=q=>p.locator(q),day=d=>$('[data-action=record-day][data-value="'+d+'"]');
    const check=$('[name=homeCooked]'),summary=$('.home-days');
    const save=async()=>{
      await $('#record-form button[type=submit]').click();
      await expect(summary).toBeVisible();
    };
    const shot=async name=>{
      await p.evaluate(()=>document.fonts.ready);
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+name);
      if(out&&name)await p.screenshot({path:out+'/'+engine.name()+'-'+name+'.png',animations:'disabled'});
    };
    const data=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    await p.clock.setFixedTime(new Date('2026-12-15T18:00:00+09:00'));
    await p.goto(root+'#notes?example=streak');
    await expect(p.frameLocator('iframe').locator('.home-days')).toContainText('어제까지 5일 연속');
    await p.goto(root+'index.html#notes?example=streak');
    await expect(summary).toContainText('이번 달 집밥 6일');
    await expect(summary).toContainText('어제까지 5일 연속');
    await expect($('.meal-calendar [data-home-cooked]')).toHaveCount(6);
    await expect(day('2026-12-09')).toHaveAccessibleName('12월 9일, 식사 기록 있음');
    await expect(day('2026-12-14')).toHaveAccessibleName('12월 14일, 집밥 기록 있음');
    await expect(day('2026-12-16')).toBeDisabled();
    for(const [width,height] of [[320,740],[375,812],[430,932],[844,390],[1440,980],[390,844]]){
      await p.setViewportSize({width,height});
      await shot([320,390,430].includes(width)?'calendar-'+width:null);
      assert(await summary.evaluate(el=>el.offsetHeight<38),'summary wraps at '+width);
    }
    await day('2026-12-08').click();
    await expect($('.meal-entry')).toHaveCount(2);
    await shot('same-day');
    await day('2026-12-15').click();
    await $('.meal-add').click();
    await expect(check).not.toBeChecked();
    await $('#meal-name').fill('애호박전');
    await check.check();
    await $('.rating input[value=good]').click();
    await $('#meal-next').fill('한 입 크기로 썰기');
    await p.evaluate(()=>scrollTo(0,0));
    await shot('record');
    await save();
    await expect(summary).toContainText('이번 달 집밥 7일');
    await expect(summary).toContainText('6일 연속');
    await expect(summary).not.toContainText('어제');
    assert.equal((await data()).entries[0].homeCooked,true);
    await p.reload();
    await expect(summary).toContainText('6일 연속');
    await shot('today');
    await $('.meal-entry .icon-button').first().click();
    await expect(check).toBeChecked();
    await check.uncheck();await save();
    await expect(summary).toContainText('어제까지 5일 연속');
    await expect(day('2026-12-15')).not.toHaveAttribute('data-home-cooked','');
    await $('.meal-entry .icon-button').click();
    await check.check();await $('[name=day]').fill('2026-12-09');await save();
    await expect(summary).toContainText('이번 달 집밥 7일');
    await expect(summary).toContainText('어제까지 7일 연속');
    await expect($('.meal-entry')).toHaveCount(2);
    await $('.entry').filter({hasText:'애호박전'}).click();
    p.once('dialog',d=>d.accept());await $('[data-action=delete-entry]').click();
    await expect(summary).toContainText('어제까지 5일 연속');
    await expect(day('2026-12-09')).toHaveAccessibleName('12월 9일, 식사 기록 있음');

    // At 00:01 KST, a UTC timestamp from the previous day belongs to the new month.
    const entry=(date,homeCooked)=>({id:date,title:'된장국',rating:'good',date,homeCooked,tags:[],servings:2});
    const seed=async entries=>{
      await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,{...await data(),entries}]);
      await p.reload();
    };
    await p.clock.setFixedTime(new Date('2026-12-01T00:01:00+09:00'));
    await seed([entry('2026-12-02T03:00:00Z',true),entry('2026-11-30T15:00:00Z',true),
      entry('2026-11-30T14:59:00Z',true),entry('2026-11-29T03:00:00Z',true),entry('2026-11-28T03:00:00Z')]);
    await expect(summary).toContainText('이번 달 집밥 1일');
    await expect(summary).toContainText('3일 연속');
    await expect($('.meal-calendar [data-home-cooked]')).toHaveCount(1);
    await expect(day('2026-12-02')).not.toHaveAttribute('data-meal','');
    await $('[aria-label="이전 달"]').click();
    await expect(summary).toHaveText('11월 집밥 2일');
    await expect(day('2026-11-28')).toHaveAccessibleName('11월 28일, 식사 기록 있음');
    await $('[aria-label="다음 달"]').click();
    await expect(summary).toContainText('3일 연속');
    await seed([entry('2026-11-30T15:00:00Z',true),entry('2026-11-30T14:59:00Z',true)]);
    const advance=async d=>{
      await p.clock.setFixedTime(new Date(d+'T00:01:00+09:00'));
      await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
    };
    await advance('2026-12-02');await expect(summary).toContainText('어제까지 2일 연속');
    await advance('2026-12-03');await expect(summary).toHaveText('이번 달 집밥 1일');
    await shot('after-break');
    await seed([]);
    await expect(summary).toHaveText('이번 달 집밥 0일');
    await expect($('.meal-calendar [data-meal]')).toHaveCount(0);
    await shot('empty');
    await p.goto(root+'index.html#recipe?id=house-beef-pot-rice');
    await $('[data-action=start]').click();
    for(let i=0;i<4;i++)await $('[data-action=step][data-delta="1"]').click();
    await $('a[href="#feedback"]').click();
    await $('[data-action=rate][data-value=good]').click();
    assert.equal((await data()).entries.length,0);
    await $('#feedback-form button[type=submit]').click();
    await expect($('.saved-confirm')).toBeVisible();
    assert.equal((await data()).entries[0].homeCooked,true);
    await $('#navigation a[href="#notes"]').click();
    await expect(summary).toHaveText('이번 달 집밥 1일');
    // The shared list keeps both devices' entries, while the calendar counts one day.
    const merged=await p.evaluate(([mine,theirs])=>window.TableSync.plan('entries',null,mine,1,theirs).data,
      [(await data()).entries,[entry('2026-12-03T08:00:00+09:00',true),entry('2026-12-02T19:00:00+09:00',true)]]);
    assert.equal(merged.length,3);
    await advance('2026-12-04');
    await seed(merged);
    await expect(summary).toContainText('이번 달 집밥 2일');
    await expect(summary).toContainText('어제까지 2일 연속');
    await day('2026-12-03').click();await expect($('.meal-entry')).toHaveCount(2);
    await advance('2027-01-01');
    await seed([entry('2027-01-01T00:00:00+09:00',true),entry('2026-12-31T19:00:00+09:00',true)]);
    await expect(summary).toContainText('이번 달 집밥 1일');
    await expect(summary).toContainText('2일 연속');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine.name(),'preview, layout, manual entry, editing, deletion, midnight, month/year boundaries, break, legacy records, cooking and family merge');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
