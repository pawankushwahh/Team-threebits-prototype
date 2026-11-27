// SamadhanAI local triage engine.
// Zero-API-key pipeline: multimodal extraction → duplicate vector check →
// UP jurisdiction rule graph (with multi-department split) → confidence gate.
// An optional LLM extractor (llmExtractor.js) can replace stage 1; every
// downstream stage is shared, and any LLM failure falls back to local extraction.

import { INTENTS, INTENT_BY_ID, EXPLICIT_DEPTS, VISION_TAGS } from './intents.js'
import { LOCALITIES, SUB_AREAS, DISTRICTS } from '../data/gazetteer.js'
import { DEPARTMENTS, PRIORITIES, PRIORITY_META } from '../data/departments.js'
import { llmExtract } from './llmExtractor.js'

export const CONFIDENCE_THRESHOLD = 75
export const CLUSTER_THRESHOLD = 0.7
export const CLUSTER_P0_SIZE = 4
export const DEDUPE_WINDOW_HOURS = 72

const LOC_BY_KEY = Object.fromEntries(LOCALITIES.map((l) => [l.key, l]))
const deptShort = (k) => DEPARTMENTS[k]?.short || k
const rank = (p) => PRIORITIES.indexOf(p)
const higher = (a, b) => (rank(a) <= rank(b) ? a : b)
const bump = (p, floor = 'P0') => PRIORITIES[Math.max(rank(floor), rank(p) - 1)]
export const slaFor = (p) => PRIORITY_META[p].sla
export const delay = (ms) => new Promise((r) => setTimeout(r, ms))
const latency = () => 600 + Math.round(Math.random() * 600)
const titleCase = (s) => s.replace(/\b[a-z]/g, (c) => c.toUpperCase())
const lcFirst = (s) => (/^[A-Z]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1))
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// ───────────────────────────── Language ─────────────────────────────

export function detectLanguage(text) {
  const deva = (text.match(/[ऀ-ॿ]/g) || []).length
  const letters = (text.match(/[a-zA-Zऀ-ॿ]/g) || []).length || 1
  if (deva / letters > 0.4) return 'Hindi'
  const hi = text.match(/\b(hai|hain|nahi|nahin|mein|ka|ki|ke|se|par|aur|raha|rahi|gaya|gayi|kripya|bahut|paani|pani|bijli|sadak|kar|ho|hamare|mohalle)\b/gi) || []
  return hi.length >= 2 ? 'Hinglish' : 'English'
}

// ───────────────────────────── Location ─────────────────────────────

const containsAlias = (lc, alias) =>
  /[ऀ-ॿ]/.test(alias) ? lc.includes(alias) : new RegExp(`\\b${escapeRe(alias)}\\b`, 'i').test(lc)

const LANDMARK_BREAK = new Set(['mein', 'me', 'par', 'ka', 'ki', 'ke', 'se', 'hai', 'hain', 'aur', 'in', 'at', 'the', 'ne', 'wale', 'wali', 'hamare', 'hamari', 'mere', 'में', 'का', 'की', 'के', 'से', 'पर', 'ने', 'है'])

function extractLandmark(lc, locality) {
  let words = null
  const m = lc.match(/([a-z0-9ऀ-ॿ]+(?:\s+[a-z0-9ऀ-ॿ]+){0,5})\s+(?:ke\s+paas|ke\s+pass|ke\s+saamne|ke\s+samne|ke\s+peeche|ke\s+bagal|के\s+पास|के\s+सामने)/i)
  if (m) words = m[1].split(/\s+/)
  else {
    const e = lc.match(/(?:near|opposite|beside|behind)\s+([a-z0-9]+(?:\s+[a-z0-9]+){0,3})/i)
    if (e) words = e[1].split(/\s+/).filter((w) => !['since', 'water', 'is', 'has', 'and'].includes(w))
  }
  if (!words) return null
  let lastBreak = -1
  words.forEach((w, i) => { if (LANDMARK_BREAK.has(w)) lastBreak = i })
  words = words.slice(lastBreak + 1)
  if (locality) {
    const locWords = new Set(locality.aliases.flatMap((a) => a.split(' ')))
    while (words.length && locWords.has(words[0])) words.shift()
  }
  words = words.filter((w) => !/^(sector|sec)$/.test(w) || words.length > 2).slice(-4)
  const out = words.join(' ').trim()
  if (!out || /^ward\s*\d+$/.test(out) || /^\d+$/.test(out) || out.length < 3) return null
  return titleCase(out)
}

export function resolveLocation(text) {
  const lc = text.toLowerCase()
  let locality = null
  let named = null
  for (const s of SUB_AREAS) {
    if (s.aliases.some((a) => containsAlias(lc, a))) { named = s.name; locality = LOC_BY_KEY[s.locality]; break }
  }
  for (const l of LOCALITIES) {
    if (l.aliases.some((a) => containsAlias(lc, a))) { locality = l; break }
  }
  const sec = lc.match(/(?:sector|sec|सेक्टर)[\s-]*(\d{1,3})/i)
  const khand = lc.match(/(vivek|vishwas|vipul|vinay|viram|vijay|vikalp|virat)\s*khand(?:\s*(\d))?/i)
  const sub = sec ? `Sector ${sec[1]}` : khand ? titleCase(`${khand[1]} khand${khand[2] ? ' ' + khand[2] : ''}`) : named
  const wardM = lc.match(/(?:ward|वार्ड)\s*(?:no\.?|number|sankhya|संख्या)?\s*(\d{1,3})/i)
  const districtHit = DISTRICTS.find(([alias]) => lc.includes(alias))
  const landmark = extractLandmark(lc, locality)
  const ruralCue = /(gaon|gaanv|gram\b|village|गांव|गाँव)/i.test(lc)
  const vague = /(hamare|humare|hamara|mere|apne|hamari)\s*(mohalle|mohalla|area|colony|gali|ilake|yahan)|यहाँ|मोहल्ले/i.test(lc)
  const citizenWard = wardM ? `Ward ${wardM[1]}` : null
  return {
    locality: locality?.key || null,
    localityName: locality?.name || null,
    sub: sub || null,
    ward: citizenWard || locality?.ward || null,
    wardSource: citizenWard ? 'citizen' : locality ? 'gazetteer' : null,
    zone: locality?.zone || null,
    district: districtHit ? districtHit[1] : 'Lucknow',
    districtInferred: !districtHit,
    landmark,
    type: locality?.type || (ruralCue ? 'rural' : 'urban'),
    complete: Boolean(locality || citizenWard || landmark),
    vague,
  }
}

export function formatLocation(loc, { short = false } = {}) {
  if (!loc) return 'Unknown location'
  const parts = []
  if (loc.landmark && !short) parts.push(`near ${loc.landmark}`)
  if (loc.sub) parts.push(loc.sub)
  if (loc.localityName) parts.push(loc.localityName)
  else if (loc.ward) parts.push(loc.ward)
  if (!parts.length) return 'Location not specified'
  if (!short && loc.district) parts.push(loc.district)
  return parts.join(', ')
}

// ───────────────────────────── Intents ─────────────────────────────

export function splitClauses(text) {
  return text
    .split(/\s*(?:[,;!?।|]|\.(?!\d)|\s(?:aur|and|tatha|lekin|but|also|और|तथा|लेकिन)\s)\s*/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 2)
}

const normalise = (d) => {
  const t = Object.values(d).reduce((s, v) => s + v, 0) || 1
  return Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v / t]))
}
const shiftTo = (dist, to, amount) => {
  const out = { ...dist }
  const from = Object.keys(out).filter((k) => k !== to)
  const total = from.reduce((s, k) => s + out[k], 0)
  if (!total) return out
  from.forEach((k) => { out[k] -= (out[k] / total) * amount })
  out[to] = (out[to] || 0) + amount
  return out
}
export const topCandidates = (dist, n = 2) => {
  const top = Object.entries(dist).sort((a, b) => b[1] - a[1]).slice(0, n).map(([dept, p]) => ({ dept, p: Math.round(p * 100) }))
  const over = top.reduce((s, c) => s + c.p, 0) - 100
  if (over > 0) top[top.length - 1].p -= over // rounding can push 71.6 + 28.6 to 101
  return top
}

function detectIntents(text) {
  const clauses = splitClauses(text)
  const found = []
  clauses.forEach((clause, clauseIndex) => {
    for (const def of INTENTS) {
      const matched = def.patterns.map((re) => clause.match(re)?.[0]).filter(Boolean)
      if (!matched.length) continue
      const prev = found.find((f) => f.id === def.id)
      if (prev) prev.matched.push(...matched)
      else found.push({ id: def.id, clause, clauseIndex, matched })
    }
  })
  const absorbed = []
  const kept = found.filter((f) => {
    const by = found.find((o) => o !== f && INTENT_BY_ID[o.id].absorbs?.includes(f.id))
    if (by) { absorbed.push({ id: f.id, by: by.id, phrase: f.matched[0] }); return false }
    return true
  })
  return { clauses, intents: kept, absorbed }
}

function explicitMentions(text) {
  return EXPLICIT_DEPTS.map(({ dept, re }) => ({ dept, phrase: text.match(re)?.[0] })).filter((e) => e.phrase)
}

// Turns raw intent hits into calibrated department distributions.
export function calibrateIntents(rawIntents, text, location, explicit) {
  return rawIntents.map((hit) => {
    const def = INTENT_BY_ID[hit.id]
    const notes = []
    let dist = hit.dist ? { ...hit.dist } : { ...def.dist }
    if (!hit.dist && def.resolve) {
      const r = def.resolve(text.toLowerCase(), location)
      dist = r.dist
      notes.push(...r.notes)
    }
    if (location.type === 'rural' && dist.NAGAR_NIGAM) {
      dist.PANCHAYATI_RAJ = (dist.PANCHAYATI_RAJ || 0) + dist.NAGAR_NIGAM
      delete dist.NAGAR_NIGAM
      notes.push('Rural block → Nagar Nigam functions transferred to Panchayati Raj')
    }
    const exp = explicit.find((e) => dist[e.dept] !== undefined)
    if (exp) { dist = shiftTo(dist, exp.dept, 0.25 * (1 - dist[exp.dept])); notes.push(`Citizen named "${exp.phrase}" → prior shifted toward ${deptShort(exp.dept)}`) }
    dist = normalise(dist)
    const [top] = topCandidates(dist, 1)
    let confidence = top.p
    if (!location.complete) { confidence = Math.round(confidence * 0.88); notes.push('No resolvable location → confidence ×0.88') }
    return { ...hit, def, dist, notes, explicit: exp || null, topDept: top.dept, confidence }
  })
}

// ───────────────────────── Stage 1: Extraction ─────────────────────────

const URGENCY_RULES = [
  { type: 'safety', re: /(school|vidyalaya|hospital|aspatal|bachch|bachcha|child|children|student|accident|haadsa|\baag\b|fire|current|karant|maut|death|danger|khatra|girte girte|स्कूल|बच्च|अस्पताल|खतरा)/i },
  { type: 'duration', re: /((\d+|do|teen|char|chaar|paanch|kai)\s*(din|dino|dinon|days?|hafte|hafton|weeks?|mahine|months?)|दिन|हफ्ते)/i },
  { type: 'scale', re: /(main\s*pipe|poore?\s*(mohalle|area|colony|sector|road)|poori\s*(sadak|colony|gali)|sabhi\s*ghar|entire|whole|hazaron|sainkdon|पूरे)/i },
  { type: 'disease', re: /((\d+|kai|bahut)\s*(log|logon|logo)\s*(ko)?\s*(dengue|malaria|bimar|beemar|bukhar))|(dengue|डेंगू)/i },
  { type: 'time', re: /(subah se|raat se|kal se|since (early )?morning|since yesterday|abhi)/i },
]

// Expands a regex hit to whole words so evidence reads "bachche", not "bachch".
function wholeWords(text, re) {
  const m = text.match(re)
  if (!m) return null
  let start = m.index
  let end = m.index + m[0].length
  while (start > 0 && /[\w\u0900-\u097F]/.test(text[start - 1])) start--
  while (end < text.length && /[\w\u0900-\u097F]/.test(text[end])) end++
  return text.slice(start, end).trim()
}

export function analyzeText(text, { imageTag = null } = {}) {
  const location = resolveLocation(text)
  const language = detectLanguage(text)
  let { clauses, intents, absorbed } = detectIntents(text)
  let visionUsed = null
  const vision = imageTag ? VISION_TAGS.find((v) => v.label === imageTag) : null
  if (vision) {
    if (!intents.length) {
      const r = detectIntents(vision.hint)
      intents = r.intents.map((i) => ({ ...i, clause: `[photo] ${vision.label}`, clauseIndex: 0, fromVision: true }))
      visionUsed = 'primary'
    } else if (intents.some((i) => i.id === vision.intent)) visionUsed = 'corroborates'
  }
  const explicit = explicitMentions(text)
  const calibrated = calibrateIntents(intents, text, location, explicit).map((i) =>
    visionUsed === 'corroborates' && i.id === vision.intent ? { ...i, confidence: Math.min(98, i.confidence + 4), notes: [...i.notes, 'Photo vision tag corroborates intent → +4%'] } : i,
  )
  const urgency = URGENCY_RULES.map((r) => ({ type: r.type, evidence: wholeWords(text, r.re) })).filter((u) => u.evidence)
  const missing = []
  if (!location.complete) missing.push('location (ward / landmark)')
  if (!calibrated.length) missing.push('issue_type')
  return {
    engine: 'local',
    text,
    language,
    location,
    clauses,
    intents: calibrated,
    absorbed,
    explicit,
    urgency,
    missing,
    vision: vision ? { label: vision.label, used: visionUsed } : null,
  }
}

export function extractionView(ex) {
  const p = ex.intents[0]
  return {
    issue: p ? p.def.label : null,
    issue_hi: p ? p.def.labelHi : null,
    secondary_issues: ex.intents.slice(1).map((i) => i.def.label),
    language: ex.language,
    locality: ex.location.localityName ? `${ex.location.localityName}${ex.location.sub ? ' · ' + ex.location.sub : ''}` : null,
    ward: ex.location.ward,
    landmark: ex.location.landmark,
    district: ex.location.district,
    jurisdiction: ex.location.type,
    urgency_signals: ex.urgency.map((u) => `${u.type}: "${u.evidence}"`),
    missing_fields: ex.missing,
    ...(ex.vision ? { vision_tag: ex.vision.label } : {}),
  }
}

export function clarificationQuestion(ex) {
  const en = ex.language === 'English'
  const loc = ex.missing.some((m) => m.startsWith('location'))
  const issue = ex.missing.includes('issue_type')
  if (loc && issue) return en ? 'Please describe the problem (water, power, road, sanitation…) and share your ward or a nearby landmark.' : 'Kripya samasya ka prakaar (paani, bijli, sadak, safai…) aur apna Ward ya nazdeeki landmark batayein taaki sahi vibhag ko bheja ja sake.'
  if (issue) return en ? 'Could you describe the problem in a little more detail — is it about water, power, roads, sanitation or something else?' : 'Kripya samasya ko thoda vistaar se batayein — paani, bijli, sadak, safai ya koi aur vishay?'
  return en ? 'Please share your ward number or a nearby landmark so we can route this to the right department.' : 'Kripya apna Ward ya nazdeeki landmark batayein taaki sahi vibhag ko bheja ja sake.'
}

// ─────────────────────── Stage 2: Duplicate vector check ───────────────────────

const STOP = new Set(('hai hain mein me ka ki ke se par aur ho raha rahi rahe gaya gayi gaye the is a an of in on and to ko ye yeh wo bhi kar kuch log ne hi tak bahut please kripya ji hum hamare mera meri mere ek since has have been from at near ke paas sir madam है में की के का से पर और हैं गई गया ने भी').split(' '))
const CANON = {
  paani: 'water', pani: 'water', water: 'water', jal: 'water', पानी: 'water',
  pipe: 'pipe', pipeline: 'pipe', paip: 'pipe', पाइप: 'pipe', पाइपलाइन: 'pipe',
  phat: 'burst', phati: 'burst', fat: 'burst', fati: 'burst', burst: 'burst', phoot: 'burst', फट: 'burst',
  leak: 'leak', leaking: 'leak', leakage: 'leak', लीक: 'leak',
  sadak: 'road', road: 'road', sarak: 'road', सड़क: 'road', सड़कों: 'road',
  bijli: 'power', light: 'power', power: 'power', electricity: 'power', बिजली: 'power',
  taar: 'wire', tar: 'wire', wire: 'wire', transformer: 'transformer', transformar: 'transformer', ट्रांसफार्मर: 'transformer',
  kooda: 'garbage', kuda: 'garbage', kachra: 'garbage', garbage: 'garbage', gandagi: 'garbage',
  nala: 'drain', naali: 'drain', drain: 'drain', sewer: 'drain',
  bhara: 'flood', flooded: 'flood', flood: 'flood', beh: 'flood', bhar: 'flood',
  गोमती: 'gomti', नगर: 'nagar', gomtinagar: 'gomti', सेक्टर: 'sector', sec: 'sector',
  supply: 'supply', सप्लाई: 'supply', subah: 'morning', morning: 'morning',
}

export function tokenize(text) {
  return text.toLowerCase().replace(/[^a-z0-9ऀ-ॿ\s]/g, ' ').split(/\s+/)
    .filter((t) => t && !STOP.has(t)).map((t) => CANON[t] || t)
}

function cosine(a, b) {
  const va = {}, vb = {}
  a.forEach((t) => { va[t] = (va[t] || 0) + 1 })
  b.forEach((t) => { vb[t] = (vb[t] || 0) + 1 })
  let dot = 0
  for (const t in va) if (vb[t]) dot += va[t] * vb[t]
  const na = Math.sqrt(Object.values(va).reduce((s, v) => s + v * v, 0))
  const nb = Math.sqrt(Object.values(vb).reduce((s, v) => s + v * v, 0))
  return na && nb ? dot / (na * nb) : 0
}

function locationSimilarity(a, b) {
  if (a.locality && a.locality === b.locality) {
    if (a.sub && b.sub) return a.sub === b.sub ? 1 : 0.45
    return 0.7
  }
  if (a.ward && a.ward === b.ward) return 0.8
  return 0
}

export function findDuplicates(ex, tickets, now = Date.now()) {
  const primary = ex.intents[0]
  if (!primary) return { matches: [], best: null, isDuplicate: false }
  const tokens = tokenize(ex.text)
  const candidates = tickets.filter((t) =>
    !t.parentTicketId && t.status !== 'Resolved' && now - new Date(t.createdAt).getTime() < DEDUPE_WINDOW_HOURS * 3600e3,
  )
  const matches = candidates.map((t) => {
    const cos = cosine(tokens, tokenize(t.originalText))
    const loc = locationSimilarity(ex.location, t.location)
    const intent = t.intent === primary.id ? 1 : 0
    const score = 0.45 * cos + 0.35 * loc + 0.2 * intent
    return { ticketId: t.id, clusterId: t.clusterId, locality: formatLocation(t.location, { short: true }), intentLabel: t.intentLabel, cos, loc, intent, score }
  }).sort((a, b) => b.score - a.score).slice(0, 4)
  const best = matches[0] || null
  return { matches, best, isDuplicate: Boolean(best && best.score >= CLUSTER_THRESHOLD), threshold: CLUSTER_THRESHOLD }
}

// ─────────────────── Stage 3: UP Jurisdiction rule graph ───────────────────

function priorityFor(intents, urgency, location) {
  const reasons = []
  let p = intents.map((i) => i.def.basePriority).reduce(higher, 'P3')
  reasons.push(`Base severity for "${intents[0].def.label}" → ${p}`)
  const has = (t) => urgency.find((u) => u.type === t)
  const hazard = intents.some((i) => i.def.hazard)
  const utility = intents.some((i) => i.def.utility)
  if (hazard && has('safety')) { p = 'P0'; reasons.push(`Safety hazard + vulnerable context ("${has('safety').evidence}") → P0 Critical`) }
  if (utility && has('duration') && rank(p) > 1) { p = bump(p, 'P1'); reasons.push(`Prolonged outage ("${has('duration').evidence}") → escalated to ${p}`) }
  if (has('scale') && rank(p) > 1) { p = bump(p, 'P1'); reasons.push(`Large-scale impact ("${has('scale').evidence}") → escalated to ${p}`) }
  if (intents.some((i) => i.def.category.includes('health')) && has('disease') && rank(p) > 1) { p = 'P1'; reasons.push(`Disease cases reported ("${has('disease').evidence}") → P1`) }
  if (!location.complete && rank(p) < 3) reasons.push('Location unresolved — SLA clock starts after field verification')
  return { priority: p, reasons }
}

export function routeExtraction(ex) {
  if (!ex.intents.length) {
    // Unclassifiable after clarification → low-confidence fallback straight to HITL.
    const dist = { NAGAR_NIGAM: 0.42, REVENUE: 0.31, POLICE: 0.27 }
    return {
      split: false,
      groups: [{
        dept: 'NAGAR_NIGAM', role: 'Primary', intents: [], intentId: 'unclassified', intentLabel: 'Unclassified civic grievance', category: 'General',
        confidence: 42, candidates: topCandidates(dist), dist, priority: 'P3', priorityReasons: ['No intent matched → default P3 pending human review'],
        reasoning: ['No grievance intent matched in the rule graph', 'Defaulting to municipal catch-all with low confidence (42%)'],
      }],
    }
  }
  const byDept = new Map()
  for (const i of ex.intents) {
    if (!byDept.has(i.topDept)) byDept.set(i.topDept, [])
    byDept.get(i.topDept).push(i)
  }
  let groups = [...byDept.entries()].map(([dept, intents]) => ({ dept, intents }))
  // Primary owner = citizen's first-stated issue, unless another group carries a P0-capable hazard.
  groups.sort((a, b) => Math.min(...a.intents.map((i) => i.clauseIndex)) - Math.min(...b.intents.map((i) => i.clauseIndex)))
  const hazardIdx = groups.findIndex((g) => g.intents.some((i) => i.def.hazard))
  if (hazardIdx > 0 && ex.urgency.some((u) => u.type === 'safety')) groups.unshift(groups.splice(hazardIdx, 1)[0])

  const split = groups.length > 1
  const loc = ex.location
  const locLine = loc.localityName || loc.ward
    ? `Location resolved: ${formatLocation(loc)}${loc.localityName ? ` → ${loc.ward || 'ward n/a'}` : ' (citizen-stated ward)'}${loc.zone ? ` (${loc.zone})` : ''} · ${loc.type === 'rural' ? 'Rural block — Panchayati Raj jurisdiction' : 'Urban — within Nagar Nigam limits'}`
    : loc.landmark ? `Landmark-only location: "${loc.landmark}" (ward to be geocoded by field team)` : 'Location could not be resolved from the message'

  return {
    split,
    groups: groups.map((g, gi) => {
      const lead = g.intents[0]
      const { priority, reasons } = priorityFor(g.intents, ex.urgency, loc)
      const confidence = Math.min(...g.intents.map((i) => i.confidence))
      const reasoning = [
        ...g.intents.map((i) => `Intent "${i.def.label}" detected from ${i.fromVision ? 'photo' : 'phrase'} "${i.matched[0]}" → rule: ${i.def.category} → ${deptShort(i.topDept)} (${Math.round(i.dist[i.topDept] * 100)}%)`),
        ...g.intents.flatMap((i) => i.notes),
        locLine,
        ...reasons,
      ]
      if (gi === 0) ex.absorbed.forEach((a) => reasoning.push(`"${INTENT_BY_ID[a.id].label}" treated as a consequence of ${INTENT_BY_ID[a.by].label} — no split`))
      if (split) reasoning.push(gi === 0
        ? `Multi-department overlap → Primary Owner: ${deptShort(g.dept)}; linked: ${groups.slice(1).map((x) => deptShort(x.dept)).join(', ')}`
        : `Split from clause "${lead.clause}" → linked sub-ticket for ${deptShort(g.dept)} (Primary Owner: ${deptShort(groups[0].dept)})`)
      return {
        dept: g.dept,
        role: gi === 0 ? 'Primary' : 'Linked',
        intents: g.intents,
        intentId: lead.id,
        intentLabel: lead.def.label,
        category: lead.def.category,
        clause: lead.clause,
        confidence,
        candidates: topCandidates(lead.dist),
        dist: lead.dist,
        priority,
        priorityReasons: reasons,
        reasoning,
      }
    }),
  }
}

export function summarize(ex, routing) {
  const [p, ...rest] = routing.groups
  const where = formatLocation(ex.location)
  const extra = rest.length ? `, plus ${rest.map((g) => lcFirst(g.intentLabel)).join(' and ')}` : ''
  const line1 = `Citizen reports ${lcFirst(p.intentLabel)} ${where.startsWith('near') ? '' : 'at '}${where}${extra}.`
  const sig = ex.urgency.length ? `Signals: ${ex.urgency.map((u) => u.evidence).join(', ')}. ` : ''
  const line2 = `${sig}Needs action by ${routing.groups.map((g) => deptShort(g.dept)).join(' + ')}${ex.language !== 'English' ? ` (original in ${ex.language})` : ''}.`
  return `${line1} ${line2}`
}

// ─────────────────────── Stage 4: Gate + plan assembly ───────────────────────

const CITIZEN_NAMES = ['Rakesh Verma', 'Sunita Yadav', 'Mohd. Arif', 'Pooja Srivastava', 'Anil Kumar Maurya', 'Neha Tripathi', 'Imran Siddiqui', 'Kavita Rawat', 'Deepak Pandey', 'Shabana Khan']
const maskPhone = () => `9${Math.floor(Math.random() * 9)}XXXXX${String(Math.floor(100 + Math.random() * 899))}`

export function assemblePlan({ ex, routing, dedupe, ctx, input, now = Date.now() }) {
  const baseNo = ctx.counters.ticket
  const primaryId = `SAM-${baseNo}`
  const createdAt = new Date(now).toISOString()
  const citizen = input.citizen || { name: CITIZEN_NAMES[Math.floor(Math.random() * CITIZEN_NAMES.length)], phone: maskPhone() }
  const summary = summarize(ex, routing)
  const ids = routing.groups.map((_, i) => (i === 0 ? primaryId : `${primaryId}-${String.fromCharCode(65 + i)}`))

  const tickets = routing.groups.map((g, i) => {
    const hitl = g.confidence < CONFIDENCE_THRESHOLD
    const reasoning = [...g.reasoning]
    reasoning.push(hitl
      ? `Routing confidence ${g.confidence}% < ${CONFIDENCE_THRESHOLD}% gate → held for Human-in-the-Loop review (${g.candidates.map((c) => `${deptShort(c.dept)} ${c.p}%`).join(' vs ')})`
      : `Routing confidence ${g.confidence}% ≥ ${CONFIDENCE_THRESHOLD}% gate → auto-routed, SLA ${slaFor(g.priority)} hrs`)
    return {
      id: ids[i],
      parentTicketId: i === 0 ? null : primaryId,
      role: g.role,
      linked: ids.filter((x) => x !== ids[i]),
      createdAt,
      channel: input.channel || 'Text',
      language: ex.language,
      citizen,
      originalText: input.text,
      clarification: input.clarification || null,
      imageTag: input.imageTag || null,
      summary: i === 0 ? summary : `Linked sub-ticket: ${lcFirst(g.intentLabel)} — "${g.clause}". Primary owner ${deptShort(routing.groups[0].dept)} (${primaryId}).`,
      intent: g.intentId,
      intentLabel: g.intentLabel,
      category: g.category,
      location: ex.location,
      department: g.dept,
      priority: g.priority,
      slaHours: slaFor(g.priority),
      status: hitl ? 'HITL Pending' : 'Routed',
      confidence: g.confidence,
      candidates: g.candidates,
      urgencySignals: ex.urgency.map((u) => `${u.type}: ${u.evidence}`),
      reasoning,
      clusterId: null,
      humanVerified: false,
      engine: ex.engine,
      history: [{ at: createdAt, text: hitl ? `Created via ${input.channel || 'Text'} · queued for HITL review` : `Created via ${input.channel || 'Text'} · auto-routed to ${deptShort(g.dept)}` }],
    }
  })

  let cluster = null
  const primary = tickets[0]
  if (dedupe.isDuplicate && primary.status !== 'HITL Pending') {
    const matchTicket = ctx.tickets.find((t) => t.id === dedupe.best.ticketId)
    const existing = matchTicket?.clusterId ? ctx.clusters.find((c) => c.id === matchTicket.clusterId) : null
    const memberIds = existing ? [...existing.ticketIds, primary.id] : [matchTicket.id, primary.id]
    const prevPriority = existing ? existing.priority : matchTicket.priority
    let newPriority = higher(prevPriority, primary.priority)
    if (memberIds.length >= CLUSTER_P0_SIZE) newPriority = 'P0'
    else if (rank(newPriority) > 1) newPriority = 'P1'
    const id = existing ? existing.id : `INC-${ctx.counters.incident}`
    cluster = {
      mode: existing ? 'join' : 'create',
      prevPriority,
      cluster: {
        ...(existing || {
          id,
          title: `${formatLocation(primary.location, { short: true })} — ${primary.intentLabel}`,
          createdAt,
          department: primary.department,
          intent: primary.intent,
          location: primary.location,
          updates: [],
        }),
        ticketIds: memberIds,
        priority: newPriority,
        escalated: newPriority !== prevPriority || Boolean(existing?.escalated),
        lastReportAt: createdAt,
      },
    }
    primary.clusterId = id
    primary.status = 'Clustered'
    primary.priority = newPriority
    primary.slaHours = slaFor(newPriority)
    primary.reasoning.push(`Duplicate vector match ${Math.round(dedupe.best.score * 100)}% with ${dedupe.best.ticketId} (≥ ${CLUSTER_THRESHOLD * 100}%) → merged into Parent Incident ${id} (${memberIds.length} reports)`)
    if (newPriority !== prevPriority) primary.reasoning.push(`Cluster size ${memberIds.length}${memberIds.length >= CLUSTER_P0_SIZE ? ` ≥ ${CLUSTER_P0_SIZE}` : ''} → incident auto-escalated ${prevPriority} → ${newPriority}, SLA ${slaFor(newPriority)} hrs`)
    primary.history.push({ at: createdAt, text: `Merged into ${id} (${memberIds.length} linked reports)` })
  }

  return {
    tickets,
    cluster,
    counters: { ticket: baseNo + 1, incident: cluster?.mode === 'create' ? ctx.counters.incident + 1 : ctx.counters.incident },
  }
}

// ───────────────────────────── Orchestrator ─────────────────────────────

/**
 * Runs the 4-stage pipeline with simulated latency, reporting progress via onStep.
 * Returns { type: 'clarify', ... } when one targeted follow-up is needed,
 * or { type: 'complete', plan, ... } with the state mutations to commit.
 */
export async function runTriagePipeline(input, ctx, onStep = () => {}) {
  const started = performance.now()
  const fullText = input.clarification ? `${input.text} | ${input.clarification.answer}` : input.text

  onStep({ stage: 0, status: 'running' })
  let ex = null
  let engineNote = null
  const useLLM = ctx.settings?.provider && ctx.settings.provider !== 'local' && ctx.settings.apiKey
  if (useLLM) {
    try {
      ex = await llmExtract(fullText, ctx.settings, { imageTag: input.imageTag })
      engineNote = `Live LLM extraction · ${ctx.settings.provider} / ${ctx.settings.model}`
    } catch (err) {
      engineNote = `LLM error (${err.message}) → seamless fallback to local engine`
    }
  }
  if (!ex) { await delay(latency()); ex = analyzeText(fullText, { imageTag: input.imageTag }) }

  const needsClarification = ex.missing.length > 0 && !input.clarification
  onStep({ stage: 0, status: needsClarification ? 'paused' : 'done', data: extractionView(ex), engineNote })
  if (needsClarification) {
    return { type: 'clarify', question: clarificationQuestion(ex), extraction: ex, engineNote, elapsed: Math.round(performance.now() - started) }
  }

  onStep({ stage: 1, status: 'running' })
  await delay(latency())
  const dedupe = findDuplicates(ex, ctx.tickets)
  onStep({ stage: 1, status: 'done', data: dedupe })

  onStep({ stage: 2, status: 'running' })
  await delay(latency())
  const routing = routeExtraction(ex)
  onStep({ stage: 2, status: 'done', data: routing })

  onStep({ stage: 3, status: 'running' })
  await delay(latency())
  const plan = assemblePlan({ ex, routing, dedupe, ctx, input })
  onStep({ stage: 3, status: 'done', data: plan })

  return { type: 'complete', plan, extraction: ex, dedupe, routing, engineNote, elapsed: Math.round(performance.now() - started) }
}
