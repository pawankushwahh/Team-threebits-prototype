// Pre-loaded Lucknow grievances. Each raw complaint is passed through the same
// local engine used for live intake, so seeded tickets carry genuine extraction,
// routing reasoning and confidence scores. 11 complaints → 12 tickets (one splits).

import { analyzeText, routeExtraction, assemblePlan, slaFor } from '../engine/triageEngine.js'

const MIN = 60 * 1000

export const SEED_COMPLAINTS = [
  // ── INC-104: Gomti Nagar Sector 4 water main burst (3 reports) ──
  { minutesAgo: 205, channel: 'Text', citizen: { name: 'Ramesh Chandra Gupta', phone: '94XXXXX318' }, cluster: 'INC-104',
    text: 'Gomti Nagar Sector 4 mein main pipeline phat gayi hai, poori sadak par paani beh raha hai' },
  { minutesAgo: 168, channel: 'Web', citizen: { name: 'Ananya Mishra', phone: '99XXXXX402' }, cluster: 'INC-104',
    text: 'Sector 4 Gomti Nagar, near Vibhuti Khand crossing, water pipeline burst since early morning. Road flooded.' },
  { minutesAgo: 121, channel: 'Voice', citizen: { name: 'Shiv Prasad Yadav', phone: '81XXXXX775' }, cluster: 'INC-104',
    text: 'गोमती नगर सेक्टर 4 में पानी की पाइपलाइन फट गई है, घरों में सप्लाई बंद है' },

  // ── P0 safety issues ──
  { minutesAgo: 47, channel: 'Voice', citizen: { name: 'Meena Kushwaha', phone: '73XXXXX190' },
    text: 'Indiranagar Sector 11 mein Saraswati Shishu Mandir school ke saamne bijli ka nanga taar latak raha hai, bachche roz wahan se guzarte hain' },
  { minutesAgo: 88, channel: 'WhatsApp', citizen: { name: 'Faizan Ahmad', phone: '90XXXXX563' },
    text: 'Hazratganj mein Sahu cinema ke paas Nagar Nigam ka manhole 4 din se khula pada hai, kal ek bachcha girte girte bacha' },

  // ── Multi-department split (Nagar Nigam primary + Health linked) ──
  { minutesAgo: 260, channel: 'Text', citizen: { name: 'Sarita Devi', phone: '96XXXXX221' },
    text: 'Alambagh bus adda ke paas nala poora jam hai aur gandagi se machhar bahut badh gaye hain, mohalle mein 3 logon ko dengue ho gaya' },

  // ── Low-confidence → HITL queue ──
  { minutesAgo: 35, channel: 'Text', citizen: { name: 'Vinod Kumar Singh', phone: '88XXXXX047' },
    text: 'Indiranagar mein padosi ne gali ka raasta deewar bana kar band kar diya hai, kai baar bola par koi sunwai nahi' },
  { minutesAgo: 140, channel: 'Voice', citizen: { name: 'Ram Lakhan Rawat', phone: '63XXXXX884' },
    text: 'Bakshi Ka Talab ke Itaunja gaon mein 3 hafte se hand pump kharab hai, pradhan ji sunte nahi' },

  // ── INC-098: Alambagh transformer failure (2 reports) ──
  { minutesAgo: 410, channel: 'Text', citizen: { name: 'Ajay Saxena', phone: '97XXXXX630' }, cluster: 'INC-098',
    text: 'Alambagh Ward 18 mein transformer jal gaya hai, 2 din se bijli nahi hai' },
  { minutesAgo: 352, channel: 'WhatsApp', citizen: { name: 'Rukhsana Begum', phone: '70XXXXX912' }, cluster: 'INC-098',
    text: 'Alambagh Krishna Nagar side transformer kharab hai, light nahi aa rahi, garmi mein bura haal hai' },

  // ── Routine routed → already dispatched ──
  { minutesAgo: 520, channel: 'Web', citizen: { name: 'Dr. Prakash Tiwari', phone: '94XXXXX056' }, status: 'Dispatched',
    text: 'Chinhat ke Urban PHC mein doctor subah 11 baje tak nahi aate, dawai bhi nahi milti' },
]

const CLUSTER_META = {
  'INC-104': { title: 'Gomti Nagar Sec-4 — Water Main Burst', priority: 'P1' },
  'INC-098': { title: 'Alambagh — Transformer Failure & Outage', priority: 'P1' },
}

export function buildInitialState(now = Date.now()) {
  let counter = 24101
  const tickets = []
  const clusters = {}

  for (const seed of SEED_COMPLAINTS) {
    const at = now - seed.minutesAgo * MIN
    const ex = analyzeText(seed.text)
    const routing = routeExtraction(ex)
    const plan = assemblePlan({
      ex,
      routing,
      dedupe: { isDuplicate: false },
      ctx: { counters: { ticket: counter, incident: 0 }, tickets: [], clusters: [] },
      input: { text: seed.text, channel: seed.channel, citizen: seed.citizen },
      now: at,
    })
    counter = plan.counters.ticket
    plan.tickets.forEach((t) => {
      if (seed.status && t.status !== 'HITL Pending') {
        t.status = seed.status
        t.history.push({ at: new Date(at + 25 * MIN).toISOString(), text: `Approved & dispatched to ${t.department} field team` })
      }
      if (seed.cluster && t.role === 'Primary') {
        const meta = CLUSTER_META[seed.cluster]
        if (!clusters[seed.cluster]) {
          clusters[seed.cluster] = {
            id: seed.cluster, title: meta.title, createdAt: t.createdAt, department: t.department, intent: t.intent,
            location: t.location, ticketIds: [], priority: meta.priority, escalated: false, updates: [], lastReportAt: t.createdAt,
          }
        }
        const c = clusters[seed.cluster]
        c.ticketIds.push(t.id)
        c.lastReportAt = t.createdAt
        t.clusterId = c.id
        t.status = 'Clustered'
        t.priority = c.priority
        t.slaHours = slaFor(c.priority)
        if (c.ticketIds.length > 1) {
          t.reasoning.push(`Duplicate vector match with ${c.ticketIds[0]} → merged into Parent Incident ${c.id} (${c.ticketIds.length} reports)`)
          t.history.push({ at: t.createdAt, text: `Merged into ${c.id}` })
        }
      }
      tickets.push(t)
    })
  }

  // Newest first in the feed.
  tickets.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  return {
    tickets,
    clusters: Object.values(clusters),
    counters: { ticket: counter, incident: 105 },
  }
}
