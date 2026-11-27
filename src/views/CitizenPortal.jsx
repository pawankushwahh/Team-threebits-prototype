import { useEffect, useRef, useState } from 'react'
import PhoneIntake from './citizen/PhoneIntake.jsx'
import PipelineInspector from './citizen/PipelineInspector.jsx'
import { useStore } from '../state/store.jsx'
import { runTriagePipeline } from '../engine/triageEngine.js'
import { DEPARTMENTS } from '../data/departments.js'
import { SCENARIOS } from '../data/scenarios.js'
import { PageHeader, Badge } from '../components/kit.jsx'

let msgSeq = 1
const msg = (m) => ({ id: msgSeq++, at: new Date().toISOString(), ...m })

const GREETING = msg({
  from: 'bot',
  text: 'Namaste! 🙏 Main aapka Jan Shikayat Sahayak hoon.\nApni samasya Hindi, Hinglish ya English mein likhein, bolein ya photo bhejein.',
})

const emptyTrace = () => ({
  steps: [0, 1, 2, 3].map(() => ({ status: 'idle', data: null })),
  engineNote: null,
  elapsed: null,
  question: null,
  clarification: null,
})

function ackMessage(plan, language) {
  const [p, ...subs] = plan.tickets
  const en = language === 'English'
  const d = DEPARTMENTS[p.department]
  const subLines = subs.map((s) => {
    const sd = DEPARTMENTS[s.department]
    return en
      ? `Also sent linked ticket ${s.id} to ${sd.short}${s.status === 'HITL Pending' ? ' (under review)' : ''}.`
      : `Saath hi ${sd.hi} (${sd.short}) ko linked ticket ${s.id} bheja gaya hai${s.status === 'HITL Pending' ? ' (jaanch mein)' : ''}.`
  })
  let head
  if (p.status === 'HITL Pending') {
    head = en
      ? `✅ Complaint registered — Ticket ${p.id}.\nA senior officer is verifying the right department (within 2 hours).`
      : `✅ Aapki shikayat darj ho gayi hai — Ticket ${p.id}.\nSahi vibhag tay karne ke liye ek varisht adhikari jaanch kar rahe hain (2 ghante ke andar).`
  } else if (p.clusterId) {
    const n = plan.cluster.cluster.ticketIds.length
    head = en
      ? `✅ Ticket ${p.id} registered.\n${n - 1} other citizens reported the same issue — your complaint is linked to Incident ${p.clusterId} and priority is now ${p.priority}.`
      : `✅ Ticket ${p.id} darj.\nIs samasya ki ${n - 1} shikayatein pehle se mili hain — aapki shikayat Incident ${p.clusterId} se jod di gayi hai. Prathmikta badhakar ${p.priority} kar di gayi hai.`
  } else {
    head = en
      ? `✅ Complaint registered.\nTicket: ${p.id}\nDepartment: ${d.name}\nResolution target: ${p.slaHours} hours`
      : `✅ Aapki shikayat darj ho gayi hai.\nTicket: ${p.id}\nVibhag: ${d.hi} (${d.short})\nSamadhan samay: ${p.slaHours} ghante`
  }
  return msg({ from: 'bot', text: [head, ...subLines].join('\n'), card: { tickets: plan.tickets } })
}

export default function CitizenPortal() {
  const { state, dispatch, toast } = useStore()
  const [messages, setMessages] = useState([GREETING])
  const [phase, setPhase] = useState('idle') // idle | processing | clarify
  const [pending, setPending] = useState(null)
  const [trace, setTrace] = useState(emptyTrace)
  const ctxRef = useRef(null)
  ctxRef.current = { tickets: state.tickets, clusters: state.clusters, counters: state.counters, settings: state.settings }

  const process = async (payload, { fresh = false, quickReplies } = {}) => {
    const body = payload.text || (payload.imageTag ? `[Photo] ${payload.imageTag}` : '')
    if (!body) return
    setMessages((m) => [...m, msg({ from: 'citizen', text: payload.text || '📷 Photo', image: payload.imageUrl, channel: payload.channel })])

    const isAnswer = phase === 'clarify' && pending && !fresh
    const input = isAnswer
      ? { text: pending.text, imageTag: pending.imageTag, channel: pending.channel, clarification: { question: pending.question, answer: body } }
      : { text: body, imageTag: payload.imageTag, channel: payload.channel }

    setPhase('processing')
    setTrace({ ...emptyTrace(), clarification: input.clarification || null })
    dispatch({ type: 'PIPELINE', pipeline: { active: true, stage: -1, outcome: null } })
    await new Promise((r) => setTimeout(r, 250)) // let the "Intake" node light up

    try {
      const res = await runTriagePipeline(input, ctxRef.current, (ev) => {
        setTrace((t) => {
          const steps = t.steps.map((s, i) => (i === ev.stage ? { status: ev.status, data: ev.data ?? s.data } : s))
          return { ...t, steps, engineNote: ev.engineNote !== undefined ? ev.engineNote : t.engineNote }
        })
        if (ev.status === 'running') dispatch({ type: 'PIPELINE', pipeline: { active: true, stage: ev.stage } })
      })

      if (res.type === 'clarify') {
        setTrace((t) => ({ ...t, question: res.question, elapsed: res.elapsed }))
        setPending({ ...input, question: res.question })
        setMessages((m) => [...m, msg({ from: 'bot', tone: 'clarify', text: res.question, quickReplies: quickReplies || pending?.quickReplies || ['Ward 18, Alambagh — Krishna Nagar Metro Station ke paas'] })])
        setPhase('clarify')
        dispatch({ type: 'PIPELINE', pipeline: { active: false, stage: -1, outcome: null } })
        return
      }

      setTrace((t) => ({ ...t, elapsed: res.elapsed }))
      dispatch({ type: 'COMMIT_PLAN', plan: res.plan })
      const p = res.plan.tickets[0]
      const outcome = p.status === 'HITL Pending' ? 'hitl' : p.clusterId ? 'clustered' : 'routed'
      dispatch({ type: 'PIPELINE', pipeline: { active: false, stage: -1, outcome } })
      setMessages((m) => [...m, ackMessage(res.plan, res.extraction.language)])
      setPending(null)
      setPhase('idle')
      toast(
        outcome === 'hitl' ? `${p.id} sent to HITL review queue (confidence ${p.confidence}%)`
          : outcome === 'clustered' ? `${p.id} merged into ${p.clusterId} — priority ${p.priority}`
            : `${p.id} routed to ${DEPARTMENTS[p.department].short}${res.plan.tickets.length > 1 ? ` + ${res.plan.tickets.length - 1} linked sub-ticket` : ''}`,
        outcome === 'hitl' ? 'amber' : outcome === 'clustered' ? 'fuchsia' : 'indigo',
      )
      setTimeout(() => dispatch({ type: 'PIPELINE', pipeline: { outcome: null } }), 4000)
    } catch (err) {
      setMessages((m) => [...m, msg({ from: 'bot', text: `Kshama karein, takneeki samasya aayi (${err.message}). Kripya dobara koshish karein.` })])
      setPhase('idle')
      dispatch({ type: 'PIPELINE', pipeline: { active: false, stage: -1, outcome: null } })
    }
  }

  const onScenario = (s) => {
    setPending(null)
    process({ text: s.text, channel: 'Text' }, { fresh: true, quickReplies: s.quickReplies })
  }

  // Scenarios launched from the landing page run here once the view is visible.
  useEffect(() => {
    if (!state.pendingScenario || phase === 'processing') return
    const s = SCENARIOS.find((x) => x.id === state.pendingScenario)
    dispatch({ type: 'CLEAR_SCENARIO' })
    if (s) setTimeout(() => onScenario(s), 350)
  }, [state.pendingScenario]) // eslint-disable-line react-hooks/exhaustive-deps

  const onOpen = (ticket, target) => {
    if (target === 'officer') dispatch({ type: 'SET_VIEW', view: 'officer', ticketId: ticket.id })
    else if (target === 'hitl') dispatch({ type: 'SET_VIEW', view: 'clusters', tab: 'hitl', ticketId: null })
    else dispatch({ type: 'SET_VIEW', view: 'clusters', tab: 'clusters', ticketId: null })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Citizen Intake"
        description="What a citizen sees on WhatsApp, web or IVR — and, alongside it, every decision the AI makes"
        actions={<Badge variant="secondary">हिंदी · Hinglish · English · Voice · Photo</Badge>}
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[400px_minmax(0,1fr)] xl:gap-8">
        <PhoneIntake messages={messages} phase={phase} onSubmit={(p) => process(p)} onScenario={onScenario} />
        <div className="min-w-0">
          <PipelineInspector trace={trace} onOpen={onOpen} />
        </div>
      </div>
    </div>
  )
}
