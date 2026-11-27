import { useEffect, useState } from 'react'
import {
  ArrowRight, PlayCircle, MessageSquareWarning, Copy, Shuffle, EyeOff, MessageSquareReply, Merge, Split, UserCheck,
  ScanText, GitBranch, ShieldCheck, Mic, Camera, Languages, WifiOff, Lock, ScrollText, Cpu, Users, Building2, Landmark,
  CheckCircle2, XCircle, Plug, Rocket, MapPin, Sparkles,
} from 'lucide-react'
import { useStore, useMetrics } from '../state/store.jsx'
import { DEPARTMENTS } from '../data/departments.js'
import { PriorityBadge } from '../components/ui.jsx'

// Rotating hero example: raw citizen text → what SamadhanAI produces.
const HERO_EXAMPLES = [
  { raw: 'Hamare mohalle mein 2 din se paani nahi aa raha hai', step: 'Asks 1 follow-up', detail: '“Kripya apna Ward ya nazdeeki landmark batayein…”', depts: ['JAL_NIGAM'], p: 'P1', conf: 90, tag: 'Slot-filled', tone: 'indigo' },
  { raw: 'Gomti Nagar Sector 4 mein main pipeline phat gayi hai, sadak par paani bhara hai', step: 'Merged into INC-104', detail: '4th report · auto-escalated P1 → P0', depts: ['JAL_NIGAM'], p: 'P0', conf: 93, tag: 'Clustered', tone: 'fuchsia' },
  { raw: 'Chinhat Tiwariganj road par Jal Nigam ki pipe leak ho rahi hai aur road poori toot gayi hai', step: 'Split into 2 linked tickets', detail: 'Primary: Jal Nigam · Linked: PWD', depts: ['JAL_NIGAM', 'PWD'], p: 'P2', conf: 82, tag: 'Multi-dept', tone: 'sky' },
  { raw: 'Ward 12 ke paas kuch log sarkari zameen par kabza kar rahe hain aur bijli ka taar bhi tod diya', step: 'Held for human review', detail: 'Revenue 64% vs UP Police 36% · below 75% gate', depts: ['REVENUE', 'UPPCL'], p: 'P2', conf: 64, tag: 'HITL', tone: 'amber' },
]

const PROBLEMS = [
  { icon: MessageSquareWarning, title: 'Incomplete complaints', today: '“Paani nahi aa raha” arrives with no ward or landmark. The ticket bounces between offices or is closed as “insufficient details”.', fix: 'Asks exactly one targeted Hindi follow-up before a ticket exists.', fixIcon: MessageSquareReply, scenario: 'vague', tone: 'indigo' },
  { icon: Copy, title: 'Duplicate floods', today: 'One burst main produces dozens of separate tickets. Each is assigned, tracked and closed on its own, and the scale of the problem stays hidden.', fix: 'Clusters same-area reports into one Parent Incident and escalates priority by volume.', fixIcon: Merge, scenario: 'duplicate', tone: 'fuchsia' },
  { icon: Shuffle, title: 'Wrong-department routing', today: 'A leak that also broke the road belongs to two departments. It goes to one, waits, then gets transferred.', fix: 'Maps to the real UP department and splits overlapping issues into linked sub-tickets with one Primary Owner.', fixIcon: Split, scenario: 'split', tone: 'sky' },
  { icon: EyeOff, title: 'Opaque automation', today: 'Keyword routers guess silently. Officers cannot see why a ticket landed on their desk, so they cannot trust it.', fix: 'Shows its reasoning in plain bullets and sends anything under 75% confidence to a human.', fixIcon: UserCheck, scenario: 'hitl', tone: 'amber' },
]

const FIX_TONE = {
  indigo: 'bg-indigo-50 text-indigo-800 ring-indigo-200',
  fuchsia: 'bg-fuchsia-50 text-fuchsia-800 ring-fuchsia-200',
  sky: 'bg-sky-50 text-sky-800 ring-sky-200',
  amber: 'bg-amber-50 text-amber-900 ring-amber-200',
}

const STEPS = [
  { icon: ScanText, title: 'Understand', body: 'Text, voice or photo in Hindi, Hinglish or English becomes structured fields: issue, ward, landmark, urgency signals, missing fields.' },
  { icon: Copy, title: 'De-duplicate', body: 'Token-vector similarity + location + time window compares against active tickets. Matches join a Parent Incident.' },
  { icon: GitBranch, title: 'Route', body: 'A UP jurisdiction rule graph picks the department (urban vs rural aware) and splits multi-department issues.' },
  { icon: ShieldCheck, title: 'Gate & explain', body: 'P0–P3 with SLA. ≥ 75% confidence auto-routes; below goes to a supervisor with the top 2 options.' },
]

const TRUST = [
  { icon: ScrollText, title: 'Every decision explained', body: 'Officers see the exact phrases, rules and scores behind each routing — plus a full audit trail.' },
  { icon: Cpu, title: 'LLM only where it helps', body: 'An LLM can do extraction; routing, clustering and the gate stay deterministic and repeatable.' },
  { icon: WifiOff, title: 'Works with zero API key', body: 'The local engine runs fully offline. Any LLM failure falls back automatically — the citizen never notices.' },
  { icon: UserCheck, title: 'Humans stay in charge', body: 'Low-confidence tickets are never guessed. One-click confirm or override, recorded in the audit log.' },
  { icon: Lock, title: 'Privacy by design', body: 'Citizen phone numbers are masked in officer views; only the fields needed for routing are extracted.' },
  { icon: Languages, title: 'Built for UP citizens', body: 'Devanagari, romanised Hindi and English; voice in hi-IN / en-IN; replies in the citizen’s language.' },
]

const STAKEHOLDERS = [
  { icon: Users, who: 'Citizens', points: ['Complaint accepted in their own words, by voice or photo', 'One follow-up, not a rejection', 'Bulk Hindi updates when their issue is part of a wider incident'] },
  { icon: Building2, who: 'Department officers', points: ['Fewer mis-routed and duplicate tickets on their desk', 'A 2-line English brief + original text for every ticket', 'P0 safety hazards surfaced first with 4-hour SLAs'] },
  { icon: Landmark, who: 'CM Office / IT & Electronics', points: ['Systemic incidents visible as clusters, not noise', 'Measurable routing confidence and HITL rate', 'Middleware layer — no rip-and-replace of existing systems'] },
]

const ROADMAP = [
  { phase: 'Phase 1', title: 'Pilot', body: 'Lucknow — 2 Nagar Nigam zones, read-only shadow mode alongside existing routing to measure agreement.' },
  { phase: 'Phase 2', title: 'Assisted routing', body: 'Officers act on SamadhanAI suggestions; HITL queue staffed; ward GIS and village master integrated.' },
  { phase: 'Phase 3', title: 'District scale', body: 'Expand to all Lucknow channels, then high-volume districts; tune thresholds from HITL decisions.' },
  { phase: 'Phase 4', title: 'Statewide', body: 'All 75 districts behind one intake API, with incident analytics for the CM dashboard.' },
]

function HeroDemo() {
  const [i, setI] = useState(0)
  const [stage, setStage] = useState(0)
  useEffect(() => {
    setStage(0)
    const t1 = setTimeout(() => setStage(1), 900)
    const t2 = setTimeout(() => setStage(2), 1900)
    const t3 = setTimeout(() => setI((x) => (x + 1) % HERO_EXAMPLES.length), 5200)
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3) }
  }, [i])
  const ex = HERO_EXAMPLES[i]

  return (
    <div className="relative">
      <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-saffron-500/20 via-indigo-500/10 to-transparent blur-2xl" />
      <div className="relative rounded-2xl bg-slate-900/80 p-5 ring-1 ring-white/10 shadow-2xl backdrop-blur">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" /> Live pipeline · example {i + 1} of 4
          <div className="ml-auto flex gap-1">
            {HERO_EXAMPLES.map((_, k) => <span key={k} className={`h-1.5 w-5 rounded-full transition ${k === i ? 'bg-saffron-500' : 'bg-white/15'}`} />)}
          </div>
        </div>
        <div key={i} className="mt-4 animate-fadeup">
          <div className="text-[11px] font-semibold text-slate-500">Citizen says</div>
          <div className="mt-1 rounded-xl rounded-bl-sm bg-white/5 px-4 py-3 text-[15px] leading-snug text-white ring-1 ring-white/10">“{ex.raw}”</div>
        </div>
        <div className="my-3 flex items-center gap-2 pl-4 text-[11px] text-slate-500">
          {['Understand', 'De-duplicate', 'Route', 'Gate'].map((s, k) => (
            <span key={s} className={`flex items-center gap-1 transition ${stage >= 1 ? 'text-saffron-400' : ''}`} style={{ transitionDelay: `${k * 150}ms` }}>
              {k > 0 && <ArrowRight className="h-3 w-3 text-slate-600" />}{s}
            </span>
          ))}
        </div>
        <div className={`transition-all duration-500 ${stage >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
          <div className="text-[11px] font-semibold text-slate-500">SamadhanAI does</div>
          <div className="mt-1 rounded-xl bg-white p-4 text-slate-900 shadow-lg">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ring-1 ${FIX_TONE[ex.tone]}`}>{ex.tag}</span>
              <span className="font-bold">{ex.step}</span>
              <span className="ml-auto"><PriorityBadge p={ex.p} /></span>
            </div>
            <div className="mt-1 text-sm text-slate-600">{ex.detail}</div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {ex.depts.map((d, k) => (
                <span key={d} className={`rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${DEPARTMENTS[d].chip}`}>{k === 0 && ex.depts.length > 1 ? 'Primary · ' : k > 0 ? 'Linked · ' : ''}{DEPARTMENTS[d].short}</span>
              ))}
              <div className="ml-auto flex w-32 items-center gap-2">
                <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                  <div className={`h-full rounded-full transition-all duration-700 ${ex.conf < 75 ? 'bg-amber-500' : 'bg-indigo-600'}`} style={{ width: stage >= 2 ? `${ex.conf}%` : '0%' }} />
                  <div className="absolute top-0 h-full w-px bg-slate-500" style={{ left: '75%' }} />
                </div>
                <span className={`text-xs font-bold tabular-nums ${ex.conf < 75 ? 'text-amber-700' : 'text-slate-700'}`}>{ex.conf}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function SectionHead({ eyebrow, title, sub, center = true, dark = false }) {
  return (
    <div className={`${center ? 'mx-auto text-center' : ''} max-w-3xl`}>
      <div className={`text-xs font-bold uppercase tracking-[0.18em] ${dark ? 'text-saffron-400' : 'text-saffron-600'}`}>{eyebrow}</div>
      <h2 className={`mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl ${dark ? 'text-white' : 'text-slate-900'}`}>{title}</h2>
      {sub && <p className={`mt-3 text-base leading-relaxed ${dark ? 'text-slate-400' : 'text-slate-600'}`}>{sub}</p>}
    </div>
  )
}

export default function Landing() {
  const { dispatch } = useStore()
  const m = useMetrics()
  const go = (view, tab) => { dispatch({ type: 'SET_VIEW', view, tab, ticketId: null }); window.scrollTo({ top: 0 }) }
  const run = (id) => { dispatch({ type: 'RUN_SCENARIO', id }); window.scrollTo({ top: 0 }) }

  return (
    <div className="bg-white">
      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-navy text-white">
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />
        <div className="relative mx-auto grid max-w-[1400px] items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:py-24">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-xs font-semibold text-slate-300 ring-1 ring-white/10">
              <Sparkles className="h-3.5 w-3.5 text-saffron-500" /> AI Kaushal Hackathon · Universal Intake, Triage & Routing Engine
            </div>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Every grievance,<br />to the <span className="text-saffron-500">right desk</span>,<br />the first time.
            </h1>
            <p className="mt-3 text-lg font-medium text-slate-300">हर शिकायत, सही विभाग तक — पहली बार में।</p>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-400">
              SamadhanAI is an AI middleware layer for citizen grievance systems like IGRS and CM Helpline 1076.
              It turns vague Hindi, Hinglish and voice complaints into <b className="text-white">complete</b>, <b className="text-white">de-duplicated</b>,
              <b className="text-white"> correctly routed</b> and <b className="text-white">explainable</b> tickets, and it asks a human whenever it isn't sure.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={() => go('citizen')} className="inline-flex items-center gap-2 rounded-xl bg-saffron-500 px-5 py-3 text-sm font-bold text-navy shadow-lg shadow-saffron-500/20 hover:bg-saffron-400">
                <PlayCircle className="h-5 w-5" /> Launch live demo
              </button>
              <button onClick={() => go('officer')} className="inline-flex items-center gap-2 rounded-xl bg-white/5 px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/15 hover:bg-white/10">
                Officer command view <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-400">
              <span className="flex items-center gap-1.5"><Languages className="h-4 w-4 text-slate-500" /> हिंदी · Hinglish · English</span>
              <span className="flex items-center gap-1.5"><Mic className="h-4 w-4 text-slate-500" /> Voice</span>
              <span className="flex items-center gap-1.5"><Camera className="h-4 w-4 text-slate-500" /> Photo</span>
              <span className="flex items-center gap-1.5"><WifiOff className="h-4 w-4 text-slate-500" /> Works offline, no API key</span>
            </div>
          </div>
          <HeroDemo />
        </div>
        <div className="h-1 w-full bg-gradient-to-r from-saffron-500 via-white to-emerald-600" />
      </section>

      {/* ── Problem → Fix ── */}
      <section className="mx-auto max-w-[1400px] px-4 py-20 sm:px-6">
        <SectionHead eyebrow="The problem" title="Grievance systems don't fail at intake volume. They fail at intake quality."
          sub="Four bottlenecks decide whether a complaint gets resolved or keeps bouncing between offices. SamadhanAI fixes each one before the ticket reaches a department." />
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {PROBLEMS.map((p, i) => (
            <div key={p.title} className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-700"><p.icon className="h-5 w-5" /></div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Bottleneck {i + 1}</div>
                  <h3 className="text-lg font-bold text-slate-900">{p.title}</h3>
                </div>
              </div>
              <div className="mt-4 flex gap-2 text-sm text-slate-600">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <p><span className="font-semibold text-slate-800">Today: </span>{p.today}</p>
              </div>
              <div className={`mt-3 flex gap-2 rounded-xl px-3 py-2.5 text-sm ring-1 ${FIX_TONE[p.tone]}`}>
                <p.fixIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <p><span className="font-bold">SamadhanAI: </span>{p.fix}</p>
              </div>
              <button onClick={() => run(p.scenario)} className="mt-4 inline-flex items-center gap-1.5 self-start text-sm font-semibold text-indigo-700 hover:text-indigo-900">
                <PlayCircle className="h-4 w-4" /> Run this scenario live <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <SectionHead eyebrow="How it works" title="A 4-stage pipeline in about 4 seconds"
            sub="It sits between the citizen channels and the department queues. Existing systems keep working, and every ticket arrives complete, de-duplicated and explained." />
          <div className="mt-12 grid gap-4 md:grid-cols-4">
            {STEPS.map((s, i) => (
              <div key={s.title} className="relative rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-navy text-saffron-500"><s.icon className="h-5 w-5" /></span>
                  <span className="text-3xl font-extrabold text-slate-200">0{i + 1}</span>
                </div>
                <h3 className="mt-4 font-bold text-slate-900">{s.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{s.body}</p>
                {i < STEPS.length - 1 && <ArrowRight className="absolute -right-3.5 top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 rounded-full bg-white text-slate-400 ring-1 ring-slate-200 md:block" />}
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="font-semibold text-slate-500">Routes to:</span>
            {Object.values(DEPARTMENTS).map((d) => <span key={d.key} className={`rounded-md px-2 py-0.5 font-semibold ring-1 ring-inset ${d.chip}`}>{d.short}</span>)}
          </div>
        </div>
      </section>

      {/* ── Live numbers ── */}
      <section className="mx-auto max-w-[1400px] px-4 py-20 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.2fr]">
          <SectionHead center={false} eyebrow="Running right now" title="This is a working prototype, not a mock-up"
            sub="These figures update live as you submit complaints in the demo. It starts with 12 realistic Lucknow grievances from Gomti Nagar, Alambagh, Chinhat, Indiranagar, Hazratganj and Bakshi Ka Talab." />
          <div className="grid grid-cols-2 gap-4">
            {[
              { v: m.active, l: 'Active tickets', s: `${m.total} processed this session` },
              { v: `${m.clusteredTickets} → ${m.clusterCount}`, l: 'Reports → incidents', s: `${m.saved} duplicate dispatches avoided` },
              { v: `${m.avgConfidence}%`, l: 'Avg routing confidence', s: 'Gate threshold 75%' },
              { v: m.hitl, l: 'Awaiting human review', s: 'Never auto-routed below the gate' },
            ].map((k) => (
              <div key={k.l} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-3xl font-extrabold tabular-nums text-slate-900">{k.v}</div>
                <div className="mt-1 text-sm font-semibold text-slate-700">{k.l}</div>
                <div className="text-xs text-slate-500">{k.s}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Trust ── */}
      <section className="bg-navy py-20 text-white">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <SectionHead dark eyebrow="Why government can trust it" title="AI that shows its work"
            sub="Public-sector routing has to be accountable. Every SamadhanAI decision can be audited and reversed." />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TRUST.map((t) => (
              <div key={t.title} className="rounded-2xl bg-white/[0.04] p-5 ring-1 ring-white/10">
                <t.icon className="h-6 w-6 text-saffron-500" />
                <h3 className="mt-3 font-bold">{t.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-400">{t.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Stakeholders ── */}
      <section className="mx-auto max-w-[1400px] px-4 py-20 sm:px-6">
        <SectionHead eyebrow="Who benefits" title="Better for every side of the counter" />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {STAKEHOLDERS.map((s) => (
            <div key={s.who} className="rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-saffron-50 text-saffron-700"><s.icon className="h-6 w-6" /></div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">{s.who}</h3>
              <ul className="mt-3 space-y-2">
                {s.points.map((pt) => <li key={pt} className="flex gap-2 text-sm text-slate-600"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{pt}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ── Integration & roadmap ── */}
      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <SectionHead center={false} eyebrow="Deployment" title="Plugs in. Doesn't replace."
                sub="SamadhanAI is a middleware API. Channels send complaints in, and departments keep their existing queues. Only routing quality changes." />
              <div className="mt-6 space-y-3 text-sm">
                {[
                  [Plug, 'Intake API in front of IGRS, the 1076 IVR transcript feed, WhatsApp and web forms'],
                  [MapPin, 'Ward GIS layer and Revenue village master make jurisdiction authoritative'],
                  [Cpu, 'Runs on state data-centre infrastructure, with an optional LLM behind a gateway'],
                ].map(([Icon, text]) => (
                  <div key={text} className="flex gap-3 rounded-xl bg-white p-3 ring-1 ring-slate-200"><Icon className="h-5 w-5 shrink-0 text-indigo-600" /><span className="text-slate-700">{text}</span></div>
                ))}
              </div>
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.18em] text-saffron-600">Proposed rollout</div>
              <ol className="mt-4 space-y-3">
                {ROADMAP.map((r, i) => (
                  <li key={r.phase} className="flex gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                    <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-full font-bold ${i === 0 ? 'bg-saffron-500 text-navy' : 'bg-slate-100 text-slate-600'}`}>{i === 0 ? <Rocket className="h-5 w-5" /> : i + 1}</div>
                    <div>
                      <div className="text-xs font-semibold text-slate-500">{r.phase}</div>
                      <h3 className="font-bold text-slate-900">{r.title}</h3>
                      <p className="mt-0.5 text-sm text-slate-600">{r.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="mx-auto max-w-[1400px] px-4 py-20 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-navy px-6 py-14 text-center text-white sm:px-12">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-saffron-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
          <h2 className="relative text-3xl font-extrabold tracking-tight sm:text-4xl">See all four fixes in under three minutes.</h2>
          <p className="relative mx-auto mt-3 max-w-2xl text-slate-400">Each scenario runs live through the real engine. The officer dashboard, incident clusters and review queue update as it goes.</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            {[['vague', '1 · Vague → Clarify'], ['duplicate', '2 · Duplicate Spike'], ['split', '3 · Multi-Dept Split'], ['hitl', '4 · Ambiguous → HITL']].map(([id, label]) => (
              <button key={id} onClick={() => run(id)} className="rounded-xl bg-white/5 px-4 py-2.5 text-sm font-semibold ring-1 ring-white/15 hover:bg-white/10">{label}</button>
            ))}
          </div>
          <button onClick={() => go('citizen')} className="relative mt-6 inline-flex items-center gap-2 rounded-xl bg-saffron-500 px-6 py-3 text-sm font-bold text-navy hover:bg-saffron-400">
            <PlayCircle className="h-5 w-5" /> Launch live demo
          </button>
        </div>
      </section>
    </div>
  )
}
