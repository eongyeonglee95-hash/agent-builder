import { test, expect } from '@playwright/test'

test('최신 AI 보고서 자동 표시·실패 보존·PDF·모바일', async ({ page }) => {
  const total = { value: 1000, buy_value: 900, total_return: -100, total_rate: -11.11, cost_known: 2, count: 3, today_return: null, today_rate: null }
  await page.route('**/api/holdings?**', route => route.fulfill({ json: { total, accounts: [{ ...total, id: 'test', label: '예시 계좌', owner: 'me', as_of: '2026-11-20', stale: false }], holdings: [{ account_id: 'test', ticker_name: 'Amazon', ticker: 'AMZN', qty: 1, price: 800, value: 800, buy_value: 900, avg_cost: 900, total_return: -100, total_rate: -11.11, today_return: null, today_rate: null, weight: 80, asset_class: 'stock', stock_group: 'us', live: false }], live: false, stale_days: 31, missing_ticker: [], quote_failed: [], movers: { drivers: [], top: [] }, diagnostics: { positions: [{ name: 'Amazon', value: 800, weight: 80 }], top_one_weight: 80, top_three_weight: 100, daily_rate: null, quote_covered: 0, quote_total: 3, daily_drivers: [] } } }))

  let calls = 0
  let fail = false
  let saved: any = { created_at: '2026-11-25T10:00:00+09:00', owner: 'together', basis_dates: ['2026-11-20'], outdated: false, scope_names: ['Amazon'], total_positions: 1,
    analysis: { headline: '실적 변화와 기관 공시를 함께 확인하세요', summary: '예시 보고서입니다. 실적과 가격의 비교 시점을 먼저 맞춰야 합니다.', findings: ['계좌 핵심', '가치 점검', '기관 수급'].map(topic => ({ topic, title: '공개 자료 기준 점검', explanation: '확인한 실적과 공시 자료를 바탕으로 판단합니다.', counterpoint: '보고 기준일 이후의 변화는 반영되지 않았습니다.', status: '조건부 해석', as_of: '2026-09-30', source_ids: [0] })), next_checks: ['다음 분기 실적 발표에서 현금흐름을 확인하세요.'] },
    sources: [{ id: 0, title: '공식 공시 예시', url: 'https://www.sec.gov/example' }] }
  await page.route('**/api/stock-brief-report?**', route => {
    if (route.request().method() === 'POST') {
      calls++
      if (fail) return route.fulfill({ status: 503, json: { detail: '테스트 연결 실패' } })
      saved = { ...saved, created_at: '2026-11-25T12:00:00+09:00' }
    }
    return route.fulfill({ json: { report: saved } })
  })
  await page.goto('/#stocks')
  const report = page.getByRole('region', { name: 'AI 계좌 보고서' })
  await expect(report.getByText('실적 변화와 기관 공시를 함께 확인하세요')).toBeVisible()
  expect(calls).toBe(0)
  await expect(page.locator('.page-hero').getByText('보유 비중', { exact: true })).toBeVisible()
  await expect(page.locator('.sq-allocation')).toHaveCount(0)
  await page.screenshot({ path: test.info().outputPath('report-desktop.png'), fullPage: true })
  fail = true
  await report.getByRole('button', { name: '새 분석' }).click()
  await expect(report.getByRole('alert')).toContainText('테스트 연결 실패')
  await expect(report.getByText('실적 변화와 기관 공시를 함께 확인하세요')).toBeVisible()
  fail = false
  await report.getByRole('button', { name: '새 분석' }).click()
  await expect(report.locator('.sq-report-date')).toContainText('12:00')
  await page.reload()
  await expect(report.locator('.sq-report-date')).toContainText('12:00')
  expect(calls).toBe(2)
  await report.getByRole('button', { name: 'PDF 저장' }).click()
  const dialog = page.getByRole('dialog', { name: 'AI 계좌 보고서' })
  await expect(dialog).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('#root')).not.toBeVisible()
  await expect(dialog.locator('.sar-toolbar')).not.toBeVisible()
  const bounds = await dialog.boundingBox()
  expect(bounds!.x).toBeGreaterThanOrEqual(0)
  expect(bounds!.y).toBeGreaterThanOrEqual(0)
  await page.pdf({ path: test.info().outputPath('report-sample.pdf'), format: 'A4' })
  await page.screenshot({ path: test.info().outputPath('report-print.png'), fullPage: true })
  await page.emulateMedia({ media: 'screen' })
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(500)
  await page.screenshot({ path: test.info().outputPath('report-mobile.png'), fullPage: true })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  saved = null
  await page.reload()
  await expect(report.getByText(/아직 생성한 보고서가 없어요/)).toBeVisible()
})
