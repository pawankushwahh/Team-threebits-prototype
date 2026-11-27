import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, Languages, Sparkles, Building2, Link2, Lightbulb, Send, Shuffle, CheckCircle2, History, MapPin, Merge, UserCheck, Image as ImageIcon, MessageSquareReply } from 'lucide-react'
import { useStore } from '../../state/store.jsx'
import { DEPARTMENTS, DEPT_KEYS } from '../../data/departments.js'
import { formatLocation } from '../../engine/triageEngine.js'
import { PriorityBadge, StatusBadge, DeptChip, ConfidenceBar, ProbBar, timeAgo, formatClock } from '../../components/ui.jsx'
import { Badge, Button, Select } from '../../components/kit.jsx'

function Section({ icon: Icon, title, children, right }) {
  return (
    <section className="border-b px-6 py-4">
      <div className="mb-2.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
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

  return createPortal(
    <div className="themed fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label={`Officer brief for ${t.id}`}>
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <aside className="relative flex h-full w-full max-w-[560px] flex-col border-l bg-background shadow-xl animate-slidein">
        <header className="border-b px-6 py-5">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="text-xs font-medium text-muted-foreground">Explainable Officer Brief</div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-lg font-semibold tracking-tight">{t.id}</span>
                <PriorityBadge p={t.priority} />
                <StatusBadge status={t.status} />
                {t.clusterId && <Badge variant="fuchsia">{t.clusterId}</Badge>}
              </div>
              <div className="text-sm text-muted-foreground">{t.citizen.name} · <span className="font-mono">{t.citizen.phone}</span> · via {t.channel} · {timeAgo(t.createdAt)} ({formatClock(t.createdAt)})</div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close"><X /></Button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto scroll-thin">
          <Section icon={Languages} title={`Original citizen message · ${t.language}`}>
            <blockquote className="rounded-lg border-l-4 border-brand bg-brand/5 px-3 py-2 text-[14px] leading-relaxed text-slate-800">{t.originalText}</blockquote>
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
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">{t.role === 'Primary' ? 'Primary owner' : 'Linked sub-ticket'}</span>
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
                className="mt-3 flex w-full items-center gap-2 rounded-lg bg-sky-50 px-3 py-2 text-left text-xs text-sky-900 ring-1 ring-sky-200 hover:bg-sky-100">
                <Merge className="h-4 w-4" /> Part of Parent Incident <b>{cluster.id}</b> — {cluster.ticketIds.length} linked citizen reports
              </button>
            )}
          </Section>

          <Section icon={Lightbulb} title="Why AI routed here">
            <ul className="space-y-1.5">
              {t.reasoning.map((r, i) => (
                <li key={i} className="flex gap-2 text-[13px] leading-snug text-slate-700">
                  <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${/gate|HITL|override|confirmed/i.test(r) ? 'bg-amber-500' : /P0|hazard|escalat/i.test(r) ? 'bg-red-500' : /merged|Duplicate|cluster/i.test(r) ? 'bg-sky-500' : 'bg-blue-500'}`} />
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
                <li key={i} className="flex gap-3 text-xs"><span className="w-16 shrink-0 whitespace-nowrap tabular-nums text-slate-400">{formatClock(h.at)}</span><span className="text-slate-700">{h.text}</span></li>
              ))}
            </ol>
          </Section>
        </div>

        <footer className="border-t bg-muted/30 px-6 py-4">
          {reassign ? (
            <div className="flex flex-wrap items-center gap-2">
              <Select label="Reassign to department" value={target} onChange={setTarget} className="min-w-0 flex-1" options={DEPT_KEYS.map((k) => ({ key: k, label: DEPARTMENTS[k].name }))} />
              <Button size="sm" onClick={doReassign}>Confirm</Button>
              <Button size="sm" variant="ghost" onClick={() => setReassign(false)}>Cancel</Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button disabled={closed || t.status === 'Dispatched'} onClick={approve} className="flex-1">
                <Send /> {t.status === 'Dispatched' ? 'Dispatched' : 'Approve & dispatch'}
              </Button>
              <Button variant="outline" disabled={closed} onClick={() => setReassign(true)}><Shuffle /> Reassign</Button>
              <Button variant="outline" disabled={closed} onClick={resolve}><CheckCircle2 className="text-emerald-600 dark:text-emerald-400" /> {closed ? 'Resolved' : 'Mark resolved'}</Button>
            </div>
          )}
        </footer>
      </aside>
    </div>,
    document.body,
  )
}
