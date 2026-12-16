import { chromium, webkit } from '../../retire-together/web/node_modules/playwright/index.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { stories, root } from './stories.mjs'
import { build } from './build.mjs'

const base = 'http://127.0.0.1:4280/'
const board = 'http://127.0.0.1:4176/'
const dir = process.argv[2]?.startsWith('--') ? '.tmp-check' : process.argv[2] || '.tmp-check'
const review = dir.startsWith('reviews/')
if (review && existsSync(dir)) throw Error('새로운 검수 폴더를 지정하세요.')
mkdirSync(dir,{recursive:true})

function publicCheck() {
  // Reserved test host for offline output only. No requests, upload or publishing.
  const temp = mkdtempSync(join(tmpdir(),'check-stories-'))
  try {
    const output = build(new URL('https://example.invalid/notes/'),temp)
    for(const file of output) {
      assert(!file.match(/(?:^\.|\.md|\.json|reviews|private|\.env)/))
      if(!file.endsWith('.html')) continue
      const html = readFileSync(join(temp,file),'utf8')
      assert(!/127\.0\.0\.1|localhost|이 컴퓨터|\/Users\/|docs.google/.test(html))
      assert(html.includes('property="og:image" content="https://example.invalid/notes/assets/og-'))
      assert(html.includes('href="/notes/meal/"'))
    }
  } finally {rmSync(temp,{force:true,recursive:true})}
}

async function ready(p) {
  await p.evaluate(async()=>{await document.fonts.ready
    await Promise.all([...document.images].filter(i=>i.getAttribute('src')&&i.offsetWidth).map(i=>i.decode()))})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+p.url())
}
async function shot(p,name,fullPage=true) {
  await ready(p)
  await p.screenshot({path:join(dir,name+'.png'),animations:'disabled',fullPage})
}

async function checkComparison(p,s,browser,width) {
  const key = browser+'-'+width+'-'+s.id
  const items = s.compare.items
  const rows = p.locator('.comparison tbody')
  const all = p.locator('.expand-all')
  assert.equal(await rows.count(),items.length)
  assert.equal(items.length,6)
  await p.locator('.jump').click()
  await p.waitForURL(base+s.route+'#comparison')
  await p.mouse.move(1,1)
  await ready(p)
  if (width===1280) assert(await rows.last().evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight),'마지막 항목이 발표 화면 아래로 넘어감')
  if ([1440,1280,390,393,320].includes(width)) await shot(p,key+'-compare',false)
  const mobile = width <= 870
  assert.equal(await rows.first().locator('.field').first().isVisible(),mobile)
  if (mobile) {
    assert(await rows.evaluateAll(blocks=>blocks.every(block=>{
      const [title,goal,applied,limit]=[...block.querySelector('.feature').children].map(el=>el.getBoundingClientRect())
      return title.bottom<=goal.top && goal.bottom<=applied.top && applied.bottom<=limit.top
    })))
  }
  for (const [i,item] of items.entries()) {
    const row = rows.nth(i)
    const toggle = row.locator('.feature button')
    const detail = row.locator('.example')
    assert.equal(await toggle.getAttribute('aria-controls'),await detail.getAttribute('id'))
    assert.equal(await toggle.locator('small').textContent(),item.state)
    assert.equal(await row.locator('.applied div').textContent(),item.applied.replaceAll('**',''))
    assert.equal(await detail.isVisible(),false)
    if (![390,393,1440].includes(width) && i!==0 && !(width===320 && item.title==='관심 단지')) continue
    if (i===0) await row.locator('.applied').click()
    else if (i===1) await toggle.press('Enter')
    else await toggle.click()
    assert.equal(await toggle.getAttribute('aria-expanded'),'true')
    assert(await detail.isVisible())
    assert.equal(await detail.locator('p').count(),item.paragraphs.length)
    const evidence = detail.locator('.evidence')
    assert.equal(await evidence.count(),item.frame===null?0:1)
    await row.evaluate(el=>el.scrollIntoView({block:'center'}))
    await p.mouse.move(1,1)
    if (width===390 || width===1440) await shot(p,key+'-row-'+(i+1),false)
    if (item.frame!==null) {
      const y = await p.evaluate(()=>scrollY)
      await evidence.click()
      await p.locator('.viewer[open]').waitFor()
      await ready(p)
      assert.equal(await p.locator('.viewer img').evaluate(img=>img.src),base+s.frames[item.frame].path)
      if (width===390 || width===1440) await shot(p,key+'-screen-'+(i+1),false)
      if (item.title==='관심 단지' || item.title==='조리 순서') {
        await p.locator('.magnify').click()
        assert.equal(await p.locator('.zoom button').getAttribute('aria-pressed'),'true')
        if (width <= 430 && item.title==='조리 순서')
          assert(await p.locator('.zoom').evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight>el.clientHeight))
        if (width===390 || width===320) await shot(p,key+'-zoom',false)
        await p.locator('.magnify').click()
        assert.equal(await p.locator('.zoom button').getAttribute('aria-pressed'),'false')
      }
      await p.keyboard.press('Escape')
      await p.waitForFunction(()=>document.activeElement.matches('.evidence'))
      assert(await evidence.evaluate(el=>el===document.activeElement))
      assert(Math.abs(y-await p.evaluate(()=>scrollY))<2,'화면을 닫은 뒤 원래 위치로 돌아오지 않음')
    }
    await toggle.click()
    assert.equal(await detail.isVisible(),false)
  }
  await all.click()
  assert.equal(await p.locator('.example:visible').count(),items.length)
  assert.equal(await all.textContent(),'모두 접기')
  await ready(p)
  await all.click()
  assert.equal(await p.locator('.example:visible').count(),0)
  assert.equal(await all.textContent(),'모두 펼치기')
}

async function verify(engine) {
  const b = await engine.launch()
  const chrome = engine === chromium
  const errors = []
  const ctx = await b.newContext({locale:'ko-KR',reducedMotion:'reduce',serviceWorkers:'block'})
  await ctx.route('**/*',r=>{
    if(r.request().url().startsWith(base)) return r.continue()
    errors.push(r.request().url())
    return r.abort()
  })
  // Use a test clipboard, without overwriting the presenter's clipboard.
  if (chrome) await ctx.addInitScript(() => {
    let value
    Object.defineProperty(navigator,'clipboard',{value:{
      writeText: async text=>{value=text}, readText:async()=>value
    }})
  })
  const p = await ctx.newPage()
  p.setDefaultTimeout(5500)
  p.on('pageerror',e=>errors.push(e.message))
  try {
    for(const [width,height] of (chrome?[[1440,900],[390,844],[320,680],[768,1024],[1024,768],[1280,720]]:[[393,852],[430,932],[320,650],[1366,768]])) {
      await p.setViewportSize({width,height})
      await p.goto(base)
      for(const [i,s] of stories.entries()) {
        const url=base+s.route
        await p.locator('nav a').nth(i).click()
        await p.waitForURL(url)
        await p.reload()
        assert.equal(await p.locator('nav [aria-current=page]').textContent(),s.title)
        assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),url)
        assert.equal(await p.locator('meta[property="og:url"]').getAttribute('content'),url)
        assert.equal(await p.locator('meta[property="og:description"]').getAttribute('content'),s.share)
        await ready(p)
        if ([1440,390,393,320,1280].includes(width)) await shot(p,engine.name()+'-'+width+'-'+s.id)
        if(s.id==='why') {
          assert.deepEqual(await p.locator('.cover').evaluateAll(as=>as.map(a=>a.href)),[base+'retire/',base+'meal/'])
        } else {
          assert.deepEqual(await p.locator('.resources a').evaluateAll(as=>as.map(a=>a.href)),s.links.map(l=>l.target))
          await checkComparison(p,s,engine.name(),width)
          if (s.id === 'retire') {
            const plan = p.locator('.notes details:first-child[open] .answer > [data-illustration]:first-child')
            assert.equal(await p.locator('[data-pick]').first().innerText(),'최초 기획')
            assert.equal(await p.locator('[data-pick][aria-pressed=true]').innerText(),'자산 현황')
            assert(await plan.isVisible())
            const photo = await plan.boundingBox()
            const text = await p.locator('.notes .answer p').first().boundingBox()
            if (width <= 870) assert(photo.y + photo.height <= text.y)
            else assert(photo.x + photo.width <= text.x)
            await plan.evaluate(el => el.closest('details').scrollIntoView())
            if (chrome && [1440,390].includes(width)) await shot(p,'plan-'+width,false)
            await plan.click()
            await ready(p)
            assert.equal(await p.locator('.viewer-top b').innerText(),'최초 기획 · 1 / '+s.frames.length)
            if (chrome && width===1440) await shot(p,'compare-1440',false)
            assert.match(await p.locator('.viewer[open] img').getAttribute('src'),/\/concept\.jpg$/)
            await p.locator('[data-next]').click()
            assert.match(await p.locator('.viewer img').getAttribute('src'),/\/home\.png$/)
            await p.locator('.viewer .close').click()
            assert.equal(await p.locator('[data-pick][aria-pressed=true]').innerText(),'자산 현황')
            await p.waitForFunction(()=>document.activeElement.hasAttribute('data-illustration'))
          }
          for(const pick of await p.locator('[data-pick]').all()) {
            await pick.click()
            assert.equal(await pick.getAttribute('aria-pressed'),'true')
            await ready(p)
          }
          if (i===2 && width<=430) await p.locator('.enlarge').click()
          else await p.locator('.frame:visible').first().click()
          await p.locator('.viewer[open]').waitFor()
          await p.locator('[data-next]').click()
          await ready(p)
          await p.keyboard.press('ArrowLeft')
          await ready(p)
          if (chrome && width===390 && i===2) {
            await p.locator('[data-prev]').click()
            await shot(p,'viewer-390',false)
          }
          await p.locator('.zoom img').click()
          await ready(p)
          assert.equal(await p.locator('.zoom button').getAttribute('aria-pressed'),'true')
          assert(await p.locator('.zoom').evaluate(el=>el.scrollWidth>el.clientWidth||el.scrollHeight>el.clientHeight))
          await p.locator('.zoom img').click()
          assert.equal(await p.locator('.zoom button').getAttribute('aria-pressed'),'false')
          await p.keyboard.press('Escape')
          await p.locator('.viewer').waitFor({state:'hidden'})
        }
        for (const summary of await p.locator('summary').all()) {
          await summary.click()
          await ready(p)
          await summary.click()
        }
        if(chrome && width===1440){
          await p.locator('.copy').click()
          await p.locator('.toast:not(:empty)').waitFor()
          assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),url)
        }
        await p.locator('.actions .telegram').click()
        await p.locator('.share[open]').waitFor()
        await ready(p)
        const tg=new URL(await p.locator('.share a').getAttribute('href'))
        assert.equal(tg.origin+tg.pathname,'https://t.me/share/url')
        assert.equal(tg.searchParams.get('url'),url)
        assert.equal(tg.searchParams.get('text'),s.share)
        assert.equal(await p.locator('.share img').evaluate(i=>i.src),await p.locator('meta[property="og:image"]').getAttribute('content'))
        assert.deepEqual(await p.locator('.share img').evaluate(i=>[i.naturalWidth,i.naturalHeight]),[1200,630])
        if(!chrome && width===393 && !i) await shot(p,'share-393',false)
        await p.locator('.share .close').click()
      }
      console.log(engine.name(),width,'OK')
    }
    await p.goto(base)
    for (const cover of ['retire','meal']) {
      await p.locator('.cover.'+cover).click()
      await p.waitForURL(base+cover+'/')
      await p.goBack()
      await p.waitForURL(base)
    }
    for (const tab of ['retire','meal']) {
      await p.setViewportSize({width:390,height:844})
      for (const reload of [false,true]) {
        if (reload) await p.reload()
        else await p.goto(base+tab+'/#comparison')
        await p.waitForLoadState('networkidle')
        await ready(p)
        const {y} = await p.locator('#comparison').boundingBox()
        assert(Math.abs(y)<10,tab+' 표 위치 '+y)
      }
    }
    await p.goto(base)
    if(chrome){
      await p.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw Error('unavailable')}})
      await p.locator('.copy').click()
      await p.locator('.share[open]').waitFor()
      assert.equal(await p.locator('.share input').inputValue(),base)
    }
    assert.deepEqual(errors,[])
  } finally {await b.close()}
}

async function checkBoard() {
  const report = JSON.parse(readFileSync(root+'reviews/B-1.json','utf8'))
  const browser=await chromium.launch()
  try{
    const p=await browser.newPage({viewport:{width:390,height:844}})
    await p.route('**/*',r=>r.request().url().startsWith(board)&&r.request().method()==='GET'?r.continue():r.abort())
    await p.goto(board+'#/agent/app-stories?tab=tasks&open=B-1')
    await p.locator('.review-shots img').first().waitFor({timeout:7500})
    const pics=await p.locator('.review-shots img').all()
    assert.equal(pics.length,report.screenshots.length)
    for(const pic of pics){
      await pic.scrollIntoViewIfNeeded()
      await pic.evaluate(i=>i.decode())
    }
    console.log('board',pics.length,'OK')
  } finally {await browser.close()}
}
if (process.argv.includes('--board')) await checkBoard()
else {
  publicCheck()
  for(const s of stories) {
    if (s.route) assert.equal((await fetch(base+s.id)).url,base+s.route)
    const html=await (await fetch(base+s.route)).text()
    assert(html.includes('<meta property="og:title"'))
    for(const l of s.links.filter(l=>l.local)) assert.equal((await fetch(l.target)).status,200)
  }
  for(const file of ['stories/meal.md','README.md','.env','reviews/B-1.json']) {
    assert.equal((await fetch(base+file)).status,404)
  }
  if (!process.argv.includes('--webkit')) await verify(chromium)
  await verify(process.env.WEBKIT_MODULE ? (await import(process.env.WEBKIT_MODULE)).webkit : webkit)
}
