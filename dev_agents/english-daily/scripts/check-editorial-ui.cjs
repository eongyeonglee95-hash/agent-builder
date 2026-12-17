const { chromium, expect } = require(process.argv[2] || '@playwright/test');
const assert = require('node:assert/strict');

(async () => {
  const { EDITORIAL_COVERS } = await import('../dist/editorial-covers.mjs');
  const { READING_CATEGORIES } = await import('../dist/reading-catalog.mjs');
  const { PUBLISHERS } = await import('../lib/feeds.mjs');
  const ids = Object.keys(EDITORIAL_COVERS);
  const articles = Array.from({ length:12 }, (_, i) => ({
    id:ids[i] || `missing-${i}`, title:`Story ${i + 1}: ${'A thoughtful reading with an unusually long title about everyday life '.repeat(i === 3 ? 4 : 1)}`,
    hookKo:i < 2 ? '하루를 바꾸는 작은 발견' : '', category:READING_CATEGORIES[i % READING_CATEGORIES.length].id,
    publisher:'nasa', url:`https://www.nasa.gov/fixture-${i}`, saved:false
  }));
  let prepares = 0; const generated = [], errors = [];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport:{width:1440,height:1000}, reducedMotion:'reduce' });
  page.on('pageerror', error => errors.push(error.message));
  const boot = () => ({ preferences:{categories:[],publishers:[],keywords:[],excluded:[],difficulty:'easy'}, categories:READING_CATEGORIES, publishers:PUBLISHERS, recommendations:articles, calibration:articles, total:12, stale:false });
  await page.route('**/api/**', route => {
    const req=route.request(), url=new URL(req.url()), reply=json=>route.fulfill({json});
    switch(url.pathname) {
      case '/api/auth/config':return reply({enabled:false});
      case '/api/status':return reply({available:false});
      case '/api/history':return reply({history:[]});
      case '/api/readings':return reply({articles:[]});
      case '/api/discovery':return reply(boot());
      case '/api/candidates':return reply({articles:articles.filter(a=>url.searchParams.get('view')!=='saved'||a.saved),more:false,total:12});
      case '/api/daily':case '/api/hooks':case '/api/thumbnail':return route.fulfill({status:404,json:{error:'fixture'}});
      case '/api/thumbnails/generate':generated.push(req.postDataJSON().id);return route.fulfill({status:429,json:{error:'fixture'}});
      case '/api/feedback':Object.assign(articles.find(a=>a.id===req.postDataJSON().id),req.postDataJSON());return reply({ok:true});
      case '/api/readings/prepare':prepares++;return route.fulfill({status:503,json:{error:'검증용 준비 오류'}});
      default:throw new Error(`Unexpected API request: ${url.pathname}`);
    }
  });
  try {
    await page.goto(process.env.TEST_URL || 'http://127.0.0.1:4180');
    await expect(page.locator('.strip-card')).toHaveCount(4);
    await expect(page.locator('.strip-card [data-thumbnail-id="085048f89c0c33349271d88d"] img')).toHaveCSS('object-position','50% 100%');
    const stripTops=await page.locator('.strip-card .article-thumb').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().top));
    assert.ok(Math.max(...stripTops)-Math.min(...stripTops)<1,'Writing strip images share a top edge');
    await page.click('#stage-choose');await page.evaluate(()=>document.fonts.ready);
    await expect(page.locator('.article-row')).toHaveCount(12);
    for (const id of ids) await expect(page.locator(`[data-candidate-id="${id}"] .article-thumb`)).toHaveClass(/has-image/);
    await expect(page.locator('.article-row.without-image').first()).toBeVisible();
    assert.ok(!generated.some(id=>ids.includes(id)), 'Bundled art must never trigger generation');
    for (const width of [320,390,768,1024,1200,1440]) {
      await page.setViewportSize({width,height:1000});await page.waitForTimeout(100);
      const layout = await page.evaluate(()=>({
        width:innerWidth, scroll:document.documentElement.scrollWidth,
        boxes:[...document.querySelectorAll('.article-row')].map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,right:r.right,bottom:r.bottom,height:r.height};})
      }));
      assert.ok(layout.scroll <= width + 1, `No horizontal scroll at ${width}`);
      assert.ok(layout.boxes.every(b=>b.height>60&&b.x>=0&&b.right<=width+1));
      for(let i=0;i<layout.boxes.length;i++)for(let j=i+1;j<layout.boxes.length;j++) {
        const a=layout.boxes[i], b=layout.boxes[j];
        assert.ok(a.right<=b.x+1||b.right<=a.x+1||a.bottom<=b.y+1||b.bottom<=a.y+1, `Cards ${i}, ${j} overlap at ${width}`);
      }
    }
    const first=page.locator('.article-row').first();
    await expect(first.locator('.prepare-reading span')).toHaveText('Story 1');
    await expect(first.locator('.prepare-reading')).toHaveAttribute('title',articles[0].title);
    await expect(first.locator('.prepare-reading')).toHaveAttribute('aria-label','학습 글 읽기: '+articles[0].title);
    if(process.env.EDITORIAL_SHOT)await page.screenshot({path:process.env.EDITORIAL_SHOT});
    // The semantic title button stretches over the image and Korean hook.
    // Click the visible coordinates to exercise that real pointer hit target.
    const clickSurface = async locator => {
      await locator.scrollIntoViewIfNeeded();const b=await locator.boundingBox();
      await page.mouse.click(b.x+b.width/2,b.y+b.height/2);
    };
    await clickSurface(first.locator('.article-thumb'));await expect.poll(()=>prepares).toBe(1);
    await expect(page.locator('#discovery-error')).toContainText('검증용 준비 오류');
    await clickSurface(first.locator('.article-hook'));await expect.poll(()=>prepares).toBe(2);
    await first.locator('.article-save').click();await expect(first.locator('.article-save')).toHaveAttribute('aria-pressed','true');
    assert.equal(prepares,2,'Bookmark does not open the article');
    await first.locator('.article-meta a').evaluate(a=>a.addEventListener('click',e=>e.preventDefault()));
    await first.locator('.article-meta a').click();assert.equal(prepares,2,'Source link is above the reading target');
    await first.locator('.prepare-reading').focus();await page.keyboard.press('Enter');await expect.poll(()=>prepares).toBe(3);
    await page.locator('[data-discovery-view=saved]').click();await expect(page.locator('.article-row')).toHaveCount(1);
    await page.locator('.article-save').click();await expect(page.locator('.article-row')).toHaveCount(0);
    await expect(page.locator('#article-list')).toContainText('읽고 싶은 글을 저장하면');
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({status:'passed',checks:['bundled covers without generation','missing image fallback','320–1440 masonry without overlaps','image and Korean title open reading','bookmark/source hit targets','keyboard activation','empty saved collection'],live_api_calls:0}));
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
