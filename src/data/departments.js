// UP government departments that SamadhanAI routes to.
// Tailwind class strings are written out in full so the JIT compiler picks them up.

export const DEPARTMENTS = {
  NAGAR_NIGAM: {
    key: 'NAGAR_NIGAM',
    name: 'Lucknow Nagar Nigam',
    short: 'Nagar Nigam',
    hi: 'नगर निगम',
    domain: 'Sanitation, drains, streetlights, internal roads, stray animals',
    chip: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    bar: 'bg-emerald-500',
  },
  UPPCL: {
    key: 'UPPCL',
    name: 'UPPCL · Madhyanchal Vidyut Vitran Nigam',
    short: 'UPPCL',
    hi: 'बिजली विभाग',
    domain: 'Power supply, live wires, transformers, meters & billing',
    chip: 'bg-yellow-50 text-yellow-800 ring-yellow-200',
    bar: 'bg-yellow-500',
  },
  JAL_NIGAM: {
    key: 'JAL_NIGAM',
    name: 'UP Jal Nigam / Jal Sansthan',
    short: 'Jal Nigam',
    hi: 'जल निगम',
    domain: 'Water supply, pipelines, leakage, water quality',
    chip: 'bg-sky-50 text-sky-700 ring-sky-200',
    bar: 'bg-sky-500',
  },
  PWD: {
    key: 'PWD',
    name: 'Public Works Department (PWD)',
    short: 'PWD',
    hi: 'लोक निर्माण विभाग',
    domain: 'Arterial roads, bridges, potholes, road restoration',
    chip: 'bg-stone-100 text-stone-700 ring-stone-300',
    bar: 'bg-stone-500',
  },
  HEALTH: {
    key: 'HEALTH',
    name: 'Health Dept · CMO Lucknow',
    short: 'Health',
    hi: 'स्वास्थ्य विभाग',
    domain: 'PHC/CHC services, vector-borne disease, ambulances',
    chip: 'bg-rose-50 text-rose-700 ring-rose-200',
    bar: 'bg-rose-500',
  },
  REVENUE: {
    key: 'REVENUE',
    name: 'Revenue Dept · Tehsil Sadar',
    short: 'Revenue',
    hi: 'राजस्व विभाग',
    domain: 'Land records, government land encroachment, boundary disputes',
    chip: 'bg-violet-50 text-violet-700 ring-violet-200',
    bar: 'bg-violet-500',
  },
  POLICE: {
    key: 'POLICE',
    name: 'UP Police · Lucknow Commissionerate',
    short: 'UP Police',
    hi: 'उत्तर प्रदेश पुलिस',
    domain: 'Law & order, theft, threats, criminal trespass',
    chip: 'bg-blue-50 text-blue-700 ring-blue-200',
    bar: 'bg-blue-600',
  },
  PANCHAYATI_RAJ: {
    key: 'PANCHAYATI_RAJ',
    name: 'Panchayati Raj Dept · Block Office',
    short: 'Panchayati Raj',
    hi: 'पंचायती राज विभाग',
    domain: 'Rural hand pumps, village sanitation, gram panchayat works',
    chip: 'bg-lime-50 text-lime-800 ring-lime-200',
    bar: 'bg-lime-600',
  },
}

export const DEPT_KEYS = Object.keys(DEPARTMENTS)

export const DEPT_FILTERS = [
  { key: 'ALL', label: 'All', match: null },
  { key: 'NAGAR_NIGAM', label: 'Nagar Nigam', match: ['NAGAR_NIGAM'] },
  { key: 'UPPCL', label: 'UPPCL', match: ['UPPCL'] },
  { key: 'JAL_NIGAM', label: 'Jal Nigam', match: ['JAL_NIGAM'] },
  { key: 'PWD', label: 'PWD', match: ['PWD'] },
  { key: 'HEALTH', label: 'Health', match: ['HEALTH'] },
  { key: 'REV_POL', label: 'Revenue / Police', match: ['REVENUE', 'POLICE'] },
  { key: 'PANCHAYATI_RAJ', label: 'Panchayati Raj', match: ['PANCHAYATI_RAJ'] },
]

export const PRIORITIES = ['P0', 'P1', 'P2', 'P3']

export const PRIORITY_META = {
  P0: { label: 'P0 Critical', badge: 'bg-red-600 text-white ring-red-700', soft: 'bg-red-50 text-red-700 ring-red-200', dot: 'bg-red-500', sla: 4 },
  P1: { label: 'P1 High', badge: 'bg-orange-500 text-white ring-orange-600', soft: 'bg-orange-50 text-orange-700 ring-orange-200', dot: 'bg-orange-500', sla: 24 },
  P2: { label: 'P2 Medium', badge: 'bg-amber-400 text-amber-950 ring-amber-500', soft: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-400', sla: 72 },
  P3: { label: 'P3 Normal', badge: 'bg-slate-500 text-white ring-slate-600', soft: 'bg-slate-100 text-slate-700 ring-slate-200', dot: 'bg-slate-400', sla: 168 },
}

export const STATUSES = ['Routed', 'Clustered', 'HITL Pending', 'Dispatched', 'Resolved']

export const STATUS_META = {
  Routed: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  Clustered: 'bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200',
  'HITL Pending': 'bg-amber-50 text-amber-800 ring-amber-300',
  Dispatched: 'bg-teal-50 text-teal-700 ring-teal-200',
  Resolved: 'bg-green-50 text-green-700 ring-green-200',
}
