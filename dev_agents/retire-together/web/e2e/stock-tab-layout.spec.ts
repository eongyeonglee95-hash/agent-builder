import { expect, test } from '@playwright/test'

test('주식 탭 전환은 공통 요약과 탭 위치를 유지한다', async ({ page }) => {
  await page.route('https://s3.tradingview.com/**', route => route.abort())
  await page.route('**/api/stock-market', route => route.fulfill({ json: { items: [] } }))
  const total = { value: 9000000, buy_value: 10000000, total_return: -1000000, total_rate: -10, cost_known: 1, count: 1, today_return: null, today_rate: null }
  await page.route('**/api/holdings?**', route => {
    const live = new URL(route.request().url()).searchParams.get('live') === '1'
    return route.fulfill({ json: {
      total, accounts: [{ ...total, id: 'a', label: '테스트 계좌', owner: 'me', as_of: '2026-11-23', stale: false, age_days: 0 }],
      holdings: [{ account_id: 'a', ticker_name: '테스트 종목', ticker: '000001', qty: 1, price: 9000000, value: 9000000, buy_value: 10000000, avg_cost: 10000000, total_return: -1000000, total_rate: -10, today_return: live ? -1000000 : null, today_rate: live ? -10 : null, weight: 100, asset_class: 'stock', stock_group: 'kr', live }],
      live, stale_days: 31, missing_ticker: [], quote_failed: [], movers: { drivers: [], top: [] },
      diagnostics: { positions: [{ name: '테스트 종목', value: 9000000, weight: 100 }], top_one_weight: 100, top_three_weight: 100, daily_rate: live ? -10 : null, quote_covered: live ? 1 : 0, quote_total: 1, daily_drivers: live ? [{ name: '테스트 종목', account_id: 'a', amount: -1000000, contribution_pp: -10 }] : [] },
    } })
  })
  let reports = 0
  await page.route('**/api/stock-briefing?**', route => { reports++; return route.fulfill({ json: { text: '## 테스트 종목\n확인된 사실: 공개 자료 확인. [출처](https://example.com/news)', sources: [{ title: '테스트 출처', url: 'https://example.com/news' }], created_at: '2026-11-23T10:00:00+09:00', symbols: [{ name: '테스트 종목' }], total_symbols: 1 } }) })
  await page.goto('/#stocks')
  await expect(page.getByRole('heading', {name:'보유 비중'})).toBeVisible()
  for (const width of [1440,390]) {
    await page.setViewportSize({width,height:900})
    await page.evaluate(()=>window.scrollTo(0,0))
    const hero=page.locator('.sq-board .page-hero')
    const nav=page.locator('.sq-tab-navigation')
    const before=await nav.boundingBox()
    const summary=await hero.innerText()
    await page.getByRole('tab',{name:'시장·매크로',exact:true}).click()
    await expect(page.getByRole('heading',{name:'시장 히트맵'})).toBeVisible()
    expect(await hero.innerText()).toBe(summary)
    expect(Math.abs((await nav.boundingBox())!.y-before!.y)).toBeLessThan(2)
    await page.evaluate(()=>window.scrollTo(0,300))
    expect((await nav.boundingBox())!.y).toBeGreaterThanOrEqual(-1)
    await page.screenshot({path:`/tmp/stock-stable-tabs-${width}.png`,fullPage:true})
    await page.getByRole('tab',{name:'내 주식',exact:true}).click()
    await expect(page.getByRole('heading',{name:'보유 비중'})).toBeVisible()
    expect(await hero.innerText()).toBe(summary)
  }
})
