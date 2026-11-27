import { useEffect, useState } from 'react'
import {
  ScrollText, Cpu, WifiOff, UserCheck, Lock, Languages, Plug, MapPin, Server, Check, Play, CornerDownRight,
} from 'lucide-react'
import { useStore, useMetrics } from '../state/store.jsx'
import { DEPARTMENTS } from '../data/departments.js'
import { PriorityBadge } from '../components/ui.jsx'
import { Button, cx } from '../components/kit.jsx'

// ─────────────────────────────────────────────────────────────────────────────
// Hero: one citizen sentence, the words the engine picked out, and the ticket it
// produced. Figures match what the local engine returns for the four demo
// scenarios (see `npm run test:engine`).
// Text parts are plain strings or [text, field] pairs; the field colours the
// underline and the matching row in the ticket.
// ─────────────────────────────────────────────────────────────────────────────
const FIELD = {
  issue: { line: 'decoration-blue-500', dot: 'bg-blue-500' },
  place: { line: 'decoration-emerald-500', dot: 'bg-emerald-500' },
  time: { line: 'decoration-yellow-500', dot: 'bg-yellow-500' },
  linked: { line: 'decoration-red-400', dot: 'bg-red-400' },
}

const EXAMPLES = [
  {
    key: 'vague',
    tab: 'Vague',
    parts: ['Hamare mohalle mein ', ['2 din se', 'time'], ' ', ['paani nahi aa raha', 'issue'], ' hai'],
    rows: [
      ['issue', 'Issue', 'Water supply disruption'],
      ['time', 'Since', '2 days'],
      ['place', 'Place', null],
    ],
    depts: ['JAL_NIGAM'],
    p: 'P1',
    conf: 90,
    tone: 'blue',
    outcome: 'Asks one question before a ticket is created',
    detail: '“Kripya apna Ward ya nazdeeki landmark batayein…”',
  },
  {
    key: 'duplicate',
    tab: 'Duplicate',
    parts: [['Gomti Nagar Sector 4', 'place'], ' mein subah se paani ki ', ['main pipeline phat gayi', 'issue'], ' hai, sadak par paani bhara hai'],
    rows: [
      ['issue', 'Issue', 'Water main pipeline burst'],
      ['place', 'Place', 'Sector 4, Gomti Nagar, Ward 72'],
    ],
    depts: ['JAL_NIGAM'],
    p: 'P0',
    conf: 93,
    tone: 'red',
    outcome: 'Added to incident INC-104 as the 4th report',
    detail: 'Four reports of one burst raise the incident from P1 to P0.',
  },
  {
    key: 'split',
    tab: 'Overlap',
    parts: [['Chinhat Tiwariganj road', 'place'], ' par Jal Nigam ki ', ['pipe leak', 'issue'], ' ho rahi hai aur ', ['road poori toot gayi', 'linked'], ' hai'],
    rows: [
      ['issue', 'Issue', 'Water pipeline leakage'],
      ['linked', 'Also', 'Road damage'],
      ['place', 'Place', 'Tiwariganj, Chinhat'],
    ],
    depts: ['JAL_NIGAM', 'PWD'],
    p: 'P2',
    conf: 90,
    tone: 'green',
    outcome: 'Split into two linked tickets',
    detail: 'Jal Nigam owns the repair (90%). PWD restores the road (82%).',
  },
  {
    key: 'hitl',
    tab: 'Unsure',
    parts: [['Ward 12', 'place'], ' ke paas kuch log ', ['sarkari zameen par kabza', 'issue'], ' kar rahe hain aur ', ['bijli ka taar bhi tod diya', 'linked']],
    rows: [
      ['issue', 'Issue', 'Land encroachment'],
      ['linked', 'Also', 'Electric line damaged'],
      ['place', 'Place', 'Ward 12, Lucknow'],
    ],
    depts: ['REVENUE', 'UPPCL'],
    p: 'P2',
    conf: 64,
    tone: 'yellow',
    outcome: 'Held for an officer to decide',
    detail: 'Revenue 64% vs UP Police 36%, below the 75% gate.',
  },
]

const OUTCOME_TONE = {
  blue: 'bg-blue-500/10 ring-blue-500/20',
  red: 'bg-red-500/10 ring-red-500/20',
  green: 'bg-emerald-500/10 ring-emerald-500/20',
  yellow: 'bg-yellow-400/15 ring-yellow-500/25',
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduced
}

function TicketSlip() {
  const [i, setI] = useState(0)
  const [held, setHeld] = useState(false) // stop cycling once the visitor picks a tab
  const [hover, setHover] = useState(false)
  const reduced = usePrefersReducedMotion()

  useEffect(() => {
    if (held || hover || reduced) return undefined
    const t = setTimeout(() => setI((x) => (x + 1) % EXAMPLES.length), 7000)
    return () => clearTimeout(t)
  }, [i, held, hover, reduced])

  const ex = EXAMPLES[i]
  const pick = (k) => { setI(k); setHeld(true) }
  const onKey = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next = (i + (e.key === 'ArrowRight' ? 1 : EXAMPLES.length - 1)) % EXAMPLES.length
    pick(next)
    e.currentTarget.querySelectorAll('[role=tab]')[next]?.focus()
  }

  return (
    <div className="rounded-2xl bg-card ring-1 ring-border" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <div role="tablist" aria-label="Example complaints" onKeyDown={onKey} className="flex gap-1 overflow-x-auto border-b px-3 pt-3 scroll-thin">
        {EXAMPLES.map((e, k) => (
          <button
            key={e.key}
            role="tab"
            id={`slip-tab-${e.key}`}
            aria-selected={k === i}
            aria-controls="slip-panel"
            tabIndex={k === i ? 0 : -1}
            onClick={() => pick(k)}
            className={cx(
              '-mb-px whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 rounded-t-md',
              k === i ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {e.tab}
          </button>
        ))}
      </div>

      <div id="slip-panel" role="tabpanel" aria-labelledby={`slip-tab-${ex.key}`} key={ex.key} className="p-5 motion-safe:animate-fadeup sm:p-6">
        <p className="text-xs text-muted-foreground">Citizen wrote, on WhatsApp</p>
        <p className="mt-2 text-lg leading-relaxed text-foreground sm:text-xl">
          “{ex.parts.map((part, k) => (typeof part === 'string'
            ? <span key={k}>{part}</span>
            : <span key={k} className={cx('underline decoration-2 underline-offset-[6px]', FIELD[part[1]].line)}>{part[0]}</span>))}”
        </p>

        <div className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
          <CornerDownRight className="h-3.5 w-3.5" /> SamadhanAI turned it into
        </div>

        <dl className="mt-3 divide-y rounded-xl bg-background text-sm ring-1 ring-border">
          {ex.rows.map(([field, label, value]) => (
            <div key={label} className="flex items-baseline gap-3 px-4 py-2.5">
              <dt className="flex w-16 shrink-0 items-center gap-2 text-muted-foreground">
                <span className={cx('h-2 w-2 shrink-0 translate-y-px rounded-full', FIELD[field].dot)} />{label}
              </dt>
              <dd className="min-w-0 font-medium">
                {value ?? <span className="font-normal text-muted-foreground">Not given, so it asks</span>}
              </dd>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5">
            <dt className="w-16 shrink-0 text-muted-foreground">Sent to</dt>
            <dd className="flex flex-wrap items-center gap-1.5">
              {ex.depts.map((d, k) => (
                <span key={d} className="inline-flex items-center gap-1.5 rounded-md border bg-card px-2 py-0.5 text-xs font-medium">
                  <span className={cx('h-1.5 w-1.5 rounded-full', DEPARTMENTS[d].bar)} />
                  {DEPARTMENTS[d].short}{ex.depts.length > 1 && <span className="text-muted-foreground">{k === 0 ? 'owner' : 'linked'}</span>}
                </span>
              ))}
              <PriorityBadge p={ex.p} />
            </dd>
          </div>
          <div className="px-4 py-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Routing confidence</span>
              <span className={cx('font-semibold tabular-nums', ex.conf < 75 ? 'text-yellow-700 dark:text-yellow-300' : 'text-foreground')}>{ex.conf}%</span>
            </div>
            <div className="relative mt-2 h-1.5 rounded-full bg-muted">
              <div className={cx('h-full rounded-full transition-[width] duration-700 motion-reduce:transition-none', ex.conf < 75 ? 'bg-yellow-500' : 'bg-primary')} style={{ width: `${ex.conf}%` }} />
              <div className="absolute -top-1 h-3.5 w-0.5 rounded bg-foreground/60" style={{ left: '75%' }} />
            </div>
            <div className="mt-1 text-[11px] text-muted-foreground" style={{ paddingLeft: 'calc(75% - 1.75rem)' }}>75% gate</div>
          </div>
        </dl>

        <div className={cx('mt-3 rounded-xl px-4 py-3 ring-1', OUTCOME_TONE[ex.tone])}>
          <div className="text-sm font-semibold text-foreground">{ex.outcome}</div>
          <div className="mt-0.5 text-sm text-muted-foreground">{ex.detail}</div>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────── Page content ───────────────────────────────
const STEPS = [
  { title: 'Understand', body: 'Reads Hindi, Hinglish, English, voice or a photo and pulls out the issue, the place and how long it has lasted. If the place is missing, it asks once.' },
  { title: 'Check for duplicates', body: 'Compares the complaint with open tickets nearby from the last 72 hours. Repeat reports join one incident, and four or more raise it to P0.' },
  { title: 'Route', body: 'Picks the UP department responsible for that issue at that location. A complaint that covers two departments becomes two linked tickets.' },
  { title: 'Decide or ask', body: 'Sets priority and SLA. At 75% confidence or above it routes the ticket; below that it waits for an officer, with its reasons shown.' },
]

const PROBLEMS = [
  {
    title: 'Incomplete complaints',
    today: '“Paani nahi aa raha” arrives with no ward or landmark. It bounces between offices or is closed for insufficient details.',
    fix: 'Asks one targeted question in Hindi before the ticket exists.',
    scenario: 'vague',
  },
  {
    title: 'Duplicate reports',
    today: 'One burst main produces many separate tickets, each assigned and closed on its own. The size of the problem stays hidden.',
    fix: 'Groups reports of the same issue in the same area into one incident and raises its priority as reports grow.',
    scenario: 'duplicate',
  },
  {
    title: 'Wrong department',
    today: 'A leak that also broke the road belongs to two departments. It goes to one, waits, then gets transferred.',
    fix: 'Sends it to the right UP department and splits overlapping issues into linked tickets with one owner.',
    scenario: 'split',
  },
  {
    title: 'Unexplained decisions',
    today: 'Keyword rules route tickets silently. Officers can’t see why a ticket reached them, so they can’t trust it.',
    fix: 'Shows its reasons in plain language and sends anything under 75% confidence to an officer.',
    scenario: 'hitl',
  },
]

const TRUST = [
  { icon: ScrollText, title: 'Every decision is explained', body: 'Officers see the exact phrases, rules and scores behind each routing, plus a full audit trail.' },
  { icon: UserCheck, title: 'Officers make the close calls', body: 'Low-confidence tickets are never guessed. An officer confirms or overrides in one click, and it is logged.' },
  { icon: Cpu, title: 'AI only where it helps', body: 'An optional LLM can read the complaint. Duplicate checks, routing and the 75% gate stay rule-based and repeatable.' },
  { icon: WifiOff, title: 'Works without an API key', body: 'The local engine runs fully in the browser. If the LLM fails, it falls back automatically and the citizen never notices.' },
  { icon: Lock, title: 'Collects only what routing needs', body: 'Citizen phone numbers are masked in officer views, and only the fields needed for routing are extracted.' },
  { icon: Languages, title: 'Speaks the citizen’s language', body: 'Devanagari, romanised Hindi and English, voice in hi-IN and en-IN, and replies in the language the citizen used.' },
]

const PEOPLE = [
  { who: 'Citizens', points: ['File in their own words, by text, voice or photo', 'Get one follow-up question instead of a rejection', 'Receive Hindi updates when their issue is part of a wider incident'] },
  { who: 'Department officers', points: ['See fewer misrouted and duplicate tickets', 'Get a two-line English brief with the original text', 'See P0 safety hazards first, with 4-hour SLAs'] },
  { who: 'CM Office and IT & Electronics', points: ['See systemic problems as incidents, not noise', 'Track routing confidence and how often officers step in', 'Keep existing systems; SamadhanAI sits in front of them'] },
]

const ROLLOUT = [
  { title: 'Pilot', body: 'Two Nagar Nigam zones in Lucknow, in shadow mode next to current routing, to measure how often they agree.' },
  { title: 'Assisted routing', body: 'Officers act on SamadhanAI suggestions. The review queue is staffed, and ward GIS and the village master are connected.' },
  { title: 'District scale', body: 'All Lucknow channels, then other high-volume districts. Thresholds are tuned from officer decisions.' },
  { title: 'Statewide', body: 'All 75 districts behind one intake API, with incident analytics for the CM dashboard.' },
]

const DEMOS = [['vague', 'Vague complaint'], ['duplicate', 'Duplicate reports'], ['split', 'Two departments'], ['hitl', 'Unsure, so it asks']]

function Section({ id, title, intro, children, className }) {
  return (
    <section id={id} className={cx('scroll-mt-16 border-t', className)}>
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="max-w-2xl">
          <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-[2.5rem] sm:leading-[1.15]">{title}</h2>
          {intro && <p className="mt-4 text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">{intro}</p>}
        </div>
        {children}
      </div>
    </section>
  )
}

export default function Landing() {
  const { dispatch } = useStore()
  const m = useMetrics()
  const go = (view) => { dispatch({ type: 'SET_VIEW', view, ticketId: null }); window.scrollTo({ top: 0 }) }
  const run = (id) => { dispatch({ type: 'RUN_SCENARIO', id }); window.scrollTo({ top: 0 }) }

  const live = [
    { v: m.active, l: 'Active tickets', s: `${m.total} processed this session`, dot: 'bg-blue-500' },
    { v: m.p0, l: 'P0 critical', s: '4-hour SLA', dot: 'bg-red-500' },
    { v: `${m.clusteredTickets} → ${m.clusterCount}`, l: 'Reports merged into incidents', s: `${m.saved} duplicate dispatches avoided`, dot: 'bg-emerald-500' },
    { v: m.hitl, l: 'Waiting for an officer', s: 'Below the 75% gate', dot: 'bg-yellow-500' },
  ]

  return (
    <div className="bg-background text-foreground">
      {/* ── Hero ── */}
      <section className="mx-auto grid max-w-6xl items-start gap-12 px-4 pb-16 pt-12 sm:px-6 sm:pt-20 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14 lg:pb-24">
        <div className="lg:pt-6">
          <p className="text-sm text-muted-foreground">AI Kaushal Hackathon prototype for the Government of Uttar Pradesh × InMobi</p>
          <h1 className="mt-5 text-balance text-[2.5rem] font-semibold leading-[1.06] tracking-tight sm:text-[3.25rem] xl:text-[3.5rem]">
            Every grievance reaches the right desk the first time.
          </h1>
          <p lang="hi" className="mt-4 font-devanagari text-xl leading-snug text-muted-foreground sm:text-2xl">
            हर शिकायत, सही विभाग तक, पहली बार में।
          </p>
          <p className="mt-6 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            SamadhanAI sits in front of grievance systems like IGRS and CM Helpline 1076. It reads complaints in
            Hindi, Hinglish or English, merges duplicates, sends each one to the right UP department, and asks an
            officer when it isn’t sure.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" onClick={() => go('citizen')}><Play /> Try the live demo</Button>
            <Button size="lg" variant="outline" onClick={() => go('officer')}>Open officer dashboard</Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">Runs in your browser with no API key.</p>
        </div>
        <TicketSlip />
      </section>

      {/* ── How it works ── */}
      <Section id="how" title="Four checks, in about four seconds"
        intro="Each complaint passes through the same four stages before it reaches a department queue.">
        <ol className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative">
              <div className="flex items-center gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground tabular-nums">{i + 1}</span>
                {i < STEPS.length - 1 && <span aria-hidden className="hidden h-px flex-1 bg-border lg:block" />}
              </div>
              <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-6 text-sm">
          <span className="text-muted-foreground">Routes to</span>
          {Object.values(DEPARTMENTS).map((d) => (
            <span key={d.key} className="inline-flex items-center gap-2"><span className={cx('h-2 w-2 rounded-full', d.bar)} />{d.short}</span>
          ))}
        </div>
      </Section>

      {/* ── Problem → fix ── */}
      <Section id="problem" title="Where complaints get stuck today"
        intro="Volume isn’t the hard part. Four problems at intake decide whether a complaint gets resolved or keeps moving between offices.">
        <div className="mt-10 overflow-hidden rounded-2xl ring-1 ring-border">
          <div className="hidden grid-cols-[13rem_1fr_1fr_10rem] gap-6 border-b bg-muted/50 px-6 py-3 text-sm text-muted-foreground lg:grid">
            <span>Problem</span><span>What happens today</span><span>What SamadhanAI does</span><span className="sr-only">Demo</span>
          </div>
          {PROBLEMS.map((p) => (
            <div key={p.title} className="grid gap-3 border-b px-5 py-6 last:border-0 sm:px-6 lg:grid-cols-[13rem_1fr_1fr_10rem] lg:gap-6">
              <h3 className="font-semibold">{p.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground"><span className="font-medium text-foreground lg:hidden">Today: </span>{p.today}</p>
              <p className="text-sm leading-relaxed"><span className="font-medium lg:hidden">With SamadhanAI: </span>{p.fix}</p>
              <div className="lg:text-right">
                <Button variant="outline" size="sm" onClick={() => run(p.scenario)}><Play /> Run this case</Button>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* ── Live numbers ── */}
      <Section title="These numbers are live"
        intro="The demo starts with 12 Lucknow grievances from Gomti Nagar, Alambagh, Chinhat, Indiranagar, Hazratganj and Bakshi Ka Talab. Submit a complaint and the figures below update.">
        <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-border ring-1 ring-border lg:grid-cols-4">
          {live.map((k) => (
            <div key={k.l} className="bg-card p-5 sm:p-6">
              <dt className="flex items-center gap-2 text-sm text-muted-foreground"><span className={cx('h-2 w-2 rounded-full', k.dot)} />{k.l}</dt>
              <dd className="mt-3 text-3xl font-semibold tabular-nums tracking-tight sm:text-4xl">{k.v}</dd>
              <dd className="mt-1 text-xs text-muted-foreground">{k.s}</dd>
            </div>
          ))}
        </dl>
      </Section>

      {/* ── Trust ── */}
      <Section id="trust" title="Every decision can be checked and reversed"
        intro="Routing public complaints has to be accountable, so SamadhanAI is built to be audited.">
        <div className="mt-10 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {TRUST.map((t) => (
            <div key={t.title}>
              <t.icon className="h-5 w-5 text-primary" />
              <h3 className="mt-3 font-semibold">{t.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t.body}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* ── Who benefits ── */}
      <Section title="What changes for each person involved">
        <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
          {PEOPLE.map((s) => (
            <div key={s.who} className="border-t-2 border-foreground/80 pt-5">
              <h3 className="text-lg font-semibold">{s.who}</h3>
              <ul className="mt-4 space-y-3">
                {s.points.map((pt) => (
                  <li key={pt} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />{pt}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      {/* ── Deployment & rollout ── */}
      <Section id="rollout" title="Works with what is already there"
        intro="SamadhanAI is a middleware API. Channels send complaints in, and departments keep their existing queues. Only routing quality changes.">
        <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
          <ul className="space-y-6">
            {[
              [Plug, 'Connects to existing channels', 'An intake API in front of IGRS, the 1076 IVR transcript feed, WhatsApp and web forms.'],
              [MapPin, 'Uses official location data', 'The ward GIS layer and Revenue village master make jurisdiction authoritative.'],
              [Server, 'Runs on state infrastructure', 'Hosted in the state data centre, with an optional LLM behind a gateway.'],
            ].map(([Icon, title, body]) => (
              <li key={title} className="flex gap-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted"><Icon className="h-[18px] w-[18px]" /></span>
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
                </div>
              </li>
            ))}
          </ul>

          <div>
            <h3 className="font-semibold">Proposed rollout</h3>
            <ol className="mt-6">
              {ROLLOUT.map((r, i) => (
                <li key={r.title} className="relative flex gap-4 pb-8 last:pb-0">
                  {i < ROLLOUT.length - 1 && <span aria-hidden className="absolute left-[15px] top-9 h-[calc(100%-2.5rem)] w-px bg-border" />}
                  <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-semibold tabular-nums',
                    i === 0 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground ring-1 ring-border')}>{i + 1}</span>
                  <div className="pt-1">
                    <div className="font-semibold">{r.title}</div>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{r.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Section>

      {/* ── Final call to action ── */}
      <section className="border-t">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="rounded-2xl bg-card px-6 py-12 ring-1 ring-border sm:px-12 sm:py-14">
            <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
              <div className="max-w-xl">
                <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-[2.5rem] sm:leading-[1.15]">See all four cases in under three minutes</h2>
                <p className="mt-4 text-muted-foreground">Each case runs through the real engine. The officer dashboard, incidents and review queue update as it goes.</p>
              </div>
              <Button size="lg" onClick={() => go('citizen')}><Play /> Try the live demo</Button>
            </div>
            <div className="mt-8 flex flex-wrap gap-2 border-t pt-6">
              <span className="mr-2 self-center text-sm text-muted-foreground">Or start with one case:</span>
              {DEMOS.map(([id, label]) => (
                <Button key={id} variant="outline" size="sm" onClick={() => run(id)}>{label}</Button>
              ))}
            </div>
          </div>
        </div>
        <footer className="mx-auto max-w-6xl px-4 pb-10 text-sm text-muted-foreground sm:px-6">
          SamadhanAI prototype. All demo data is illustrative.
        </footer>
      </section>
    </div>
  )
}
