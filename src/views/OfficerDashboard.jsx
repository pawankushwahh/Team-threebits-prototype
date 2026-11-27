import { useMemo, useState } from 'react'
import { Activity, Siren, Merge, UserCheck, Gauge, Search, Filter, Mic, MessageSquare, Globe, Camera, MessageCircle, Link2, Clock, CircleCheck } from 'lucide-react'
import { useStore, useMetrics } from '../state/store.jsx'
import { DEPT_FILTERS, PRIORITIES, STATUSES, DEPARTMENTS } from '../data/departments.js'
import { PriorityBadge, StatusBadge, DeptChip, ConfidenceBar, Card, timeAgo, useNow, slaRemaining } from '../components/ui.jsx'
import { formatLocation } from '../engine/triageEngine.js'
import TicketDrawer from './officer/TicketDrawer.jsx'

const CHANNEL_ICON = { Voice: Mic, Text: MessageSquare, Web: Globe, Photo: Camera, WhatsApp: MessageCircle }

function Kpi({ icon: Icon, label, value, sub, tone }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700', red: 'bg-red-100 text-red-700', fuchsia: 'bg-fuchsia-100 text-fuchsia-700',
    amber: 'bg-amber-100 text-amber-800', indigo: 'bg-indigo-100 text-indigo-700',
  }
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div>
          <div className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900">{value}</div>
        </div>
        <div className={`grid h-9 w-9 place-items-center rounded-lg ${tones[tone]}`}><Icon className="h-5 w-5" /></div>
      </div>
      <div className="mt-1 text-xs text-slate-500">{sub}</div>
    </Card>
  )
}

function Seg({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-1">
      {options.map((o) => (
        <button key={o.key} onClick={() => onChange(o.key)}
          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${value === o.key ? 'bg-navy text-white shadow' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}>
          {o.label}{o.count != null && <span className={`ml-1 ${value === o.key ? 'text-slate-300' : 'text-slate-400'}`}>{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

export default function OfficerDashboard() {
  const { state, dispatch } = useStore()
  const m = useMetrics()
  const now = useNow(30000)
  const [dept, setDept] = useState('ALL')
  const [prio, setPrio] = useState('ALL')
  const [status, setStatus] = useState('ACTIVE')
  const [q, setQ] = useState('')

  const rows = useMemo(() => {
    const match = DEPT_FILTERS.find((d) => d.key === dept)?.match
    const query = q.trim().toLowerCase()
    return state.tickets
      .filter((t) => !match || match.includes(t.department))
      .filter((t) => prio === 'ALL' || t.priority === prio)
      .filter((t) => (status === 'ALL' ? true : status === 'ACTIVE' ? t.status !== 'Resolved' : t.status === status))
      .filter((t) => !query || [t.id, t.originalText, t.summary, t.location.localityName, t.clusterId, DEPARTMENTS[t.department].short].join(' ').toLowerCase().includes(query))
      .sort((a, b) => (a.status === 'Resolved') - (b.status === 'Resolved') || PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority) || new Date(b.createdAt) - new Date(a.createdAt))
  }, [state.tickets, dept, prio, status, q])

  const statusOpts = [
    { key: 'ACTIVE', label: 'Active' },
    ...STATUSES.map((s) => ({ key: s, label: s, count: state.tickets.filter((t) => t.status === s).length })),
    { key: 'ALL', label: 'All' },
  ]
  const selected = state.tickets.find((t) => t.id === state.selectedTicketId)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Officer Command & Triage Dashboard</h1>
          <p className="text-xs text-slate-500">Lucknow district · all channels · live AI-routed queue</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500"><span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> Live · updates as citizens submit</div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Kpi icon={Activity} tone="slate" label="Total active tickets" value={m.active} sub={`${m.total} received today`} />
        <Kpi icon={Siren} tone="red" label="P0 critical alerts" value={m.p0} sub="4-hour SLA · safety first" />
        <Kpi icon={Merge} tone="fuchsia" label="Duplicates auto-clustered" value={m.saved} sub={`${m.clusteredTickets} tickets merged into ${m.clusterCount} incidents`} />
        <Kpi icon={UserCheck} tone="amber" label="Pending HITL reviews" value={m.hitl} sub="Confidence below 75% gate" />
        <Kpi icon={Gauge} tone="indigo" label="Avg routing confidence" value={`${m.avgConfidence}%`} sub="Across all AI-routed tickets" />
      </div>

      <Card className="p-3.5 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500"><Filter className="h-3.5 w-3.5" /> Filters</div>
          <div className="relative ml-auto w-full sm:w-72">
            <Search className="absolute left-2.5 top-2 h-4 w-4 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ticket, locality, text…"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
        </div>
        <div className="grid gap-2.5 xl:grid-cols-[auto_1fr] xl:items-center">
          <span className="text-[11px] font-semibold text-slate-500 w-20">Department</span>
          <Seg value={dept} onChange={setDept} options={DEPT_FILTERS.map((d) => ({ key: d.key, label: d.label }))} />
          <span className="text-[11px] font-semibold text-slate-500 w-20">Priority</span>
          <Seg value={prio} onChange={setPrio} options={[{ key: 'ALL', label: 'All' }, ...PRIORITIES.map((p) => ({ key: p, label: p, count: state.tickets.filter((t) => t.priority === p && t.status !== 'Resolved').length }))]} />
          <span className="text-[11px] font-semibold text-slate-500 w-20">Status</span>
          <Seg value={status} onChange={setStatus} options={statusOpts} />
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-sm">
            <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Ticket</th>
                <th className="px-3 py-2.5">Citizen grievance · AI summary</th>
                <th className="px-3 py-2.5">Location</th>
                <th className="px-3 py-2.5">Department</th>
                <th className="px-3 py-2.5">Priority</th>
                <th className="px-3 py-2.5">AI confidence</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">SLA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((t) => {
                const Ch = CHANNEL_ICON[t.channel] || MessageSquare
                const sla = slaRemaining(t, now)
                const flash = state.flash.includes(t.id)
                return (
                  <tr key={`${t.id}-${flash ? 'f' : 'n'}`} onClick={() => dispatch({ type: 'SELECT_TICKET', id: t.id })}
                    className={`cursor-pointer align-top transition hover:bg-indigo-50/40 ${flash ? 'animate-flash' : ''} ${t.id === state.selectedTicketId ? 'bg-indigo-50/60' : ''} ${t.status === 'Resolved' ? 'opacity-60' : ''}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {t.priority === 'P0' && t.status !== 'Resolved' && <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />}
                        <span className="font-mono text-[12.5px] font-bold text-slate-900">{t.id}</span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500"><Ch className="h-3 w-3" /> {t.channel} · {timeAgo(t.createdAt, now)}</div>
                      {t.clusterId && <span className="mt-1 inline-block rounded bg-fuchsia-600 px-1.5 py-0.5 text-[10px] font-bold text-white">{t.clusterId}</span>}
                    </td>
                    <td className="max-w-[360px] px-3 py-3">
                      <div className="truncate font-medium text-slate-900" title={t.originalText}>{t.originalText}</div>
                      <div className="mt-0.5 line-clamp-2 text-xs text-slate-500">{t.summary}</div>
                    </td>
                    <td className="px-3 py-3 text-xs">
                      <div className="font-semibold text-slate-800">{formatLocation(t.location, { short: true })}</div>
                      <div className="text-slate-500">{t.location.ward || '—'}{t.location.type === 'rural' ? ' · Rural' : ''}</div>
                    </td>
                    <td className="px-3 py-3">
                      <DeptChip dept={t.department} />
                      {t.linked.length > 0 && (
                        <div className="mt-1 flex items-center gap-1 text-[10.5px] text-sky-700"><Link2 className="h-3 w-3" />{t.role === 'Primary' ? `Primary · +${t.linked.length} linked` : `Linked to ${t.parentTicketId}`}</div>
                      )}
                    </td>
                    <td className="px-3 py-3"><PriorityBadge p={t.priority} /></td>
                    <td className="px-3 py-3">
                      <ConfidenceBar value={t.confidence} compact />
                      {t.humanVerified && <div className="mt-1 flex items-center gap-1 text-[10.5px] text-emerald-700"><CircleCheck className="h-3 w-3" /> Human verified</div>}
                    </td>
                    <td className="px-3 py-3"><StatusBadge status={t.status} /></td>
                    <td className="px-3 py-3 text-xs">
                      {t.status === 'Resolved' ? <span className="text-green-700 font-semibold">Closed</span> : (
                        <span className={`flex items-center gap-1 font-semibold ${sla.breached ? 'text-red-600' : sla.urgent ? 'text-orange-600' : 'text-slate-600'}`}><Clock className="h-3 w-3" />{sla.text}</span>
                      )}
                      <div className="text-slate-400">{t.slaHours}h target</div>
                    </td>
                  </tr>
                )
              })}
              {!rows.length && (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-sm text-slate-500">No tickets match these filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-100 bg-slate-50 px-4 py-2 text-xs text-slate-500">Showing {rows.length} of {state.tickets.length} tickets · sorted by priority, then most recent · click any row for the Explainable Officer Brief</div>
      </Card>

      {selected && <TicketDrawer ticket={selected} onClose={() => dispatch({ type: 'SELECT_TICKET', id: null })} />}
    </div>
  )
}
