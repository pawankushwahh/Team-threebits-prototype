import { useState } from 'react'
import { ShieldCheck, Presentation, Smartphone, LayoutDashboard, Network, Settings, RotateCcw, Cpu, Sparkles } from 'lucide-react'
import { useStore, useMetrics } from '../state/store.jsx'
import SettingsModal from './SettingsModal.jsx'

const TABS = [
  { key: 'landing', label: 'Overview', sub: 'The pitch', icon: Presentation },
  { key: 'citizen', label: 'Citizen Intake', sub: '+ AI Pipeline Inspector', icon: Smartphone },
  { key: 'officer', label: 'Officer Command', sub: 'Triage dashboard', icon: LayoutDashboard },
  { key: 'clusters', label: 'Clusters & HITL', sub: 'Incidents · review queue', icon: Network },
]

export default function TopNav() {
  const { state, dispatch, toast } = useStore()
  const m = useMetrics()
  const [open, setOpen] = useState(false)
  const llm = state.settings.provider !== 'local' && state.settings.apiKey

  return (
    <header className="bg-navy text-white shadow-lg shadow-slate-900/20">
      <div className="h-1 w-full bg-gradient-to-r from-saffron-500 via-white to-emerald-600 opacity-90" />
      <div className="mx-auto max-w-[1600px] px-4 lg:px-6 flex flex-wrap items-center gap-3 py-2.5">
        <button onClick={() => dispatch({ type: 'SET_VIEW', view: 'landing' })} className="flex items-center gap-2.5 mr-2 text-left">
          <div className="grid place-items-center h-9 w-9 rounded-lg bg-saffron-500 text-navy shadow-inner">
            <ShieldCheck className="h-5 w-5" strokeWidth={2.5} />
          </div>
          <div className="leading-tight">
            <div className="font-extrabold tracking-tight text-[17px]">Samadhan<span className="text-saffron-500">AI</span></div>
            <div className="text-[10.5px] text-slate-400 font-medium">UP Grievance Intake · Triage · Routing Middleware</div>
          </div>
        </button>

        <nav className="flex items-center gap-1 rounded-xl bg-white/5 p-1 ring-1 ring-white/10 order-3 lg:order-none w-full lg:w-auto overflow-x-auto">
          {TABS.map((t) => {
            const active = state.view === t.key
            const badge = t.key === 'clusters' ? m.hitl : t.key === 'officer' ? m.p0 : 0
            return (
              <button
                key={t.key}
                onClick={() => dispatch({ type: 'SET_VIEW', view: t.key })}
                className={`relative flex items-center gap-2 rounded-lg px-3 py-1.5 text-left transition whitespace-nowrap ${active ? 'bg-white text-navy shadow' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}
              >
                <t.icon className="h-4 w-4 shrink-0" />
                <span className="leading-tight">
                  <span className="block text-[13px] font-semibold">{t.label}</span>
                  <span className={`block text-[10px] ${active ? 'text-slate-500' : 'text-slate-400'}`}>{t.sub}</span>
                </span>
                {badge > 0 && (
                  <span className={`ml-1 rounded-full px-1.5 text-[10px] font-bold ${t.key === 'officer' ? 'bg-red-600 text-white' : 'bg-amber-400 text-amber-950'}`}>
                    {t.key === 'officer' ? `${badge} P0` : `${badge} HITL`}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => setOpen(true)}
            className={`hidden sm:flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ring-1 ${llm ? 'bg-indigo-500/20 text-indigo-200 ring-indigo-400/40' : 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/30'}`}
            title="Intelligence engine mode"
          >
            {llm ? <Sparkles className="h-3.5 w-3.5" /> : <Cpu className="h-3.5 w-3.5" />}
            {llm ? `LLM · ${state.settings.provider === 'gemini' ? 'Gemini' : 'OpenAI'}` : 'Local Engine · Offline-ready'}
          </button>
          <button
            onClick={() => { dispatch({ type: 'RESET' }); toast('Demo state reset to the 12 pre-loaded Lucknow grievances', 'slate') }}
            className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"
            title="Reset demo data"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white" title="Settings">
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
      {open && <SettingsModal onClose={() => setOpen(false)} />}
    </header>
  )
}
