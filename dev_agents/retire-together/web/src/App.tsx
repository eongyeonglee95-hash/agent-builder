import { PresentationBar, PresentationLaunch, presentationSheet } from './presentation'
import { PageHero } from './components/ui/page-hero'
import { Input } from './components/ui/input'
import { NativeSelect } from './components/ui/native-select'
import { Button } from './components/ui/button'
import { AccountMenu, useAuth } from './auth/AuthGate'
import { useEffect, useState } from 'react'
import { ArrowDownToLine, ArrowRight, CalendarDays, Check, ChevronDown, ChevronRight, CircleHelp, CirclePlus, FileSpreadsheet, FileText, House, Info, Landmark, LayoutDashboard, Menu, Pencil, PiggyBank, ReceiptText, RefreshCw, ShieldCheck, Sprout, Table2, Target, Trash2, TrendingUp, Users, Wallet, X } from 'lucide-react'
import strategies from 'virtual:retire-strategies'
import { AS_OF, classInfo, downloadDemoCsv, getSnapshot, money, ownerLabels, assetOwnerLabel, assetSourceLabel, type Asset, type Owner, type Page } from './model'
import { Brand, CheckItem, IncomeChart, Modal, PanelHeading, StatCard, StrategyStack } from './components'
import { RebalancePage } from './rebalance-page'   // 리밸런싱 영역 — docs/archive/WORK_AREAS.md
import { useLocalData } from './local-data'
import { PropertyPlan } from './property'
import { StockWorkspace } from './stocks'
import { StockBoard } from './stock-board'
import { HomeDashboard } from './home/HomeDashboard'
import { ClassicHome } from './home/ClassicHome'
import { AccountManager } from './accounts'
import { AssetForm, DeleteAsset, ProfileForm, personRole } from './forms'
import { RegisterModal } from './register'   // REG-01 자산 등록 한 곳 (Claude 담당)
import { GoogleSheetPanel } from './google'   // SHEET-01 구글 시트 (Claude 담당)
import { HoldingsPanel } from './holdings'   // 종목 잔고·손익 (Claude 담당)
import { PensionLayers } from './workbook/retirement'
import { RetirementPage } from './retirement/RetirementTower'
import { HouseholdBook } from './household/HouseholdBook'   // HB-01 가계부
import './retirement/retirement-layout.css'
import './shell-theme.css'   // 사이드바 다듬기 + 다크 테마(사이드바·상단·홈만)

type ModalKind = 'about' | 'goal' | 'family' | 'import' | 'strategy' | 'house' | 'tax' | 'notifications' | 'help' | 'profile' | 'delete' | 'manual' | 'sheets' | null
const pageNames: Record<Page, string> = { home: '우리의 오늘', assets: '우리 자산', pension: '연금', stocks: '주식', property: '부동산', rebalance: '리밸런싱', household: '가계부' }
// 사이드바 묶음 (2026-11-07 사용자): '우리 자산' 아래 연금(리밸런싱·수령·세금)·주식·부동산
const assetNav = [{ id: 'pension', label: '연금', icon: Landmark }, { id: 'stocks', label: '주식', icon: TrendingUp }, { id: 'property', label: '부동산', icon: House }] as const
// 메뉴 오른쪽 금액은 짧게 (억/만). 이름(링크 이름)에는 넣지 않는다
const shortAmount = (v: number) => v <= 0 ? '' : v >= 1e8 ? `${(v / 1e8).toFixed(2)}억` : `${Math.round(v / 1e4).toLocaleString()}만`
const tasks = [{ id: 'pension', label: '이번 달 연금 납입 확인', detail: '꾸준히 쌓아가는 노후 주머니' }, { id: 'rebalance', label: '자산 배분 점검', detail: '우리가 정한 비율과 비교해요' }, { id: 'loan', label: '대출 상환 내역 확인', detail: '우리 집의 가벼워진 짐 확인' }]
function readChecks(): Record<string, boolean> {
  try { const value = JSON.parse(localStorage.getItem('retire-demo-checklist-v1') ?? '{}'); return typeof value === 'object' && value !== null ? value : {} } catch { return {} }
}
function getPage(): Page { const p = location.hash.slice(1); return Object.hasOwn(pageNames, p) ? p as Page : 'home' }

export default function App() {
  const { mode: authMode, session, presentation } = useAuth()
  const [page, setPage] = useState<Page>(getPage)
  const photoPreview = new URLSearchParams(location.search).get('homeDesign') === 'photo'
  const HomeView = photoPreview ? HomeDashboard : ClassicHome
  const [owner, setOwner] = useState<Owner>('together')
  const [isDemo, setIsDemo] = useState(false)
  const local = useLocalData(owner)
  const fullFeatures = !local.shared || session?.role === 'owner'
  const family = local.family
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null)
  const [parentAccount, setParentAccount] = useState<Asset | null>(null)
  const [modal, setModal] = useState<ModalKind>(() => new URL(location.href).searchParams.has('sheet_connection') ? 'sheets' : null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [checks, setChecks] = useState(readChecks)
  const [strategyId, setStrategyId] = useState('all_weather')
  const [pocket, setPocket] = useState('all')
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null)
  const [retireAge, setRetireAge] = useState(62)
  const [targetEok, setTargetEok] = useState(30)
  const [toast, setToast] = useState('')
  const [storageWarning, setStorageWarning] = useState(false)
  const snapshot = isDemo ? getSnapshot(owner) : local.snapshot
  const strategy = strategies.find(s => s.id === strategyId) ?? strategies[0]
  const currentAge = isDemo ? 40 : (family?.goal_person ?? family?.me)?.age
  const goalAge = isDemo ? retireAge : family?.retirement_age
  const goalEok = isDemo ? targetEok : (family?.target_amount ?? 0) / 1e8
  const retireYear = typeof currentAge === 'number' && typeof goalAge === 'number' ? (isDemo ? 2026 : new Date().getFullYear()) + goalAge - currentAge : null
  const asOf = isDemo ? AS_OF : snapshot.as_of?.replaceAll('-', '.') ?? '미등록'
  const display = (amount: number) => hidden ? '••••••' : money(amount)
  const checkedCount = tasks.filter(t => checks[`${isDemo ? 'demo' : 'real'}:${owner}:${t.id}`]).length
  useEffect(() => { const update = () => { setPage(getPage()); setMenuOpen(false); window.scrollTo(0, 0) }; window.addEventListener('hashchange', update); return () => window.removeEventListener('hashchange', update) }, [])
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(''), 4000); return () => clearTimeout(id) }, [toast])
  useEffect(() => { if (!menuOpen) return; const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false) }; window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler) }, [menuOpen])
  function go(next: Page) { if (next === 'stocks' || next === 'property') setPocket('all'); location.hash = next; setPage(next); setMenuOpen(false); window.scrollTo(0, 0) }
  function openAssets(nextPocket = 'all') { setPocket(nextPocket); go('assets') }
  const checkKey = (id: string) => `${isDemo ? 'demo' : 'real'}:${owner}:${id}`
  function toggleCheck(id: string) { const key = checkKey(id); const next = { ...checks, [key]: !checks[key] }; setChecks(next); try { localStorage.setItem('retire-demo-checklist-v1', JSON.stringify(next)) } catch { setStorageWarning(true) } }
  // 한 화면에 등록 입구는 하나: 주식은 위 워크스페이스, 비어 있으면 빈 상태 버튼, 그 외엔 표 머리 버튼
  const tableRegister = page === 'assets' && snapshot.count > 0
  function beginRegistration() { setIsDemo(false); setEditingAsset(null); setParentAccount(null); setModal(fullFeatures ? 'import' : 'manual') }
  function editAmount(asset: Asset) { setEditingAsset(asset); setParentAccount(local.snapshot.account_groups?.find(g => g.account.id === asset.parent_id)?.account ?? null); setSelectedAsset(null); setModal('manual') }
  function addDetail(account: Asset) { setEditingAsset(null); setParentAccount(account); setModal('manual') }
  function saved(message: string) { local.refresh(); setModal(null); setSelectedAsset(null); setEditingAsset(null); setToast(message) }
  function openGoal() { setModal(isDemo ? 'goal' : 'profile') }
  const isStock = (a: Asset) => a.assetClass === 'stock' && a.pocket !== 'retirement'   // 연금 안의 주식형은 연금 (2026-11-16 사용자)
  const listedAssets = page === 'stocks' ? snapshot.assets.filter(isStock) : page === 'property' ? snapshot.assets.filter(a => a.pocket === 'property') : [...snapshot.assets, ...snapshot.debts]
  const filteredAssets = listedAssets.filter(a => pocket === 'all' || a.pocket === pocket)
  const stockTotal = snapshot.assets.filter(isStock).reduce((n, a) => n + a.amount, 0)
  const stockRetirement = snapshot.assets.filter(a => a.assetClass === 'stock' && a.pocket === 'retirement').reduce((n, a) => n + a.amount, 0)
  const stockCash = snapshot.assets.filter(a => a.assetClass === 'stock' && a.pocket === 'cash').reduce((n, a) => n + a.amount, 0)
  const scopeLabel = owner === 'together' ? '우리 부부' : !isDemo && family?.[owner] ? family[owner]!.name : ownerLabels[owner]
  const deviations = [...new Set([...Object.keys(strategy.targets), ...snapshot.assets.filter(a => a.pocket === 'retirement' && a.assetClass !== 'mixed').map(a => a.assetClass)])].map(key => {
    const target = strategy.targets[key] ?? 0
    const amount = snapshot.assets.filter(a => a.pocket === 'retirement' && a.assetClass === key).reduce((n, a) => n + a.amount, 0)
    const current = snapshot.retirement ? amount / snapshot.retirement * 100 : 0
    return { key, target, current, delta: current - target }
  })
  const canCompare = snapshot.retirement > 0 && snapshot.assets.filter(a => a.pocket === 'retirement' && a.assetClass === 'mixed').length === 0
  const largestDeviation = deviations.length && canCompare && Object.keys(strategy.targets).length ? Math.max(...deviations.map(d => Math.abs(d.delta))) : null

  function retirementCard() { if (!isDemo && (!family || typeof currentAge !== 'number' || typeof goalAge !== 'number' || goalEok <= 0)) return <section className="panel retirement-card"><PanelHeading title="함께 그리는 은퇴"/><p className="empty-card-copy">은퇴 목표 미설정</p><Button variant="outline" className="secondary-button full-width" onClick={() => setModal('profile')}>목표 설정 <ArrowRight size={14}/></Button></section>; return <section className="panel retirement-card"><PanelHeading title="함께 그리는 은퇴" ><button className="small-tag" onClick={openGoal}>목표 설정 <ChevronRight size={12}/></button></PanelHeading><div className="retirement-value"><span>목표 은퇴 나이{!isDemo && ` (${family?.goal_reference_label ?? '나'} 기준)`}</span><strong>만 {goalAge}<small>세</small></strong><span className="year-tag">{retireYear}년</span><div className="retire-icon"><Sprout size={31} strokeWidth={1.5}/></div></div><div className="goal-progress"><span style={{ width: `${Math.max(0, Math.min(snapshot.net / (goalEok * 1e8) * 100, 100))}%` }}/></div><div className="goal-caption"><span>순자산 기준 <b>{Math.round(snapshot.net / (goalEok * 1e8) * 100)}%</b></span><span>목표 {goalEok}억원 {isDemo && <small>· 예시</small>}</span></div></section> }
  function checklist() { return <section className="panel checklist-panel"><PanelHeading title="이번 달, 함께 챙겨요" detail="작은 실천이 우리의 내일을 바꿔요."><span className="check-count">{checkedCount} <span>/ 3 완료</span></span></PanelHeading><div className="checklist">{tasks.map(t => <CheckItem key={t.id} label={t.label} detail={t.detail} checked={!!checks[checkKey(t.id)]} onChange={() => toggleCheck(t.id)}/>)}</div>{storageWarning && <p role="status" className="storage-warning">브라우저 저장을 사용할 수 없어, 체크 상태는 이 화면을 열어 둔 동안만 유지됩니다.</p>}</section> }

  const scopeControl = <label className="owner-select"><Users size={16}/><NativeSelect aria-label="자산 소유자 선택" value={owner} onChange={e => setOwner(e.target.value as Owner)}>{Object.entries(ownerLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</NativeSelect><ChevronDown size={14}/></label>

  const ledger = <details className="ledger-disclosure" open><summary>{isDemo ? '예시 자산 원장 보기' : '등록한 자산 내역 · 금액 갱신'}</summary>
            {(page !== 'assets' || isDemo) && <div className="stats-grid"><StatCard title={page === 'stocks' ? '주식형 자산' : page === 'property' ? '보유 부동산 지분' : '총자산'} value={page === 'stocks' ? stockTotal : page === 'property' ? snapshot.property : snapshot.total} note={page === 'stocks' ? '일반계좌 주식 합계 (연금 계좌 제외)' : page === 'property' ? '선택한 소유자의 지분 금액 합계' : '등록한 자산 금액을 합산'} hidden={hidden} onHide={() => setHidden(!hidden)} onClick={() => setPocket('all')}/><StatCard title={page === 'property' ? '등록된 전체 대출' : page === 'stocks' ? '연금 안의 주식' : '노후 주머니'} value={page === 'property' ? snapshot.debt : page === 'stocks' ? stockRetirement : snapshot.retirement} note={page === 'property' ? '주택 관련 대출만의 합계는 아니에요' : page === 'stocks' ? '참고 · 연금으로 집계해 위 합계에는 넣지 않아요' : '연금 · 퇴직연금'} percentage={page === 'property' ? undefined : page === 'stocks' ? undefined : snapshot.financial ? snapshot.retirement / snapshot.financial * 100 : 0} hidden={hidden} onClick={() => page === 'property' ? openAssets('debt') : setPocket('retirement')}/><StatCard title={page === 'stocks' ? '일반계좌 주식' : '현금 주머니'} value={page === 'stocks' ? stockCash : snapshot.cash} note={page === 'stocks' ? '현금 주머니에 포함된 주식형 자산' : '예금 · 일반계좌 투자'} percentage={page === 'stocks' ? (stockTotal ? stockCash / stockTotal * 100 : 0) : snapshot.financial ? snapshot.cash / snapshot.financial * 100 : 0} color="#9583cf" hidden={hidden} onClick={() => page === 'property' ? openAssets('cash') : setPocket('cash')}/></div>}
            <section className="panel asset-table-panel"><PanelHeading title={page === 'stocks' ? '보유 주식형 자산' : page === 'property' ? '보유 부동산' : '자산을 차곡차곡'} detail={`${ownerLabels[owner]} · ${asOf} 기준${isDemo ? ' 예시' : ''}`}><div className="button-row">{isDemo && <Button variant="outline" className="secondary-button" onClick={() => downloadDemoCsv(owner)}><ArrowDownToLine size={15}/>예시 CSV</Button>}{tableRegister && <Button variant="default" className="primary-button" onClick={beginRegistration}><CirclePlus size={15}/>자산 등록</Button>}</div></PanelHeading><div className="filter-tabs" role="group" aria-label="주머니 필터">{(page === 'stocks' ? [['all', '전체 주식'], ['retirement', '연금 안의 주식'], ['cash', '일반계좌 주식']] : page === 'property' ? [['all', '보유 부동산']] : [['all', '전체'], ['retirement', '노후 주머니'], ['cash', '현금 주머니'], ['property', '부동산'], ['debt', '대출']]).map(([key, label]) => <button key={key} className={pocket === key ? 'active' : ''} aria-pressed={pocket === key} onClick={() => setPocket(key)}>{label}</button>)}</div><div className="table-scroll"><table><thead><tr><th>자산</th><th>소유자</th><th>자산군</th><th className="number-cell">평가 금액</th><th><span className="sr-only">상세</span></th></tr></thead><tbody>{!filteredAssets.length && <tr><td colSpan={5}><div className="empty-state"><Wallet size={28}/><h3>아직 등록한 자산이 없어요</h3>{!tableRegister && page === 'assets' && <Button variant="default" className="primary-button" onClick={beginRegistration}><CirclePlus size={15}/>자산 등록</Button>}</div></td></tr>}{filteredAssets.map(a => <tr key={a.id}><td><button className="asset-name" onClick={() => setSelectedAsset(a)}>{a.name}<small>{a.account} · {a.as_of ?? AS_OF} 기준{!isDemo && ` · ${assetSourceLabel(a)}`}</small></button></td><td><span className={`owner-pill ${a.owner}`}>{assetOwnerLabel(a.owner)}</span></td><td><span className="class-label"><i style={{ background: classInfo[a.assetClass].color }}/>{classInfo[a.assetClass].label}</span></td><td className="number-cell">{display(a.amount)}</td><td><button className="icon-button" aria-label={`${a.name} 상세`} onClick={() => setSelectedAsset(a)}><ChevronRight size={16}/></button></td></tr>)}</tbody><tfoot><tr><td colSpan={3}>{page === 'assets' ? '선택한 항목 합계 (대출 포함)' : '선택한 자산 합계'}</td><td className="number-cell">{display(filteredAssets.reduce((n, a) => n + a.amount, 0))}</td><td/></tr></tfoot></table></div><p className="card-footnote">부동산은 소유 지분으로 나누며, 대출 {display(snapshot.debt)}은 자산 합계에서 별도로 관리해요. 주머니 비율은 금융자산 기준이에요.</p></section>
          </details>

  return <div className="app-shell">
    <a className="skip-link" href="#main-content">본문으로 이동</a>
    {menuOpen && <button className="sidebar-backdrop" aria-label="메뉴 닫기" onClick={() => setMenuOpen(false)}/>}
    <aside className={`sidebar ${menuOpen ? 'is-open' : ''}`} aria-label="주 메뉴">
      <div className="sidebar-brand"><a href="#home" className="brand-home" aria-label="둘이서은퇴 홈으로" onClick={e => { e.preventDefault(); go('home') }}><Brand/></a><button className="mobile-close icon-button" aria-label="메뉴 닫기" onClick={() => setMenuOpen(false)}><X size={20}/></button></div>
      <p className="sidebar-slogan">함께라서, 더 든든한 내일.</p>
      <nav className="side-nav">
        <a href="#home" className={`nav-item ${page === 'home' ? 'active' : ''}`} aria-current={page === 'home' ? 'page' : undefined} onClick={e => { e.preventDefault(); go('home') }}><LayoutDashboard size={18}/><span>홈</span></a>
        <div className="nav-group-head"><a href="#assets" className={`nav-group-link ${page === 'assets' ? 'active' : ''}`} aria-current={page === 'assets' ? 'page' : undefined} onClick={e => { e.preventDefault(); go('assets') }}><Wallet size={18}/><span>우리 자산</span></a><button className="nav-sheet nav-sheet-icon" aria-label="표로 보기" title="표로 보기" onClick={() => { location.hash = 'sheet-summary'; setMenuOpen(false) }}><Table2 size={18} aria-hidden="true"/></button></div>
        <div className="nav-tree">{assetNav.map(item => <div key={item.id}>
          <a href={`#${item.id}`} className={`nav-item ${page === item.id ? 'active' : ''}`} aria-current={page === item.id ? 'page' : undefined} onClick={e => { e.preventDefault(); go(item.id) }}><item.icon size={17}/><span>{item.label}</span><small className="nav-amount" aria-hidden="true">{hidden ? '••' : shortAmount(item.id === 'pension' ? snapshot.retirement : item.id === 'stocks' ? stockTotal : snapshot.property)}</small></a>
          {item.id === 'pension' && <><a href="#rebalance" className={`nav-sub ${page === 'rebalance' ? 'active' : ''}`} aria-current={page === 'rebalance' ? 'page' : undefined} onClick={e => { e.preventDefault(); go('rebalance') }}><span>리밸런싱</span>{largestDeviation !== null && <small className="nav-badge" aria-hidden="true">{largestDeviation.toFixed(1)}%p</small>}</a><button className="nav-sub" onClick={() => { setModal('tax'); setMenuOpen(false) }}><span>수령 · 세금</span><small aria-hidden="true">준비 중</small></button></>}
        </div>)}</div>
        <a href="#household" className={`nav-item ${page === 'household' ? 'active' : ''}`} aria-current={page === 'household' ? 'page' : undefined} onClick={e => { e.preventDefault(); go('household') }}><ReceiptText size={18}/><span>가계부</span></a>
      </nav>
      <div className="sidebar-bottom"><button className="sidebar-sheet-connect" data-state={local.sheetConnection} onClick={() => { if(presentation){window.open(presentationSheet,'_blank','noopener,noreferrer');return} setModal('sheets'); setMenuOpen(false) }} aria-haspopup="dialog"><span className="sidebar-sheet-icon"><FileSpreadsheet size={38} aria-hidden="true"/>{local.sheetConnection === 'connected' && <Check className="sidebar-sheet-check" size={16} aria-hidden="true"/>}</span><span><strong>구글 시트</strong><small aria-live="polite">{presentation ? '시연용 가상 데이터' : { loading: '연결 확인 중…', connected: '연결됨 · 파일 관리', unlinked: '연결하기', attention: '연결 확인 필요' }[local.sheetConnection]}</small></span></button>{!isDemo && local.shared && <button className="sidebar-data-refresh" onClick={() => { local.refresh(); window.dispatchEvent(new Event('retire:holdings-changed')) }}><RefreshCw size={14}/>자료 새로 불러오기</button>}<div id="theme-slot"/>{!presentation && authMode === 'local' && <PresentationLaunch/>}<AccountMenu sidebar onProfile={() => { setModal('profile'); setMenuOpen(false) }} onFamily={() => { setModal('family'); setMenuOpen(false) }} onSheets={() => { setModal('sheets'); setMenuOpen(false) }} onNotifications={() => { setModal('notifications'); setMenuOpen(false) }} dataMode={{ isDemo, asOf, onChange: value => { if(presentation)return; setIsDemo(value); setMenuOpen(false) } }}/></div>
    </aside>
    <div className={`workspace${page === 'pension' && !isDemo ? ' tower-shell' : page === 'home' && photoPreview ? ' home-shell' : ''}`}>
      <header className="topbar mobile-navigation"><div className="topbar-left"><button className="icon-button menu-toggle" aria-label="메뉴 열기" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><Menu size={22}/></button><a href="#home" className="mobile-brand" aria-label="둘이서은퇴 홈으로" onClick={e => { e.preventDefault(); go('home') }}><Brand compact/></a></div></header>
      {presentation && <PresentationBar/>}
      <main id="main-content" className={page === 'home' ? 'ux-home' : page === 'property' ? 'ux-property' : undefined} tabIndex={-1}>

        {!isDemo && local.loading && <div className="loading-strip" role="status">저장된 정보를 불러오고 있어요…</div>}
        {!isDemo && local.error && <div className="form-error" role="alert"><Info size={17}/><span>{local.error}</span><button onClick={local.refresh}>다시 시도</button><a className="text-link" href="#sheet-connection">연결 설정</a></div>}

        {page === 'home' ? <>{photoPreview && <div className="home-preview-notice"><span>사진형 비교 시안</span><a href="/#home">기본 홈으로 돌아가기</a></div>}<HomeView snapshot={snapshot} owner={owner} scope={scopeLabel} hidden={hidden} isDemo={isDemo} loading={local.loading} error={local.error} strategies={strategies} largestDeviation={largestDeviation} retirementCard={retirementCard()} checklist={checklist()} onOwner={setOwner} onHide={() => setHidden(!hidden)} onAdd={beginRegistration} onAssets={openAssets} onEdit={editAmount} onProfile={() => setModal('profile')} onDemo={() => { if (!presentation) setIsDemo(true) }} onPension={() => go('pension')} onRebalance={() => go('rebalance')} onStrategy={() => setModal('strategy')}/></> : <>
          {page !== 'household' && !((page === 'rebalance' || page === 'pension' || page === 'property' || page === 'assets' || (page === 'stocks' && fullFeatures)) && !isDemo) && <><div className="page-heading"><div><span className="eyebrow">OUR NEXT CHAPTER</span><h1>{pageNames[page]}</h1>{page !== 'property' && <p>{page === 'assets' ? '두 사람의 자산, 같은 기준으로 투명하게.' : page === 'pension' ? '앞으로의 시간을, 우리의 속도로 준비해요.' : page === 'stocks' ? '일반 증권 계좌의 주식을 살펴봐요. 연금 계좌 종목은 연금에서 봐요.' : '시장의 방향보다, 우리가 정한 원칙을 따라가요.'}</p>}</div><label className="owner-select"><Users size={16}/><NativeSelect aria-label="자산 소유자 선택" value={owner} onChange={e => setOwner(e.target.value as Owner)}>{Object.entries(ownerLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</NativeSelect><ChevronDown size={14}/></label></div>
          {(page !== 'property' || isDemo) && <div className="demo-notice"><Info size={16}/><span>{isDemo ? '화면을 살펴보기 위한 예시 데이터입니다. 실제 계좌와 연결되어 있지 않습니다.' : '직접 등록한 금액입니다. 증권사 자동 연동 전이며, 자산별 기준일을 확인해 주세요.'}</span></div>}</>}
          {page === 'assets' && !isDemo && <PageHero title="우리 자산" context={`${asOf} 기준 · ${snapshot.count}개 등록 자산`} actions={scopeControl} metrics={[
            { label: '순자산', value: local.loading || local.error ? '—' : display(snapshot.net), primary: true, detail: '총자산에서 대출을 뺀 금액' },
            { label: '총자산', value: local.loading || local.error ? '—' : display(snapshot.total), detail: '소유 지분 기준' },
            { label: '대출', value: local.loading || local.error ? '—' : display(snapshot.debt) },
          ]}/>}
          {page === 'assets' && !isDemo && fullFeatures && <HoldingsPanel key={`${owner}:${page}`} owner={owner} hidden={hidden} onRegister={beginRegistration} onChanged={local.refresh}/>}
          {page === 'stocks' && !isDemo && fullFeatures && <StockBoard key={owner} scopeControl={scopeControl} owner={owner} hidden={hidden} onRegister={beginRegistration} onChanged={local.refresh}/>}
          {page === 'stocks' && isDemo && <StockWorkspace key={`${owner}:${isDemo}`} assets={snapshot.assets.filter(isStock)} isDemo={isDemo} hidden={hidden} onDemo={() => { if (!presentation) setIsDemo(true) }} onRegister={beginRegistration} onSelect={setSelectedAsset}/>}
          {page === 'property' && (fullFeatures || isDemo) && <PropertyPlan onOwner={setOwner} owner={owner} family={family} hidden={hidden} onChanged={local.refresh} onRegister={beginRegistration} value={display(snapshot.property)} registered={snapshot.assets.some(a => a.pocket === 'property')} isDemo={isDemo} onPreview={() => setModal('house')} onDemo={() => { if (!presentation) setIsDemo(true) }}/>}
          {(page === 'assets' || (!fullFeatures && page === 'property')) && ledger}
          {!fullFeatures && !isDemo && ['pension', 'rebalance'].includes(page) && <section className="panel"><h2>{pageNames[page]}</h2><p>구글 시트의 자산은 ‘우리 자산’에서 확인하고 수정할 수 있어요. 연금 계산과 리밸런싱의 공유 자료 연결은 준비 중이에요.</p><Button variant="outline" className="secondary-button" onClick={() => openAssets('retirement')}>연금 자산 보기</Button></section>}

          {page === 'assets' && !isDemo && fullFeatures && <AccountManager hidden={hidden} groups={snapshot.account_groups ?? []} onAddDetail={addDetail} onSelect={setSelectedAsset} onRefresh={local.refresh}/>}
          {page === 'pension' && !isDemo && fullFeatures && <RetirementPage owner={owner} onOwnerChange={setOwner} onChanged={setToast} onAssets={() => openAssets('retirement')} onRegister={beginRegistration} hidden={hidden} rev={family?.version ?? 0} onProfileChanged={local.refresh}/>}
          {page === 'pension' && isDemo && <><div className="pension-intro"><div><span className="eyebrow">A LIFE WE LOOK FORWARD TO</span><h2>은퇴는 끝이 아니라,<br/>우리의 새로운 시작.</h2><p>원하는 나이, 살고 싶은 일상.<br/>두 분이 바라는 내일을 먼저 정해 보세요.</p><Button variant="default" className="primary-button" onClick={openGoal}><Target size={16}/>은퇴 목표 바꿔보기</Button></div>{retirementCard()}</div>{isDemo ? <div className="pension-layers">{[{ label: '국민연금', detail: '평생을 받쳐주는 기본', icon: Landmark, value: '예상 수령액 미입력' }, { label: '퇴직연금', detail: '일하는 동안 쌓아온 시간', icon: Wallet, value: display(snapshot.assets.filter(a => a.account.includes('퇴직')).reduce((n, a) => n + a.amount, 0)) }, { label: '개인연금', detail: '내가 준비하는 든든함', icon: PiggyBank, value: display(snapshot.assets.filter(a => a.account.includes('연금저축')).reduce((n, a) => n + a.amount, 0)) }, { label: '추가 준비 자금', detail: '우리의 선택을 넓히는 여유', icon: Sprout, value: '은퇴용 전환 금액 미입력' }].map((l, i) => <section className="panel layer-card" key={l.label}><span className={`layer-icon layer-${i}`}><l.icon size={22}/></span><small>{i + 1}층</small><h3>{l.label}</h3><p>{l.detail}</p><strong>{l.value}</strong></section>)}</div> : <PensionLayers show={display} onChanged={setToast} onError={setToast} extra={<section className="panel layer-card"><span className="layer-icon layer-3"><Sprout size={22}/></span><small>4층</small><h3>추가 준비 자금</h3><p>우리의 선택을 넓히는 여유</p><strong>은퇴용 전환 금액 미입력</strong></section>}/>}<section className="panel pension-chart"><PanelHeading title="은퇴 후 소득의 흐름" detail="소득을 받는 시점과 규모를 살펴보는 화면 예시입니다."><span className="outline-tag">계산 연결 전</span></PanelHeading><>{isDemo ? <IncomeChart large hidden={hidden}/> : <div className="forecast-empty"><TrendingUp size={30}/><strong>아직 수령 정보를 연결하지 않았어요</strong><p>개인 정보와 자산 등록은 가능하며, 실제 연금 계산은 준비 중입니다.</p></div>}</><div className="info-note"><Info size={16}/><p>국민연금 예상액·납입액·수령 나이를 입력하고 계산 검증을 마친 뒤 실제 전망을 표시합니다. 내 정보에서 저장한 은퇴 목표는 다시 접속해도 유지됩니다.</p></div></section>{checklist()}</>}
          {page === 'household' && <HouseholdBook hidden={hidden}/>}
          {page === 'rebalance' && (fullFeatures || isDemo) && <RebalancePage isDemo={isDemo} owner={owner} onChanged={() => local.refresh()} onRegister={beginRegistration} strategies={strategies} strategy={strategy} strategyId={strategyId} onStrategy={setStrategyId} onExamples={() => setModal('strategy')} largestDeviation={largestDeviation} deviations={deviations} canCompare={canCompare} scopeLabel={scopeLabel} retirementText={display(snapshot.retirement)}/>}
        </>}
        {page !== 'rebalance' && <footer className="footer"><span><Brand compact/><span>우리의 오늘이, 더 나은 내일이 되도록.</span></span><button onClick={() => setModal('about')}>화면 안내 <CircleHelp size={13}/></button></footer>}
      </main>
    </div>
    <nav className="mobile-tabs" aria-label="모바일 메뉴">{[{ id: 'home', label: '홈', icon: House }, { id: 'assets', label: '자산', icon: Wallet }, { id: 'pension', label: '연금', icon: TrendingUp }, { id: 'rebalance', label: '리밸런싱', icon: RefreshCw }].map(n => <button key={n.id} className={page === n.id ? 'active' : ''} aria-current={page === n.id ? 'page' : undefined} onClick={() => go(n.id as Page)}><n.icon size={20}/><span>{n.label}</span></button>)}<button className={page === 'stocks' || page === 'property' ? 'active' : ''} aria-label="주식·부동산 등 전체 메뉴" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><Menu size={20}/><span>더보기</span></button></nav>
    {modal && <Modal className={modal === 'profile' && fullFeatures ? 'profile-modal' : undefined} title={{ manual: parentAccount ? '계좌 세부 자산' : editingAsset ? '등록 금액 갱신' : '내 자산 등록하기', profile: '내 정보 · 우리 가족', delete: '자산 삭제', about: '둘이서은퇴, 지금 만나보는 화면', goal: '우리가 바라는 은퇴', family: '함께하는 우리 가족', sheets: '구글 시트 연결', import: editingAsset ? '자산 수정하기' : '내 자산 등록하기', strategy: '흔들리지 않는 투자 원칙', house: '우리 집, 다음 이야기', tax: '받는 순간까지, 꼼꼼하게', notifications: '함께 살펴볼 이야기', help: '함께 만드는 은퇴 계획' }[modal]} onClose={() => setModal(null)}>
      {modal === 'about' && <><div className="modal-illustration"><Brand/></div><p className="modal-lead">처음 그렸던 우리의 미래를,<br/>차근차근 실제 화면으로 만들고 있어요.</p><p>내 정보와 자산을 직접 입력하고 저장할 수 있습니다. <strong>내 자산 보기와 예시 보기는 분리</strong>되어 있으며, 증권사·현재가 자동 연동은 아직 연결 전입니다.</p><ul className="feature-list"><li><Check size={17}/>부부·나·배우자 보기와 자산 상세</li><li><Check size={17}/>기존 규칙에 따른 전략 비교</li><li><Check size={17}/>이 브라우저에 저장되는 월별 체크리스트</li><li><Info size={17}/>연금 계산·증권사 연동·기기 간 가족 공유는 준비 중</li></ul><div className="info-note"><ShieldCheck size={18}/><p>금융자산은 노후·현금 주머니로 나누고, 부동산과 대출은 별도로 관리해요. 원형 차트는 자산군 기준이며 연금을 다시 더하지 않아요.</p></div><Button variant="outline" className="secondary-button full-width" onClick={() => { setChecks({}); try { localStorage.removeItem('retire-demo-checklist-v1') } catch { /* In-memory reset still succeeds. */ } setToast('예시 체크리스트를 초기화했어요.'); setModal(null) }}>예시 체크리스트 초기화</Button></>}
      {modal === 'goal' && <form onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); setRetireAge(Number(data.get('age'))); setTargetEok(Number(data.get('target'))); setModal(null); setToast('이 화면의 예시 은퇴 목표를 바꿨어요.') }}><p>언제, 어떤 일상을 함께하고 싶으세요?<br/>목표를 바꿔 지금의 자산과 비교해 보세요.</p><label className="form-label">목표 은퇴 나이<span className="input-unit"><Input name="age" type="number" min="41" max="80" step="1" defaultValue={retireAge} required/><span>세</span></span></label><label className="form-label">목표 순자산<span className="input-unit"><Input name="target" type="number" min="1" max="1000" step="1" defaultValue={targetEok} required/><span>억원</span></span></label><p className="form-help">예시 현재 나이 만 40세 · 기준 연도 2026년. 목표 변경은 이 화면에서만 유지되며, 소득 곡선을 다시 계산하지 않습니다.</p><Button variant="default" type="submit" className="primary-button full-width">예시 목표에 적용 <ArrowRight size={16}/></Button></form>}
      {modal === 'family' && authMode === 'web' ? <GoogleSheetPanel onChanged={local.refresh}/> : modal === 'family' && <><p className="modal-lead">각자의 자산을 존중하고,<br/>우리의 목표는 함께.</p>{family ? <div className="family-members">{(['me', 'partner'] as const).map(key => family[key] && <div key={key}><span className={`member-avatar ${key === 'partner' ? 'partner' : ''}`}>{family[key]!.name.slice(0, 1)}</span><span><strong>{family[key]!.name} · {personRole(family[key]!.role)}</strong><small>{family[key]!.age == null ? '나이 미입력' : `현재 만 ${family[key]!.age}세`} · {key === 'me' ? '나' : '배우자'}</small></span></div>)}</div> : <p>아직 가족 정보가 없습니다. 내 나이와 가족 역할부터 알려주세요.</p>}<Button variant="default" className="primary-button full-width" onClick={() => setModal('profile')}>내 정보 · 배우자 정보 {family ? '수정' : '입력'} <Pencil size={15}/></Button><div className="info-note"><Users size={18}/><p>현재 이 컴퓨터에서 관리하는 가족 정보입니다. 별도 로그인·초대·기기 간 공유는 준비 중입니다.</p></div></>}
      {modal === 'import' && <RegisterModal family={family} asset={editingAsset} owner={owner} page={page} onSaved={saved} onProfile={() => setModal('profile')}/>}
      {modal === 'sheets' && <GoogleSheetPanel onChanged={local.refresh}/>}
      {modal === 'manual' && <AssetForm shared={fullFeatures ? undefined : local.writeContext} family={family} asset={editingAsset} owner={owner} parent={parentAccount} onSaved={asset => saved(`${asset.name} ${money(asset.amount)}을 저장했어요.`)}/>}
      {modal === 'profile' && !fullFeatures ? <GoogleSheetPanel onChanged={local.refresh} initialTab="data"/> : modal === 'profile' && <ProfileForm family={family} onSaved={() => { setIsDemo(false); saved('입력한 정보를 저장했어요.') }}/>}
      {modal === 'delete' && editingAsset && <DeleteAsset shared={fullFeatures ? undefined : local.writeContext} asset={editingAsset} onDeleted={() => saved('자산을 삭제했어요.')} onCancel={() => setModal(null)}/>}
      {modal === 'strategy' && <><StrategyStack strategies={strategies} selected={strategyId} onSelect={setStrategyId}/><div className="strategy-examples">{strategy.examples.map(example => <div key={example.assetClass}><span><i style={{ background: classInfo[example.assetClass]?.color }}/>{strategy.labels[example.assetClass] ?? classInfo[example.assetClass]?.label}</span><p>{example.name ? <>예) {example.name}<small>{example.ticker}</small></> : '종목 선택 확인 전'}</p></div>)}</div><p className="form-help">사용자가 정한 최신 규칙을 읽어 표시합니다. 여러 유형이 묶인 자산군의 예시 종목 하나가 전체 구성을 대표하지는 않습니다.</p><p className="disclaimer">종목명과 코드는 2026년 10월 기준 규칙에 담긴 예시이며 추천이 아닙니다. 매수 전 거래 증권사에서 확인해 주세요. 비교 선택은 실제 계좌 전략을 변경하지 않습니다.</p><Button variant="default" className="primary-button full-width" onClick={() => { setModal(null); go('rebalance') }}>목표와 현재 비율 비교 <ArrowRight size={16}/></Button></>}
      {modal === 'house' && <><div className="soft-icon big"><House size={30}/></div><p className="modal-lead">다음 집으로 가는 길도,<br/>함께 계획해요.</p><div className="detail-list"><div><span>현재 집 · 선택한 소유 지분</span><strong>{display(snapshot.property)}</strong></div><div><span>등록한 전체 대출 · 주택 연결 전</span><strong>{display(snapshot.debt)}</strong></div><div><span>현금 주머니</span><strong>{display(snapshot.cash)}</strong></div></div><p className="form-help">{isDemo ? '위 금액은 예시입니다.' : '위 금액은 직접 등록한 금액입니다.'} 목표 집 가격·이사 비용·목표일을 넣어 필요한 저축액을 계산하는 기능은 준비 중이에요.</p><Button variant="outline" className="secondary-button full-width" onClick={() => { setModal(null); openAssets('property') }}>{isDemo ? '예시 부동산 자산 보기' : '등록한 부동산 보기'} <ArrowRight size={16}/></Button></>}
      {modal === 'tax' && <><div className="soft-icon big"><FileText size={30}/></div><p className="modal-lead">잘 모으는 것만큼,<br/>잘 받는 것도 중요하니까.</p><p>연금 종류와 수령 시점, 본인의 조건을 반영해 세금과 실수령액을 비교하는 화면을 준비하고 있어요.</p><div className="info-note"><Info size={18}/><p>세금 계산은 아직 연결되지 않았습니다. 예시 금액을 세후 예상액으로 표시하지 않아요.</p></div><Button variant="outline" className="secondary-button full-width" onClick={() => { setModal(null); go('pension') }}>먼저 은퇴 계획 살펴보기 <ArrowRight size={16}/></Button></>}
      {modal === 'notifications' && <><p>현재 알림은 예시 데이터에서 보여주는 안내입니다.</p><button className="notification-detail" onClick={() => { setModal(null); go('rebalance') }}><RefreshCw size={20}/><span><strong>정해 둔 비율과 비교해 보세요</strong><small>예시 연금 자산의 배분 확인</small></span><ChevronRight size={18}/></button><button className="notification-detail" onClick={() => { setModal(null); go('pension') }}><CalendarDays size={20}/><span><strong>함께 바라는 은퇴의 모습</strong><small>목표 은퇴 나이와 자산 확인</small></span><ChevronRight size={18}/></button></>}
    </Modal>}
    {selectedAsset && <Modal title={selectedAsset.name} onClose={() => setSelectedAsset(null)}><span className="demo-badge"><span/>{isDemo ? '예시 자산' : '직접 등록'}</span><div className="detail-list"><div><span>소유자</span><strong>{assetOwnerLabel(selectedAsset.owner)}</strong></div><div><span>계좌</span><strong>{selectedAsset.account}</strong></div><div><span>자산군</span><strong>{classInfo[selectedAsset.assetClass].label}</strong></div><div><span>평가 금액</span><strong>{display(selectedAsset.amount)}</strong></div><div><span>기준일</span><strong>{selectedAsset.as_of ?? AS_OF}</strong></div></div><p className="form-help">{isDemo ? '화면 검수용 가상 자산입니다.' : '직접 등록한 금액이며 현재가 자동 조회와 연결되어 있지 않습니다.'}</p>{!isDemo && <div className="button-row"><Button variant="outline" className="secondary-button" onClick={() => { editAmount(selectedAsset) }}><Pencil size={15}/>수정하기</Button><Button variant="destructive" className="danger-button" onClick={() => { setEditingAsset(selectedAsset); setSelectedAsset(null); setModal('delete') }}><Trash2 size={15}/>삭제하기</Button></div>}</Modal>}
    {toast && <div className="toast" role="status"><Check size={17}/>{toast}</div>}
  </div>
}
