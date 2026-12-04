import { useEffect, useState } from 'react'
import { api } from '../local-data'
import type { Monthly } from './types'

type Series = { id: string; unavailable_months: string[]; areas: { area: number; monthly: Monthly[] }[] }
type Batch = { configured: boolean; months: string[]; series: Series[]; baseline: { monthly: Monthly[]; unavailable_months: string[] } | null }
type State = { key: string; batches: Batch[]; completed: number; loading: boolean; error: boolean; configured: boolean | null }

// Recent months arrive first; changing period/home cancels the old sequence.
export function useComparisonHistory(owner: string, homeId: string, months: string[], revision: number, enabled: boolean) {
  const key = `${owner}:${homeId}:${months[0]}:${months.at(-1)}:${revision}`
  const [state, setState] = useState<State>({ key: '', batches: [], completed: 0, loading: true, error: false, configured: null })
  const start = months[0], end = months.at(-1)!, count = months.length
  useEffect(() => {
    const controller = new AbortController()
    const initial: State = { key, batches: [], completed: 0, loading: enabled, error: false, configured: null }
    setState(initial)
    if (!enabled) return
    let active = true
    const read = async () => {
      const all: Batch[] = []
      for (let remaining = count; remaining > 0; remaining -= 12) {
        const stop = new Date(`${end}-01T12:00:00`)
        stop.setMonth(stop.getMonth() - (count - remaining))
        const begin = new Date(stop); begin.setMonth(begin.getMonth() - Math.min(12, remaining) + 1)
        const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        const query = new URLSearchParams({ owner, home_id: homeId, start: ym(begin), end: ym(stop) })
        const timer = window.setTimeout(() => controller.abort(), 120000)
        try {
          const batch = await api<Batch>(`/property-move/history?${query}`, 'GET', undefined, controller.signal)
          if (!active) return
          all.push(batch)
          setState({ key, batches: [...all], completed: count - remaining + Math.min(12, remaining), loading: batch.configured && remaining > 12, error: false, configured: batch.configured })
          if (!batch.configured) break
        } catch {
          if (active) setState(old => ({ ...old, loading: false, error: true }))
          break
        } finally { clearTimeout(timer) }
      }
    }
    void read()
    return () => { active = false; controller.abort() }
  }, [key, owner, homeId, start, end, count, enabled])
  const current = state.key === key ? state : { key, batches: [], completed: 0, loading: true, error: false, configured: null }
  const monthly = (id: string, area?: number | null): Monthly[] => current.batches.flatMap(batch => id === 'baseline' ? batch.baseline?.monthly ?? [] : batch.series.find(s => s.id === id)?.areas.find(a => a.area === area)?.monthly ?? [])
  const covered = (id: string, month: string) => current.batches.some(batch => {
    const series = id === 'baseline' ? batch.baseline : batch.series.find(s => s.id === id)
    return batch.configured && batch.months.includes(month) && !!series && !series.unavailable_months.includes(month)
  })
  const incomplete = current.batches.some(b => b.series.some(s => s.unavailable_months.length > 0) || !!b.baseline?.unavailable_months.length)
  return { ...current, monthly, covered, incomplete }
}
