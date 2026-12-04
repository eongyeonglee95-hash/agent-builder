import { expect, test } from '@playwright/test'

test('장기 비교: 2020년·10년 조회, 결측과 실패, 모바일 범례와 날짜', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  const now = new Date()
  const month = (offset: number) => { const d = new Date(now.getFullYear(), now.getMonth()+offset, 1); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}` }
  const candidates = ['강남구', '서초구'].map((g,i) => ({ id: `00000000-0000-4000-8000-00000000000${i}`, name: i?'서초 비교단지':'대치 비교단지', area_m2: 84, address:{building:i?'서초 비교단지':'대치 비교단지', jibun:`서울특별시 ${g} 테스트동 ${i+1}`,sigungu_code:i?'11650':'11680'}, price:null,asking_low:3e9,asking_high:3e9,asking_date:month(0)+'-01',purchase_costs:null, memo:'',living:{},price_basis:'manual',price_date:null }))
  const capital = { value:2.9e9, loans:4e8, deposit:3.1e8, equity:2.19e9, cash:1.2e8,net:2.31e9,valuation_missing:false }
  const home = {asset:{id:'home',name:'기준 아파트',owner:'me',amount:2.25e9,as_of:month(0)+'-01',version:1},value:2.25e9,full_value:2.25e9,detail:{address:{building:'기준 아파트',sigungu_code:'11440',jibun:'서울특별시 마포구 테스트동 1'},area_m2:84,tenure:'live',purchase_price:1e9,loan_ids:[],version:1},loans:[],deposit:null,asking:null,metrics:{equity_mine:1.85e9,loans_mine:4e8,deposit_mine:0}}
  let plan = {pir:{annual_me:null as number|null,annual_partner:null as number|null,lower:10,upper:15},version:1,candidates,source_home_ids:[],cash:null,new_loan:0,monthly_saving:0,target_month:null,target_id:null,sale_costs:null}
  const pir = (price:number|null) => {const p=plan.pir;const income=p.annual_me==null||p.annual_partner==null?null:p.annual_me+p.annual_partner;const ratio=income&&price?price/income:null;return {ratio,status:ratio==null?null:ratio<p.lower?'below':ratio>p.upper?'above':'within',income,lower:p.lower,upper:p.upper,price_min:income?income*p.lower:null,price_max:income?income*p.upper:null}}
  await page.route('**/api/property-move?**' , async route => {
    if(route.request().method()==='PUT') plan=route.request().postDataJSON()
    await route.fulfill({json:{pir:pir(null),plan,capital,cash_reference:capital.cash,funds:{},comparisons:[],missing_home_ids:[],valuation_needs_review:[],track:{}}})
  })
  await page.route('**/api/property?**', route=>route.fulfill({json:{homes:[home],total:capital,free_loans:[]}}))
  await page.route('**/api/property/trades?**',route=>route.fulfill({json:{configured:true,trades:[],monthly:[{month:month(-2),count:1,median:2e9},{month:month(0),count:1,median:2.25e9}]}}))
  await page.route('**/api/property-move/watch?**',route=>route.fulfill({json:{configured:true,months:12,watch:candidates.map((c,i)=>({id:c.id,name:c.name,summary:{count:3,areas:[{funding:{needed:690000000,surplus:0},pir:pir(3e9),area:84,count:3,median:3e9,latest:{price:3e9,date:month(0)+'-01',floor:5,area:84},monthly:[{month:month(-2),count:1,median:(2.7+i)*1e9},{month:month(0),count:2,median:(3+i)*1e9}]}]}}))}}))
  await page.route('**/api/property-move/places?**',route=>route.fulfill({json:{configured:true,items:candidates.map((c,i)=>({id:c.id,point:{lat:37.50+i*.01,lng:127.05-i*.03},places:null}))}}))
  await page.route('**/api/property-move/research?**',route=>route.fulfill({json:{heatmap:{months:[month(-1),month(0)],rows:[{id:candidates[0].id,name:candidates[0].name,area:84,cells:[{month:month(-1),count:0,price:null,change_pct:null},{month:month(0),count:2,price:3e9,change_pct:10,change_shade:25,volume_shade:25}]}]},as_of:month(0)+'-18',recent:[month(-3),month(-2),month(-1)],previous:[month(-6),month(-5),month(-4)],summary:{total:2,missing:1,volume_up:1,price_down:1,asking_below_trade:1},rows:[{id:candidates[0].id,name:candidates[0].name,area:84,current_count:5,previous_count:2,price_change:-1e8,latest:{price:3e9,date:month(-1)+'-01'},asking:2.9e9,asking_date:month(0)+'-01',asking_difference:-1e8,missing:false,sparse:false},{id:candidates[1].id,name:candidates[1].name,area:84,current_count:null,previous_count:null,price_change:null,latest:null,asking:null,asking_date:null,asking_difference:null,missing:true,sparse:false}]}}))
  await page.route('**/api/property-move/expert-news',route=>route.fulfill({json:{text:'빠숑 김학렬 · 테스트 공개 소식',sources:[{title:'원문',url:'https://www.youtube.com/'}],since:month(0)+'-01',as_of:month(0)+'-18'}}))
  await page.route('**/api/property/market/listings?**',route=>route.fulfill({json:{status:'unmatched',listings:[],summary:null}}))
  let discoveryCalls=0
  const discoveryCandidate={...candidates[0],id:'00000000-0000-4000-8000-000000000099',name:'새 탐색단지'}
  await page.route('**/api/property-move/discover?**',route=>{discoveryCalls++;return route.fulfill({json:{items:[{id:'new',name:'새 탐색단지',district:'강남구',area:84,price:2.4e9,date:month(0)+'-01',count:4,funding:{needed:9e7},pir:pir(2.4e9),pros:[{text:'확인한 단지 특징',source_url:'https://www.k-apt.go.kr/',kind:'공식',date:'2026-11-01'}],cons:[],popularity:[],reason:'추가 자금이 적은 후보예요.',check:'동일 면적 매물을 확인하세요.',candidate:discoveryCandidate}],total:1,months:6,area_min:50,area_max:90,as_of:month(0)+'-01',missing:[],ai_status:'ready',ai_error:null,source_url:'https://rt.molit.go.kr/'}})})
  const requests: { start: string; end: string }[] = []
  await page.route('**/api/property-move/history?**', async route => {
    const url = new URL(route.request().url())
    const start = url.searchParams.get('start')!, end = url.searchParams.get('end')!
    requests.push({ start, end })
    const months: string[] = []
    const cursor = new Date(`${start}-01T12:00:00`)
    while (cursor.toISOString().slice(0, 7) <= end) { months.push(`${cursor.getFullYear()}-${String(cursor.getMonth()+1).padStart(2,'0')}`); cursor.setMonth(cursor.getMonth()+1) }
    const monthly = months.filter(m => m !== '2020-02' && m !== '2020-03').map((m,i) => ({ month: m, count: 2, median: 2e9 + i * 1e7 }))
    await route.fulfill({json:{configured:true, months, baseline:{monthly,unavailable_months:months.includes('2020-03')?['2020-03']:[]},series:candidates.map(c=>({id:c.id,unavailable_months:months.includes('2020-03')?['2020-03']:[],areas:[{area:84,monthly}]}))}})
  })
  await page.goto('/#property')
  await page.getByRole('navigation', {name:'부동산 메뉴'}).getByRole('button',{name:'관심 단지',exact:true}).click()
  const chart = page.locator('.research-chart')
  await expect(chart.locator('.research-history-status')).toContainText('2020-01')
  await expect.poll(()=>requests.some(r=>r.start==='2020-01')).toBe(true)
  await expect(chart.locator('.research-history-status')).not.toContainText('확인 중')
  await expect(chart.getByRole('alert')).toContainText('일부 기간')
  await chart.getByText('월별 수치·출처',{exact:true}).click()
  await expect(chart.getByRole('row').filter({has:page.getByRole('rowheader',{name:'2020-02',exact:true})})).toContainText('0건')
  await expect(chart.getByRole('row').filter({has:page.getByRole('rowheader',{name:'2020-03',exact:true})})).toContainText('미확인')
  await chart.getByText('월별 수치·출처',{exact:true}).click()
  await chart.getByRole('combobox',{name:'조회 기간'}).click()
  await page.getByRole('option',{name:'최근 10년',exact:true}).click()
  await expect(chart.locator('.research-history-status')).toContainText('120개월')
  const earliest = month(-119)
  await expect.poll(()=>requests.some(r=>r.start===earliest)).toBe(true)
  await expect(chart.locator('.research-history-status')).not.toContainText('확인 중')
  await chart.scrollIntoViewIfNeeded()
  for (const trigger of await chart.getByRole('combobox').all()) {
    expect((await trigger.boundingBox())!.height).toBeLessThan(60)
    expect((await trigger.locator('svg').boundingBox())!.height).toBeLessThan(24)
  }
  await chart.screenshot({path:'/tmp/property-history-desktop.png'})
  for (const width of [768,360]) {
    await page.setViewportSize({width,height:900})
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    await chart.scrollIntoViewIfNeeded()
    await expect(chart.getByRole('combobox',{name:'조회 기간'})).toBeVisible()
    for (const trigger of await chart.getByRole('combobox').all()) expect((await trigger.boundingBox())!.height).toBeLessThan(60)
    const labels = await chart.locator('svg text[y="332"]').allTextContents()
    expect(labels.length).toBeLessThan(width===360?6:14)
    await chart.screenshot({path:`/tmp/property-history-${width}.png`})
  }
  expect(errors).toEqual([])
})
