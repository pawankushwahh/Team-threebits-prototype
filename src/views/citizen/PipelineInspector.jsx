import { ScanText, Copy, GitBranch, ShieldCheck, Loader2, CheckCircle2, PauseCircle, Circle, ArrowRight, Split, Merge, UserCheck, ExternalLink, Cpu, Sparkles, TriangleAlert } from 'lucide-react'
import { DEPARTMENTS } from '../../data/departments.js'
import { CONFIDENCE_THRESHOLD, CLUSTER_THRESHOLD } from '../../engine/triageEngine.js'
import { PriorityBadge, StatusBadge, DeptChip, ConfidenceBar, Card } from '../../components/ui.jsx'

const STEPS = [
  { title: 'Multimodal Extraction', sub: 'Text · voice · photo → structured JSON', icon: ScanText },
  { title: 'Duplicate Vector Check', sub: 'Token-vector cosine + spatio-temporal match vs active ward tickets', icon: Copy },
  { title: 'UP Jurisdiction Rule Graph', sub: 'Intent → department priors · multi-department split', icon: GitBranch },
  { title: 'Final Routing & Confidence Gate', sub: `Auto-route ≥ ${CONFIDENCE_THRESHOLD}% · else Human-in-the-Loop`, icon: ShieldCheck },
]

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function JsonView({ data }) {
  const html = escapeHtml(JSON.stringify(data, null, 2))
    .replace(/("(?:[^"\\]|\\.)*")(\s*:)/g, '<span class="text-sky-300">$1</span>$2')
    .replace(/:\s("(?:[^"\\]|\\.)*")/g, ': <span class="text-amber-200">$1</span>')
    .replace(/:\s(null|true|false|\d+)/g, ': <span class="text-fuchsia-300">$1</span>')
    .replace(/^(\s+)("(?:[^"\\]|\\.)*")(,?)$/gm, '$1<span class="text-amber-200">$2</span>$3')
  return (
    <pre className="max-h-72 overflow-auto rounded-lg bg-navy p-3 font-mono text-[11.5px] leading-relaxed text-slate-300 scroll-thin" dangerouslySetInnerHTML={{ __html: html }} />
  )
}

function StatusIcon({ status }) {
  if (status === 'running') return <Loader2 className="h-5 w-5 animate-spin text-saffron-600" />
  if (status === 'done') return <CheckCircle2 className="h-5 w-5 text-emerald-600" />
  if (status === 'paused') return <PauseCircle className="h-5 w-5 text-amber-500" />
  return <Circle className="h-5 w-5 text-slate-300" />
}

function DedupeView({ data }) {
  if (!data.matches.length) return <p className="text-sm text-slate-500">No active tickets in the 72-hour window to compare against.</p>
  return (
    <div className="space-y-2">
      {data.matches.map((m) => {
        const pct = Math.round(m.score * 100)
        const hit = m.score >= CLUSTER_THRESHOLD
        return (
          <div key={m.ticketId} className="grid grid-cols-[110px_1fr_44px] items-center gap-3 text-xs">
            <div>
              <div className="font-mono font-semibold text-slate-800">{m.ticketId}</div>
              <div className="truncate text-[10.5px] text-slate-500">{m.locality}{m.clusterId ? ` · ${m.clusterId}` : ''}</div>
            </div>
            <div>
              <div className="relative h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-700 ${hit ? 'bg-fuchsia-600' : 'bg-slate-400'}`} style={{ width: `${pct}%` }} />
                <div className="absolute top-0 h-full w-0.5 bg-fuchsia-900/50" style={{ left: `${CLUSTER_THRESHOLD * 100}%` }} />
              </div>
              <div className="mt-0.5 text-[10px] text-slate-400">text cos {Math.round(m.cos * 100)}% · location {Math.round(m.loc * 100)}% · same intent {m.intent ? 'yes' : 'no'}</div>
            </div>
            <div className={`text-right font-bold tabular-nums ${hit ? 'text-fuchsia-700' : 'text-slate-500'}`}>{pct}%</div>
          </div>
        )
      })}
      <div className={`mt-2 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${data.isDuplicate ? 'bg-fuchsia-50 text-fuchsia-800 ring-1 ring-fuchsia-200' : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200'}`}>
        {data.isDuplicate ? <Merge className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
        {data.isDuplicate
          ? `Duplicate detected — ${Math.round(data.best.score * 100)}% ≥ ${CLUSTER_THRESHOLD * 100}% with ${data.best.ticketId}${data.best.clusterId ? ` (Parent ${data.best.clusterId})` : ''}`
          : `Unique grievance — best match ${Math.round((data.best?.score || 0) * 100)}% < ${CLUSTER_THRESHOLD * 100}% threshold`}
      </div>
    </div>
  )
}

function RoutingView({ data }) {
  return (
    <div className="space-y-2.5">
      {data.groups.map((g) => (
        <div key={g.dept} className={`rounded-lg p-2.5 ring-1 ${g.role === 'Primary' ? 'bg-indigo-50/50 ring-indigo-200' : 'bg-sky-50/50 ring-sky-200'}`}>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="max-w-[220px] truncate rounded bg-white px-1.5 py-0.5 italic text-slate-600 ring-1 ring-slate-200" title={g.clause}>"{g.clause || 'n/a'}"</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
            <span className="rounded bg-white px-1.5 py-0.5 font-semibold text-slate-800 ring-1 ring-slate-200">{g.intentLabel}</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
            <DeptChip dept={g.dept} />
            <span className={`ml-auto rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${g.role === 'Primary' ? 'bg-indigo-600 text-white' : 'bg-sky-600 text-white'}`}>{g.role === 'Primary' ? 'Primary owner' : 'Linked'}</span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {g.candidates.map((c) => (
              <div key={c.dept} className="text-[11px]">
                <div className="flex justify-between"><span className="text-slate-600">{DEPARTMENTS[c.dept]?.short}</span><span className="font-semibold tabular-nums">{c.p}%</span></div>
                <div className="h-1.5 rounded-full bg-white overflow-hidden ring-1 ring-slate-200"><div className={`h-full ${DEPARTMENTS[c.dept]?.bar}`} style={{ width: `${c.p}%` }} /></div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ring-1 ${data.split ? 'bg-sky-50 text-sky-800 ring-sky-200' : 'bg-slate-50 text-slate-600 ring-slate-200'}`}>
        <Split className="h-4 w-4" />
        {data.split
          ? `Multi-department split: Primary ${DEPARTMENTS[data.groups[0].dept].short} + linked ${data.groups.slice(1).map((g) => DEPARTMENTS[g.dept].short).join(', ')}`
          : 'Single-department jurisdiction — no split required'}
      </div>
    </div>
  )
}

function GateView({ data, onOpen }) {
  const primary = data.tickets[0]
  const hitl = primary.status === 'HITL Pending'
  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1 flex justify-between text-xs"><span className="font-semibold text-slate-600">Primary routing confidence</span><span className="text-slate-400">gate at {CONFIDENCE_THRESHOLD}%</span></div>
        <ConfidenceBar value={primary.confidence} />
      </div>
      <div className="space-y-1.5">
        {data.tickets.map((t) => (
          <div key={t.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs ring-1 ring-slate-200">
            <span className="font-mono font-bold text-slate-900">{t.id}</span>
            <DeptChip dept={t.department} />
            <PriorityBadge p={t.priority} />
            <StatusBadge status={t.status} />
            {t.clusterId && <span className="rounded bg-fuchsia-600 px-1.5 py-0.5 text-[10px] font-bold text-white">{t.clusterId}</span>}
            <span className="ml-auto tabular-nums text-slate-500">{t.confidence}% · SLA {t.slaHours}h</span>
          </div>
        ))}
      </div>
      {data.cluster && (
        <div className="flex items-start gap-2 rounded-lg bg-fuchsia-50 px-3 py-2 text-xs text-fuchsia-900 ring-1 ring-fuchsia-200">
          <Merge className="h-4 w-4 shrink-0" />
          <span><b>{data.cluster.cluster.id}</b> now has {data.cluster.cluster.ticketIds.length} linked citizen reports{data.cluster.prevPriority !== data.cluster.cluster.priority ? <> · auto-escalated <b>{data.cluster.prevPriority} → {data.cluster.cluster.priority}</b></> : ''}. One field team, one fix, every citizen notified.</span>
        </div>
      )}
      {hitl && (
        <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200">
          <UserCheck className="h-4 w-4 shrink-0" />
          <span>Confidence {primary.confidence}% is below the {CONFIDENCE_THRESHOLD}% gate — held for supervisor review instead of risking a mis-route. {data.tickets.length > 1 ? 'Confident sub-issues were routed immediately.' : ''}</span>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button onClick={() => onOpen(primary, 'officer')} className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800">
          View in Officer Dashboard <ExternalLink className="h-3.5 w-3.5" />
        </button>
        {hitl && (
          <button onClick={() => onOpen(primary, 'hitl')} className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-600">
            Open HITL Review Queue <UserCheck className="h-3.5 w-3.5" />
          </button>
        )}
        {primary.clusterId && (
          <button onClick={() => onOpen(primary, 'clusters')} className="inline-flex items-center gap-1.5 rounded-lg bg-fuchsia-600 px-3 py-2 text-xs font-semibold text-white hover:bg-fuchsia-700">
            View {primary.clusterId} <Merge className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  )
}

export default function PipelineInspector({ trace, onOpen }) {
  const idle = trace.steps.every((s) => s.status === 'idle')
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3">
        <div>
          <h2 className="font-bold text-slate-900">Live AI Processing Trace</h2>
          <p className="text-xs text-slate-500">Every decision is explainable and auditable — what the officer sees later is exactly what happened here.</p>
        </div>
        <div className="ml-auto flex items-center gap-2 text-[11px] font-semibold">
          {trace.engineNote && (
            <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 ring-1 ${trace.engineNote.includes('fallback') ? 'bg-amber-50 text-amber-800 ring-amber-200' : 'bg-indigo-50 text-indigo-700 ring-indigo-200'}`}>
              {trace.engineNote.includes('fallback') ? <TriangleAlert className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}{trace.engineNote}
            </span>
          )}
          {!trace.engineNote && <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700 ring-1 ring-emerald-200"><Cpu className="h-3 w-3" /> Local engine</span>}
          {trace.elapsed != null && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600 tabular-nums">{(trace.elapsed / 1000).toFixed(1)}s end-to-end</span>}
        </div>
      </div>

      {idle ? (
        <div className="grid place-items-center px-6 py-16 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-600"><GitBranch className="h-7 w-7" /></div>
          <h3 className="mt-3 font-semibold text-slate-800">Waiting for a citizen complaint</h3>
          <p className="mt-1 max-w-md text-sm text-slate-500">Tap one of the 4 demo scenarios in the phone, type in Hindi / Hinglish / English, speak, or attach a photo. Each stage of the pipeline will animate here.</p>
          <div className="mt-5 grid w-full max-w-xl grid-cols-2 gap-2 text-left text-xs sm:grid-cols-4">
            {STEPS.map((s, i) => (
              <div key={s.title} className="rounded-lg border border-dashed border-slate-300 p-2.5">
                <s.icon className="h-4 w-4 text-slate-400" />
                <div className="mt-1 font-semibold text-slate-700">{i + 1}. {s.title}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <ol className="relative space-y-0 p-5">
          {STEPS.map((s, i) => {
            const st = trace.steps[i]
            const blocked = st.status === 'idle' && trace.steps.some((x) => x.status === 'paused')
            return (
              <li key={s.title} className="relative pl-11 pb-5 last:pb-0">
                {i < STEPS.length - 1 && <span className={`absolute left-[15px] top-8 bottom-0 w-0.5 ${st.status === 'done' ? 'bg-emerald-300' : 'bg-slate-200'}`} />}
                <span className={`absolute left-0 top-0 grid h-8 w-8 place-items-center rounded-full ring-4 ring-white ${st.status === 'running' ? 'bg-saffron-100' : st.status === 'done' ? 'bg-emerald-50' : st.status === 'paused' ? 'bg-amber-50' : 'bg-slate-100'}`}>
                  <s.icon className={`h-4 w-4 ${st.status === 'idle' ? 'text-slate-400' : 'text-slate-700'}`} />
                </span>
                <div className={`rounded-xl border p-3.5 transition ${st.status === 'running' ? 'border-saffron-400 bg-saffron-50/40 shadow-md' : st.status === 'paused' ? 'border-amber-300 bg-amber-50/30' : st.status === 'done' ? 'border-slate-200 bg-white' : 'border-dashed border-slate-200 bg-slate-50/50'}`}>
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-slate-900">Step {i + 1} · {s.title}</div>
                      <div className="text-xs text-slate-500">{s.sub}</div>
                    </div>
                    <StatusIcon status={st.status} />
                  </div>
                  {st.status === 'running' && <div className="mt-3 h-1 overflow-hidden rounded-full bg-saffron-100"><div className="h-full w-1/3 animate-indeterminate rounded-full bg-saffron-500" /></div>}
                  {blocked && <div className="mt-2 text-xs font-medium text-slate-400">Blocked — waiting for citizen's clarification reply</div>}
                  {st.data && (
                    <div className="mt-3 animate-fadeup">
                      {i === 0 && (
                        <>
                          <JsonView data={st.data} />
                          {st.status === 'paused' && (
                            <div className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200">
                              <div className="font-bold">⏸ Active slot-filling: missing {st.data.missing_fields.join(', ')}</div>
                              <div className="mt-0.5">Ticket creation paused. Asking exactly 1 targeted follow-up: <i>"{trace.question}"</i></div>
                            </div>
                          )}
                          {trace.clarification && (
                            <div className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-900 ring-1 ring-emerald-200">
                              <b>Slot filled from follow-up:</b> "{trace.clarification.answer}"
                            </div>
                          )}
                        </>
                      )}
                      {i === 1 && <DedupeView data={st.data} />}
                      {i === 2 && <RoutingView data={st.data} />}
                      {i === 3 && <GateView data={st.data} onOpen={onOpen} />}
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </Card>
  )
}
