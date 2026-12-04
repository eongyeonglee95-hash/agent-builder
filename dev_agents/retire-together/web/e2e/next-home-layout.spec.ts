import { expect, test } from '@playwright/test'
test('간결한 보유 자산과 지도 후보를 선택하고 조사 중 저장한다', async ({ page }) => {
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
  let release!:()=>void
  const researchWait=new Promise<void>(resolve=>{release=resolve})
  let discoveryCalls=0
  const discoveryCandidate={...candidates[0],id:'00000000-0000-4000-8000-000000000099',name:'새 탐색단지'}
  await page.route('**/api/property-move/discover?**',async route=>{discoveryCalls++;expect(new URL(route.request().url()).searchParams.get('home_id')).toBe('home');if(!route.request().url().includes('analyze=false'))await researchWait;return route.fulfill({json:{items:[{id:'new',point:{lat:37.5,lng:127.05},name:'새 탐색단지',build_year:2008,age_years:18,households:{count:1234,source_url:'https://example.com/complex/1',evidence_quote:'테스트 단지 전체 1,234세대'},district:'강남구',area:84,price:2.28e9,date:month(0)+'-01',count:4,funding:{needed:9e7},pir:pir(2.4e9),pros:[{text:'확인한 단지 특징',source_url:'https://www.k-apt.go.kr/',kind:'공식',date:'2026-11-01'}],cons:[],popularity:[],reason:'추가 자금이 적은 후보예요.',check:'동일 면적 매물을 확인하세요.',candidate:discoveryCandidate}, ...['매봉삼성','래미안대치팰리스','래미안에스티지S','방배우성','삼호1동~3동','잠실엘스','리센츠','트리지움'].map((name,i)=>({id:`extra-${i}`,point:{lat:37.5+i*.002,lng:127.03+i*.01},name,district:i<2?'강남구':i<5?'서초구':'송파구',area:84.93,price:2.28e9+i*1e7,date:month(0)+'-01',count:2,funding:{needed:1e8},pir:pir(2.28e9),candidate:{...discoveryCandidate,id:`extra-${i}`,name}}))],total:9,months:6,area_min:50,area_max:90,as_of:month(0)+'-01',missing:[],ai_status:'ready',ai_error:null,source_url:'https://rt.molit.go.kr/'}})})

  await page.goto('/#property')
  await expect(page.getByText('세전 가용 자금',{exact:true})).toBeVisible()
  await expect(page.getByText('KB 일반평균가',{exact:true})).toHaveCount(0)
  await page.getByRole('button',{name:'기준 아파트 상세 보기'}).click()
  await expect(page.getByText('KB 일반평균가',{exact:true})).toBeVisible()
  await page.getByRole('button',{name:'조건 수정',exact:true}).click()
  await page.getByLabel('내 세전 연봉',{exact:true}).fill('12000')
  await page.getByLabel('배우자 세전 연봉',{exact:true}).fill('13000')
  await page.getByRole('button',{name:'연봉·PIR 저장',exact:true}).click()
  await page.getByRole('button',{name:'상급지 후보 찾기 (AI)',exact:true}).click()
  await expect(page.locator('.next-home-card')).toHaveCount(9)
  await expect(page.getByRole('region',{name:'후보 위치',exact:true})).toBeVisible()
  await page.getByRole('checkbox',{name:'매봉삼성 관심 선택',exact:true}).check()
  await page.getByRole('checkbox',{name:'잠실엘스 관심 선택',exact:true}).check()
  await page.getByRole('button',{name:'선택 2곳 관심 추가',exact:true}).click()
  await expect(page.getByRole('checkbox',{name:'잠실엘스 관심 선택',exact:true})).toBeDisabled()
  expect(plan.candidates).toHaveLength(4)
  release()
  await expect(page.getByRole('button',{name:'상급지 후보 찾기 (AI)',exact:true})).toBeEnabled()
  await page.getByRole('group',{name:'후보 지역'}).getByRole('button',{name:'송파구',exact:true}).click()
  await expect(page.locator('.next-home-card')).toHaveCount(3)
  await expect(page.locator('.home-discovery .leaflet-interactive')).not.toHaveCount(0)
  for (const width of [1920,1440,1024,850,390]) {
    await page.setViewportSize({width,height:1000})
    const layout=await page.locator('.next-home-capital').evaluate(el=>{
      const bounds=(node:Element)=>node.getBoundingClientRect()
      const capital=bounds(el.querySelector('.research-capital')!)
      const controls=bounds(el.querySelector('.next-home-controls-host')!)
      const buttons=[...el.querySelectorAll('.next-home-control-actions button')].map(bounds)
      const metrics=[...el.querySelectorAll('dd')].map(bounds)
      return {ratio:capital.width/controls.width,buttons:buttons.map(b=>({x:b.x,y:b.y,width:b.width,height:b.height})),overflow:[...el.querySelectorAll('dd,button,strong')].some(n=>n.scrollWidth>n.clientWidth+1),inside:metrics.every(m=>m.right<=capital.right&&m.left>=capital.left)}
    })
    expect(layout.overflow,`overflow at ${width}`).toBe(false)
    expect(layout.inside).toBe(true)
    expect(Math.abs(layout.buttons[0].width-layout.buttons[1].width)).toBeLessThan(1)
    expect(layout.buttons[0].y).toBe(layout.buttons[1].y)
    if(width>850)expect(layout.ratio).toBeCloseTo(7/3,1)
    await page.locator('.next-home-capital').screenshot({path:`/tmp/next-home-capital-${width}.png`})
  }
  await page.setViewportSize({width:1440,height:1000})
  await page.screenshot({path:'/tmp/next-home-live-desktop.png',fullPage:true})
  await page.setViewportSize({width:390,height:900})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
  await page.screenshot({path:'/tmp/next-home-live-mobile.png',fullPage:true})
  expect(errors).toEqual([])
})
