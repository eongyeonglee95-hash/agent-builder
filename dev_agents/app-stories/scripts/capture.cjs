// Run only against the two local demos, never the household servers.
const { chromium } = require('../../retire-together/web/node_modules/playwright')
const assert = require('node:assert/strict')
const { mkdir } = require('node:fs/promises')
const out = 'captures'

async function shoot(page, name) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].filter(i => i.getBoundingClientRect().top < innerHeight).map(i => i.decode()))
  })
  await page.screenshot({ path: out + '/' + name + '.png', animations:'disabled' })
}

async function capture(browser) {
  await mkdir(out, { recursive:true })
  const demo = 'http://127.0.0.1:8811/'
  const food = 'http://127.0.0.1:4197/'
  const fresh = async (url, width, height, deviceScaleFactor) => {
    const p = await browser.newPage({ viewport:{width,height}, deviceScaleFactor, serviceWorkers:'block',
      locale:'ko-KR', timezoneId:'Asia/Seoul', reducedMotion:'reduce' })
    p.setDefaultTimeout(8500)
    await p.route('**/*', r => {
      const req = r.request()
      if (req.method() !== 'GET' || !req.url().startsWith(url)) return r.abort()
      if (url === food && req.url().startsWith(food+'api/'))
        return req.url() === food+'api/config' ? r.fulfill({json:{sharing:false}}) : r.abort()
      return r.continue()
    })
    return p
  }
  if (!process.argv.includes('--meal')) {
    const finance = await fresh(demo, 1440, 970, 1.5)
    for (const id of ['home','property','pension']) {
      await finance.goto(demo+'?presentation=1#'+id, { waitUntil:'networkidle' })
      await finance.getByRole('region',{name:'시연 모드',exact:true}).waitFor()
      assert((await finance.locator('body').innerText()).includes('가상 데이터'))
      if (id === 'property') {
        await finance.locator('summary').filter({hasText:'우리 집·자금 관리'}).click()
      }
      await shoot(finance,id)
      if (id === 'property') {
        await finance.getByRole('button',{name:'관심 단지',exact:true}).click()
        // Show the comparison itself, without loading external map tiles.
        const list = finance.locator('.research-list')
        await list.getByText('가상 강남센트럴',{exact:true}).first().waitFor()
        await list.getByText("PIR 11.5배").first().waitFor()
        assert.match(await list.innerText(),/3억 5,000만원/)
        await finance.evaluate(()=>document.fonts.ready)
        await list.screenshot({path:out+'/watch.png',animations:'disabled'})
      }
    }
  }

  const kitchen = await fresh(food,393,884,2)
  await kitchen.clock.setFixedTime(new Date('2026-12-18T17:30:00+09:00'))
  await kitchen.goto(food+'index.html#home')
  await kitchen.getByText('간장 닭다리구이',{exact:true}).first().waitFor()
  await shoot(kitchen,'meal')
  await kitchen.locator('.decision a').first().click()
  await kitchen.getByText('양파 1개',{exact:true}).first().waitFor()
  await shoot(kitchen,'recipe')
  await kitchen.locator('.step-history summary').first().click()
  await kitchen.locator('.step-history [role=switch]').first().click()
  await kitchen.locator('.step-history').first().scrollIntoViewIfNeeded()
  await shoot(kitchen,'memory')
  await kitchen.locator('[data-action=start]').click()
  await kitchen.locator('[data-action=step][data-delta="1"]').click()
  assert.match(await kitchen.locator('.cooking-step').innerText(), /두 배/)
  await kitchen.getByText('재료 다시 보기',{exact:true}).click()
  assert.match(await kitchen.locator('.ingredients').innerText(),/2대/)
  await kitchen.setViewportSize({width:393,height:1120})
  await shoot(kitchen,'cook')

  // Separate browser context: keep the cooking progress out of the shopping example.
  const shopping = await fresh(food,393,884,2)
  await shopping.clock.setFixedTime(new Date('2026-12-18T17:30:00+09:00'))
  await shopping.goto(food+'index.html#home')
  await shopping.locator('.decision a').first().click()
  await shopping.locator('[data-action=shopping-add][data-name=양파]').click()
  await shopping.locator('.shopping-added').click()
  await shopping.reload()
  await shopping.locator('.shopping-list').getByText('양파',{exact:true}).first().waitFor()
  await shoot(shopping,'shopping')
  await shopping.goto(food+'index.html#notes')
  await shopping.locator('.meal-entry a.entry').filter({hasText:'간장 닭다리구이'}).click()
  await shopping.waitForURL('**#entry*')
  await shopping.reload()
  await shopping.getByText('대파 두 배로',{exact:true}).first().waitFor()
  await shopping.setViewportSize({width:393,height:1010})
  await shopping.evaluate(()=>window.scrollTo(0,0))
  await shoot(shopping,'record')
}

;(async () => {
  const b = await chromium.launch()
  try { await capture(b) } finally { await b.close() }
})()
