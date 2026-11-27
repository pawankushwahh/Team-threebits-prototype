import { Inbox, ScanText, Copy, GitBranch, ShieldCheck, ChevronRight, Activity } from 'lucide-react'
import { useStore, useMetrics } from '../state/store.jsx'
import { timeAgo, useNow } from './ui.jsx'

const STAGES = [
  { label: 'Intake', icon: Inbox },
  { label: 'Extraction', icon: ScanText },
  { label: 'Dedup Vectors', icon: Copy },
  { label: 'Jurisdiction Graph', icon: GitBranch },
  { label: 'Confidence Gate', icon: ShieldCheck },
]

const TONE = {
  indigo: 'text-indigo-700', amber: 'text-amber-700', fuchsia: 'text-fuchsia-700', teal: 'text-teal-700',
  green: 'text-green-700', sky: 'text-sky-700', slate: 'text-slate-600',
}

export default function PipelineIndicator() {
  const { state } = useStore()
  const m = useMetrics()
  const now = useNow(15000)
  const { active, stage, outcome } = state.pipeline
  const last = state.activity[0]
  // stage -1 = idle; 0..3 = engine stages (offset +1 because "Intake" is stage 0 in the strip)
  const current = active ? stage + 1 : -1

  return (
    <div className="border-b border-slate-200 bg-white/90 backdrop-blur hidden md:block">
      <div className="mx-auto max-w-[1600px] px-4 lg:px-6 py-1.5 flex items-center gap-4">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 shrink-0">
          <span className="relative flex h-2 w-2">
            <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${active ? 'animate-ping bg-saffron-500' : 'bg-emerald-400 animate-ping [animation-duration:2.5s]'}`} />
            <span className={`relative inline-flex h-2 w-2 rounded-full ${active ? 'bg-saffron-500' : 'bg-emerald-500'}`} />
          </span>
          Live System Pipeline
        </div>
        <div className="flex items-center gap-0.5">
          {STAGES.map((s, i) => {
            const done = active && i < current
            const running = active && i === current
            return (
              <div key={s.label} className="flex items-center">
                <div className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-all ${running ? 'bg-saffron-500 text-navy shadow-md scale-105' : done ? 'bg-indigo-50 text-indigo-700' : 'text-slate-400'}`}>
                  <s.icon className={`h-3.5 w-3.5 ${running ? 'animate-pulse' : ''}`} />
                  {s.label}
                </div>
                {i < STAGES.length - 1 && <ChevronRight className={`h-3.5 w-3.5 ${done ? 'text-indigo-400' : 'text-slate-300'}`} />}
              </div>
            )
          })}
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          <div className="flex items-center gap-1 text-[11px] font-semibold">
            <span className={`rounded-md px-2 py-1 ${outcome === 'routed' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}`}>Routed {m.active - m.hitl}</span>
            <span className={`rounded-md px-2 py-1 ${outcome === 'clustered' ? 'bg-fuchsia-600 text-white' : 'bg-slate-100 text-slate-500'}`}>Clusters {m.liveClusters}</span>
            <span className={`rounded-md px-2 py-1 ${outcome === 'hitl' ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-500'}`}>HITL {m.hitl}</span>
          </div>
        </div>
        {last && (
          <div className="ml-auto flex items-center gap-2 min-w-0 text-xs">
            <Activity className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span key={last.id} className={`truncate font-medium animate-fadeup ${TONE[last.tone] || TONE.slate}`}>{last.text}</span>
            <span className="text-slate-400 shrink-0">{timeAgo(last.at, now)}</span>
          </div>
        )}
      </div>
    </div>
  )
}
