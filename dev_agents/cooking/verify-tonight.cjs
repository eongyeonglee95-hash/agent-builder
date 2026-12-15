const {chromium,webkit,expect}=require(process.env.PLAYWRIGHT_MODULE||'../retire-together/web/node_modules/@playwright/test')
const assert=require('node:assert/strict')
const fs=require('node:fs'), path=require('node:path')
const base=process.env.BASE_URL||'http://127.0.0.1:4196/'
const pink=process.argv.includes('--pink')
const edition=pink?'light':['album','table','press','market','diary','supper','light'].find(e=>process.argv.includes('--'+e))||''
const preset=edition?'?style='+edition+(pink?'&tone=pink':''):''
const supper=edition==='supper'
const card=edition==='album'||pink?'B-45':edition==='light'?'B-43':supper?'B-42':edition?'B-41':'B-39'
const name=process.argv.includes('--webkit')?'webkit':process.env.BROWSER||'chromium'
const out=process.env.SHOTS||'/private/tmp/hankki-qa'
const engine=name==='webkit'?(process.env.WEBKIT_MODULE?require(process.env.WEBKIT_MODULE).webkit:webkit):chromium
const options=name==='webkit'?{}:{channel:'chromium-headless-shell'}
async function run(){
  if(!process.argv.includes('--board'))fs.mkdirSync(out,{recursive:true})
  const b=await engine.launch(options)
  try {
    const p=await b.newPage({hasTouch:true})
    await p.route('**/api/**',r=>r.abort())
    p.setDefaultTimeout(4000)
    const errors=[]
    p.on('pageerror',err=>{console.log(err.message);errors.push(err.message)})
    if(process.argv.includes('--looks')){
      const page=base+'looks.html'
      await p.setViewportSize({width:1512,height:910})
      const res=await p.goto(page+'#looks')
      console.log('gallery http',res.status())
      assert.equal(res.status(),200)
      const waitForTiles=async()=>{
        await p.locator('article iframe').first().waitFor()
        await Promise.all((await p.locator('article iframe').all()).map(async (frame,i)=>{
          const app=await (await frame.elementHandle()).contentFrame()
          await app.locator('.lead').waitFor({state:'attached'})
          await app.evaluate(()=>Promise.all([document.fonts.ready,...Array.from(document.images,img=>img.decode())]))
          assert.equal(await app.locator('.dishTitle h2').innerText(),'간장 닭다리구이')
          assert.equal(await app.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(255, 255, 255)')
        }))
      }
      const snap=async(file)=>{if(name==='chromium')await p.screenshot({path:path.join(out,file+'.png'),animations:'disabled'})}
      await waitForTiles()
      await snap('looks')
      await p.locator('nav a[href="#pastel"]').click()
      await p.locator('iframe[title="우리집 식탁"]').waitFor()
      await waitForTiles()
      assert.equal(await p.locator('article iframe').count(),2)
      await snap('pastel')
      for(const width of [320,390]){
        await p.setViewportSize({width,height:width===320?700:844})
        for(const [i,style] of ['light&tone=pink','album'].entries()){
          await p.locator('.options button').nth(i).click()
          const app=p.frameLocator('article.selected iframe')
          assert.equal(await app.locator('html').getAttribute('data-tone'),'pink')
          assert.equal(await app.locator('.lead .actions .primary').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 152, 162)')
          assert((await p.locator('article.selected a').getAttribute('href')).includes('style='+style))
          assert(await app.locator('html').evaluate(el=>el.scrollWidth<=window.innerWidth))
          if(i===1)await snap('pastel-'+width)
        }
      }
      await p.setViewportSize({width:1512,height:910})
      await p.locator('nav a[href="#colors"]').click()
      await p.locator('iframe[title="토마토"]').waitFor()
      await waitForTiles()
      const tones=['tomato','berry','basil','ink']
      const buttons=new Set()
      for(const [i,tone] of tones.entries()){
        const app=p.frameLocator('article iframe').nth(i)
        const logo=app.locator('.hankkiWord')
        await logo.waitFor({state:'visible'})
        assert.equal(await logo.innerText(),'hankki')
        assert(await logo.evaluate(el=>document.fonts.check('italic 300 32px Newsreader')&&getComputedStyle(el).fontWeight==='300'&&el.offsetWidth>40))
        assert.equal(await app.locator('html').getAttribute('data-tone'),tone)
        buttons.add(await app.locator('.lead .actions .primary').evaluate(e=>getComputedStyle(e).backgroundColor))
      }
      assert.equal(buttons.size,4)
      await snap('colors')
      for(const width of [320,390]){
        await p.setViewportSize({width,height:width===320?700:844})
        for(const [i,tone] of tones.entries()){
          await p.locator('.options button').nth(i).click()
          const app=p.frameLocator('article.selected iframe')
          await app.locator('.hankkiWord').waitFor()
          await app.locator('body').evaluate(()=>document.fonts.ready)
          assert.equal(await app.locator('html').getAttribute('data-tone'),tone)
          assert(await app.locator('html').evaluate(el=>el.scrollWidth<=window.innerWidth))
          assert((await p.locator('article.selected a').getAttribute('href')).includes('tone='+tone))
          if(i===0||i===2)await snap('colors-'+tone+'-'+width)
        }
      }
      await p.setViewportSize({width:1512,height:910})
      await p.locator('nav a[href="#fonts"]').click()
      await p.locator('iframe[title="페이퍼로지"]').waitFor()
      await waitForTiles()
      for(const [i,face] of ['Pretendard','Dot','Batang','Paper'].entries()){
        const app=p.frameLocator('article iframe').nth(i)
        assert((await app.locator('.dishTitle h2').evaluate(e=>getComputedStyle(e).fontFamily)).includes(face))
      }
      await snap('fonts')
      for(const width of [320,390]){
        await p.setViewportSize({width,height:width===320?700:844})
        for(const [i,face] of ['sans','dot','serif','paper'].entries()){
          await p.locator('.options button').nth(i).click()
          const app=p.frameLocator('article.selected iframe')
          await app.locator('.lead').waitFor()
          assert.equal(await app.locator('html').getAttribute('data-type'),face)
          await app.locator('body').evaluate(()=>document.fonts.ready)
          assert(await app.locator('html').evaluate(el=>el.scrollWidth<=window.innerWidth))
        }
        await snap('fonts-'+width)
      }
      await p.locator('nav a[href="#looks"]').click()
      await p.locator('iframe[title="토마토 식탁"]').waitFor()
      for(const [i,id] of ['table','press','market','diary'].entries()){
        await p.locator('.options button').nth(i).click()
        const app=p.frameLocator('article.selected iframe')
        await app.locator('.lead .bookmark').click()
        assert.equal(await app.locator('.lead .bookmark').getAttribute('aria-pressed'),'true')
        assert.equal(await p.evaluate(()=>localStorage.length),0)
        assert((await p.locator('article.selected a').getAttribute('href')).includes('style='+id))
      }
      await p.locator('article.selected a').click()
      await p.frameLocator('iframe').locator('.lead').waitFor()
      assert(p.url().includes('style=diary'))
      assert.deepEqual(errors,[])
      console.log('PASS',name,'gallery, type, mobile switch, isolated example, single app')
      return
    }
    if(process.argv.includes('--reference')){
      await p.setViewportSize({width:1280,height:950})
      await p.route('**/*',r=>r.request().method()==='GET'&&r.request().url().startsWith('http://127.0.0.1:4189/')?r.continue():r.abort())
      await p.goto('http://127.0.0.1:4189/#home',{waitUntil:'load'})
      const app=p.frameLocator('iframe')
      await app.locator('#navigation a').first().waitFor()
      await p.screenshot({path:out+'/reference.png'})
      console.log(await app.locator('nav').innerText())
      for(const [i,el] of (await app.locator('#navigation a').all()).entries()){
        await el.click()
        await p.locator('iframe').screenshot({path:out+'/ref-'+i+'.png'})
      }
      return
    }
    if(process.argv.includes('--board')){
      await p.unroute('**/api/**')
      await p.route('**/api/**',r=>r.request().method()==='GET'&&r.request().url().startsWith('http://127.0.0.1:417')?r.continue():r.abort())
      p.setDefaultTimeout(8000)
      for(const port of [4178,4176]){
        try{
          await p.goto('http://127.0.0.1:'+port+'/#/agent/cooking?tab=tasks&open='+card)
          await p.locator('.task[data-id="'+card+'"]').first().waitFor()
          if(!await p.locator('img[src*="/review-assets/cooking/'+card+'/"]').count())await p.locator('.task[data-id="'+card+'"]').click()
          console.log('Board port',port)
          break
        }catch(e){console.log(e.message.slice(0,140))}
      }
      const imgs=p.locator('img[src*="/review-assets/cooking/'+card+'/"]')
      const count=JSON.parse(fs.readFileSync('reviews/'+card+'.json')).screenshots.length
      await expect(imgs).toHaveCount(count)
      for(const img of await imgs.all()){await img.scrollIntoViewIfNeeded();await img.evaluate(x=>x.decode())}
      assert.equal(await p.locator('[data-review-check]:checked').count(),0)
      console.log(card,'images opened:',count)
      return
    }
    await p.setViewportSize({width:1280,height:950})
    const result=await p.goto(base+preset+'#home',{waitUntil:'domcontentloaded',timeout:15000})
    console.log(name,result.status(),new URL(p.url()).hostname)
    if(await p.locator('iframe[title="우리집 한끼"]').count()){
      const app=p.frameLocator('iframe[title="우리집 한끼"]')
      await app.locator('.lead').waitFor();await p.frames()[1].evaluate(()=>Promise.all([document.fonts.ready,...Array.from(document.images,x=>x.decode())]))
      const size=await p.locator('iframe').boundingBox()
      assert.equal(size.width,390);assert.equal(size.height,844)
      if(name==='chromium')await p.screenshot({path:path.join(out,'deck.png'),animations:'disabled'})
      if(supper){await app.locator('.lead .dots').click();await app.locator('[data-act=both]').click()}
      else await app.locator('[data-act=layout]').click()
      await app.locator('.compareGrid').waitFor()
      await p.waitForFunction(()=>location.hash==='#compare')
      await app.locator('nav [data-act=fridge]').click()
      await app.locator('.produce').waitFor()
      await app.locator('nav [data-act=home]').click()
      await app.locator('[data-act=layout]').click()
      await p.goto(base+'app.html'+preset+'#home')
    }
    if(!await p.locator('.lead').count()){console.log('Preview unavailable:',await p.title());process.exitCode=2;return}
    const click=(act,scope='')=>p.locator(scope+' [data-act="'+act+'"]').first().click()
    const compare=async()=>{
      if(supper){
        await click('more','main')
        await click('both','dialog')
      }else await click('layout','main')
    }
    const shot=async (label)=>{
      await p.evaluate(()=>Promise.all([document.fonts.ready,...Array.from(document.images,x=>x.decode().catch(()=>null))]))
      const width=await p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)
      assert(width<=1,label+': overflow '+width)
      if(edition==='light'||edition==='album'){
        assert(await p.locator('.hankkiWord').isVisible())
        assert.equal(await p.locator('.logo').getAttribute('aria-label'),'우리집 한끼')
        const heavy=await p.evaluate(()=>Array.from(document.querySelectorAll('body *')).filter(el=>el.offsetWidth&&el.textContent.trim()&&+getComputedStyle(el).fontWeight>420).map(el=>el.tagName+'.'+el.className))
        assert.deepEqual(heavy,[],label+': unexpected bold '+heavy.join(','))
      }
      if(name==='chromium')await p.screenshot({path:path.join(out,label+'.png'),animations:'disabled'})
    }
    const load=()=>p.evaluate(id=>JSON.parse(localStorage.getItem('hankki-'+id+'-v1')),edition||'tonight')
    for(const [width,height] of [...(edition?[[320,568]]:[]),[320,700],[375,812],[430,932],[390,844]]){
      await p.setViewportSize({width,height})
      assert.equal(await p.locator('main .bookmark').count(),1)
      assert(!(await p.locator('body').textContent()).includes('좋아요'))
      await p.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
      await shot('home-'+(height===568?'short':width))
      if(edition){
        const position=await p.locator('.lead .actions').boundingBox()
        assert(position.y+position.height<=(await p.locator('nav').boundingBox()).y,'CTA hidden at '+width)
        assert(await p.locator('.spread img').evaluate(img=>Math.abs(img.width/img.height-img.naturalWidth/img.naturalHeight)<.015))
      }
      if(width<=430){
        await p.evaluate(()=>scrollTo(0,document.body.scrollHeight))
        await shot('bottom-'+width)
        await p.evaluate(()=>scrollTo(0,0))
      }
    }
    if(edition==='album'){
      for(const [width,height] of [[375,667],[390,761],[430,790],[412,812]]){
        await p.setViewportSize({width,height})
        assert(await p.locator('.lead .actions').evaluate(el=>el.getBoundingClientRect().bottom <= document.querySelector('nav').getBoundingClientRect().top),'CTA hidden '+width+'x'+height)
      }
      await p.setViewportSize({width:390,height:844})
    }
    if(process.argv.includes('--quick'))return
    if(edition==='album'){
      await click('memory','.prints')
      await shot('memory')
      assert((await p.locator('.memory').textContent()).includes('양념장은 따로'))
      await click('choose','dialog')
      assert.equal((await load()).chosen,'sprout')
      await click('close','dialog')
      await click('feedback','.prints')
      assert.equal(await p.locator('dialog #dialogTitle').innerText(),'콩나물밥')
      await click('close','dialog')
      await click('family','nav');await click('reset','.tab-screen');await click('resetOK','dialog')
      await click('memory','.story')
      assert((await p.locator('.memory').textContent()).includes('대파는 두 배로'))
      await click('close','dialog')
    }
    if(edition==='market'){
      await click('editStock','.bins')
      assert.equal(await p.locator('#product').inputValue(),'닭다리살')
      await click('close','dialog')
    }
    for(const width of [320,390,430]){
      await p.setViewportSize({width,height:width===320?700:width===390?844:932})
      for(const id of ['fridge','history','book','family']){
        await click(id,'nav')
        await shot(id+'-'+width)
      }
      await click('home','nav')
      await compare();await shot('compare-'+width);await click('layout','main')
    }
    await p.setViewportSize({width:390,height:844})
    await compare();await shot('compare')
    await p.locator('.compareGrid [data-id=cabbage][data-act=choose]').click()
    assert.equal((await load()).chosen,'cabbage')
    await click('close','dialog')
    await click('layout','main')
    await click('unchoose','main')
    await click('pick',supper?'.below':edition?'.day':'.dishTitle')
    if(edition){
      await click('recipe','.story .actions')
      assert.equal((await load()).chosen,null)
      await click('close','dialog')
      assert.equal(await p.evaluate(()=>localStorage.getItem('hankki-tonight-v1')),null)
    }
    if(supper){
      await click('extraOnTable','.familyLine')
      assert.equal((await load()).extra,true)
      await shot('double')
      await click('recipe','.story .actions')
      assert((await p.locator('.ingredients').textContent()).includes('대파2대'))
      await click('close','dialog')
      await click('extraOnTable','.familyLine')
      assert.equal((await load()).extra,false)
    }
    await click('save','main');await p.reload()
    assert.equal(await p.locator('main .bookmark').getAttribute('aria-pressed'),'true')
    assert.equal((await load()).chosen,null)
    await click('book','nav');assert.equal(await p.locator('.tab-screen h4').first().textContent(),'저장한 요리 1')
    await shot('book');await click('remove','.tab-screen');await click('home','nav')
    await click('recipe','main');assert.equal((await load()).chosen,null)
    await click('close','dialog');await click('choose','main');await click('adapt','dialog')
    assert((await p.locator('.ingredients').textContent()).includes('대파2대'))
    assert.equal((await load()).history.length,3)
    await shot('recipe')
    await click('less','dialog');assert((await p.locator('.ingredients').textContent()).includes('450g'))
    await click('morePeople','dialog');await click('feedback','dialog')
    await p.locator('.tastes button').first().click();await p.fill('textarea','대파 두 대 딱 좋았다.')
    await shot('feedback');await click('finish','dialog')
    if(supper)await click('history','nav')
    assert((await p.locator('.journal').first().textContent()).includes('대파 두 대 딱 좋았다.'))
    assert.equal((await load()).day,1)
    assert.equal((await load()).current,'tofu')
    if(supper)await click('home','nav')
    await shot('tomorrow')
    if(edition){
      assert(await p.locator('.lead .actions').evaluate(el=>el.getBoundingClientRect().bottom <= document.querySelector('nav').getBoundingClientRect().top))
      assert.equal(await p.locator('main .bookmark').count(),1)
    }
    const reset=async()=>{await click('family','nav');await click('reset','.tab-screen');await click('resetOK','dialog')}
    await reset()
    assert.equal(await p.locator('.option').count(),1)
    await click('fridge','nav')
    await shot('fridge')
    await click('art','.tab-screen')
    await shot('door')
    await click('fridge','dialog')
    await click('quick','.tab-screen')
    assert.equal((await load()).stock.find(x=>x.name==='두부').qty,'2모')
    await p.locator('.tab-screen .line').filter({hasText:'두부'}).first().click()
    await p.locator('#qty').fill('반 모')
    await click('day','dialog')
    await shot('edit')
    await click('storeStock','dialog')
    assert.equal((await load()).stock.find(x=>x.name==='두부').day,0)
    await click('receipt','.tab-screen')
    await p.locator('#receiptFile').setInputFiles(path.join(__dirname,'mobile/assets/market/cabbage.jpg'))
    await p.locator('#receiptPic').waitFor()
    await click('example','dialog')
    await click('import','dialog');await click('omit','dialog');await shot('order')
    await click('confirmOrder','dialog');await click('home','nav')
    assert.equal((await load()).stock.find(x=>x.name==='달걀').qty,'12개')
    await reset()
    await click('family','nav')
    await p.locator('[data-kind="avoid"][data-id="닭고기"]').click()
    assert.notEqual((await load()).current,'chicken')
    await p.locator('[data-kind="prefer"][data-id="시금치"]').click()
    await shot('family');await click('home','nav');await p.reload()
    assert.equal((await load()).current,'spinach')
    await shot('seasonal')
    if(edition==='album'){
      await p.locator('.print[data-id="1"]').click()
      assert.equal(await p.locator('dialog [data-act=choose]').count(),0)
      assert((await p.locator('.memory').textContent()).includes('닭고기'))
      await click('close','dialog')
    }
    if(edition){
      assert(await p.locator('.lead .actions').evaluate(el=>el.getBoundingClientRect().bottom <= document.querySelector('nav').getBoundingClientRect().top))
      assert(await p.locator('.spread img').evaluate(img=>Math.abs(img.width/img.height-img.naturalWidth/img.naturalHeight)<.015))
    }
    await click('add','main');await shot('bag')
    await click('bought','dialog');await click('close','dialog')
    assert.deepEqual((await load()).purchased,['시금치'])
    await click('more','main');await click('skip','dialog')
    await click('undo','#notice');await p.locator('h2').filter({hasText:'들깨 시금치나물'}).waitFor()
    if(supper)await click('history','nav')
    await click('logPick',supper?'.tab-screen':'main')
    await p.locator('#dishName').fill('감자전')
    await click('manualLog','dialog');await click('score','dialog');await click('finish','dialog')
    assert.equal((await load()).history[0].name,'감자전')
    if(edition==='album'){
      await click('memory','.prints')
      assert.equal(await p.locator('.memory h4').textContent(),'감자전')
      assert.equal(await p.locator('dialog [data-act=choose]').count(),0)
      await click('close','dialog')
    }
    await reset()
    await click('search','header');await p.fill('input[type=search]','두부')
    assert((await p.locator('#results').textContent()).includes('간장 두부조림'))
    await click('close','dialog')
    for(const tab of ['family','fridge','history']){await click(tab,'nav');await shot('tab-'+tab);await click('home','nav')}
    await reset()
    await p.locator('h2').filter({hasText:'간장 닭다리구이'}).waitFor()
    if(name==='chromium'){
      const cdp=await p.context().newCDPSession(p)
      const bounds=await p.locator('.cover').boundingBox()
      const y=bounds.y+bounds.height/2
      for(const [type,x] of [['touchStart',bounds.x+bounds.width*.85],['touchMove',bounds.x+bounds.width*.15],['touchEnd',0]]){
        await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]})
      }
      await p.locator('h2').filter({hasText:'배추 된장국'}).waitFor()
      await p.keyboard.press('ArrowLeft')
      await p.locator('h2').filter({hasText:'간장 닭다리구이'}).waitFor()
    }
    await p.goto(base+'app.html'+preset+'#photos')
    await p.locator('.samples').waitFor()
    assert.equal(await p.locator('.picker button').count(),7)
    assert((await p.locator('dialog textarea').inputValue()).includes('간장 닭다리구이'))
    await shot('photos')
    if(name==='chromium'){
      await p.context().grantPermissions(['clipboard-read','clipboard-write'])
      await click('copyBrief','dialog')
      assert((await p.evaluate(()=>navigator.clipboard.readText())).includes('간장 닭다리구이'))
    }
    const demo=path.join(__dirname,'mobile/assets/soy-chicken-thumb.jpg')
    await p.locator('#pictureInput').setInputFiles(demo)
    await p.locator('.samples .trial').first().waitFor()
    await click('tryPhoto','dialog')
    assert((await p.locator('.cover img').getAttribute('src')).startsWith('blob:'))
    await click('more','main');await click('pictures','dialog')
    await click('discardPhoto','dialog')
    await click('close','dialog')
    assert(!(await p.locator('.cover img').getAttribute('src')).startsWith('blob:'))
    const broken=await b.newPage({viewport:{width:390,height:844}})
    await broken.route('**/soy-chicken.jpg',r=>r.abort())
    await broken.goto(base+'app.html'+preset)
    await broken.locator('.cover').waitFor({state:'hidden',timeout:3000})
    if(name==='chromium')await broken.screenshot({path:path.join(out,'missing.png')})
    await broken.locator('.lead [data-act=choose]').click()
    await broken.locator('dialog').waitFor({state:'visible'})
    await broken.close()
    assert.deepEqual(errors,[])
    console.log('PASS',name,'home, book, choice, ingredients, history, search, stock, receipt, preferences, shopping, undo, reset, prompt, trial image/restore, failed photo')
  } finally {await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
