// Optional live-LLM extraction (OpenAI or Gemini) for stage 1 of the pipeline.
// The LLM only does structured extraction; deduplication, jurisdiction rules,
// priority scoring and the confidence gate stay deterministic and auditable.
// Any error (network, auth, bad JSON, timeout) throws, and the caller falls back
// to the local engine.

import { INTENTS, INTENT_BY_ID, EXPLICIT_DEPTS } from './intents.js'
import { DEPT_KEYS } from '../data/departments.js'
import { LOCALITIES } from '../data/gazetteer.js'
import { resolveLocation, detectLanguage, calibrateIntents, analyzeText } from './triageEngine.js'

export const DEFAULT_MODELS = { openai: 'gpt-4o-mini', gemini: 'gemini-2.0-flash' }
const TIMEOUT_MS = 15000

const SYSTEM_PROMPT = `You are the extraction layer of SamadhanAI, a grievance triage system for Uttar Pradesh, India.
Citizens write in Hindi (Devanagari), Hinglish (romanised Hindi) or English.
Return ONLY a JSON object with this exact shape:
{
  "language": "Hindi" | "Hinglish" | "English",
  "intents": [ { "id": <one of the allowed intent ids>, "clause": <the citizen's words for this issue>, "departments": { <DEPT_KEY>: <probability 0-1> } } ],
  "location": { "locality": <locality name or null>, "sub_area": <sector/khand/village or null>, "ward": <"Ward N" or null>, "landmark": <landmark or null>, "district": <district or null> },
  "urgency_signals": [ { "type": "safety"|"duration"|"scale"|"disease"|"time", "evidence": <exact phrase> } ]
}
Rules:
- List one intent per distinct problem, in the order the citizen mentions them. Do not list consequences separately (e.g. waterlogging caused by a burst pipe).
- departments must only use these keys: ${DEPT_KEYS.join(', ')}. Probabilities for each intent should sum to 1 and reflect genuine routing ambiguity.
- Allowed intent ids: ${INTENTS.map((i) => `${i.id} (${i.label})`).join('; ')}.
- Known Lucknow localities: ${LOCALITIES.map((l) => l.name).join(', ')}.
- If the problem or the location is missing, leave intents empty or location fields null — never invent them.`

async function withTimeout(promiseFactory) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    return await promiseFactory(ctrl.signal)
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('timeout')
    throw e
  } finally {
    clearTimeout(t)
  }
}

async function callOpenAI(text, { apiKey, model }) {
  return withTimeout(async (signal) => {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: model || DEFAULT_MODELS.openai,
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: text }],
      }),
    })
    if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`)
    const json = await res.json()
    return JSON.parse(json.choices?.[0]?.message?.content || '{}')
  })
}

async function callGemini(text, { apiKey, model }) {
  return withTimeout(async (signal) => {
    const m = encodeURIComponent(model || DEFAULT_MODELS.gemini)
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text }] }],
        generationConfig: { temperature: 0, responseMimeType: 'application/json' },
      }),
    })
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`)
    const json = await res.json()
    return JSON.parse(json.candidates?.[0]?.content?.parts?.[0]?.text || '{}')
  })
}

function sanitiseDist(d) {
  const out = {}
  for (const [k, v] of Object.entries(d || {})) if (DEPT_KEYS.includes(k) && Number(v) > 0) out[k] = Number(v)
  return Object.keys(out).length ? out : null
}

export async function llmExtract(text, settings, { imageTag } = {}) {
  const raw = settings.provider === 'gemini' ? await callGemini(text, settings) : await callOpenAI(text, settings)
  if (!raw || !Array.isArray(raw.intents)) throw new Error('malformed JSON')

  // Merge LLM location with gazetteer resolution so ward/zone/jurisdiction stay authoritative.
  const l = raw.location || {}
  const hint = [l.locality, l.sub_area, l.ward, l.landmark ? `${l.landmark} ke paas` : null, l.district].filter(Boolean).join(', ')
  const location = resolveLocation(`${text} | ${hint}`)
  if (!location.landmark && l.landmark) { location.landmark = l.landmark; location.complete = true }

  const rawIntents = raw.intents
    .filter((i) => INTENT_BY_ID[i.id])
    .map((i, idx) => ({ id: i.id, clause: i.clause || text, clauseIndex: idx, matched: [i.clause || INTENT_BY_ID[i.id].label], dist: sanitiseDist(i.departments) }))
    .filter((i, idx, arr) => arr.findIndex((x) => x.id === i.id) === idx)
  const explicit = EXPLICIT_DEPTS.map(({ dept, re }) => ({ dept, phrase: text.match(re)?.[0] })).filter((e) => e.phrase)
  const intents = calibrateIntents(rawIntents, text, location, explicit)

  // Vision tag and urgency evidence still come from the deterministic layer.
  const local = analyzeText(text, { imageTag })
  const urgency = Array.isArray(raw.urgency_signals) && raw.urgency_signals.length
    ? raw.urgency_signals.filter((u) => u && u.type && u.evidence).map((u) => ({ type: String(u.type), evidence: String(u.evidence) }))
    : local.urgency
  const finalIntents = intents.length ? intents : local.intents
  const missing = []
  if (!location.complete) missing.push('location (ward / landmark)')
  if (!finalIntents.length) missing.push('issue_type')

  return {
    engine: settings.provider,
    text,
    language: ['Hindi', 'Hinglish', 'English'].includes(raw.language) ? raw.language : detectLanguage(text),
    location,
    clauses: finalIntents.map((i) => i.clause),
    intents: finalIntents,
    absorbed: intents.length ? [] : local.absorbed,
    explicit,
    urgency,
    missing,
    vision: local.vision,
  }
}
