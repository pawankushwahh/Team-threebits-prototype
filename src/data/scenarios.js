// One-click demo scenarios for judges — each exercises one core differentiator.

export const SCENARIOS = [
  {
    id: 'vague',
    label: 'Vague → Clarify',
    tag: 'Slot-filling',
    tone: 'indigo',
    text: 'Hamare mohalle mein 2 din se paani nahi aa raha hai',
    quickReplies: ['Ward 18, Alambagh — Krishna Nagar Metro Station ke paas', 'Rajajipuram Sector 3, Hanuman Mandir ke saamne'],
  },
  {
    id: 'duplicate',
    label: 'Duplicate Spike',
    tag: 'Clustering',
    tone: 'fuchsia',
    text: 'Gomti Nagar Sector 4 mein subah se paani ki main pipeline phat gayi hai, sadak par paani bhara hai',
  },
  {
    id: 'split',
    label: 'Multi-Dept Overlap',
    tag: 'Split routing',
    tone: 'sky',
    text: 'Chinhat Tiwariganj road par Jal Nigam ki pipe leak ho rahi hai aur road poori toot gayi hai',
  },
  {
    id: 'hitl',
    label: 'Ambiguous → HITL',
    tag: 'Confidence gate',
    tone: 'amber',
    text: 'Ward 12 ke paas kuch log sarkari zameen par kabza kar rahe hain aur bijli ka taar bhi tod diya',
  },
]
