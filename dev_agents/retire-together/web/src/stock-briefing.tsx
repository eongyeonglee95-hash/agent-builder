import { useEffect, useRef, useState } from 'react'
import { Printer, RefreshCw } from 'lucide-react'
import { Button } from './components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './components/ui/dialog'
import { api } from './local-data'
import type { Owner } from './model'
import type { HoldingsData } from './holdings'
import './stock-account-report.css'

type BriefReport = {
  created_at: string; owner: Owner; basis_dates: string[]; outdated: boolean; scope_names: string[]; total_positions: number
  analysis: { headline: string; summary: string; findings: { topic: string; title: string; explanation: string; counterpoint: string; status: string; source_ids: number[]; as_of: string | null }[]; next_checks: string[] }
  sources: { id: number; title: string; url: string }[]
}
const owners = { together: '부부 전체', me: '나', partner: '배우자' }
function ReportBody({ report }: { report: BriefReport }) {
  return <article className="sq-report-paper">
    <p className="sq-report-date">작성 {new Date(report.created_at).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })}<br/>잔고 기준 {report.basis_dates.join(' / ') || '미확인'} · {owners[report.owner]}</p>
    {report.outdated && <p className="sq-report-notice">작성 후 잔고가 달라졌어요. 새 분석으로 갱신해 주세요.</p>}
    <div className="sq-report-conclusion"><h3>{report.analysis.headline}</h3><p>{report.analysis.summary}</p></div>
    {report.analysis.findings.map(f => <section className="sq-report-finding" key={f.topic}>
      <div className="sq-report-topic"><h3>{f.topic}</h3><span>{f.status}</span></div>
      <h4>{f.title}</h4><p>{f.explanation}</p><p className="sq-report-counter">{f.counterpoint}</p>
      {(f.as_of || f.source_ids.length > 0) && <div className="sq-report-sources">{f.as_of && <span>자료 기준 {f.as_of}</span>}{f.source_ids.map(id => { const source = report.sources.find(s => s.id === id); return source ? <a key={id} href={source.url} target="_blank" rel="noopener noreferrer" title={source.title}>{new URL(source.url).hostname.replace(/^www\./, '')}</a> : null })}</div>}
    </section>)}
    <section className="sq-report-finding"><h3>다음 확인사항</h3><ul>{report.analysis.next_checks.map(q => <li key={q}>{q}</li>)}</ul></section>
    <footer className="sq-report-foot">공개 자료 조사 · {report.scope_names.length}/{report.total_positions}종목{report.total_positions > report.scope_names.length ? ' · 평가액 상위 종목 우선' : ''}<br/>{report.scope_names.join(' · ')}</footer>
  </article>
}

export function StockBriefing({ data, hidden, owner }: { data: HoldingsData | null; hidden: boolean; owner: Owner }) {
  const [report, setReport] = useState<BriefReport | null>(null)
  const [busy, setBusy] = useState<'load' | 'generate' | null>(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const pending = useRef<AbortController | null>(null)
  const canGenerate = !!data?.holdings.length && !hidden
  const load = async (generate: boolean) => {
    pending.current?.abort()
    const controller = new AbortController(); pending.current = controller
    setBusy(generate ? 'generate' : 'load'); setError('')
    try {
      const result = await api<{ report: BriefReport | null }>(`/stock-brief-report?owner=${owner}`, generate ? 'POST' : 'GET', undefined, controller.signal)
      if (!controller.signal.aborted) setReport(result.report)
    } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : '보고서를 불러오지 못했어요.') }
    finally { if (!controller.signal.aborted) setBusy(null) }
  }
  useEffect(() => {
    pending.current?.abort(); setReport(null); setError(''); setBusy(null); setOpen(false)
    if (!hidden && data) void load(false)
    return () => pending.current?.abort()
    // A fresh holdings response also rechecks whether the saved report is outdated.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner, data, hidden])
  const visible = !hidden && report?.owner === owner ? report : null
  return <section className="sq-briefing" aria-label="AI 계좌 보고서">
    <header className="sq-briefing-heading"><h2>AI 계좌 보고서</h2><div className="sq-report-actions"><Button size="sm" variant="outline" disabled={!canGenerate || !!busy} onClick={() => load(true)}><RefreshCw size={14}/>{busy === 'generate' ? '분석 중…' : '새 분석'}</Button><Button size="sm" variant="ghost" disabled={!visible} onClick={() => setOpen(true)}><Printer size={14}/>PDF 저장</Button></div></header>
    {busy && <p role="status">{busy === 'generate' ? '공개 실적·기관 공시를 확인해 핵심 내용을 정리하고 있어요.' : '최근 보고서를 불러오는 중…'}</p>}
    {error && <p role="alert">{error} <Button variant="link" size="sm" onClick={() => load(false)}>저장본 다시 조회</Button></p>}
    {hidden ? <p>금액 숨김 상태에서는 계좌 보고서도 숨깁니다.</p> : visible ? <ReportBody report={visible}/> : !busy && !error ? <div className="sq-report-empty"><p>{data?.holdings.length ? '아직 생성한 보고서가 없어요. 새 분석을 누르면 보유 종목의 가치·기관 수급·확인할 사항을 정리해요.' : '주식 잔고를 등록하면 계좌 보고서를 만들 수 있어요.'}</p><small>생성한 보고서는 다음 방문에도 바로 표시됩니다.</small></div> : null}
    <Dialog open={open && !!visible} onOpenChange={setOpen}><DialogContent className="stock-account-report sq-report-print"><DialogTitle>AI 계좌 보고서</DialogTitle><DialogDescription>일반계좌 주식 · 공개 자료와 등록 잔고 기준</DialogDescription><div className="sar-toolbar"><Button variant="outline" onClick={() => window.print()}><Printer size={15}/>인쇄 / PDF 저장</Button></div>{visible && <ReportBody report={visible}/>}</DialogContent></Dialog>
  </section>
}
