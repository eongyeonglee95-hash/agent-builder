import { useState } from 'react'
import { Button } from './components/ui/button'
import { api } from './local-data'
import './presentation.css'
export const presentationSheet = 'https://docs.google.com/spreadsheets/d/1U-BUfiXHKzTTnMGJsXaFUBtnz_G2mQFKtYvUhDN-Kw8/edit'
export function PresentationBar() {
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  return <div className="presentation-bar" role="region" aria-label="시연 모드"><strong>시연 모드</strong><span>가상 데이터 · AI는 예시 결과 · 변경은 이번 시연에만 적용</span><a href={presentationSheet} target="_blank" rel="noreferrer">시연용 시트</a><Button variant="outline" size="sm" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{await api('/presentation/reset','POST',{});location.reload()}catch(e){setError((e as Error).message);setBusy(false)}}}>{busy?'초기화 중…':'시연 초기화'}</Button>{error&&<span role="alert">{error}</span>}</div>
}
export function PresentationLaunch() {
  const url=new URL(location.href);url.port='8811';url.pathname='/';url.search='?presentation=1';url.hash='property'
  return <a className="presentation-launch" href={url.href} target="_blank" rel="noopener noreferrer">회사 시연 화면 열기 ↗</a>
}
