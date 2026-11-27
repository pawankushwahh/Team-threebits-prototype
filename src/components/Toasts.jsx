import { CheckCircle2, X } from 'lucide-react'
import { useStore } from '../state/store.jsx'

const TONES = {
  indigo: 'border-blue-500', amber: 'border-amber-500', fuchsia: 'border-sky-500',
  teal: 'border-teal-500', green: 'border-green-500', slate: 'border-slate-400', red: 'border-red-500',
}

export default function Toasts() {
  const { state, dispatch } = useStore()
  return (
    <div className="themed fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-[min(380px,calc(100vw-2rem))]">
      {state.toasts.map((t) => (
        <div key={t.id} className={`flex items-start gap-2 rounded-xl border-l-4 bg-white px-4 py-3 text-sm shadow-xl ring-1 ring-slate-200 animate-fadeup ${TONES[t.tone] || TONES.indigo}`}>
          <CheckCircle2 className="h-4 w-4 mt-0.5 text-slate-500 shrink-0" />
          <span className="flex-1 text-slate-700">{t.text}</span>
          <button onClick={() => dispatch({ type: 'DISMISS_TOAST', id: t.id })} className="text-slate-400 hover:text-slate-600"><X className="h-4 w-4" /></button>
        </div>
      ))}
    </div>
  )
}
