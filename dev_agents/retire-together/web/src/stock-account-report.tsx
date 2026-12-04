import { useEffect, useRef, useState } from 'react'
import { FileText, Printer } from 'lucide-react'
import { Button } from './components/ui/button'
import { Input } from './components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './components/ui/dialog'
import { api } from './local-data'
import type { Owner } from './model'
import type { HoldingsData } from './holdings'
import './stock-account-report.css'

type Position = { id: string; name: string; ticker: string | null; value: number; weight: number; rows: number; cost_known: number; pnl: number | null; return_rate: number | null }
type Evidence = {
  coverage: { rows: number; cost_known: number; cost_coverage_pct: number }
  concentration: { top_name: string; top_weight: number | null; top_three_weight: number | null; positions: number }
  performance: { known_cost_return_rate: number | null; complete: boolean }
  scenario: { name: string; assumed_drop_pct: number; portfolio_change_pct: number | null; assumption: string }
  basis: { dates: string[]; undated_accounts: number; stale_accounts: number; price_basis: string }
  missing: string[]
}
type Report = { created_at: string; owner: Owner; ai_error: string | null; analysis: null | { headline: string; summary: string; findings: { title: string; kind: 'fact' | 'interpretation' | 'missing'; explanation: string; evidence_ids: string[]; next_step: string }[]; questions: string[] }; facts: { total_value: number; known_cost: number | null; known_pnl: number | null; positions: Position[]; classifications: { name: string; value: number; weight: number }[]; loss_drivers: string[]; gain_drivers: string[]; scenario_amount: number; evidence: Evidence } }
const won = (n: number | null) => n == null ? '미확인' : `${n.toLocaleString('ko-KR')}원`
const pct = (n: number | null) => n == null ? '미확인' : `${n.toFixed(2)}%`
const owners = { together: '부부 전체', me: '나', partner: '배우자' }
const kinds = { fact: '사실', interpretation: '조건부 해석', missing: '판단 보류' }

function evidenceText(report: Report, key: string) {
  const e = report.facts.evidence
  const labels: Record<string, string> = {
    coverage: `매입금액 확인 ${e.coverage.cost_known}/${e.coverage.rows}개 보유 내역 · 평가액 기준 ${pct(e.coverage.cost_coverage_pct)}`,
    concentration: `최대 종목 ${e.concentration.top_name} ${pct(e.concentration.top_weight)} · 상위 3종목 ${pct(e.concentration.top_three_weight)}`,
    performance: `매입 확인분 평가수익률 ${pct(e.performance.known_cost_return_rate)}${e.performance.complete ? '' : ' · 일부 내역 기준'}`,
    positions: '아래 종목별 평가액·비중·손익 표',
    classification: report.facts.classifications.map(c => `${c.name} ${pct(c.weight)}`).join(' · '),
    scenario: `${e.scenario.name} ${e.scenario.assumed_drop_pct}% 하락 가정 → 전체 ${pct(e.scenario.portfolio_change_pct)}`,
    basis: `${e.basis.price_basis} · ${e.basis.dates.join(' / ') || '기준일 미확인'}`,
    missing: '아래 판단에 필요한 자료 항목',
  }
  return labels[key] ?? key
}

export function StockAccountReport({ owner, data, hidden }: { owner: Owner; data: HoldingsData | null; hidden: boolean }) {
  const [open, setOpen] = useState(false)
  const [report, setReport] = useState<Report | null>(null)
  const [busy, setBusy] = useState<'facts' | 'ai' | null>(null)
  const [error, setError] = useState('')
  const [shock, setShock] = useState('10')
  const pending = useRef<AbortController | null>(null)
  useEffect(() => {
    pending.current?.abort(); setReport(null); setOpen(false); setBusy(null); setError('')
    return () => pending.current?.abort()
  }, [owner, data, hidden])
  const load = async (ai: boolean) => {
    pending.current?.abort()
    const controller = new AbortController(); pending.current = controller
    setBusy(ai ? 'ai' : 'facts'); setError('')
    try {
      const next = await api<Report>(`/stock-account-report${ai ? '/analyze' : ''}?owner=${owner}&shock_pct=${Number(shock)}`, ai ? 'POST' : 'GET', undefined, controller.signal)
      if (!controller.signal.aborted) setReport(next)
    } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : '보고서를 불러오지 못했어요.') }
    finally { if (!controller.signal.aborted) setBusy(null) }
  }
  const close = (value: boolean) => { setOpen(value); if (!value) { pending.current?.abort(); setBusy(null) } }
  const valid = shock.trim() !== '' && Number.isFinite(Number(shock)) && Number(shock) >= 0 && Number(shock) <= 100
  const e = report?.facts.evidence
  return <>
    <div className="sar-launch"><p>집중도·손익 기여·가정 변화를 보고서로 확인해요.</p><Button disabled={!data?.holdings.length || hidden} onClick={() => { setOpen(true); if (!report) void load(false) }}><FileText size={16}/>계좌 분석 보고서</Button></div>
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="stock-account-report" aria-describedby="stock-report-scope">
        <header><DialogTitle>주식계좌 분석 보고서</DialogTitle><DialogDescription id="stock-report-scope">{owners[owner]} · 일반계좌 주식 · 예수금·연금 제외</DialogDescription></header>
        <div className="sar-toolbar"><Button variant="outline" size="sm" disabled={!!busy || !valid} onClick={() => load(true)}>{busy === 'ai' ? 'AI 해석 중…' : report?.analysis ? 'AI 해석 갱신' : 'AI 해석 추가'}</Button><Button variant="outline" size="sm" disabled={!report || !!busy} onClick={() => window.print()}><Printer size={15}/>인쇄 / PDF 저장</Button></div>
        {busy && <p className="sar-status" role="status">{busy === 'ai' ? '계산된 근거로 주요 발견과 확인할 사항을 정리하고 있어요.' : '등록 잔고로 보고서를 계산하고 있어요.'}</p>}
        {error && <p role="alert">{error} <Button variant="link" size="sm" onClick={() => load(false)}>다시 불러오기</Button></p>}
        {report && e && <article>
          <p className="sar-basis">잔고 기준 {e.basis.dates.join(' / ') || '미확인'} · 시세 미반영<br/>작성 {new Date(report.created_at).toLocaleString('ko-KR')}</p>
          {(e.basis.stale_accounts > 0 || e.basis.undated_accounts > 0 || e.basis.dates.length > 1) && <p className="sar-notice">{e.basis.stale_accounts > 0 && `오래된 잔고 ${e.basis.stale_accounts}개 계좌. `}{e.basis.undated_accounts > 0 && `기준일 미확인 ${e.basis.undated_accounts}개 계좌. `}{e.basis.dates.length > 1 && '서로 다른 기준일의 잔고를 합산했습니다.'}</p>}
          {report.analysis && <div className="sar-conclusion"><h2>{report.analysis.headline}</h2><p>{report.analysis.summary}</p></div>}
          <dl className="sar-metrics"><div><dt>주식 평가액</dt><dd>{won(report.facts.total_value)}</dd></div><div><dt>{e.performance.complete ? '매입 대비 평가손익' : '매입 확인분 평가손익'}</dt><dd>{won(report.facts.known_pnl)}</dd><small>{pct(e.performance.known_cost_return_rate)}</small></div><div><dt>상위 3종목 비중</dt><dd>{pct(e.concentration.top_three_weight)}</dd></div></dl>
          <p className="sar-basis">{evidenceText(report, 'coverage')} · 실현손익·배당·수수료·세금 제외</p>
          {report.ai_error && <p role="alert" className="sar-notice">{report.ai_error} 계산 결과는 계속 확인할 수 있어요.</p>}
          {report.analysis && <section className="sar-section"><h2>주요 발견 · AI 해석</h2>{report.analysis.findings.map((f, i) => <div className="sar-finding" key={i}><h3><span>{kinds[f.kind]}</span>{f.title}</h3><p>{f.explanation}</p><p><strong>다음 확인</strong> {f.next_step}</p><ul className="sar-evidence">{f.evidence_ids.map(id => <li key={id}>근거 · {evidenceText(report, id)}</li>)}</ul></div>)}</section>}
          <section className="sar-section"><h2>보유 구성과 손익</h2><p className="sar-basis">같은 티커는 계좌 간 합산 · 티커가 없으면 같은 이름끼리 합산 · 비중순</p>
            <div className="sar-table-wrap"><table><thead><tr><th>종목</th><th>평가액 / 비중</th><th>평가손익 / 수익률</th></tr></thead><tbody>{report.facts.positions.map(p => <tr key={p.id}><th scope="row">{p.name}<small>{p.ticker}{report.facts.loss_drivers.includes(p.id) ? ' · 손실 기여 상위' : report.facts.gain_drivers.includes(p.id) ? ' · 이익 기여 상위' : ''}</small></th><td data-label="평가액 / 비중">{won(p.value)}<small>{pct(p.weight)}</small></td><td data-label="평가손익 / 수익률">{won(p.pnl)}<small>{pct(p.return_rate)}</small></td></tr>)}</tbody></table></div>
            <p className="sar-basis">종목별 손익·순위는 매입금액이 모두 확인된 종목만 표시해요. 상단 손익은 매입 확인 내역의 합계이며, 손익 기여는 금액 기준입니다.</p>
          </section>
          <section className="sar-section"><h2>등록 분류 비중</h2><ul className="sar-classifications">{report.facts.classifications.map(c => <li key={c.name}><span>{c.name}</span><strong>{pct(c.weight)}</strong></li>)}</ul><p className="sar-basis">등록된 분류 기준이며 실제 업종·통화 노출을 뜻하지 않습니다.</p></section>
          <section className="sar-section"><h2>가장 큰 보유 종목이 하락한다면</h2><form className="sar-scenario-form" onSubmit={event => { event.preventDefault(); if (valid) void load(false) }}><label>{e.scenario.name} 하락 가정 <Input aria-label="가정 하락률" type="number" min="0" max="100" step="1" value={shock} onChange={event => setShock(event.target.value)}/>%</label><Button variant="outline" size="sm" disabled={!!busy || !valid}>가정 적용</Button></form>
            <p className="sar-scenario-result">적용된 가정 {e.scenario.assumed_drop_pct}% 하락 → 전체 평가액 변화 <strong>{won(report.facts.scenario_amount)} ({pct(e.scenario.portfolio_change_pct)})</strong></p><p className="sar-basis">다른 종목·환율·보유수량은 그대로라는 가정입니다. 예상 수익률이나 가격 전망이 아닙니다.</p>
          </section>
          <section className="sar-section"><h2>판단에 필요한 자료</h2><ul>{e.missing.map(item => <li key={item}>{item}</li>)}</ul>{report.analysis?.questions.length ? <><h3>내가 정할 것</h3><ul>{report.analysis.questions.map(q => <li key={q}>{q}</li>)}</ul></> : null}</section>
          <footer className="sar-foot">계산: 등록 잔고 기준 · AI 해석: 종목명·비중·수익률 등 계산 근거 사용, 계좌명·보유금액 제외</footer>
        </article>}
      </DialogContent>
    </Dialog>
  </>
}
