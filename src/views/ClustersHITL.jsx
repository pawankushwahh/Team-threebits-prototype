import { useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Merge, UserCheck, ChevronDown, Send, MapPin, Users, TrendingUp, CheckCircle2, Loader2, MessageCircle, X, ExternalLink, Inbox,
  MoreHorizontal, Eye, Clock, ShieldCheck,
} from 'lucide-react'
import { useStore } from '../state/store.jsx'
import { DEPARTMENTS, DEPT_KEYS } from '../data/departments.js'
import { formatLocation, CONFIDENCE_THRESHOLD } from '../engine/triageEngine.js'
import { PriorityBadge, StatusBadge, DeptChip, timeAgo, formatClock, useNow } from '../components/ui.jsx'
import { Avatar, Badge, Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Menu, PageHeader, Select, Tabs, cx } from '../components/kit.jsx'

function bulkMessage(cluster) {
  const d = DEPARTMENTS[cluster.department]
  const sla = cluster.priority === 'P0' ? '4 ghante' : cluster.priority === 'P1' ? '24 ghante' : '3 din'
  return `Namaskar 🙏 Aapki shikayat (${cluster.id}: ${formatLocation(cluster.location, { short: true })}) ke sambandh mein — ${d.hi} ki team mauke par kaarya kar rahi hai. Anumanit samadhan samay: ${sla}. Asuvidha ke liye khed hai. — SamadhanAI, Lucknow`
}

function BulkDialog({ cluster, citizens, onClose, onSent }) {
  const [text, setText] = useState(bulkMessage(cluster))
  const [sent, setSent] = useState(-1)
  const sending = sent >= 0 && sent < citizens.length

  const start = () => {
    setSent(0)
    citizens.forEach((_, i) => setTimeout(() => {
      setSent(i + 1)
      if (i === citizens.length - 1) setTimeout(() => onSent(text), 500)
    }, 450 * (i + 1)))
  }

  return createPortal(
    <div className="themed fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true" onClick={sending ? undefined : onClose}>
      <div className="w-full max-w-lg animate-fadeup rounded-xl border bg-background shadow-lg" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 p-6 pb-4">
          <div className="space-y-1.5">
            <h3 className="text-lg font-semibold leading-none tracking-tight">Send Hindi update</h3>
            <p className="text-sm text-muted-foreground">One message to all {citizens.length} citizens linked to {cluster.id}, by SMS and WhatsApp (simulated).</p>
          </div>
          <Button variant="ghost" size="icon" disabled={sending} onClick={onClose} aria-label="Close"><X /></Button>
        </div>
        <div className="space-y-4 px-6">
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} disabled={sent >= 0}
            className="w-full rounded-md border border-input bg-background p-3 text-sm leading-relaxed shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/30 disabled:opacity-70" />
          <div className="divide-y rounded-lg border">
            {citizens.map((c, i) => (
              <div key={c.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                <Avatar name={c.citizen.name} className="h-7 w-7 text-[10px]" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{c.citizen.name}</div>
                  <div className="font-mono text-xs text-muted-foreground">{c.citizen.phone} · {c.id}</div>
                </div>
                {sent > i ? <Badge variant="success"><CheckCircle2 /> Delivered</Badge>
                  : sent === i ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    : <Badge variant="secondary">Queued</Badge>}
              </div>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 p-6 pt-5">
          <Button variant="outline" disabled={sending} onClick={onClose}>Cancel</Button>
          <Button disabled={sent >= 0 || !text.trim()} onClick={start}><Send /> Send to {citizens.length} citizens</Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

function ClusterCard({ cluster, now }) {
  const { state, dispatch, toast } = useStore()
  const [open, setOpen] = useState(true)
  const [dialog, setDialog] = useState(false)
  const members = cluster.ticketIds.map((id) => state.tickets.find((t) => t.id === id)).filter(Boolean)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
  const resolved = cluster.resolved
  const lead = members[members.length - 1]

  return (
    <Card className={cx('overflow-hidden', cluster.priority === 'P0' && !resolved && 'border-red-500/40 ring-1 ring-red-500/20', resolved && 'opacity-70')}>
      <CardHeader className="pb-4" action={(
        <div className="flex items-center gap-1">
          <Button size="sm" variant="outline" disabled={resolved} onClick={() => setDialog(true)}><Send /> <span className="hidden sm:inline">Send Hindi update</span><span className="sm:hidden">Update</span></Button>
          <Menu items={[
            { heading: cluster.id },
            { label: 'Open latest report', icon: Eye, onClick: () => lead && dispatch({ type: 'SET_VIEW', view: 'officer', ticketId: lead.id }) },
            { label: 'Resolve incident', icon: CheckCircle2, disabled: resolved || !lead, onClick: () => { dispatch({ type: 'RESOLVE', id: lead.id }); toast(`${cluster.id} resolved — ${members.length} citizen reports closed`, 'green') } },
          ]} trigger={<Button variant="ghost" size="icon" aria-label="Incident actions"><MoreHorizontal /></Button>} />
          <Button variant="ghost" size="icon" onClick={() => setOpen((o) => !o)} aria-label={open ? 'Collapse' : 'Expand'}>
            <ChevronDown className={cx('transition-transform', open && 'rotate-180')} />
          </Button>
        </div>
      )}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-medium text-muted-foreground">{cluster.id}</span>
          <PriorityBadge p={cluster.priority} />
          {cluster.escalated && !resolved && <Badge variant="danger"><TrendingUp /> Auto-escalated</Badge>}
          {resolved && <Badge variant="success"><CheckCircle2 /> Resolved</Badge>}
        </div>
        <CardTitle className="pt-1 text-base">{cluster.title}</CardTitle>
        <CardDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /><span className="font-medium text-foreground">{members.length}</span> linked reports</span>
          <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{formatLocation(cluster.location, { short: true })} · {cluster.location.ward}</span>
          <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />Last report {timeAgo(cluster.lastReportAt, now)}</span>
          <DeptChip dept={cluster.department} size="xs" />
        </CardDescription>
      </CardHeader>

      {open && (
        <div className="divide-y border-t">
          {members.map((t, i) => (
            <button key={t.id} onClick={() => dispatch({ type: 'SET_VIEW', view: 'officer', ticketId: t.id })}
              className={cx('flex w-full items-start gap-3 px-5 py-3 text-left transition-colors hover:bg-muted/50', state.flash.includes(t.id) && 'animate-flash')}>
              <Avatar name={t.citizen.name} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                  <span className="font-medium">{t.citizen.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">{t.id}</span>
                  {i === 0 && <Badge variant="secondary" className="py-0 text-[10px]">First report</Badge>}
                </div>
                <p className="mt-0.5 text-sm text-muted-foreground">“{t.originalText}”</p>
                <div className="mt-1 text-xs text-muted-foreground/80">{formatClock(t.createdAt)} · {timeAgo(t.createdAt, now)} · {t.channel} · {t.language}</div>
              </div>
              <StatusBadge status={t.status} />
            </button>
          ))}
        </div>
      )}
      {open && cluster.updates?.length > 0 && (
        <CardFooter className="flex-col items-stretch gap-2 bg-muted/30 py-3">
          {cluster.updates.map((u, i) => (
            <div key={i} className="flex gap-2 text-xs">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="text-muted-foreground"><span className="font-medium text-foreground">{formatClock(u.at)} · sent to {u.recipients} citizens</span> — {u.message}</span>
            </div>
          ))}
        </CardFooter>
      )}
      {dialog && (
        <BulkDialog cluster={cluster} citizens={members} onClose={() => setDialog(false)}
          onSent={(message) => {
            dispatch({ type: 'BULK_UPDATE', clusterId: cluster.id, message })
            toast(`Hindi update delivered to ${members.length} citizens of ${cluster.id}`, 'fuchsia')
            setDialog(false)
          }} />
      )}
    </Card>
  )
}

function HitlCard({ ticket: t, now }) {
  const { dispatch, toast } = useStore()
  const [override, setOverride] = useState('')
  const decide = (dept) => {
    dispatch({ type: 'HITL_DECIDE', id: t.id, dept })
    toast(`${t.id} ${dept === t.candidates[0]?.dept ? 'confirmed' : 'overridden'} → ${DEPARTMENTS[dept].short} · moved to live routed queue`, 'amber')
  }
  const why = t.reasoning.filter((r) => !/gate/.test(r)).slice(0, 4)

  return (
    <Card className="animate-fadeup overflow-hidden">
      <div className="grid md:grid-cols-[1fr_320px]">
        <div className="p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-medium">{t.id}</span>
            <PriorityBadge p={t.priority} />
            <Badge variant="warning">{t.confidence}% confidence · below {CONFIDENCE_THRESHOLD}%</Badge>
            {t.role === 'Linked' && <Badge variant="secondary">Linked to {t.parentTicketId}</Badge>}
            <span className="ml-auto text-xs text-muted-foreground">{timeAgo(t.createdAt, now)} · {t.channel}</span>
          </div>
          <blockquote className="mt-3 border-l-2 border-brand pl-3 text-[15px] leading-relaxed">{t.originalText}</blockquote>
          <p className="mt-3 text-sm text-muted-foreground">{t.summary}</p>
          <div className="mt-4 text-xs font-medium text-muted-foreground">Why the AI is unsure</div>
          <ul className="mt-1.5 space-y-1">
            {why.map((r, i) => <li key={i} className="flex gap-2 text-sm text-muted-foreground"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted-foreground/60" />{r}</li>)}
          </ul>
          {t.linked.length > 0 && <div className="mt-3 text-xs text-muted-foreground">Linked {t.linked.join(', ')} was routed independently.</div>}
        </div>
        <div className="flex flex-col border-t bg-muted/30 p-5 md:border-l md:border-t-0">
          <div className="text-sm font-medium">Top candidate departments</div>
          <div className="mt-3 space-y-3">
            {t.candidates.map((c, i) => (
              <div key={c.dept}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className={i === 0 ? 'font-medium' : 'text-muted-foreground'}>{DEPARTMENTS[c.dept].short}</span>
                  <span className="font-mono text-xs tabular-nums">{c.p}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className={cx('h-full rounded-full transition-all duration-700', i === 0 ? 'bg-primary' : 'bg-muted-foreground/40')} style={{ width: `${c.p}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 grid gap-2">
            {t.candidates.map((c, i) => (
              <Button key={c.dept} variant={i === 0 ? 'default' : 'outline'} size="sm" onClick={() => decide(c.dept)}>
                <UserCheck /> {i === 0 ? 'Confirm' : 'Assign'} {DEPARTMENTS[c.dept].short}
              </Button>
            ))}
            <div className="flex gap-2">
              <Select label="Override department" value={override} onChange={setOverride} className="min-w-0 flex-1"
                options={[{ key: '', label: 'Override to…' }, ...DEPT_KEYS.filter((k) => !t.candidates.some((c) => c.dept === k)).map((k) => ({ key: k, label: DEPARTMENTS[k].short }))]} />
              <Button size="sm" variant="secondary" disabled={!override} onClick={() => decide(override)}>Route</Button>
            </div>
            <Button variant="ghost" size="xs" className="mt-1 text-muted-foreground" onClick={() => dispatch({ type: 'SET_VIEW', view: 'officer', ticketId: t.id })}>
              Open full brief <ExternalLink />
            </Button>
          </div>
        </div>
      </div>
    </Card>
  )
}

export default function ClustersHITL() {
  const { state, dispatch } = useStore()
  const now = useNow(30000)
  const tab = state.clustersTab
  const hitl = state.tickets.filter((t) => t.status === 'HITL Pending').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  const clusters = [...state.clusters].sort((a, b) => (a.resolved ? 1 : 0) - (b.resolved ? 1 : 0) || new Date(b.lastReportAt) - new Date(a.lastReportAt))
  const merged = state.clusters.reduce((s, c) => s + c.ticketIds.length, 0)
  const live = state.clusters.filter((c) => !c.resolved).length
  const decided = state.tickets.filter((t) => t.humanVerified && t.reasoning.some((r) => r.startsWith('HITL'))).length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clusters & HITL"
        description="Repeated reports of the same problem become one incident. Tickets the AI is unsure about wait for a human decision (HITL: human-in-the-loop)."
        actions={<Tabs value={tab} onChange={(k) => dispatch({ type: 'SET_CLUSTERS_TAB', tab: k })}
          options={[{ key: 'clusters', label: 'Incident clusters', icon: Merge, count: live }, { key: 'hitl', label: 'Human review', icon: UserCheck, count: hitl.length }]} />}
      />

      {/* divided metric strip */}
      <Card className="grid grid-cols-2 divide-x divide-y sm:grid-cols-4 sm:divide-y-0">
        {(tab === 'clusters'
          ? [['Citizen reports merged', merged], ['Parent incidents', state.clusters.length], ['Field dispatches avoided', merged - state.clusters.length], ['Open incidents', live]]
          : [['Awaiting review', hitl.length], ['Confidence gate', `${CONFIDENCE_THRESHOLD}%`], ['Decided this session', decided], ['Auto-routed instead', state.tickets.filter((t) => t.status !== 'HITL Pending' && !t.humanVerified).length]]
        ).map(([l, v]) => (
          <div key={l} className="px-5 py-4">
            <div className="text-xs text-muted-foreground">{l}</div>
            <div className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">{v}</div>
          </div>
        ))}
      </Card>

      {tab === 'clusters' ? (
        <div className="space-y-4">
          {clusters.map((c) => <ClusterCard key={c.id} cluster={c} now={now} />)}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border bg-card px-4 py-3 text-sm">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <p className="text-muted-foreground">Tickets below the <span className="font-medium text-foreground">{CONFIDENCE_THRESHOLD}% confidence gate</span> are never auto-routed. Confirm or override with one click and the ticket moves straight into the live routed queue, with your decision recorded in its audit trail.</p>
          </div>
          {hitl.length ? hitl.map((t) => <HitlCard key={t.id} ticket={t} now={now} />) : (
            <Card>
              <CardContent className="grid place-items-center py-16 text-center">
                <div className="grid h-12 w-12 place-items-center rounded-full bg-muted"><Inbox className="h-6 w-6 text-muted-foreground" /></div>
                <h3 className="mt-4 font-semibold">Review queue is clear</h3>
                <p className="mt-1 max-w-sm text-sm text-muted-foreground">Run demo scenario 4 (“Ambiguous → HITL”) in Citizen Intake to see a low-confidence ticket land here.</p>
                <Button variant="outline" size="sm" className="mt-4" onClick={() => dispatch({ type: 'RUN_SCENARIO', id: 'hitl' })}><MessageCircle /> Run scenario 4</Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
