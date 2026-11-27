import { useEffect, useState } from 'react'
import {
  ShieldCheck, Presentation, Smartphone, LayoutDashboard, Network, Settings, RotateCcw, Cpu, Sparkles, Sun, Moon,
  PanelLeft, ChevronRight, Inbox, ScanText, Copy, GitBranch, Menu as MenuIcon, X, ChevronsUpDown, LogOut,
} from 'lucide-react'
import { useStore, useMetrics } from '../state/store.jsx'
import { useTheme } from '../state/theme.js'
import SettingsModal from './SettingsModal.jsx'
import { Button, Menu, cx, useMediaQuery } from './kit.jsx'
import { timeAgo, useNow } from './ui.jsx'

const PAGES = {
  citizen: { label: 'Citizen Intake', icon: Smartphone },
  officer: { label: 'Officer Command', icon: LayoutDashboard },
  clusters: { label: 'Clusters & HITL', icon: Network },
}

const STAGES = [
  { label: 'Intake', icon: Inbox },
  { label: 'Extract', icon: ScanText },
  { label: 'Dedup', icon: Copy },
  { label: 'Route', icon: GitBranch },
  { label: 'Gate', icon: ShieldCheck },
]

const COLLAPSE_KEY = 'samadhanai.sidebar.collapsed'

function NavItem({ item, active, collapsed, onClick }) {
  return (
    <button
      onClick={onClick}
      title={collapsed ? item.label : undefined}
      className={cx(
        'group relative flex h-8 w-full items-center gap-2 rounded-md px-2 text-sm transition-colors [&>svg]:size-4 [&>svg]:shrink-0',
        active ? 'bg-accent font-medium text-foreground' : 'text-muted-foreground hover:bg-accent/70 hover:text-foreground',
        collapsed && 'justify-center px-0',
      )}
    >
      <item.icon />
      {!collapsed && <span className="truncate">{item.label}</span>}
      {item.badge > 0 && (collapsed
        ? <span className={cx('absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full', item.tone === 'red' ? 'bg-red-500' : 'bg-yellow-500')} />
        : <span className={cx('ml-auto rounded-md px-1.5 text-[11px] font-semibold tabular-nums',
          item.tone === 'red' ? 'bg-red-500/10 text-red-600 dark:text-red-400' : 'bg-yellow-400/20 text-yellow-800 dark:text-yellow-300')}>{item.badge}</span>)}
    </button>
  )
}

function SidebarBody({ collapsed, onNavigate, openSettings }) {
  const { state, dispatch, toast } = useStore()
  const m = useMetrics()
  const llm = state.settings.provider !== 'local' && state.settings.apiKey
  const go = (view) => { dispatch({ type: 'SET_VIEW', view }); onNavigate?.() }

  const groups = [
    {
      label: 'Workspace',
      items: [
        { key: 'citizen', ...PAGES.citizen },
        { key: 'officer', ...PAGES.officer, badge: m.p0, tone: 'red' },
        { key: 'clusters', ...PAGES.clusters, badge: m.hitl, tone: 'amber' },
      ],
    },
    { label: 'Product', items: [{ key: 'landing', label: 'Overview', icon: Presentation }] },
  ]

  return (
    <div className="flex h-full flex-col">
      <button onClick={() => go('landing')} className={cx('flex h-14 items-center gap-2.5 px-3', collapsed && 'justify-center px-0')}>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand text-brand-foreground">
          <ShieldCheck className="h-[18px] w-[18px]" strokeWidth={2.5} />
        </span>
        {!collapsed && (
          <span className="min-w-0 text-left leading-tight">
            <span className="block truncate text-sm font-semibold">Samadhan<span className="text-brand">AI</span></span>
            <span className="block truncate text-xs text-muted-foreground">Lucknow · Grievance Ops</span>
          </span>
        )}
      </button>

      <nav className="flex-1 space-y-5 overflow-y-auto px-2 py-2 scroll-thin">
        {groups.map((g) => (
          <div key={g.label} className="space-y-0.5">
            {!collapsed && <div className="px-2 pb-1 text-xs font-medium text-muted-foreground/80">{g.label}</div>}
            {g.items.map((it) => <NavItem key={it.key} item={it} active={state.view === it.key} collapsed={collapsed} onClick={() => go(it.key)} />)}
          </div>
        ))}

        {!collapsed && (
          <div className="space-y-2 px-2">
            <div className="text-xs font-medium text-muted-foreground/80">Today</div>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                ['Active', m.active, 'bg-blue-500'], ['P0', m.p0, 'bg-red-500'], ['Incidents', m.liveClusters, 'bg-emerald-500'], ['HITL', m.hitl, 'bg-yellow-500'],
              ].map(([l, v, dot]) => (
                <div key={l} className="rounded-md border bg-background px-2 py-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><span className={cx('h-1.5 w-1.5 rounded-full', dot)} />{l}</div>
                  <div className="font-mono text-sm font-semibold tabular-nums">{v}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </nav>

      <div className="space-y-0.5 border-t border-sidebar-border px-2 py-2">
        <NavItem collapsed={collapsed} item={{ label: llm ? `LLM · ${state.settings.provider === 'gemini' ? 'Gemini' : 'OpenAI'}` : 'Engine: Local', icon: llm ? Sparkles : Cpu }} onClick={() => { openSettings(); onNavigate?.() }} />
        <NavItem collapsed={collapsed} item={{ label: 'Reset demo data', icon: RotateCcw }} onClick={() => { dispatch({ type: 'RESET' }); toast('Demo state reset to the 12 pre-loaded Lucknow grievances', 'slate'); onNavigate?.() }} />
      </div>

      <div className="border-t border-sidebar-border p-2">
        <Menu
          align="start"
          width={224}
          items={[
            { heading: 'Duty Officer · Lucknow' },
            { label: 'Engine settings', icon: Settings, onClick: openSettings },
            { label: 'Reset demo data', icon: RotateCcw, onClick: () => { dispatch({ type: 'RESET' }); toast('Demo state reset', 'slate') } },
            'separator',
            { label: 'Back to overview', icon: LogOut, onClick: () => go('landing') },
          ]}
          trigger={
            <button className={cx('flex w-full items-center gap-2 rounded-md p-1.5 text-left hover:bg-accent', collapsed && 'justify-center')}>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand text-[11px] font-semibold text-white">DO</span>
              {!collapsed && (
                <>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-sm font-medium">Duty Officer</span>
                    <span className="block truncate text-xs text-muted-foreground">CM Helpline desk</span>
                  </span>
                  <ChevronsUpDown className="h-4 w-4 text-muted-foreground" />
                </>
              )}
            </button>
          }
        />
      </div>
    </div>
  )
}

function HeaderPipeline() {
  const { state } = useStore()
  const now = useNow(15000)
  const { active, stage } = state.pipeline
  const current = active ? stage + 1 : -1
  const last = state.activity[0]
  return (
    <div className="hidden min-w-0 items-center gap-3 lg:flex">
      <div className="flex items-center gap-0.5 rounded-lg border bg-background p-0.5">
        {STAGES.map((s, i) => {
          const done = active && i < current
          const running = active && i === current
          return (
            <span key={s.label} title={s.label}
              className={cx('flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium transition-colors [&>svg]:size-3.5',
                running ? 'bg-brand text-brand-foreground' : done ? 'bg-accent text-foreground' : 'text-muted-foreground')}>
              <s.icon className={running ? 'animate-pulse' : ''} />
              <span className="hidden xl:inline">{s.label}</span>
            </span>
          )
        })}
      </div>
      {last && (
        <div className="hidden min-w-0 max-w-[360px] items-center gap-2 text-xs 2xl:flex">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className={cx('absolute inline-flex h-full w-full animate-ping rounded-full opacity-60', active ? 'bg-brand/100' : 'bg-emerald-500')} />
            <span className={cx('relative inline-flex h-2 w-2 rounded-full', active ? 'bg-brand/100' : 'bg-emerald-500')} />
          </span>
          <span key={last.id} className="truncate text-muted-foreground animate-fadeup">{last.text}</span>
          <span className="shrink-0 text-muted-foreground/70">{timeAgo(last.at, now)}</span>
        </div>
      )}
    </div>
  )
}

export default function AppShell({ children }) {
  const { state } = useStore()
  const { theme, toggle } = useTheme()
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem(COLLAPSE_KEY) === '1' } catch { return false } })
  const [mobileOpen, setMobileOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const page = PAGES[state.view] || PAGES.citizen
  // Tablets (768–1023px) always get the icon rail so the content keeps its width.
  const isWide = useMediaQuery('(min-width: 1024px)')
  const rail = collapsed || !isWide
  const toggleSidebar = () => (isWide ? setCollapsed((c) => !c) : setMobileOpen(true))

  useEffect(() => { try { localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0') } catch { /* storage unavailable */ } }, [collapsed])
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); setCollapsed((c) => !c) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="flex min-h-screen bg-sidebar">
      {/* desktop sidebar */}
      <aside className={cx('fixed inset-y-0 left-0 z-30 hidden flex-col bg-sidebar transition-[width] duration-200 md:flex', rail ? 'w-14' : 'w-64')}>
        <SidebarBody collapsed={rail} openSettings={() => setSettingsOpen(true)} />
      </aside>
      <div className={cx('hidden shrink-0 transition-[width] duration-200 md:block', rail ? 'w-14' : 'w-64')} />

      {/* mobile sheet */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 animate-slideright border-r bg-sidebar shadow-xl">
            <button onClick={() => setMobileOpen(false)} className="absolute right-2 top-3 rounded-md p-1.5 text-muted-foreground hover:bg-accent" aria-label="Close menu"><X className="h-4 w-4" /></button>
            <SidebarBody collapsed={false} onNavigate={() => setMobileOpen(false)} openSettings={() => setSettingsOpen(true)} />
          </aside>
        </div>
      )}

      {/* inset content panel */}
      <div className="min-w-0 flex-1 md:py-2 md:pr-2">
        <div className="min-h-screen bg-background md:min-h-[calc(100vh-1rem)] md:rounded-xl md:border md:shadow-sm">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/90 px-3 backdrop-blur md:rounded-t-xl lg:px-5">
            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu"><MenuIcon /></Button>
            <Button variant="ghost" size="icon" className="hidden md:inline-flex" onClick={toggleSidebar} title="Toggle sidebar (Ctrl/⌘ B)" aria-label="Toggle sidebar"><PanelLeft /></Button>
            <span className="mx-1 hidden h-4 w-px bg-border md:block" />
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
              <span className="hidden text-muted-foreground sm:inline">SamadhanAI</span>
              <ChevronRight className="hidden h-3.5 w-3.5 text-muted-foreground sm:block" />
              <span className="truncate font-medium">{page.label}</span>
            </nav>
            <div className="ml-auto flex items-center gap-2">
              <HeaderPipeline />
              <Button variant="ghost" size="icon" onClick={toggle} title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} aria-label="Toggle colour theme">
                {theme === 'dark' ? <Sun /> : <Moon />}
              </Button>
            </div>
          </header>
          {children}
        </div>
      </div>
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </div>
  )
}
