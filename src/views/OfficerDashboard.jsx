import { useEffect, useMemo, useState } from 'react'
import {
  Activity, Siren, Merge, UserCheck, Gauge, Search, Mic, MessageSquare, Globe, Camera, MessageCircle, Link2, Clock,
  CircleCheck, MoreHorizontal, Eye, Send, Shuffle, CheckCircle2, Download, Plus, ArrowUpRight, ArrowDownRight, X, ChevronLeft, ChevronRight,
} from 'lucide-react'
import { useStore, useMetrics } from '../state/store.jsx'
import { DEPT_FILTERS, PRIORITIES, STATUSES, DEPARTMENTS, PRIORITY_META } from '../data/departments.js'
import { PriorityBadge, StatusBadge, DeptChip, ConfidenceBar, timeAgo, useNow, slaRemaining } from '../components/ui.jsx'
import {
  Badge, Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Checkbox, Menu, PageHeader, Select, Tabs,
  Sparkline, BarChart, cx,
} from '../components/kit.jsx'
import { formatLocation } from '../engine/triageEngine.js'
import TicketDrawer from './officer/TicketDrawer.jsx'

const CHANNEL_ICON = { Voice: Mic, Text: MessageSquare, Web: Globe, Photo: Camera, WhatsApp: MessageCircle }
const PAGE_SIZE = 10
const HOUR = 3600e3

const PRIORITY_BAR = { P0: 'bg-red-500', P1: 'bg-orange-500', P2: 'bg-yellow-400', P3: 'bg-slate-400' }

// Hourly buckets over the last `hours`, ending now.
function hourly(tickets, hours, now, pick = () => true) {
  const start = now - hours * HOUR
  const out = Array.from({ length: hours }, () => 0)
  tickets.forEach((t) => {
    const at = new Date(t.createdAt).getTime()
    if (at < start || at > now || !pick(t)) return
    out[Math.min(hours - 1, Math.floor((at - start) / HOUR))] += 1
  })
  return out
}

function Trend({ value, lowerIsBetter = false, suffix = 'this session' }) {
  if (!value) return <span className="text-xs text-muted-foreground">No change {suffix}</span>
  const up = value > 0
  const good = lowerIsBetter ? !up : up
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <Badge variant={good ? 'success' : 'danger'} className="px-1.5">
        {up ? <ArrowUpRight /> : <ArrowDownRight />}{up ? '+' : ''}{value}
      </Badge>
      {suffix}
    </span>
  )
}

const TILE = {
  blue: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  red: 'bg-red-500/10 text-red-600 dark:text-red-400',
  green: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  yellow: 'bg-yellow-400/20 text-yellow-700 dark:text-yellow-300',
}

function StatCard({ icon: Icon, tone = 'blue', label, value, footer, children, className }) {
  return (
    <Card className={cx('flex flex-col overflow-hidden', className)}>
      <div className="flex items-start justify-between gap-2 px-4 pt-4 sm:px-5">
        <span className="text-[13px] font-medium leading-snug text-muted-foreground sm:text-sm">{label}</span>
        <span className={cx('grid h-7 w-7 shrink-0 place-items-center rounded-md', TILE[tone])}><Icon className="h-4 w-4" /></span>
      </div>
      <div className="px-4 pt-1.5 text-[26px] sm:px-5 sm:text-[28px] font-semibold leading-tight tracking-tight tabular-nums">{value}</div>
      <div className="px-4 pb-4 pt-1 sm:px-5">{footer}</div>
      {children}
    </Card>
  )
}

function exportCsv(rows) {
  const cols = ['id', 'createdAt', 'channel', 'language', 'department', 'priority', 'status', 'confidence', 'locality', 'ward', 'clusterId', 'originalText', 'summary']
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = [cols.join(',')].concat(rows.map((t) => [
    t.id, t.createdAt, t.channel, t.language, DEPARTMENTS[t.department].short, t.priority, t.status, t.confidence,
    t.location.localityName || '', t.location.ward || '', t.clusterId || '', t.originalText, t.summary,
  ].map(esc).join(',')))
  const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `samadhanai-tickets-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function OfficerDashboard() {
  const { state, dispatch, toast } = useStore()
  const m = useMetrics()
  const now = useNow(30000)
  const [dept, setDept] = useState('ALL')
  const [prio, setPrio] = useState('ALL')
  const [status, setStatus] = useState('ACTIVE')
  const [q, setQ] = useState('')
  const [range, setRange] = useState('12')
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState(() => new Set())

  // ── derived data ──
  const sessionNew = state.tickets.filter((t) => new Date(t.createdAt).getTime() >= state.sessionStart)
  const sessionP0 = sessionNew.filter((t) => t.priority === 'P0' && t.status !== 'Resolved').length
  const sessionHitl = sessionNew.filter((t) => t.status === 'HITL Pending').length
  const slaRisk = state.tickets.filter((t) => t.priority === 'P0' && t.status !== 'Resolved' && slaRemaining(t, now).urgent).length
  const intake12 = hourly(state.tickets, 12, now)
  const hours = Number(range)
  const rangeLabels = Array.from({ length: hours }, (_, i) => new Date(now - (hours - 1 - i) * HOUR).toLocaleTimeString('en-IN', { hour: 'numeric', hour12: true }).replace(' ', '').toLowerCase())
  const series = [
    { key: 'unique', label: 'New issues', color: 'var(--chart-1)', values: hourly(state.tickets, hours, now, (t) => !t.clusterId || state.clusters.find((c) => c.id === t.clusterId)?.ticketIds[0] === t.id) },
    { key: 'dupes', label: 'Duplicates merged', color: 'var(--chart-2)', values: hourly(state.tickets, hours, now, (t) => t.clusterId && state.clusters.find((c) => c.id === t.clusterId)?.ticketIds[0] !== t.id) },
  ]
  const rangeTotal = series.reduce((s, se) => s + se.values.reduce((a, b) => a + b, 0), 0)

  const deptRows = Object.values(DEPARTMENTS).map((d) => {
    const ts = state.tickets.filter((t) => t.department === d.key && t.status !== 'Resolved')
    return { d, total: ts.length, byP: PRIORITIES.map((p) => ts.filter((t) => t.priority === p).length) }
  }).filter((r) => r.total > 0).sort((a, b) => b.total - a.total)
  const deptMax = Math.max(1, ...deptRows.map((r) => r.total))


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

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  useEffect(() => { setPage(0) }, [dept, prio, status, q])
  useEffect(() => { if (page > pages - 1) setPage(pages - 1) }, [page, pages])
  // Drop selections that no longer exist (e.g. after reset).
  useEffect(() => {
    setSelected((s) => {
      const ids = new Set(state.tickets.map((t) => t.id))
      const next = new Set([...s].filter((id) => ids.has(id)))
      return next.size === s.size ? s : next
    })
  }, [state.tickets])

  const pageRows = rows.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)
  const allOnPage = pageRows.length > 0 && pageRows.every((t) => selected.has(t.id))
  const someOnPage = pageRows.some((t) => selected.has(t.id))
  const toggle = (id, on) => setSelected((s) => { const n = new Set(s); on ? n.add(id) : n.delete(id); return n })
  const togglePage = (on) => setSelected((s) => { const n = new Set(s); pageRows.forEach((t) => (on ? n.add(t.id) : n.delete(t.id))); return n })
  const selTickets = state.tickets.filter((t) => selected.has(t.id))

  const statusOpts = [
    { key: 'ACTIVE', label: 'Active', count: m.active },
    ...STATUSES.map((s) => ({ key: s, label: s === 'HITL Pending' ? 'Needs review' : s, count: state.tickets.filter((t) => t.status === s).length })),
    { key: 'ALL', label: 'All', count: state.tickets.length },
  ]

  // ── actions ──
  const approve = (t) => {
    dispatch({ type: 'APPROVE', id: t.id })
    toast(`${t.id} approved & dispatched to ${DEPARTMENTS[t.department].short}`, 'teal')
  }
  const resolve = (t) => {
    dispatch({ type: 'RESOLVE', id: t.id })
    toast(t.clusterId ? `${t.clusterId} resolved — all linked reports closed` : `${t.id} marked resolved`, 'green')
  }
  const bulkApprove = () => {
    const ok = selTickets.filter((t) => t.status === 'Routed' || t.status === 'Clustered')
    const hitl = selTickets.filter((t) => t.status === 'HITL Pending').length
    ok.forEach((t) => dispatch({ type: 'APPROVE', id: t.id }))
    toast(`${ok.length} ticket${ok.length === 1 ? '' : 's'} dispatched${hitl ? ` · ${hitl} skipped (need HITL review first)` : ''}`, 'teal')
    setSelected(new Set())
  }
  const bulkResolve = () => {
    const open = selTickets.filter((t) => t.status !== 'Resolved')
    open.forEach((t) => dispatch({ type: 'RESOLVE', id: t.id }))
    toast(`${open.length} ticket${open.length === 1 ? '' : 's'} marked resolved`, 'green')
    setSelected(new Set())
  }

  const selectedTicket = state.tickets.find((t) => t.id === state.selectedTicketId)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Officer Command"
        description="Lucknow district · all intake channels · AI-routed queue, updating live"
        actions={(
          <>
            <Button variant="outline" size="sm" onClick={() => { exportCsv(rows); toast(`Exported ${rows.length} tickets as CSV`, 'slate') }}><Download /> Export CSV</Button>
            <Button size="sm" onClick={() => dispatch({ type: 'SET_VIEW', view: 'citizen' })}><Plus /> New intake</Button>
          </>
        )}
      />

      {/* ── KPI stat cards ── */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-6 min-[1440px]:grid-cols-5">
        <StatCard className="lg:col-span-2 min-[1440px]:col-span-1" icon={Activity} label="Active tickets" value={m.active} footer={<Trend value={sessionNew.length} />}>
          <Sparkline data={intake12} color="var(--chart-1)" height={36} className="mt-auto" />
        </StatCard>
        <StatCard className="lg:col-span-2 min-[1440px]:col-span-1" icon={Siren} tone="red" label="P0 critical" value={<span className={m.p0 ? 'text-red-600 dark:text-red-400' : ''}>{m.p0}</span>}
          footer={<Trend value={sessionP0} lowerIsBetter />}>
          <CardFooter className="mt-auto gap-2 bg-muted/40 py-2.5 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" /> {slaRisk ? <span className="font-medium text-red-600 dark:text-red-400">{slaRisk} within 2h of SLA</span> : '4-hour SLA · none at risk'}
          </CardFooter>
        </StatCard>
        <StatCard className="lg:col-span-2 min-[1440px]:col-span-1" icon={Merge} tone="green" label="Duplicates merged" value={m.saved}
          footer={<span className="text-xs text-muted-foreground">{m.clusteredTickets} reports → {m.clusterCount} incidents</span>}>
          <div className="mt-auto px-5 pb-4">
            <div className="flex h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="bg-chart-1" style={{ width: `${((m.total - m.clusteredTickets) / Math.max(1, m.total)) * 100}%` }} />
              <div className="bg-chart-2" style={{ width: `${(m.clusteredTickets / Math.max(1, m.total)) * 100}%` }} />
            </div>
            <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground"><span>Unique</span><span>Merged</span></div>
          </div>
        </StatCard>
        <StatCard className="lg:col-span-3 min-[1440px]:col-span-1" icon={UserCheck} tone="yellow" label="Needs human review" value={m.hitl} footer={<Trend value={sessionHitl} lowerIsBetter />}>
          <CardFooter className="mt-auto justify-between bg-muted/40 py-2 text-xs">
            <span className="hidden text-muted-foreground sm:inline">HITL · below 75% confidence</span>
            <button onClick={() => dispatch({ type: 'SET_VIEW', view: 'clusters', tab: 'hitl' })} className="font-medium text-foreground underline-offset-4 hover:underline">Review queue</button>
          </CardFooter>
        </StatCard>
        <StatCard icon={Gauge} tone="green" label="Avg. AI confidence" value={`${m.avgConfidence}%`}
          footer={<Badge variant={m.avgConfidence >= 75 ? 'success' : 'warning'}>{m.avgConfidence >= 75 ? 'Above' : 'Below'} 75% gate</Badge>}
          className="col-span-2 lg:col-span-3 min-[1440px]:col-span-1">
          <div className="mt-auto px-5 pb-4">
            <div className="flex gap-[3px]">
              {Array.from({ length: 20 }, (_, i) => (
                <span key={i} className={cx('h-5 flex-1 rounded-[2px]', i < Math.round(m.avgConfidence / 5) ? (i >= 15 ? 'bg-emerald-500' : 'bg-primary/70') : 'bg-muted')} />
              ))}
            </div>
            <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground"><span>0</span><span>gate 75</span><span>100</span></div>
          </div>
        </StatCard>
      </div>

      {/* ── Charts ── */}
      <div className="grid gap-4 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader action={<Tabs size="sm" value={range} onChange={setRange} options={[{ key: '6', label: '6H' }, { key: '12', label: '12H' }, { key: '24', label: '24H' }]} />}>
            <CardTitle>Grievance intake</CardTitle>
            <CardDescription>{rangeTotal} reports in the last {hours} hours, split into new issues and duplicates of an existing incident</CardDescription>
          </CardHeader>
          <CardContent className="pb-3">
            <BarChart series={series} labels={rangeLabels} height={230} />
          </CardContent>
          <CardFooter className="gap-4 text-xs text-muted-foreground">
            {series.map((se) => (
              <span key={se.key} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: `hsl(${se.color})` }} />{se.label}</span>
            ))}
            <span className="ml-auto hidden sm:inline">Hover a bar for details</span>
          </CardFooter>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Open load by department</CardTitle>
            <CardDescription>Active tickets, stacked by priority</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {deptRows.map(({ d, total, byP }) => (
              <button key={d.key} onClick={() => setDept(DEPT_FILTERS.find((f) => f.match?.includes(d.key))?.key || 'ALL')} className="group block w-full text-left">
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium group-hover:underline group-hover:underline-offset-4">{d.short}</span>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">{total}</span>
                </div>
                <div className="flex h-2 overflow-hidden rounded-full bg-muted" style={{ width: `${Math.max(12, (total / deptMax) * 100)}%` }}>
                  {byP.map((n, i) => n > 0 && <div key={i} className={PRIORITY_BAR[PRIORITIES[i]]} style={{ width: `${(n / total) * 100}%` }} title={`${PRIORITIES[i]}: ${n}`} />)}
                </div>
              </button>
            ))}
          </CardContent>
          <CardFooter className="flex-wrap gap-3 text-xs text-muted-foreground">
            {PRIORITIES.map((p) => <span key={p} className="flex items-center gap-1.5"><span className={cx('h-2.5 w-2.5 rounded-sm', PRIORITY_BAR[p])} />{PRIORITY_META[p].label}</span>)}
          </CardFooter>
        </Card>
      </div>

      {/* ── Ticket table ── */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle>Ticket queue</CardTitle>
          <CardDescription>Most urgent first. Click any row to see the original complaint and why the AI routed it there.</CardDescription>
        </CardHeader>

        {/* toolbar */}
        <div className="flex flex-wrap items-center gap-2 border-y bg-muted/30 px-5 py-3">
          {selected.size > 0 ? (
            <div className="flex w-full flex-wrap items-center gap-2 animate-fadeup">
              <span className="text-sm font-medium">{selected.size} selected</span>
              <span className="mx-1 h-4 w-px bg-border" />
              <Button size="sm" onClick={bulkApprove}><Send /> Approve & dispatch</Button>
              <Button size="sm" variant="outline" onClick={bulkResolve}><CheckCircle2 /> Mark resolved</Button>
              <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setSelected(new Set())}><X /> Clear</Button>
            </div>
          ) : (
            <>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-2.5 top-2 h-4 w-4 text-muted-foreground" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tickets…"
                  className="h-8 w-full rounded-md border border-input bg-background pl-8 pr-3 text-sm shadow-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30" />
              </div>
              <Select label="Department" value={dept} onChange={setDept} className="w-40" options={DEPT_FILTERS.map((d) => ({ key: d.key, label: d.key === 'ALL' ? 'All departments' : d.label }))} />
              <Select label="Priority" value={prio} onChange={setPrio} className="w-32" options={[{ key: 'ALL', label: 'All priorities' }, ...PRIORITIES.map((p) => ({ key: p, label: PRIORITY_META[p].label }))]} />
              {(dept !== 'ALL' || prio !== 'ALL' || q) && (
                <Button size="sm" variant="ghost" onClick={() => { setDept('ALL'); setPrio('ALL'); setQ('') }}>Reset <X /></Button>
              )}
              <Tabs size="sm" className="lg:ml-auto" value={status} onChange={setStatus} options={statusOpts} />
            </>
          )}
        </div>

        <div className="relative overflow-x-auto scroll-thin">
          <table className="w-full min-w-[920px] text-sm">
            <thead>
              <tr className="border-b text-left text-xs font-medium text-muted-foreground">
                <th className="w-10 py-2.5 pl-5 pr-2"><Checkbox label="Select all on page" checked={allOnPage} indeterminate={!allOnPage && someOnPage} onChange={togglePage} /></th>
                <th className="px-2 py-2.5 font-medium">Ticket</th>
                <th className="px-2 py-2.5 font-medium">Issue &amp; location</th>
                <th className="px-2 py-2.5 font-medium">Department</th>
                <th className="px-2 py-2.5 font-medium">Priority</th>
                <th className="hidden px-2 py-2.5 font-medium lg:table-cell">Confidence</th>
                <th className="px-2 py-2.5 font-medium">Status</th>
                <th className="hidden px-2 py-2.5 font-medium xl:table-cell">SLA</th>
                <th className="w-12 py-2.5 pl-2 pr-5"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((t) => {
                const Ch = CHANNEL_ICON[t.channel] || MessageSquare
                const sla = slaRemaining(t, now)
                const flash = state.flash.includes(t.id)
                const isSel = selected.has(t.id)
                return (
                  <tr key={`${t.id}-${flash ? 'f' : 'n'}`} onClick={() => dispatch({ type: 'SELECT_TICKET', id: t.id })}
                    data-state={isSel ? 'selected' : undefined}
                    className={cx('cursor-pointer border-b align-top transition-colors last:border-0 hover:bg-muted/50 data-[state=selected]:bg-muted',
                      flash && 'animate-flash', t.status === 'Resolved' && 'opacity-60')}>
                    <td className="py-3 pl-5 pr-2"><Checkbox label={`Select ${t.id}`} checked={isSel} onChange={(v) => toggle(t.id, v)} /></td>
                    <td className="px-2 py-3">
                      <div className="flex items-center gap-1.5">
                        {t.priority === 'P0' && t.status !== 'Resolved' && <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />}
                        <span className="font-mono text-[13px] font-medium">{t.id}</span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><Ch className="h-3 w-3" />{t.channel} · {timeAgo(t.createdAt, now)}</div>
                    </td>
                    <td className="max-w-[360px] px-2 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-medium">{t.intentLabel}</span>
                        {t.clusterId && <Badge variant="info" className="py-0 text-[10px]">{t.clusterId}</Badge>}
                      </div>
                      <div className="mt-0.5 truncate text-xs text-muted-foreground">
                        {formatLocation(t.location, { short: true })}{t.location.localityName && t.location.ward ? ` · ${t.location.ward}` : ''}
                      </div>
                      <div className="mt-0.5 truncate text-xs italic text-muted-foreground/80" title={t.originalText}>“{t.originalText}”</div>
                    </td>
                    <td className="px-2 py-3">
                      <DeptChip dept={t.department} />
                      {t.linked.length > 0 && (
                        <div className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground"><Link2 className="h-3 w-3" />{t.role === 'Primary' ? `+${t.linked.length} linked` : `↳ ${t.parentTicketId}`}</div>
                      )}
                    </td>
                    <td className="px-2 py-3"><PriorityBadge p={t.priority} /></td>
                    <td className="hidden px-2 py-3 lg:table-cell">
                      <ConfidenceBar value={t.confidence} compact />
                      {t.humanVerified && <div className="mt-1 flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400"><CircleCheck className="h-3 w-3" /> Verified</div>}
                    </td>
                    <td className="px-2 py-3"><StatusBadge status={t.status} /></td>
                    <td className="hidden px-2 py-3 text-xs xl:table-cell">
                      {t.status === 'Resolved' ? <span className="text-muted-foreground">Closed</span> : (
                        <span className={cx('font-mono font-medium tabular-nums', sla.breached ? 'text-red-600 dark:text-red-400' : sla.urgent ? 'text-orange-600 dark:text-orange-400' : 'text-foreground')}>{sla.text}</span>
                      )}
                      <div className="text-muted-foreground">{t.slaHours}h target</div>
                    </td>
                    <td className="py-2.5 pl-2 pr-5 text-right">
                      <Menu
                        items={[
                          { heading: t.id },
                          { label: 'Open officer brief', icon: Eye, onClick: () => dispatch({ type: 'SELECT_TICKET', id: t.id }) },
                          { label: 'Approve & dispatch', icon: Send, disabled: !(t.status === 'Routed' || t.status === 'Clustered'), onClick: () => approve(t) },
                          { label: t.status === 'HITL Pending' ? 'Review in HITL queue' : 'Reassign…', icon: Shuffle, onClick: () => (t.status === 'HITL Pending' ? dispatch({ type: 'SET_VIEW', view: 'clusters', tab: 'hitl' }) : dispatch({ type: 'SELECT_TICKET', id: t.id })) },
                          'separator',
                          { label: 'Mark resolved', icon: CheckCircle2, disabled: t.status === 'Resolved', onClick: () => resolve(t) },
                        ]}
                        trigger={<Button variant="ghost" size="icon" aria-label={`Actions for ${t.id}`}><MoreHorizontal /></Button>}
                      />
                    </td>
                  </tr>
                )
              })}
              {!pageRows.length && (
                <tr><td colSpan={9} className="px-5 py-14 text-center text-sm text-muted-foreground">No tickets match these filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <CardFooter className="flex-wrap justify-between gap-3 text-muted-foreground">
          <span className="text-xs sm:text-sm">{selected.size} of {rows.length} row(s) selected.</span>
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-foreground sm:text-sm">Page {page + 1} of {pages}</span>
            <div className="flex gap-1">
              <Button variant="outline" size="icon" disabled={page === 0} onClick={() => setPage((p) => p - 1)} aria-label="Previous page"><ChevronLeft /></Button>
              <Button variant="outline" size="icon" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)} aria-label="Next page"><ChevronRight /></Button>
            </div>
          </div>
        </CardFooter>
      </Card>

      {selectedTicket && <TicketDrawer ticket={selectedTicket} onClose={() => dispatch({ type: 'SELECT_TICKET', id: null })} />}
    </div>
  )
}
