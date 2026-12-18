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
      assert(!file.match(/(?:^\.|\.md|\.json|reviews|private|\.env|talk\/|presenter|board\.png|harness\.png)/))
      if(!file.endsWith('.html')) continue
      const html = readFileSync(join(temp,file),'utf8')
      assert(!/127\.0\.0\.1|localhost|이 컴퓨터|\/Users\/|docs.google/.test(html))
      assert(html.includes('property="og:image" content="https://example.invalid/notes/assets/og-'))
      assert(html.includes('href="/notes/meal/"'))
      assert(!html.includes('/talk/')&&!html.includes('발표 메모')&&!html.includes('PLUS US'))
      if(file==='index.html') assert(html.includes('assets/meal.png')&&!html.includes('table.jpg'))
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
  const totals=s.id==='meal'?[9,11,82]:[11,15,73]
  const {done,total,percent}=s.compare.score
  assert.deepEqual([done,total,percent],totals)
  assert.equal(await p.locator('.score-line strong').textContent(),'기능 공정률 '+percent+'%')
  assert.equal(await p.locator('.criteria .met').count(),done)
  assert.equal(await p.locator('.criteria .pending').count(),total-done)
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
    assert.equal(await toggle.locator('.status b').textContent(),item.score.percent+'%')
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
      await evidence.scrollIntoViewIfNeeded()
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
      assert(Math.abs(y-await p.evaluate(()=>scrollY))<2,item.title+' 화면을 닫은 뒤 원래 위치로 돌아오지 않음')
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

async function verifyTalk(p,engine,width) {
  const key=engine.name()+'-'+width+'-talk-'
  const order=['intro','needs','dinner','memory','idea','home','lessons','plus-us','finish']
  const times=[[2,2,3],[3,3,3],[2,3,3],[2,3,3],[2,2,3],[2,3,3],[2,3,3],[4,5,6],[1,1,3]]
  await p.goto(base)
  assert.equal(await p.locator('.stages details').count(),6)
  assert.equal(await p.locator('.stages a').count(),0)
  await p.locator('.start-links a').first().click()
  await p.waitForURL(base+'talk/')
  const slides=p.locator('article')
  assert.deepEqual(await slides.evaluateAll(es=>es.map(e=>e.dataset.id)),order)
  assert.deepEqual(await slides.evaluateAll(es=>es.map(e=>e.dataset.min.split(',').map(Number))),times)
  assert.equal(await p.locator('[data-id=intro] h1').textContent(),stories[0].opening[0])
  assert.equal(await p.locator('.situations section').count(),2)
  assert.equal(await p.locator('.decisions dd').count(),3)
  assert.equal(await p.locator('.gap strong').textContent(),'3억 5천만 원 더 필요')
  const ideas=readFileSync(root+'presenter/talk.md','utf8').split('## plus-us |')[1].split('\n')[2].split(' | ')
  assert([2,3].includes(ideas.length))
  assert.deepEqual(await p.locator('.ideas li').allTextContents(),ideas.map((v,i)=>'0'+(i+1)+v))
  assert.equal(await p.locator('#length').inputValue(),'25')
  await p.locator('#forward').click()
  await p.locator('#back').click()
  assert(await p.locator('#back').isDisabled())
  for (const minutes of [25,30,20]) {
    await p.selectOption('#length',String(minutes))
    await p.selectOption('#order','finish')
    assert((await p.locator('#timing').innerText()).includes('–'+minutes+'분'))
    await p.locator('#forward').click()
    assert.equal(await p.locator('#order').inputValue(),'intro')
  }
  await p.reload()
  assert.equal(await p.locator('#length').inputValue(),'20')
  let start=0
  for(const [i,slide] of (await slides.all()).entries()){
    const id=order[i]
    assert(await slide.isVisible(),id)
    assert.equal(await p.locator('output').textContent(),(i+1)+' / '+order.length)
    assert.equal(await p.locator('#timing').innerText(),start+'–'+(start+times[i][0])+'분 구간')
    start+=times[i][0]
    await ready(p)
    if(width>=1024) assert(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),'발표 화면 세로 잘림 '+width+' '+id)
    await p.mouse.move(1,1)
    await p.evaluate(()=>document.activeElement.blur())
    if([390,393,1280].includes(width))await shot(p,key+id)
    if(id==='intro'){
      const screens=slide.locator('.pair img')
      assert.deepEqual(await screens.evaluateAll(imgs=>imgs.map(im=>im.src)),['home.png','meal.png'].map(f=>base+'assets/'+f))
      const a=await screens.first().boundingBox(), b=await screens.last().boundingBox()
      assert(a.x+a.width<b.x && Math.abs((a.y+a.height)-(b.y+b.height))<2,'표지의 대시보드와 휴대폰 배치')
      assert(Math.abs(a.width/a.height-1440/970)<.01,'자산 화면 비율')
      await screens.first().click()
      await p.locator('#picture[open]').waitFor()
      await ready(p)
      assert.equal(await p.locator('.zoom-photo img').evaluate(img=>img.src),base+'assets/home.png')
      await p.keyboard.press('Escape')
    }
    if(id==='memory'){
      for(const [j,name] of ['recipe','memory'].entries()) {
        await slide.locator('[data-recipe]').nth(j).click()
        await ready(p)
        assert.equal(await slide.locator('[aria-pressed=true]').count(),1)
        assert.equal(await slide.locator('.photo img').evaluate(img=>img.src),base+'assets/'+name+'.png')
        assert.match(await slide.locator('figcaption').textContent(),new RegExp((j+1)+'대'))
        if(j===0&&width===1280) await shot(p,key+'before')
      }
    }
    if(['intro','dinner','memory','idea','home'].includes(id)){
      const phone=['intro','dinner','memory'].includes(id)
      const trigger=slide.locator(phone?'.photo.handset':'.photo,[data-table]').first()
      const file=({intro:'meal.png',dinner:'meal.png',memory:'memory.png',idea:'concept.jpg',home:'watch.png'})[id]
      if(phone) {
        const photo=await trigger.boundingBox()
        const footer=await p.locator('footer').boundingBox()
        assert(photo.y+photo.height<=footer.y,'사진과 하단 겹침 '+width+' '+id)
        assert(Math.abs(photo.width/photo.height-393/884)<.005)
      }
      await trigger.click()
      await p.locator('#picture[open]').waitFor()
      await ready(p)
      assert.equal(await p.locator('.zoom-photo img').evaluate(img=>img.src),base+'assets/'+file)
      await p.locator('.zoom-photo').click()
      assert(await p.locator('#picture.full').isVisible())
      await p.keyboard.press('Escape')
    }
    await p.locator('.note').click()
    await p.locator('#notes[open]').waitFor()
    assert.equal(await p.locator('#notes p').count(),2)
    assert.equal((await p.locator('#notes').innerText()).includes('예시 데이터로 만든 시제품'),i===0)
    await p.keyboard.press('ArrowRight')
    assert(await slide.isVisible())
    await p.locator('#notes .close').click()
    await p.keyboard.press('ArrowRight')
  }
  await p.keyboard.press('ArrowLeft')
  await p.reload()
  assert.equal(await p.locator('#order').inputValue(),'plus-us')
  console.log(key+'OK')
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
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>errors.push(e.message))
  try {
    for(const [width,height] of (chrome?[[1440,900],[390,844],[320,680],[768,1024],[1024,768],[1280,720]]:[[393,852],[430,932],[320,650],[1366,768]])) {
      if(process.env.CHECK_WIDTHS && !process.env.CHECK_WIDTHS.split(',').includes(String(width))) continue
      await p.setViewportSize({width,height})
      if ([1280,390,320,393,1366,1024].includes(width)) await verifyTalk(p,engine,width)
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
          assert.equal(await p.locator('.intro .prompt').textContent(),stories[0].opening[0])
          assert.equal(await p.locator('.cover.meal .handset img').evaluate(img=>img.src),base+'assets/meal.png')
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
  const talk=await (await fetch(base+'talk/')).text()
  assert(!/하네스|바이브 코딩|공정률|모의 실행|칸반/.test(talk))
  assert.equal(stories[2].title,'우리집 한끼')
  for(const s of stories) {
    if (s.route) assert.equal((await fetch(base+s.id)).url,base+s.route)
    const html=await (await fetch(base+s.route)).text()
    assert(html.includes('<meta property="og:title"'))
    for(const l of s.links.filter(l=>l.local)) assert.equal((await fetch(l.target)).status,200)
  }
  for(const file of ['stories/meal.md','README.md','.env','reviews/B-1.json','presenter/talk-appendix.md','talk/assets/harness.png','talk/assets/board.png']) {
    assert.equal((await fetch(base+file)).status,404)
  }
  if (!process.argv.includes('--webkit')) await verify(chromium)
  await verify(process.env.WEBKIT_MODULE ? (await import(process.env.WEBKIT_MODULE)).webkit : webkit)
}
