import { useState } from 'react'
import { Merge, UserCheck, ChevronDown, ChevronUp, Send, MapPin, Users, TrendingUp, CheckCircle2, Loader2, MessageCircle, X, ExternalLink, Inbox } from 'lucide-react'
import { useStore } from '../state/store.jsx'
import { DEPARTMENTS, DEPT_KEYS } from '../data/departments.js'
import { formatLocation, CONFIDENCE_THRESHOLD } from '../engine/triageEngine.js'
import { PriorityBadge, StatusBadge, DeptChip, ProbBar, Card, timeAgo, formatClock, useNow } from '../components/ui.jsx'

function bulkMessage(cluster) {
  const d = DEPARTMENTS[cluster.department]
  const sla = cluster.priority === 'P0' ? '4 ghante' : cluster.priority === 'P1' ? '24 ghante' : '3 din'
  return `Namaskar 🙏 Aapki shikayat (${cluster.id}: ${formatLocation(cluster.location, { short: true })}) ke sambandh mein — ${d.hi} ki team mauke par kaarya kar rahi hai. Anumanit samadhan samay: ${sla}. Asuvidha ke liye khed hai. — SamadhanAI, Lucknow`
}

function BulkModal({ cluster, citizens, onClose, onSent }) {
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

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4 backdrop-blur-sm" onClick={sending ? undefined : onClose}>
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl animate-fadeup" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="font-bold">Bulk Hindi update · {cluster.id}</h3>
            <p className="text-xs text-slate-500">One message to every citizen linked to this incident (SMS + WhatsApp, simulated)</p>
          </div>
          <button disabled={sending} onClick={onClose} className="rounded-lg p-1.5 hover:bg-slate-100 disabled:opacity-40"><X className="h-5 w-5" /></button>
        </div>
        <div className="space-y-3 p-5">
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} disabled={sent >= 0}
            className="w-full rounded-lg border border-slate-300 p-3 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-fuchsia-500 disabled:bg-slate-50" />
          <div className="space-y-1.5">
            {citizens.map((c, i) => (
              <div key={c.id} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-1.5 text-xs ring-1 ring-slate-200">
                <MessageCircle className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-semibold text-slate-700">{c.citizen.name}</span>
                <span className="text-slate-400">{c.citizen.phone}</span>
                <span className="font-mono text-slate-400">{c.id}</span>
                <span className="ml-auto">
                  {sent > i ? <span className="flex items-center gap-1 font-semibold text-green-700"><CheckCircle2 className="h-3.5 w-3.5" /> Delivered</span>
                    : sent === i ? <Loader2 className="h-3.5 w-3.5 animate-spin text-fuchsia-600" />
                      : <span className="text-slate-400">Queued</span>}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3">
          <button disabled={sending} onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40">Close</button>
          <button disabled={sent >= 0 || !text.trim()} onClick={start} className="flex items-center gap-1.5 rounded-lg bg-fuchsia-600 px-4 py-2 text-sm font-semibold text-white hover:bg-fuchsia-700 disabled:opacity-50">
            <Send className="h-4 w-4" /> Send to {citizens.length} citizens
          </button>
        </div>
      </div>
    </div>
  )
}

function ClusterCard({ cluster, now }) {
  const { state, dispatch, toast } = useStore()
  const [open, setOpen] = useState(true)
  const [modal, setModal] = useState(false)
  const members = cluster.ticketIds.map((id) => state.tickets.find((t) => t.id === id)).filter(Boolean)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
  const resolved = cluster.resolved

  return (
    <Card className={`overflow-hidden ${cluster.priority === 'P0' && !resolved ? 'ring-2 ring-red-500/40' : ''} ${resolved ? 'opacity-70' : ''}`}>
      <div className="flex flex-wrap items-start gap-3 p-4">
        <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${resolved ? 'bg-green-100 text-green-700' : 'bg-fuchsia-100 text-fuchsia-700'}`}>
          {resolved ? <CheckCircle2 className="h-6 w-6" /> : <Merge className="h-6 w-6" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-fuchsia-700">{cluster.id}</span>
            <PriorityBadge p={cluster.priority} />
            {cluster.escalated && !resolved && <span className="flex items-center gap-1 rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-700 ring-1 ring-red-200"><TrendingUp className="h-3 w-3" /> Auto-escalated</span>}
            {resolved && <span className="rounded bg-green-50 px-1.5 py-0.5 text-[10px] font-bold text-green-700 ring-1 ring-green-200">Resolved</span>}
          </div>
          <h3 className="mt-0.5 font-bold text-slate-900">{cluster.title}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /><b className="text-slate-800">{members.length}</b> linked citizen reports</span>
            <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{formatLocation(cluster.location, { short: true })} · {cluster.location.ward}</span>
            <DeptChip dept={cluster.department} size="xs" />
            <span>Last report {timeAgo(cluster.lastReportAt, now)}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button disabled={resolved} onClick={() => setModal(true)} className="flex items-center gap-1.5 rounded-lg bg-fuchsia-600 px-3 py-2 text-xs font-semibold text-white hover:bg-fuchsia-700 disabled:opacity-40">
            <Send className="h-3.5 w-3.5" /> Send Bulk Hindi Update to All {members.length} Citizens
          </button>
          <button onClick={() => setOpen((o) => !o)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">{open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</button>
        </div>
      </div>
      {open && (
        <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-3">
          <ol className="relative space-y-2 border-l-2 border-fuchsia-200 pl-4">
            {members.map((t, i) => (
              <li key={t.id} className="relative">
                <span className="absolute -left-[23px] top-2 h-3 w-3 rounded-full border-2 border-white bg-fuchsia-500" />
                <button onClick={() => dispatch({ type: 'SET_VIEW', view: 'officer', ticketId: t.id })}
                  className={`w-full rounded-lg bg-white px-3 py-2 text-left ring-1 ring-slate-200 hover:ring-fuchsia-300 ${state.flash.includes(t.id) ? 'animate-flash' : ''}`}>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-slate-900">{t.id}</span>
                    <span className="text-slate-500">{formatClock(t.createdAt)} · {timeAgo(t.createdAt, now)} · {t.channel} · {t.language}</span>
                    {i === 0 && <span className="rounded bg-slate-100 px-1.5 text-[10px] font-semibold text-slate-600">First report</span>}
                    <span className="ml-auto"><StatusBadge status={t.status} /></span>
                  </div>
                  <div className="mt-1 text-[13px] text-slate-700">“{t.originalText}”</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">{t.citizen.name} · {t.citizen.phone}</div>
                </button>
              </li>
            ))}
          </ol>
          {cluster.updates?.length > 0 && (
            <div className="mt-3 space-y-1">
              {cluster.updates.map((u, i) => (
                <div key={i} className="flex gap-2 rounded-lg bg-green-50 px-3 py-2 text-xs text-green-900 ring-1 ring-green-200">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span><b>{formatClock(u.at)} · sent to {u.recipients} citizens:</b> {u.message}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {modal && (
        <BulkModal cluster={cluster} citizens={members} onClose={() => setModal(false)}
          onSent={(message) => {
            dispatch({ type: 'BULK_UPDATE', clusterId: cluster.id, message })
            toast(`Hindi update delivered to ${members.length} citizens of ${cluster.id}`, 'fuchsia')
            setModal(false)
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
    <Card className="overflow-hidden animate-fadeup">
      <div className="grid gap-0 md:grid-cols-[1fr_320px]">
        <div className="p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-slate-900">{t.id}</span>
            <PriorityBadge p={t.priority} />
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">Confidence {t.confidence}% &lt; {CONFIDENCE_THRESHOLD}%</span>
            {t.role === 'Linked' && <span className="text-[11px] text-sky-700">Linked to {t.parentTicketId}</span>}
            <span className="ml-auto text-xs text-slate-400">{timeAgo(t.createdAt, now)} · {t.channel}</span>
          </div>
          <blockquote className="mt-2 rounded-lg border-l-4 border-saffron-500 bg-saffron-50/60 px-3 py-2 text-[13.5px] text-slate-800">{t.originalText}</blockquote>
          <p className="mt-2 text-xs text-slate-600">{t.summary}</p>
          <ul className="mt-2 space-y-1">
            {why.map((r, i) => <li key={i} className="flex gap-1.5 text-xs text-slate-600"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-400" />{r}</li>)}
          </ul>
          {t.linked.length > 0 && <div className="mt-2 text-xs text-sky-700">Linked: {t.linked.join(', ')} (routed independently)</div>}
        </div>
        <div className="border-t border-slate-100 bg-slate-50 p-4 md:border-l md:border-t-0">
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">AI top-2 candidate departments</div>
          <div className="space-y-3">
            {t.candidates.map((c, i) => <ProbBar key={c.dept} dept={c.dept} p={c.p} highlight={i === 0} />)}
          </div>
          <div className="mt-4 grid gap-2">
            {t.candidates.map((c, i) => (
              <button key={c.dept} onClick={() => decide(c.dept)}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${i === 0 ? 'bg-navy text-white hover:bg-slate-800' : 'bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-100'}`}>
                <UserCheck className="h-3.5 w-3.5" /> {i === 0 ? 'Confirm' : 'Assign'} {DEPARTMENTS[c.dept].short}
              </button>
            ))}
            <div className="flex gap-1.5">
              <select value={override} onChange={(e) => setOverride(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <option value="">Override to other department…</option>
                {DEPT_KEYS.filter((k) => !t.candidates.some((c) => c.dept === k)).map((k) => <option key={k} value={k}>{DEPARTMENTS[k].short}</option>)}
              </select>
              <button disabled={!override} onClick={() => decide(override)} className="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40">Route</button>
            </div>
            <button onClick={() => dispatch({ type: 'SET_VIEW', view: 'officer', ticketId: t.id })} className="flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800">
              Open full brief <ExternalLink className="h-3 w-3" />
            </button>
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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Incident Clusters & HITL Review Queue</h1>
          <p className="text-xs text-slate-500">Systemic issues surface as one incident · ambiguous routing gets a human decision, not a guess</p>
        </div>
        <div className="flex rounded-xl bg-white p-1 ring-1 ring-slate-200">
          {[
            { key: 'clusters', label: 'Systemic Incident Clusters', icon: Merge, count: state.clusters.filter((c) => !c.resolved).length, tone: 'bg-fuchsia-600' },
            { key: 'hitl', label: 'HITL Review Queue', icon: UserCheck, count: hitl.length, tone: 'bg-amber-500' },
          ].map((x) => (
            <button key={x.key} onClick={() => dispatch({ type: 'SET_CLUSTERS_TAB', tab: x.key })}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${tab === x.key ? 'bg-navy text-white shadow' : 'text-slate-600 hover:bg-slate-100'}`}>
              <x.icon className="h-4 w-4" /> {x.label}
              <span className={`rounded-full px-1.5 text-[11px] font-bold text-white ${x.tone}`}>{x.count}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === 'clusters' ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 px-5 py-3 text-sm text-white shadow">
            <b>{merged} citizen reports</b> collapsed into <b>{state.clusters.length} parent incidents</b> — field teams dispatched once per incident instead of once per complaint.
          </div>
          {clusters.map((c) => <ClusterCard key={c.id} cluster={c} now={now} />)}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl bg-amber-50 px-5 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
            Tickets below the <b>{CONFIDENCE_THRESHOLD}% confidence gate</b> are never auto-routed. A supervisor confirms or overrides with one click and the ticket moves straight into the live routed queue.
          </div>
          {hitl.length ? hitl.map((t) => <HitlCard key={t.id} ticket={t} now={now} />) : (
            <Card className="grid place-items-center px-6 py-16 text-center">
              <Inbox className="h-10 w-10 text-slate-300" />
              <h3 className="mt-2 font-semibold text-slate-700">HITL queue is clear</h3>
              <p className="text-sm text-slate-500">Try demo scenario 4 (“Ambiguous → HITL”) in the Citizen Intake portal.</p>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
