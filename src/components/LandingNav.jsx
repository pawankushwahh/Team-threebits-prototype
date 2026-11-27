import { ShieldCheck, Sun, Moon } from 'lucide-react'
import { useStore } from '../state/store.jsx'
import { useTheme } from '../state/theme.js'
import { Button } from './kit.jsx'

const LINKS = [
  ['How it works', 'how'],
  ['Problem', 'problem'],
  ['Trust', 'trust'],
  ['Rollout', 'rollout'],
]

// Slim marketing top bar for the Overview page; the app views use AppShell instead.
export default function LandingNav() {
  const { dispatch } = useStore()
  const { theme, toggle } = useTheme()
  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-brand text-brand-foreground"><ShieldCheck className="h-4 w-4" strokeWidth={2.5} /></span>
          <span className="text-[15px] font-semibold tracking-tight">Samadhan<span className="text-brand">AI</span></span>
        </button>
        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map(([label, id]) => (
            <button key={id} onClick={() => scrollTo(id)} className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">{label}</button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle colour theme" title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
            {theme === 'dark' ? <Sun /> : <Moon />}
          </Button>
          <Button variant="outline" size="sm" className="hidden sm:inline-flex" onClick={() => { dispatch({ type: 'SET_VIEW', view: 'officer' }); window.scrollTo({ top: 0 }) }}>Officer dashboard</Button>
          <Button size="sm" onClick={() => { dispatch({ type: 'SET_VIEW', view: 'citizen' }); window.scrollTo({ top: 0 }) }}>Try the live demo</Button>
        </div>
      </div>
    </header>
  )
}
