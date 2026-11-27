// Headless check of the local triage engine against seed data + the 4 demo scenarios.
import { buildInitialState } from '../src/data/mockTickets.js'
import { analyzeText, findDuplicates, routeExtraction, assemblePlan, clarificationQuestion } from '../src/engine/triageEngine.js'
import { SCENARIOS } from '../src/data/scenarios.js'

const state = buildInitialState()
console.log('Seed tickets:', state.tickets.length)
for (const t of state.tickets) console.log(` ${t.id.padEnd(12)} ${t.priority} ${t.status.padEnd(13)} ${t.department.padEnd(15)} ${String(t.confidence).padStart(3)}% ${t.intent}  @ ${t.location.localityName || t.location.ward}${t.location.sub ? ' / ' + t.location.sub : ''} lm=${t.location.landmark}`)
console.log('Clusters:', state.clusters.map((c) => `${c.id}(${c.ticketIds.length},${c.priority})`).join(' '))

let failures = 0
const expect = (cond, msg) => { console.log(`  ${cond ? 'PASS' : 'FAIL'} ${msg}`); if (!cond) failures++ }

function run(text, ctx) {
  const ex = analyzeText(text)
  const dedupe = findDuplicates(ex, ctx.tickets)
  const routing = routeExtraction(ex)
  return { ex, dedupe, routing, plan: assemblePlan({ ex, routing, dedupe, ctx, input: { text } }) }
}

const ctx = { ...state, settings: {} }
const [vague, dup, split, hitl] = SCENARIOS

console.log('\n1. Vague')
let ex = analyzeText(vague.text)
expect(ex.missing.length === 1 && ex.missing[0].startsWith('location'), `missing=${JSON.stringify(ex.missing)}`)
console.log('  Q:', clarificationQuestion(ex))
let r = run(`${vague.text} | ${vague.quickReplies[0]}`, ctx)
expect(r.plan.tickets[0].department === 'JAL_NIGAM' && r.plan.tickets[0].status === 'Routed', `${r.plan.tickets[0].department} ${r.plan.tickets[0].status} ${r.plan.tickets[0].priority} ${r.plan.tickets[0].confidence}% loc=${JSON.stringify(r.ex.location)}`)

console.log('\n2. Duplicate')
r = run(dup.text, ctx)
console.log('  matches', r.dedupe.matches.map((m) => `${m.ticketId}:${m.score.toFixed(2)}`).join(' '))
expect(r.plan.cluster?.cluster.id === 'INC-104' && r.plan.cluster.cluster.priority === 'P0' && r.plan.tickets.length === 1, `cluster=${r.plan.cluster?.cluster.id} prio=${r.plan.cluster?.cluster.priority} n=${r.plan.tickets.length}`)

console.log('\n3. Split')
r = run(split.text, ctx)
console.log('  matches', r.dedupe.matches.map((m) => `${m.ticketId}:${m.score.toFixed(2)}`).join(' '))
expect(r.plan.tickets.length === 2 && r.plan.tickets[0].department === 'JAL_NIGAM' && r.plan.tickets[1].department === 'PWD' && r.plan.tickets.every((t) => t.status === 'Routed'), r.plan.tickets.map((t) => `${t.id} ${t.department} ${t.confidence}% ${t.status}`).join(' | '))
expect(!r.plan.cluster, 'not clustered')

console.log('\n4. HITL')
r = run(hitl.text, ctx)
const p = r.plan.tickets[0]
expect(p.status === 'HITL Pending' && p.confidence === 64 && p.candidates[0].dept === 'REVENUE' && p.candidates[1].dept === 'POLICE', `${p.department} ${p.confidence}% ${p.status} ${JSON.stringify(p.candidates)}`)
console.log('  others:', r.plan.tickets.slice(1).map((t) => `${t.department} ${t.confidence}% ${t.status}`))
p.reasoning.forEach((x) => console.log('   -', x))

console.log('\nExtra free-text checks')
for (const t of ['Aliganj mein 5 din se kooda nahi utha', 'There is a big pothole on the main road near Charbagh station', 'Jankipuram mein street light kharab hai', 'Vikas Nagar mein ganda paani aa raha hai, bachche bimar ho rahe hain', 'mera naam ramesh hai']) {
  const e = analyzeText(t); const rt = routeExtraction(e)
  console.log(`  "${t}" → missing=${JSON.stringify(e.missing)} ${rt.groups.map((g) => `${g.dept}/${g.intentId} ${g.confidence}% ${g.priority}`).join(' + ')}`)
}
console.log(failures ? `\n${failures} FAILURE(S)` : '\nALL PASS')
process.exit(failures ? 1 : 0)
