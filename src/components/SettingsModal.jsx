import { useState } from 'react'
import { X, Cpu, Sparkles, KeyRound, ShieldAlert } from 'lucide-react'
import { useStore } from '../state/store.jsx'
import { DEFAULT_MODELS } from '../engine/llmExtractor.js'

const PROVIDERS = [
  { key: 'local', label: 'Local Engine', desc: 'Rule graph + token-vector similarity. Zero API key, works offline.', icon: Cpu },
  { key: 'openai', label: 'OpenAI', desc: 'Live JSON extraction via Chat Completions.', icon: Sparkles },
  { key: 'gemini', label: 'Google Gemini', desc: 'Live JSON extraction via generateContent.', icon: Sparkles },
]

export default function SettingsModal({ onClose }) {
  const { state, dispatch, toast } = useStore()
  const [form, setForm] = useState(state.settings)
  const needsKey = form.provider !== 'local'

  const save = () => {
    if (needsKey && !form.apiKey.trim()) { toast('Enter an API key or switch back to the Local Engine', 'amber'); return }
    dispatch({ type: 'SAVE_SETTINGS', settings: { ...form, apiKey: form.apiKey.trim(), model: form.model.trim() } })
    toast(needsKey ? `Live ${form.provider === 'gemini' ? 'Gemini' : 'OpenAI'} extraction enabled — local engine stays as automatic fallback` : 'Local engine active — fully offline', 'indigo')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 backdrop-blur-sm p-4 text-slate-900" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl animate-fadeup" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="font-bold text-lg">Intelligence Engine</h2>
            <p className="text-xs text-slate-500">Stage 1 extraction mode. Dedup, jurisdiction rules and the confidence gate always run locally.</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid gap-2">
            {PROVIDERS.map((p) => (
              <label key={p.key} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${form.provider === p.key ? 'border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-500' : 'border-slate-200 hover:border-slate-300'}`}>
                <input type="radio" className="mt-1 accent-indigo-600" checked={form.provider === p.key} onChange={() => setForm({ ...form, provider: p.key, model: '' })} />
                <p.icon className="h-5 w-5 mt-0.5 text-indigo-600" />
                <span>
                  <span className="block font-semibold text-sm">{p.label}</span>
                  <span className="block text-xs text-slate-500">{p.desc}</span>
                </span>
              </label>
            ))}
          </div>
          {needsKey && (
            <div className="space-y-3">
              <label className="block">
                <span className="text-xs font-semibold text-slate-600 flex items-center gap-1"><KeyRound className="h-3.5 w-3.5" /> API key</span>
                <input type="password" autoComplete="off" value={form.apiKey} onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                  placeholder={form.provider === 'gemini' ? 'AIza…' : 'sk-…'}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-600">Model</span>
                <input value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })}
                  placeholder={DEFAULT_MODELS[form.provider]}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </label>
              <div className="flex gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900 ring-1 ring-amber-200">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>Prototype only: the key is stored in this browser's localStorage and sent directly from the browser to the provider. In production the LLM call sits behind the state data centre gateway. Any error falls back to the local engine automatically.</span>
              </div>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3">
          <button onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
          <button onClick={save} className="rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">Save</button>
        </div>
      </div>
    </div>
  )
}
