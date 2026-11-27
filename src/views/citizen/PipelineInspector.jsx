import {
  ScanText, Copy, GitBranch, ShieldCheck, Loader2, CheckCircle2, PauseCircle, Circle, ArrowRight, Split, Merge, UserCheck,
  ExternalLink, Cpu, Sparkles, TriangleAlert, MessageSquareReply, MapPin, Languages, Siren, Code2, ChevronRight, Send,
} from 'lucide-react'
import { DEPARTMENTS } from '../../data/departments.js'
import { CONFIDENCE_THRESHOLD, CLUSTER_THRESHOLD } from '../../engine/triageEngine.js'
import { PriorityBadge, StatusBadge, DeptChip, ConfidenceBar } from '../../components/ui.jsx'
import { Badge, Button, Card, cx } from '../../components/kit.jsx'

// Plain-language step names first; the technical name is kept as the subtitle for judges who want it.
const STEPS = [
  { title: 'Understand the complaint', tech: 'Multimodal extraction · text, voice or photo → structured fields', icon: ScanText },
  { title: 'Check for duplicates', tech: 'Spatio-temporal vector match against active tickets nearby', icon: Copy },
  { title: 'Find the right department', tech: 'UP jurisdiction rule graph · splits multi-department issues', icon: GitBranch },
  { title: 'Route it, or ask a human', tech: `Confidence gate · auto-route at ≥ ${CONFIDENCE_THRESHOLD}%, otherwise human review (HITL)`, icon: ShieldCheck },
]

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function JsonView({ data }) {
  const html = escapeHtml(JSON.stringify(data, null, 2))
    .replace(/("(?:[^"\\]|\\.)*")(\s*:)/g, '<span class="text-sky-300">$1</span>$2')
    .replace(/:\s("(?:[^"\\]|\\.)*")/g, ': <span class="text-amber-200">$1</span>')
    .replace(/:\s(null|true|false|\d+)/g, ': <span class="text-sky-300">$1</span>')
    .replace(/^(\s+)("(?:[^"\\]|\\.)*")(,?)$/gm, '$1<span class="text-amber-200">$2</span>$3')
  return <pre className="keep-navy mt-2 max-h-64 overflow-auto rounded-lg bg-navy p-3 font-mono text-[11px] leading-relaxed text-slate-300 scroll-thin" dangerouslySetInnerHTML={{ __html: html }} />
}

function StatusIcon({ status }) {
  if (status === 'running') return <Loader2 className="h-5 w-5 animate-spin text-brand" />
  if (status === 'done') return <CheckCircle2 className="h-5 w-5 text-emerald-600" />
  if (status === 'paused') return <PauseCircle className="h-5 w-5 text-yellow-600" />
  return <Circle className="h-5 w-5 text-slate-300" />
}

function Field({ label, children, wide }) {
  return (
    <div className={cx('min-w-0 rounded-lg border bg-background px-3 py-2', wide && 'sm:col-span-2')}>
      <div className="text-[11px] font-medium text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm">{children}</div>
    </div>
  )
}

const missingLabel = (m) => (m.startsWith('location') ? 'Ward or landmark' : m === 'issue_type' ? 'Type of problem' : m)

/** Human-readable view of what the AI understood, with the raw JSON one click away. */
function ExtractionView({ data }) {
  const where = [data.landmark && `near ${data.landmark}`, data.locality].filter(Boolean).join(', ')
  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Problem" wide>
          {data.issue ? (
            <span className="font-medium">{data.issue} <span className="font-normal text-muted-foreground">· {data.issue_hi}</span></span>
          ) : <span className="text-muted-foreground">Not clear yet</span>}
          {data.secondary_issues.length > 0 && <div className="mt-0.5 text-xs text-muted-foreground">Also mentioned: {data.secondary_issues.join(', ')}</div>}
        </Field>
        <Field label="Locality or landmark">
          <span className="flex items-start gap-1.5"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />{where || <span className="text-muted-foreground">{data.ward ? `Only the ward (${data.ward})` : 'Not given'}</span>}</span>
        </Field>
        <Field label="Ward · district">
          {data.ward ? `${data.ward} · ` : <span className="text-muted-foreground">Ward unknown · </span>}{data.district} <span className="text-muted-foreground">({data.jurisdiction})</span>
        </Field>
        <Field label="Language">
          <span className="flex items-center gap-1.5"><Languages className="h-3.5 w-3.5 text-muted-foreground" />{data.language}</span>
        </Field>
        <Field label="Urgency signals">
          {data.urgency_signals.length
            ? <span className="flex flex-wrap gap-1">{data.urgency_signals.map((u) => <Badge key={u} variant="danger" className="py-0"><Siren />{u.split(': ')[1]?.replace(/"/g, '')}</Badge>)}</span>
            : <span className="text-muted-foreground">None detected</span>}
        </Field>
        <Field label="Missing details" wide>
          {data.missing_fields.length
            ? <span className="flex flex-wrap gap-1">{data.missing_fields.map((m) => <Badge key={m} variant="warning">{missingLabel(m)}</Badge>)}</span>
            : <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400"><CheckCircle2 className="h-3.5 w-3.5" /> Nothing missing. Enough to create a ticket</span>}
        </Field>
        {data.vision_tag && <Field label="From the photo" wide>{data.vision_tag} <span className="text-muted-foreground">(simulated vision model)</span></Field>}
      </div>
      <details className="group mt-2">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
          <ChevronRight className="h-3.5 w-3.5 transition-transform group-open:rotate-90" /><Code2 className="h-3.5 w-3.5" /> Raw JSON output
        </summary>
        <JsonView data={data} />
      </details>
    </div>
  )
}

function DedupeView({ data }) {
  if (!data.matches.length) return <p className="text-sm text-muted-foreground">No open tickets from the last 72 hours to compare against.</p>
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">Compared with the most similar open tickets. At {CLUSTER_THRESHOLD * 100}% or more it is treated as the same problem.</p>
      {data.matches.map((m) => {
        const pct = Math.round(m.score * 100)
        const hit = m.score >= CLUSTER_THRESHOLD
        return (
          <div key={m.ticketId} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-xs sm:grid-cols-[130px_1fr_44px]">
            <div className="min-w-0">
              <div className="font-mono font-medium">{m.ticketId}</div>
              <div className="truncate text-[11px] text-muted-foreground">{m.locality}{m.clusterId ? ` · ${m.clusterId}` : ''}</div>
            </div>
            <div className={cx('text-right font-semibold tabular-nums sm:order-last', hit ? 'text-blue-700 dark:text-blue-300' : 'text-muted-foreground')}>{pct}%</div>
            <div className="col-span-2 sm:col-span-1">
              <div className="relative h-2 overflow-hidden rounded-full bg-muted">
                <div className={cx('h-full rounded-full transition-all duration-700', hit ? 'bg-blue-600' : 'bg-slate-400')} style={{ width: `${pct}%` }} />
                <div className="absolute top-0 h-full w-0.5 bg-foreground/40" style={{ left: `${CLUSTER_THRESHOLD * 100}%` }} />
              </div>
              <div className="mt-1 text-[10.5px] text-muted-foreground">Wording {Math.round(m.cos * 100)}% · Place {Math.round(m.loc * 100)}% · Same problem: {m.intent ? 'yes' : 'no'}</div>
            </div>
          </div>
        )
      })}
      <div className={cx('flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ring-1', data.isDuplicate ? 'bg-blue-50 text-blue-900 ring-blue-200' : 'bg-slate-50 text-slate-700 ring-slate-200')}>
        {data.isDuplicate ? <Merge className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}
        {data.isDuplicate
          ? `Same problem as ${data.best.ticketId}${data.best.clusterId ? ` (incident ${data.best.clusterId})` : ''}: ${Math.round(data.best.score * 100)}% match`
          : `New problem. Closest match is only ${Math.round((data.best?.score || 0) * 100)}%`}
      </div>
    </div>
  )
}

function RoutingView({ data }) {
  return (
    <div className="space-y-2.5">
      {data.groups.map((g) => (
        <div key={g.dept} className="rounded-lg border bg-background p-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="max-w-[240px] truncate italic text-muted-foreground" title={g.clause}>“{g.clause || 'n/a'}”</span>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="font-medium">{g.intentLabel}</span>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            <DeptChip dept={g.dept} />
            <Badge variant={g.role === 'Primary' ? 'info' : 'secondary'} className="ml-auto">{g.role === 'Primary' ? 'Primary owner' : 'Linked ticket'}</Badge>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-3">
            {g.candidates.map((c, i) => (
              <div key={c.dept} className="text-[11px]">
                <div className="mb-1 flex justify-between"><span className={i === 0 ? 'font-medium' : 'text-muted-foreground'}>{DEPARTMENTS[c.dept]?.short}</span><span className="font-mono tabular-nums">{c.p}%</span></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className={cx('h-full rounded-full', i === 0 ? 'bg-blue-600' : 'bg-slate-400')} style={{ width: `${c.p}%` }} /></div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className={cx('flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ring-1', data.split ? 'bg-emerald-50 text-emerald-900 ring-emerald-200' : 'bg-slate-50 text-slate-700 ring-slate-200')}>
        <Split className="h-4 w-4 shrink-0" />
        {data.split
          ? `Two departments involved: ${DEPARTMENTS[data.groups[0].dept].short} owns it, ${data.groups.slice(1).map((g) => DEPARTMENTS[g.dept].short).join(', ')} gets a linked ticket`
          : 'One department is responsible. No split needed'}
      </div>
    </div>
  )
}

function GateView({ data }) {
  const primary = data.tickets[0]
  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1 flex justify-between text-xs"><span className="font-medium">How sure the AI is about the department</span><span className="text-muted-foreground">needs {CONFIDENCE_THRESHOLD}% to auto-route</span></div>
        <ConfidenceBar value={primary.confidence} />
      </div>
      <div className="divide-y rounded-lg border bg-background">
        {data.tickets.map((t) => (
          <div key={t.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-xs">
            <span className="font-mono font-medium">{t.id}</span>
            <DeptChip dept={t.department} />
            <PriorityBadge p={t.priority} />
            <StatusBadge status={t.status} />
            {t.clusterId && <Badge variant="info">{t.clusterId}</Badge>}
            <span className="ml-auto tabular-nums text-muted-foreground">{t.confidence}% · resolve within {t.slaHours}h</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/** One-sentence result shown above the steps, so the outcome is clear without reading the whole trace. */
function Outcome({ trace, onOpen }) {
  if (trace.steps[0].status === 'paused') {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-yellow-300 bg-yellow-50 p-4 dark:border-yellow-500/40 dark:bg-yellow-500/10">
        <MessageSquareReply className="mt-0.5 h-5 w-5 shrink-0 text-yellow-700 dark:text-yellow-300" />
        <div className="text-sm">
          <div className="font-semibold">Waiting for the citizen. One follow-up question asked</div>
          <p className="mt-0.5 text-muted-foreground">The complaint is missing {trace.steps[0].data.missing_fields.map(missingLabel).join(' and ').toLowerCase()}. No ticket is created until the citizen replies, so the department never receives an unusable complaint.</p>
        </div>
      </div>
    )
  }
  const plan = trace.steps[3].data
  if (!plan) return null
  const p = plan.tickets[0]
  const subs = plan.tickets.slice(1)
  const dept = DEPARTMENTS[p.department].short
  let tone; let Icon; let title; let body
  if (p.status === 'HITL Pending') {
    tone = 'yellow'; Icon = UserCheck
    title = `Sent for human review: AI is only ${p.confidence}% sure`
    body = `It is torn between ${p.candidates.map((c) => `${DEPARTMENTS[c.dept].short} (${c.p}%)`).join(' and ')}, so a supervisor decides.${subs.length ? ` The clear part went straight to ${subs.map((s) => DEPARTMENTS[s.department].short).join(', ')}.` : ''}`
  } else if (p.clusterId) {
    const c = plan.cluster.cluster
    tone = 'blue'; Icon = Merge
    title = `Merged into incident ${c.id}: now ${c.ticketIds.length} reports of the same problem`
    body = plan.cluster.prevPriority !== c.priority ? `Because so many citizens reported it, priority rose from ${plan.cluster.prevPriority} to ${c.priority}. One field team fixes it once and every citizen is updated.` : 'One field team fixes it once and every citizen is updated.'
  } else {
    tone = 'green'; Icon = Send
    title = `Routed to ${dept}${subs.length ? ` + ${subs.map((s) => DEPARTMENTS[s.department].short).join(', ')}` : ''} · ${p.priority} · ${p.confidence}% sure`
    body = `${p.intentLabel}${p.location.localityName ? ` in ${p.location.localityName}` : ''}. Expected resolution within ${p.slaHours} hours.${subs.length ? ' Each department gets its own linked ticket, with one primary owner.' : ''}`
  }
  const tones = {
    yellow: 'border-yellow-300 bg-yellow-50 dark:border-yellow-500/40 dark:bg-yellow-500/10 [&_svg.ic]:text-yellow-700 dark:[&_svg.ic]:text-yellow-300',
    blue: 'border-blue-300 bg-blue-50 dark:border-blue-500/40 dark:bg-blue-500/10 [&_svg.ic]:text-blue-700 dark:[&_svg.ic]:text-blue-300',
    green: 'border-emerald-300 bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-500/10 [&_svg.ic]:text-emerald-700 dark:[&_svg.ic]:text-emerald-300',
  }
  return (
    <div className={cx('animate-fadeup rounded-xl border p-4', tones[tone])}>
      <div className="flex items-start gap-3">
        <Icon className="ic mt-0.5 h-5 w-5 shrink-0" />
        <div className="min-w-0 flex-1 text-sm">
          <div className="font-semibold">{title}</div>
          <p className="mt-0.5 text-muted-foreground">{body}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" onClick={() => onOpen(p, 'officer')}>Open in Officer Command <ExternalLink /></Button>
            {p.status === 'HITL Pending' && <Button size="sm" variant="outline" onClick={() => onOpen(p, 'hitl')}><UserCheck /> Review queue</Button>}
            {p.clusterId && <Button size="sm" variant="outline" onClick={() => onOpen(p, 'clusters')}><Merge /> View {p.clusterId}</Button>}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function PipelineInspector({ trace, onOpen }) {
  const idle = trace.steps.every((s) => s.status === 'idle')
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-2 border-b px-4 py-4 sm:flex-row sm:items-start sm:gap-3 sm:px-5">
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold tracking-tight">How the AI handled it</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Live trace of every decision. The officer later sees exactly this reasoning.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
          {trace.engineNote
            ? <Badge variant={trace.engineNote.includes('fallback') ? 'warning' : 'info'}>{trace.engineNote.includes('fallback') ? <TriangleAlert /> : <Sparkles />}{trace.engineNote}</Badge>
            : <Badge variant="success"><Cpu /> Local engine</Badge>}
          {trace.elapsed != null && <Badge variant="secondary" className="tabular-nums">{(trace.elapsed / 1000).toFixed(1)}s</Badge>}
        </div>
      </div>

      {idle ? (
        <div className="px-6 py-12">
          <div className="mx-auto max-w-lg text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400"><GitBranch className="h-6 w-6" /></div>
            <h3 className="mt-3 font-semibold">Waiting for a complaint</h3>
            <p className="mt-1 text-sm text-muted-foreground">Tap one of the four demo scenarios in the phone, or type, speak or attach a photo. You'll see each step below as it happens.</p>
          </div>
          <ol className="mx-auto mt-6 grid max-w-2xl gap-2 sm:grid-cols-2">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex items-start gap-3 rounded-lg border bg-background p-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-muted text-xs font-semibold tabular-nums">{i + 1}</span>
                <div className="min-w-0">
                  <div className="text-sm font-medium">{s.title}</div>
                  <div className="text-xs text-muted-foreground">{s.tech}</div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <div className="space-y-5 p-4 sm:p-5">
          <Outcome trace={trace} onOpen={onOpen} />
          <ol className="relative">
            {STEPS.map((s, i) => {
              const st = trace.steps[i]
              const blocked = st.status === 'idle' && trace.steps.some((x) => x.status === 'paused')
              return (
                <li key={s.title} className="relative pb-5 pl-10 last:pb-0 sm:pl-11">
                  {i < STEPS.length - 1 && <span className={cx('absolute bottom-0 left-[15px] top-8 w-0.5', st.status === 'done' ? 'bg-emerald-300 dark:bg-emerald-500/50' : 'bg-border')} />}
                  <span className={cx('absolute left-0 top-0 grid h-8 w-8 place-items-center rounded-full text-xs font-semibold tabular-nums ring-4 ring-card',
                    st.status === 'running' ? 'bg-blue-600 text-white' : st.status === 'done' ? 'bg-emerald-500 text-white' : st.status === 'paused' ? 'bg-yellow-400 text-yellow-950' : 'bg-muted text-muted-foreground')}>
                    {st.status === 'done' ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                  </span>
                  <div className={cx('rounded-xl border p-3 transition sm:p-4',
                    st.status === 'running' ? 'border-blue-400 bg-background shadow-sm' : st.status === 'paused' ? 'border-yellow-300 bg-background' : st.status === 'done' ? 'bg-background' : 'border-dashed bg-transparent')}>
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold">{s.title}</div>
                        <div className="text-xs text-muted-foreground">{s.tech}</div>
                      </div>
                      <StatusIcon status={st.status} />
                    </div>
                    {st.status === 'running' && <div className="mt-3 h-1 overflow-hidden rounded-full bg-blue-500/15"><div className="h-full w-1/3 animate-indeterminate rounded-full bg-blue-600" /></div>}
                    {blocked && <div className="mt-2 text-xs text-muted-foreground">Waits for the citizen's reply</div>}
                    {st.data && (
                      <div className="mt-3 animate-fadeup">
                        {i === 0 && (
                          <>
                            <ExtractionView data={st.data} />
                            {trace.clarification && (
                              <div className="mt-2 flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-900 ring-1 ring-emerald-200">
                                <MessageSquareReply className="h-4 w-4 shrink-0" />
                                <span><b>Filled in from the citizen's reply:</b> “{trace.clarification.answer}”</span>
                              </div>
                            )}
                          </>
                        )}
                        {i === 1 && <DedupeView data={st.data} />}
                        {i === 2 && <RoutingView data={st.data} />}
                        {i === 3 && <GateView data={st.data} />}
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      )}
    </Card>
  )
}
