import { createContext, useContext, useMemo, useReducer, useCallback } from 'react'
import { buildInitialState } from '../data/mockTickets.js'
import { DEPARTMENTS } from '../data/departments.js'
import { slaFor } from '../engine/triageEngine.js'
import { DEFAULT_MODELS } from '../engine/llmExtractor.js'

const SETTINGS_KEY = 'samadhanai.settings.v1'
const DEFAULT_SETTINGS = { provider: 'local', apiKey: '', model: '' }

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS
  } catch {
    return DEFAULT_SETTINGS
  }
}
function persistSettings(s) {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)) } catch { /* storage unavailable — settings stay in memory */ }
}

const short = (k) => DEPARTMENTS[k]?.short || k
const nowIso = () => new Date().toISOString()

function freshState(settings) {
  const seed = buildInitialState()
  return {
    ...seed,
    settings,
    view: 'landing',
    pendingScenario: null,
    sessionStart: Date.now(),
    clustersTab: 'clusters',
    selectedTicketId: null,
    pipeline: { active: false, stage: -1, outcome: null },
    activity: [{ id: 0, at: nowIso(), text: `System online · ${seed.tickets.length} Lucknow demo tickets loaded`, tone: 'slate' }],
    toasts: [],
    flash: [],
  }
}

let seq = 1
const logEntry = (text, tone = 'slate') => ({ id: seq++, at: nowIso(), text, tone })

function patchTicket(state, id, fn) {
  return state.tickets.map((t) => (t.id === id ? fn(t) : t))
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_VIEW':
      return {
        ...state,
        view: action.view,
        clustersTab: action.tab || state.clustersTab,
        selectedTicketId: action.ticketId !== undefined ? action.ticketId : state.selectedTicketId,
      }
    case 'RUN_SCENARIO':
      return { ...state, view: 'citizen', pendingScenario: action.id }
    case 'CLEAR_SCENARIO':
      return { ...state, pendingScenario: null }
    case 'SET_CLUSTERS_TAB':
      return { ...state, clustersTab: action.tab }
    case 'SELECT_TICKET':
      return { ...state, selectedTicketId: action.id }
    case 'PIPELINE':
      return { ...state, pipeline: { ...state.pipeline, ...action.pipeline } }

    case 'COMMIT_PLAN': {
      const { plan } = action
      let tickets = [...plan.tickets, ...state.tickets]
      let clusters = state.clusters
      const logs = []
      const p = plan.tickets[0]
      if (plan.cluster) {
        const c = plan.cluster.cluster
        clusters = plan.cluster.mode === 'join' ? clusters.map((x) => (x.id === c.id ? c : x)) : [c, ...clusters]
        tickets = tickets.map((t) => {
          if (!c.ticketIds.includes(t.id) || t.status === 'Resolved') return t
          const changed = t.priority !== c.priority
          return {
            ...t,
            clusterId: c.id,
            status: t.status === 'Dispatched' ? t.status : 'Clustered',
            priority: c.priority,
            slaHours: slaFor(c.priority),
            history: changed && t.id !== p.id ? [...t.history, { at: nowIso(), text: `Parent incident ${c.id} escalated ${plan.cluster.prevPriority} → ${c.priority}` }] : t.history,
          }
        })
        logs.push(logEntry(`${p.id} merged into ${c.id} · ${c.ticketIds.length} reports${c.priority !== plan.cluster.prevPriority ? ` · escalated to ${c.priority}` : ''}`, 'fuchsia'))
      } else if (p.status === 'HITL Pending') {
        logs.push(logEntry(`${p.id} confidence ${p.confidence}% → HITL review queue`, 'amber'))
      } else {
        logs.push(logEntry(`${p.id} auto-routed → ${short(p.department)} (${p.priority}, ${p.confidence}%)`, 'indigo'))
      }
      plan.tickets.slice(1).forEach((s) => logs.push(logEntry(`${s.id} linked sub-ticket → ${short(s.department)}${s.status === 'HITL Pending' ? ' (HITL)' : ''}`, 'sky')))
      return {
        ...state,
        tickets,
        clusters,
        counters: plan.counters,
        activity: [...logs.reverse(), ...state.activity].slice(0, 40),
        flash: plan.tickets.map((t) => t.id),
      }
    }

    case 'APPROVE': {
      const t0 = state.tickets.find((t) => t.id === action.id)
      if (!t0) return state
      const tickets = patchTicket(state, action.id, (t) => ({
        ...t,
        status: 'Dispatched',
        humanVerified: true,
        history: [...t.history, { at: nowIso(), text: `Approved & dispatched to ${short(t.department)} field team by ${action.officer || 'Duty Officer'}` }],
      }))
      return { ...state, tickets, activity: [logEntry(`${t0.id} approved & dispatched → ${short(t0.department)}`, 'teal'), ...state.activity] }
    }

    case 'REASSIGN': {
      const t0 = state.tickets.find((t) => t.id === action.id)
      if (!t0 || t0.department === action.dept) return state
      const tickets = patchTicket(state, action.id, (t) => ({
        ...t,
        department: action.dept,
        status: t.status === 'HITL Pending' || t.status === 'Resolved' ? 'Routed' : t.status,
        humanVerified: true,
        reasoning: [...t.reasoning, `Officer override: reassigned ${short(t0.department)} → ${short(action.dept)}`],
        history: [...t.history, { at: nowIso(), text: `Reassigned ${short(t0.department)} → ${short(action.dept)}` }],
      }))
      return { ...state, tickets, activity: [logEntry(`${t0.id} reassigned ${short(t0.department)} → ${short(action.dept)}`, 'indigo'), ...state.activity] }
    }

    case 'RESOLVE': {
      const t0 = state.tickets.find((t) => t.id === action.id)
      if (!t0) return state
      // Resolving a clustered ticket closes the whole parent incident — one field fix serves every report.
      const cluster = t0.clusterId ? state.clusters.find((c) => c.id === t0.clusterId) : null
      const ids = cluster ? cluster.ticketIds : [t0.id]
      const tickets = state.tickets.map((t) => (ids.includes(t.id) ? {
        ...t,
        status: 'Resolved',
        history: [...t.history, { at: nowIso(), text: cluster ? `Resolved with parent incident ${cluster.id}` : 'Marked resolved by officer' }],
      } : t))
      const clusters = cluster ? state.clusters.map((c) => (c.id === cluster.id ? { ...c, resolved: true } : c)) : state.clusters
      return {
        ...state,
        tickets,
        clusters,
        activity: [logEntry(cluster ? `${cluster.id} resolved · ${ids.length} citizen reports closed` : `${t0.id} marked resolved`, 'green'), ...state.activity],
      }
    }

    case 'HITL_DECIDE': {
      const t0 = state.tickets.find((t) => t.id === action.id)
      if (!t0) return state
      const top = t0.candidates?.[0]?.dept
      const override = action.dept !== top
      const tickets = patchTicket(state, action.id, (t) => ({
        ...t,
        department: action.dept,
        status: 'Routed',
        humanVerified: true,
        reasoning: [...t.reasoning, override
          ? `HITL supervisor override: AI suggested ${short(top)} → assigned ${short(action.dept)}`
          : `HITL supervisor confirmed AI top candidate ${short(action.dept)}`],
        history: [...t.history, { at: nowIso(), text: `HITL ${override ? 'override' : 'confirmation'} → routed to ${short(action.dept)}` }],
      }))
      return {
        ...state,
        tickets,
        flash: [action.id],
        activity: [logEntry(`${t0.id} HITL ${override ? 'override' : 'confirmed'} → ${short(action.dept)} · moved to live queue`, 'amber'), ...state.activity],
      }
    }

    case 'BULK_UPDATE': {
      const c0 = state.clusters.find((c) => c.id === action.clusterId)
      if (!c0) return state
      const entry = { at: nowIso(), message: action.message, recipients: c0.ticketIds.length }
      const clusters = state.clusters.map((c) => (c.id === c0.id ? { ...c, updates: [...(c.updates || []), entry] } : c))
      const tickets = state.tickets.map((t) => (c0.ticketIds.includes(t.id) ? { ...t, history: [...t.history, { at: entry.at, text: 'Bulk Hindi status update sent via SMS/WhatsApp' }] } : t))
      return { ...state, clusters, tickets, activity: [logEntry(`${c0.id} bulk Hindi update sent to ${c0.ticketIds.length} citizens`, 'fuchsia'), ...state.activity] }
    }

    case 'SAVE_SETTINGS': {
      const settings = { ...action.settings, model: action.settings.model || (action.settings.provider !== 'local' ? DEFAULT_MODELS[action.settings.provider] : '') }
      persistSettings(settings)
      return { ...state, settings, activity: [logEntry(`Engine mode → ${settings.provider === 'local' ? 'Local rule engine' : `${settings.provider} · ${settings.model}`}`, 'slate'), ...state.activity] }
    }

    case 'TOAST':
      return { ...state, toasts: [...state.toasts, action.toast] }
    case 'DISMISS_TOAST':
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.id) }
    case 'RESET':
      return { ...freshState(state.settings), view: state.view }
    default:
      return state
  }
}

const StoreCtx = createContext(null)

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => freshState(loadSettings()))
  const toast = useCallback((text, tone = 'indigo') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    dispatch({ type: 'TOAST', toast: { id, text, tone } })
    setTimeout(() => dispatch({ type: 'DISMISS_TOAST', id }), 4200)
  }, [])
  const value = useMemo(() => ({ state, dispatch, toast }), [state, toast])
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const ctx = useContext(StoreCtx)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}

// Derived metrics shared by the nav, dashboard and pipeline indicator.
export function useMetrics() {
  const { state } = useStore()
  return useMemo(() => {
    const active = state.tickets.filter((t) => t.status !== 'Resolved')
    const clustered = state.tickets.filter((t) => t.clusterId)
    const liveClusters = state.clusters.filter((c) => !c.resolved)
    const conf = state.tickets.length ? Math.round(state.tickets.reduce((s, t) => s + t.confidence, 0) / state.tickets.length) : 0
    return {
      active: active.length,
      p0: active.filter((t) => t.priority === 'P0').length,
      clusteredTickets: clustered.length,
      clusterCount: state.clusters.length,
      liveClusters: liveClusters.length,
      saved: clustered.length - state.clusters.length,
      hitl: state.tickets.filter((t) => t.status === 'HITL Pending').length,
      avgConfidence: conf,
      total: state.tickets.length,
    }
  }, [state.tickets, state.clusters])
}
