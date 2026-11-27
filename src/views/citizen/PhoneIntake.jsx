import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Camera, SendHorizontal, X, Signal, Wifi, BatteryFull, Loader2, Eye, Ticket, Sparkles } from 'lucide-react'
import { SCENARIOS } from '../../data/scenarios.js'
import { VISION_TAGS } from '../../engine/intents.js'
import { DEPARTMENTS } from '../../data/departments.js'
import { useStore } from '../../state/store.jsx'
import { PriorityBadge, formatClock } from '../../components/ui.jsx'

const SpeechRecognitionImpl = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null

const CHIP_TONES = {
  indigo: 'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/40',
  fuchsia: 'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/40',
  sky: 'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/40',
  amber: 'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/40',
}

function pickVisionTag(file) {
  const name = file.name.toLowerCase()
  const byName = VISION_TAGS.find((v) => v.keys.some((k) => name.includes(k)))
  if (byName) return byName.label
  let h = file.size
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return VISION_TAGS[h % VISION_TAGS.length].label
}

function TicketCardMini({ card }) {
  return (
    <div className="mt-2 rounded-lg bg-white/80 ring-1 ring-slate-200 p-2 space-y-1">
      {card.tickets.map((t) => (
        <div key={t.id} className="flex items-center gap-1.5 text-[11px]">
          <Ticket className="h-3 w-3 text-slate-400" />
          <span className="font-mono font-semibold text-slate-800">{t.id}</span>
          <span className="text-slate-500 truncate">{DEPARTMENTS[t.department]?.short}</span>
          <span className="ml-auto"><PriorityBadge p={t.priority} /></span>
        </div>
      ))}
    </div>
  )
}

export default function PhoneIntake({ messages, phase, onSubmit, onScenario }) {
  const { toast } = useStore()
  const [input, setInput] = useState('')
  const [image, setImage] = useState(null)
  const [voiceLang, setVoiceLang] = useState('hi-IN')
  const [listening, setListening] = useState(false)
  const [usedVoice, setUsedVoice] = useState(false)
  const recRef = useRef(null)
  const fileRef = useRef(null)
  const scrollRef = useRef(null)
  const busy = phase === 'processing'
  const lastBot = [...messages].reverse().find((m) => m.from === 'bot')
  const quickReplies = phase === 'clarify' ? lastBot?.quickReplies || [] : []

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, phase])

  useEffect(() => () => recRef.current?.abort?.(), [])

  const toggleVoice = () => {
    if (!SpeechRecognitionImpl) {
      toast('Voice input needs the Web Speech API (Chrome / Edge). You can type in Hindi, Hinglish or English instead.', 'amber')
      return
    }
    if (listening) { recRef.current?.stop(); return }
    const rec = new SpeechRecognitionImpl()
    rec.lang = voiceLang
    rec.interimResults = true
    rec.continuous = false
    const base = input ? `${input} ` : ''
    rec.onresult = (e) => {
      let t = ''
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript
      setInput(base + t)
    }
    rec.onerror = (e) => {
      const msg = e.error === 'not-allowed' ? 'Microphone permission was denied.' : e.error === 'no-speech' ? 'No speech detected — please try again.' : `Voice recognition error: ${e.error}`
      toast(msg, 'amber')
    }
    rec.onend = () => setListening(false)
    try {
      rec.start()
      recRef.current = rec
      setListening(true)
      setUsedVoice(true)
    } catch {
      toast('Could not start voice recognition.', 'amber')
    }
  }

  const onFile = (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!f.type.startsWith('image/')) { toast('Please choose an image file.', 'amber'); return }
    const url = URL.createObjectURL(f)
    setImage({ url, name: f.name, tag: null, analyzing: true })
    setTimeout(() => setImage((img) => (img && img.url === url ? { ...img, tag: pickVisionTag(f), analyzing: false } : img)), 900)
  }

  const send = (textOverride) => {
    const text = (textOverride ?? input).trim()
    if (busy || (!text && !image?.tag)) return
    onSubmit({
      text,
      imageTag: image?.tag || null,
      imageUrl: image?.url || null,
      channel: usedVoice ? 'Voice' : image?.tag ? 'Photo' : 'Text',
    })
    setInput('')
    setImage(null)
    setUsedVoice(false)
  }

  return (
    <div className="mx-auto w-full max-w-[400px]">
      <div className="rounded-[2.6rem] bg-navy p-2.5 shadow-2xl shadow-slate-900/30 ring-1 ring-slate-700">
        <div className="relative flex h-[min(780px,calc(100vh-150px))] min-h-[620px] flex-col overflow-hidden rounded-[2.1rem] bg-slate-50">
          {/* status bar */}
          <div className="flex items-center justify-between px-6 pt-2.5 pb-1 text-[11px] font-semibold text-slate-700">
            <span>{formatClock(new Date().toISOString())}</span>
            <span className="absolute left-1/2 top-2 h-5 w-24 -translate-x-1/2 rounded-full bg-navy" />
            <span className="flex items-center gap-1"><Signal className="h-3 w-3" /><Wifi className="h-3 w-3" /><BatteryFull className="h-3.5 w-3.5" /></span>
          </div>
          {/* app header */}
          <div className="flex items-center gap-2.5 border-b border-slate-200 bg-white px-4 py-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-brand text-white font-bold text-sm">स</div>
            <div className="leading-tight">
              <div className="text-sm font-bold text-slate-900">Jan Shikayat Sahayak</div>
              <div className="text-[11px] text-emerald-600 font-medium flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> हिंदी · Hinglish · English</div>
            </div>
            <span className="ml-auto rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">SamadhanAI</span>
          </div>

          {/* chat */}
          <div ref={scrollRef} className="flex-1 space-y-2.5 overflow-y-auto px-3 py-3 scroll-thin">
            {messages.map((m) => (
              <div key={m.id} className={`flex animate-fadeup ${m.from === 'citizen' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-[13px] leading-snug shadow-sm ${m.from === 'citizen' ? 'rounded-br-md bg-blue-600 text-white' : m.tone === 'clarify' ? 'rounded-bl-md bg-amber-50 text-amber-950 ring-1 ring-amber-200' : 'rounded-bl-md bg-white text-slate-800 ring-1 ring-slate-200'}`}>
                  {m.image && <img src={m.image} alt="Uploaded evidence" className="mb-1.5 max-h-36 w-full rounded-lg object-cover" />}
                  {m.tone === 'clarify' && <div className="mb-0.5 flex items-center gap-1 text-[11px] font-semibold text-amber-700"><Sparkles className="h-3 w-3" /> 1 follow-up needed</div>}
                  <div className="whitespace-pre-line">{m.text}</div>
                  {m.card && <TicketCardMini card={m.card} />}
                  <div className={`mt-1 text-right text-[10px] ${m.from === 'citizen' ? 'text-blue-100' : 'text-slate-400'}`}>{formatClock(m.at)}{m.channel && m.from === 'citizen' ? ` · ${m.channel}` : ''}</div>
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-md bg-white px-3 py-2 text-xs text-slate-500 ring-1 ring-slate-200">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> AI vishleshan kar raha hai…
                </div>
              </div>
            )}
          </div>

          {/* quick replies for clarification */}
          {quickReplies.length > 0 && (
            <div className="flex flex-col items-end gap-1.5 px-3 pb-2">
              {quickReplies.map((q) => (
                <button key={q} onClick={() => send(q)} className="max-w-[85%] rounded-2xl border border-blue-300 bg-white px-3 py-1.5 text-left text-[12px] font-medium text-blue-800 hover:bg-blue-50">
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* scenario chips */}
          <div className="border-t border-slate-200 bg-white px-3 pt-2">
            <div className="mb-1 text-[11px] font-medium text-slate-500">Try a demo case</div>
            <div className="grid grid-cols-2 gap-1.5">
              {SCENARIOS.map((s, i) => (
                <button key={s.id} disabled={busy} onClick={() => onScenario(s)} title={s.text}
                  className={`rounded-lg border px-2 py-1.5 text-left transition disabled:opacity-50 ${CHIP_TONES[s.tone]}`}>
                  <div className="text-[11.5px] font-bold leading-tight">{i + 1}. {s.label}</div>
                  <div className={`text-[10px] font-medium ${{ indigo: 'text-blue-600', fuchsia: 'text-red-600', sky: 'text-emerald-600', amber: 'text-yellow-700' }[s.tone]}`}>{s.tag}</div>
                </button>
              ))}
            </div>
          </div>

          {/* image preview */}
          {image && (
            <div className="flex items-center gap-2 bg-white px-3 pt-2">
              <img src={image.url} alt="Preview" className="h-12 w-12 rounded-lg object-cover ring-1 ring-slate-200" />
              <div className="min-w-0 flex-1 text-[11px]">
                <div className="truncate font-semibold text-slate-700">{image.name}</div>
                {image.analyzing
                  ? <div className="flex items-center gap-1 text-slate-500"><Loader2 className="h-3 w-3 animate-spin" /> Vision model analysing…</div>
                  : <div className="flex items-center gap-1 text-emerald-700"><Eye className="h-3 w-3" /> Detected: {image.tag} <span className="text-slate-400">(simulated)</span></div>}
              </div>
              <button onClick={() => setImage(null)} className="rounded p-1 text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button>
            </div>
          )}

          {/* composer */}
          <div className="bg-white px-3 pb-4 pt-2">
            <div className="flex items-end gap-1.5 rounded-2xl border border-slate-300 bg-slate-50 p-1.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20">
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
                placeholder={phase === 'clarify' ? 'Ward / landmark likhein…' : 'Apni shikayat likhein / बोलें / type in English…'}
                className="flex-1 resize-none bg-transparent px-2 py-1 text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <div className="flex flex-col items-center gap-1">
                <div className="flex gap-1">
                  <button onClick={() => fileRef.current?.click()} disabled={busy} title="Attach photo" className="rounded-full p-2 text-slate-500 hover:bg-slate-200 disabled:opacity-40">
                    <Camera className="h-4 w-4" />
                  </button>
                  <button onClick={toggleVoice} disabled={busy} title={SpeechRecognitionImpl ? `Voice input (${voiceLang})` : 'Voice input not supported in this browser'}
                    className={`rounded-full p-2 disabled:opacity-40 ${listening ? 'bg-red-500 text-white animate-pulse' : 'text-slate-500 hover:bg-slate-200'}`}>
                    {SpeechRecognitionImpl ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                  </button>
                  <button onClick={() => send()} disabled={busy || (!input.trim() && !image?.tag)} className="rounded-full bg-blue-600 p-2 text-white hover:bg-blue-700 disabled:opacity-40">
                    <SendHorizontal className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
              <span>{listening ? <span className="font-semibold text-red-600">● Listening ({voiceLang})…</span> : 'Enter to send · Shift+Enter for new line'}</span>
              <div className="flex overflow-hidden rounded-md ring-1 ring-slate-200">
                {['hi-IN', 'en-IN'].map((l) => (
                  <button key={l} onClick={() => setVoiceLang(l)} className={`px-1.5 py-0.5 font-semibold ${voiceLang === l ? 'bg-slate-800 text-white' : 'bg-white text-slate-500'}`}>{l}</button>
                ))}
              </div>
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
          </div>
        </div>
      </div>
    </div>
  )
}
