import { useEffect, useState } from 'react'
import { DEPARTMENTS, PRIORITY_META, STATUS_META } from '../data/departments.js'

export function PriorityBadge({ p, soft = false, className = '' }) {
  const m = PRIORITY_META[p] || PRIORITY_META.P3
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset whitespace-nowrap tabular-nums ${soft ? m.soft : m.badge} ${className}`}>
      {p === 'P0' && <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />}
      {soft ? m.label : p}
    </span>
  )
}

const STATUS_DOT = {
  Routed: 'bg-blue-600', Clustered: 'bg-sky-400', 'HITL Pending': 'bg-yellow-500', Dispatched: 'bg-teal-500', Resolved: 'bg-emerald-500',
}
// shadcn-style outline status badge: neutral border, coloured dot, text label always present.
export function StatusBadge({ status }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border bg-background px-2 py-0.5 text-xs font-medium text-foreground">
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status] || STATUS_DOT.Routed}`} />
      {status}
    </span>
  )
}

export function DeptChip({ dept, size = 'sm', full = false }) {
  const d = DEPARTMENTS[dept]
  if (!d) return null
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border bg-background font-medium text-foreground ${size === 'xs' ? 'px-1.5 py-0 text-[10px]' : 'px-2 py-0.5 text-xs'}`}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${d.bar}`} />
      {full ? d.name : d.short}
    </span>
  )
}

export function ConfidenceBar({ value, compact = false }) {
  const low = value < 75
  return (
    <div className={`flex items-center gap-2 ${compact ? 'w-24' : 'w-full'}`}>
      <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
        <div className={`h-full rounded-full ${low ? 'bg-amber-500' : 'bg-primary'}`} style={{ width: `${value}%` }} />
        <div className="absolute top-0 h-full w-px bg-muted-foreground/50" style={{ left: '75%' }} />
      </div>
      <span className={`w-9 text-right font-mono text-xs font-medium tabular-nums ${low ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'}`}>{value}%</span>
    </div>
  )
}

export function ProbBar({ dept, p, highlight }) {
  const d = DEPARTMENTS[dept]
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className={`font-semibold ${highlight ? 'text-slate-900' : 'text-slate-600'}`}>{d?.short || dept}</span>
        <span className="tabular-nums font-semibold text-slate-700">{p}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className={`h-full rounded-full transition-all duration-700 ${d?.bar || 'bg-slate-500'}`} style={{ width: `${p}%` }} />
      </div>
    </div>
  )
}

export function Card({ className = '', children }) {
  return <div className={`rounded-xl bg-card text-card-foreground ring-1 ring-border ${className}`}>{children}</div>
}

export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(t)
  }, [intervalMs])
  return now
}

export function timeAgo(iso, now = Date.now()) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000))
  if (s < 45) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ${m % 60}m ago`
  return `${Math.floor(h / 24)}d ago`
}

export function slaRemaining(ticket, now = Date.now()) {
  const due = new Date(ticket.createdAt).getTime() + ticket.slaHours * 3600e3
  const mins = Math.round((due - now) / 60000)
  if (mins <= 0) return { text: `Breached ${Math.abs(Math.round(mins / 60))}h`, breached: true }
  if (mins < 120) return { text: `${mins}m left`, urgent: true }
  return { text: `${Math.floor(mins / 60)}h left`, urgent: false }
}

export function formatClock(iso) {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

export const channelLabel = { Text: 'Text', Voice: 'Voice', Web: 'Web', WhatsApp: 'WhatsApp', Photo: 'Photo' }
