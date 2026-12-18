// With the local --stitch preview running: node verify-home-batch.cjs [output directory]
const {chromium, webkit, expect} = require(process.env.PLAYWRIGHT_MODULE || '../retire-together/web/node_modules/@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const photos = require('./mobile/food-photos.js');
const base = 'http://127.0.0.1:4197/';
const sizes = [[320,640],[390,844],[430,932],[1440,738]];
const out = process.argv[2];

// Limit the local demo's shortlist. Keep the application's own photo selection, sizing and UI.
function previewDish(id) {
  const api = window.TableRecommendations, plan = api.homePlan;
  api.homePlan = args => {
    const eligible = args.eligible.filter(r => [id,'fsk-216','fsk-873','fsk-329'].includes(r.id));
    const data = plan({...args, eligible, entries:[], pickId:id});
    if (data.lead?.recipe.id !== id) throw new Error('Missing home recipe ' + id);
    return {...data, picks:[data.lead,...data.picks.filter(item => item !== data.lead)], index:0};
  };
}

(async () => {
  const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
  const browser = await engine.launch();
  try {
    const p = await browser.newPage({serviceWorkers:'block', timezoneId:'Asia/Seoul', locale:'ko-KR', reducedMotion:'reduce'});
    const errors = [], heights = new Map();
    let id;
    p.on('pageerror', e => errors.push(e.message));
    await p.clock.setFixedTime(new Date('2026-12-19T17:30:00+09:00'));
    await p.route('**/*', async route => {
      const req = route.request(), url = req.url();
      if (!url.startsWith(base) || req.method() !== 'GET') return route.abort();
      if (url === base+'api/config') return route.fulfill({json:{sharing:false}});
      if (url.startsWith(base+'api/')) return route.abort();
      if (url === base+'meal-book.js') {
        const response = await route.fetch();
        return route.fulfill({response, body:(await response.text()) + '\n;(' + previewDish + ')(' + JSON.stringify(id) + ');'});
      }
      return route.continue();
    });
    if (out) fs.mkdirSync(out, {recursive:true});
    assert.equal(new Set(photos.homeFiles).size, photos.homeFiles.length);
    assert(!photos.homeFiles.includes(photos.homeSource('콩나물밥','콩나물밥','','sprout-beef')));
    const chicken='assets/home/chicken.jpg';
    assert(photos.homeFiles.includes(chicken));
    const sample='assets/tableware/egg-rice.jpg';
    assert.equal(photos.homeSource('달걀볶음밥','달걀볶음밥',sample,'egg-rice-wtable'),'');
    const version='api/photo-published/'+'a'.repeat(32)+'.webp';
    photos.setExcluded({excluded:[],replacements:{[sample]:version}});
    assert.equal(photos.allowed(photos.homeSource('달걀볶음밥','달걀볶음밥',sample,'egg-rice-wtable')),version);
    photos.setExcluded([]);
    for (const file of photos.homeFiles) {
      id = file===chicken?'house-grilled-chicken':path.basename(file,'.webp');
      await p.goto(base+'index.html?review='+encodeURIComponent(id)+'#home',{waitUntil:'domcontentloaded'});
      const img = p.locator('.lead-photo img');
      await expect(img).toHaveAttribute('src', file);
      await expect(p.locator('.cover-source')).toHaveText('AI 예시');
      await img.evaluate(i => i.decode());
      await p.evaluate(() => document.fonts.ready);
      for (const [width,height] of sizes) {
        await p.setViewportSize({width,height});
        const data = await img.evaluate(async i => {
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const area = i.parentElement.getBoundingClientRect(), rect = i.getBoundingClientRect();
          const title = document.querySelector('#menu-title-0').getBoundingClientRect();
          return {w:i.naturalWidth,h:i.naturalHeight, left:rect.left-area.left, right:area.right-rect.right,
            top:rect.top, bottom:rect.top+rect.height*.8, title:title.top,
            frame:[area.top,area.height], clip:{x:area.x,y:0,width:area.width,height:innerHeight}};
        });
        const key = id + ' ' + width;
        if(file===chicken){
          assert(data.w>0&&data.h>data.w,key);
          assert.deepEqual([data.left,data.right],[0,0],key);
          heights.set(width,data.frame);
          if(out)await p.screenshot({path:path.join(out,id+'-'+width+'.png'),clip:data.clip,animations:'disabled'});
          continue;
        }
        assert(data.w >= 960 && data.w*4 === data.h*3, key);
        // WebKit rounds the vertical transform to a pixel (e.g. -0.14px at 1440×738).
        assert(data.left >= 0 && data.right >= 0 && Math.round(data.top) >= 0, 'image clipped '+key);
        assert(data.bottom < data.title, 'title obscures the serving '+key);
        if (heights.has(width)) assert.deepEqual(data.frame, heights.get(width), key);
        heights.set(width, data.frame);
        if (out) await p.screenshot({path:path.join(out,id+'-'+width+'.png'),clip:data.clip,animations:'disabled'});
      }
    }
    for(id of ['preview-stew','fsk-137','egg-rice-wtable','fsk-305','house-beef-pot-rice']){
      await p.goto(base+'index.html?review='+id+'#home',{waitUntil:'domcontentloaded'});
      await expect(p.locator('.lead-photo img')).toHaveCount(0);
      await expect(p.locator('.waiting-photo')).toHaveText('완성 사진 준비 중');
      for(const [width,height] of sizes){
        await p.setViewportSize({width,height});
        const box=await p.locator('.waiting-photo').boundingBox();
        assert.deepEqual([box.y,box.height],heights.get(width),id+' '+width);
      }
      await p.locator('.decision a').click();
      await expect(p.locator('.recipe-sheet')).toBeVisible();
    }
    assert.deepEqual(errors,[]);
    console.log(engine.name(), 'PASS', photos.homeFiles.length, 'photos x', sizes.length, 'viewports', Object.fromEntries(heights));
  } finally {await browser.close()}
})().catch(e => {console.error(e);process.exitCode=1});
