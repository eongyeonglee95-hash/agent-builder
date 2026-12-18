// From the cooking directory, with the example app on 4197:
// node docs/home-photos/compare-b64.cjs [new capture directory]
// B64_SOUP=1 compares the two new food photos using the same layout as the first two dishes.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const pw = require(process.env.PLAYWRIGHT_MODULE || '../../../retire-together/web/node_modules/@playwright/test');
const originals = require('../../reviews/B-66/2026-12-18-r1/review.json').items;
const soups = process.env.B64_SOUP === '1' ? require('../../reviews/B-64/2026-12-18-soup/verdicts.json').items : [];
const root = 'http://127.0.0.1:4197/';
const out = process.argv[2];
const ids = ['soy-tofu-10000','egg-rice-wtable','seaweed-wtable','fsk-137'];
const sizes = [[320,640],[390,844],[430,932],[1440,738]];

// Inject the same unpublished image and serve the same lead recipe in both layouts.
function previewDish(id, src) {
  const api = window.TableRecommendations, plan = api.homePlan, photos = window.FoodPhotos;
  api.homePlan = args => {
    const eligible = args.eligible.filter(r => [id,'fsk-216','fsk-873','fsk-329'].includes(r.id));
    const data = plan({...args, eligible, entries:[], pickId:id});
    const r = data.lead.recipe;
    if (r.id !== id) throw Error('Missing recipe');
    const original = photos.homeCandidate(r.dish, photos.thumbnail(r,r.photo));
    photos.setExcluded({excluded:[], replacements:{[original]:src}});
    return {...data,picks:[data.lead,...data.picks.filter(item => item !== data.lead)],index:0};
  };
}

(async () => {
  const engine = process.env.BROWSER === 'webkit' ? pw.webkit : pw.chromium;
  const browser = await engine.launch();
  const errors = [], baseline = new Map();
  try {
    if (out) fs.mkdirSync(out, {recursive:true});
    for (const id of ids) {
      const replacement = soups.find(x => x.recipe === id);
      const file = replacement?.file || 'reviews/B-66/2026-12-18-r1/'+id+'.png';
      const hash = createHash('sha256').update(fs.readFileSync(file)).digest('hex');
      assert.equal(hash, (replacement || originals.find(x => x.recipe === id)).sha256);
      const src = 'api/photo-published/'+hash.slice(0,32)+'.webp';
      const p = await browser.newPage({serviceWorkers:'block',timezoneId:'Asia/Seoul',locale:'ko-KR',reducedMotion:'reduce'});
      p.on('pageerror', e => errors.push(e.message));
      await p.clock.setFixedTime(new Date('2026-12-19T17:30:00+09:00'));
      await p.route('**/*', async route => {
        const req = route.request(), url = req.url();
        if (!url.startsWith(root) || req.method() !== 'GET') return route.abort();
        if (url === root+'api/config') return route.fulfill({json:{sharing:false}});
        if (url === root+src) return route.fulfill({path:file,contentType:'image/png'});
        if (url.startsWith(root+'api/')) return route.abort();
        if (url === root+'meal-book.js') {
          const response = await route.fetch();
          const code = '('+previewDish+')('+JSON.stringify(id)+','+JSON.stringify(src)+');';
          return route.fulfill({response,body:(await response.text())+'\n;'+code});
        }
        return route.continue();
      });
      await p.goto(root+'index.html#home');
      const img = p.locator('.lead-photo img');
      assert.equal(await img.getAttribute('src'),src);
      await img.evaluate(i => i.decode());
      await p.evaluate(() => document.fonts.ready);
      await p.addStyleTag({path:path.join(__dirname,'compare-b64.css')});
      for (const [width,height] of sizes) {
        await p.setViewportSize({width,height});
        for (const mode of soups.length ? ['after'] : ['before','after']) {
          const data = await img.evaluate(async (i,mode) => {
            const frame = i.parentElement;
            frame.classList.toggle('blend',mode==='after');
            await new Promise(resolve => requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            const a=frame.getBoundingClientRect(), b=i.getBoundingClientRect();
            const top=sel=>document.querySelector(sel).getBoundingClientRect().top;
            return {fit:[b.x-a.x,a.right-b.right,b.width/b.height], edge:getComputedStyle(frame,'::before').content,
              mask:getComputedStyle(i).maskImage, clip:{x:a.x,y:0,width:a.width,height:innerHeight},
              position:[a.top,a.height,top('.pick-heading'),top('#menu-title-0'),top('.decision')]};
          }, mode);
          if (mode==='after') {
            const [left,right,ratio]=data.fit;
            assert(Math.abs(left)<.1 && Math.abs(right)<.1 && Math.abs(ratio-.75)<.001);
            assert.equal(data.edge,'none');
            assert.equal(data.mask,'none');
          }
          if (baseline.has(width)) assert.deepEqual(data.position,baseline.get(width));
          baseline.set(width,data.position);
          if (out) {
            const target = path.join(out,replacement?.screens[width] || mode+'-'+id+'-'+width+'.png');
            assert(!fs.existsSync(target),'Preserve earlier reviews');
            await p.screenshot({path:target,clip:data.clip,animations:'disabled'});
          }
        }
      }
      await p.close();
    }
    assert.deepEqual(errors,[]);
    console.log(engine.name(),'PASS 4 matching images × 4 sizes',soups.length ? '· soup' : '× 2 layouts');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
