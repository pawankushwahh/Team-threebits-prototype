import { useEffect, useState } from 'react'
import { X, Languages, Sparkles, Building2, Link2, Lightbulb, Send, Shuffle, CheckCircle2, History, MapPin, Merge, UserCheck, Image as ImageIcon, MessageSquareReply } from 'lucide-react'
import { useStore } from '../../state/store.jsx'
import { DEPARTMENTS, DEPT_KEYS } from '../../data/departments.js'
import { formatLocation } from '../../engine/triageEngine.js'
import { PriorityBadge, StatusBadge, DeptChip, ConfidenceBar, ProbBar, timeAgo, formatClock } from '../../components/ui.jsx'

function Section({ icon: Icon, title, children, right }) {
  return (
    <section className="border-b border-slate-100 px-5 py-4">
      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
        <Icon className="h-3.5 w-3.5" /> {title}
        {right && <span className="ml-auto normal-case tracking-normal">{right}</span>}
      </div>
      {children}
    </section>
  )
}

export default function TicketDrawer({ ticket: t, onClose }) {
  const { state, dispatch, toast } = useStore()
  const [reassign, setReassign] = useState(false)
  const [target, setTarget] = useState(t.department)

  useEffect(() => { setReassign(false); setTarget(t.department) }, [t.id, t.department])
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const linkedTickets = t.linked.map((id) => state.tickets.find((x) => x.id === id)).filter(Boolean)
  const cluster = t.clusterId ? state.clusters.find((c) => c.id === t.clusterId) : null
  const d = DEPARTMENTS[t.department]
  const closed = t.status === 'Resolved'

  const approve = () => {
    if (t.status === 'HITL Pending') dispatch({ type: 'HITL_DECIDE', id: t.id, dept: t.department })
    dispatch({ type: 'APPROVE', id: t.id })
    toast(`${t.id} approved & dispatched to ${d.short} field team`, 'teal')
  }
  const doReassign = () => {
    if (target === t.department) { setReassign(false); return }
    dispatch({ type: 'REASSIGN', id: t.id, dept: target })
    toast(`${t.id} reassigned to ${DEPARTMENTS[target].short}`, 'indigo')
    setReassign(false)
  }
  const resolve = () => {
    dispatch({ type: 'RESOLVE', id: t.id })
    toast(cluster ? `${cluster.id} resolved — all ${cluster.ticketIds.length} linked citizen reports closed` : `${t.id} marked resolved`, 'green')
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]" onClick={onClose} />
      <aside className="relative flex h-full w-full max-w-[560px] flex-col bg-white shadow-2xl animate-slidein">
        <header className="border-b border-slate-200 bg-navy px-5 py-4 text-white">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-saffron-400">Explainable Officer Brief</div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <span className="font-mono text-lg font-bold">{t.id}</span>
                <PriorityBadge p={t.priority} />
                <StatusBadge status={t.status} />
                {t.clusterId && <span className="rounded bg-fuchsia-600 px-1.5 py-0.5 text-[10px] font-bold">{t.clusterId}</span>}
              </div>
              <div className="mt-1 text-xs text-slate-400">{t.citizen.name} · {t.citizen.phone} · via {t.channel} · {timeAgo(t.createdAt)} ({formatClock(t.createdAt)})</div>
            </div>
            <button onClick={onClose} className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"><X className="h-5 w-5" /></button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto scroll-thin">
          <Section icon={Languages} title={`Original citizen message · ${t.language}`}>
            <blockquote className="rounded-lg border-l-4 border-saffron-500 bg-saffron-50/60 px-3 py-2 text-[14px] leading-relaxed text-slate-800">{t.originalText}</blockquote>
            {t.clarification && (
              <div className="mt-2 space-y-1 rounded-lg bg-slate-50 px-3 py-2 text-xs ring-1 ring-slate-200">
                <div className="flex gap-1.5 text-amber-800"><MessageSquareReply className="h-3.5 w-3.5 shrink-0" /><span><b>AI follow-up:</b> {t.clarification.question}</span></div>
                <div className="pl-5 text-slate-700"><b>Citizen:</b> {t.clarification.answer}</div>
              </div>
            )}
            {t.imageTag && <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-700"><ImageIcon className="h-3.5 w-3.5" /> Photo attached · vision tag: {t.imageTag}</div>}
          </Section>

          <Section icon={Sparkles} title="AI summary (English)">
            <p className="text-sm leading-relaxed text-slate-700">{t.summary}</p>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500"><MapPin className="h-3.5 w-3.5" />{formatLocation(t.location)} · {t.location.ward || 'ward n/a'}{t.location.zone ? ` · ${t.location.zone}` : ''}</div>
          </Section>

          <Section icon={Building2} title="Assigned department(s)" right={t.humanVerified && <span className="flex items-center gap-1 text-emerald-700 font-semibold"><UserCheck className="h-3.5 w-3.5" /> Human verified</span>}>
            <div className="flex flex-wrap items-center gap-2">
              <DeptChip dept={t.department} full />
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">{t.role === 'Primary' ? 'Primary owner' : 'Linked sub-ticket'}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">{d.domain}</p>
            <div className="mt-3"><div className="mb-1 text-xs font-semibold text-slate-600">Routing confidence</div><ConfidenceBar value={t.confidence} /></div>
            {t.candidates?.length > 1 && (
              <div className="mt-3 grid grid-cols-2 gap-3">
                {t.candidates.map((c, i) => <ProbBar key={c.dept} dept={c.dept} p={c.p} highlight={i === 0} />)}
              </div>
            )}
            {linkedTickets.length > 0 && (
              <div className="mt-3 space-y-1.5">
                <div className="flex items-center gap-1 text-xs font-semibold text-sky-700"><Link2 className="h-3.5 w-3.5" /> Linked tickets (multi-department split)</div>
                {linkedTickets.map((lt) => (
                  <button key={lt.id} onClick={() => dispatch({ type: 'SELECT_TICKET', id: lt.id })}
                    className="flex w-full items-center gap-2 rounded-lg bg-sky-50/70 px-3 py-2 text-left text-xs ring-1 ring-sky-200 hover:bg-sky-100">
                    <span className="font-mono font-bold">{lt.id}</span>
                    <DeptChip dept={lt.department} size="xs" />
                    <span className="truncate text-slate-600">{lt.intentLabel}</span>
                    <span className="ml-auto flex gap-1"><PriorityBadge p={lt.priority} /><StatusBadge status={lt.status} /></span>
                  </button>
                ))}
              </div>
            )}
            {cluster && (
              <button onClick={() => { onClose(); dispatch({ type: 'SET_VIEW', view: 'clusters', tab: 'clusters', ticketId: null }) }}
                className="mt-3 flex w-full items-center gap-2 rounded-lg bg-fuchsia-50 px-3 py-2 text-left text-xs text-fuchsia-900 ring-1 ring-fuchsia-200 hover:bg-fuchsia-100">
                <Merge className="h-4 w-4" /> Part of Parent Incident <b>{cluster.id}</b> — {cluster.ticketIds.length} linked citizen reports
              </button>
            )}
          </Section>

          <Section icon={Lightbulb} title="Why AI routed here">
            <ul className="space-y-1.5">
              {t.reasoning.map((r, i) => (
                <li key={i} className="flex gap-2 text-[13px] leading-snug text-slate-700">
                  <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${/gate|HITL|override|confirmed/i.test(r) ? 'bg-amber-500' : /P0|hazard|escalat/i.test(r) ? 'bg-red-500' : /merged|Duplicate|cluster/i.test(r) ? 'bg-fuchsia-500' : 'bg-indigo-500'}`} />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
            {t.urgencySignals.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {t.urgencySignals.map((s) => <span key={s} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">{s}</span>)}
              </div>
            )}
          </Section>

          <Section icon={History} title="Audit trail">
            <ol className="space-y-1.5">
              {[...t.history].reverse().map((h, i) => (
                <li key={i} className="flex gap-2 text-xs"><span className="w-12 shrink-0 tabular-nums text-slate-400">{formatClock(h.at)}</span><span className="text-slate-700">{h.text}</span></li>
              ))}
            </ol>
          </Section>
        </div>

        <footer className="border-t border-slate-200 bg-slate-50 px-5 py-3">
          {reassign ? (
            <div className="flex flex-wrap items-center gap-2">
              <select value={target} onChange={(e) => setTarget(e.target.value)} className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                {DEPT_KEYS.map((k) => <option key={k} value={k}>{DEPARTMENTS[k].name}</option>)}
              </select>
              <button onClick={doReassign} className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Confirm</button>
              <button onClick={() => setReassign(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200">Cancel</button>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              <button disabled={closed || t.status === 'Dispatched'} onClick={approve}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-40">
                <Send className="h-4 w-4" /> {t.status === 'Dispatched' ? 'Dispatched' : 'Approve & Dispatch'}
              </button>
              <button disabled={closed} onClick={() => setReassign(true)}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-100 disabled:opacity-40">
                <Shuffle className="h-4 w-4" /> Reassign
              </button>
              <button disabled={closed} onClick={resolve}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-40">
                <CheckCircle2 className="h-4 w-4" /> {closed ? 'Resolved' : 'Mark Resolved'}
              </button>
            </div>
          )}
        </footer>
      </aside>
    </div>
  )
}
