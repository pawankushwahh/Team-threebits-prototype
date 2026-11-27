import { useCallback, useEffect, useState } from 'react'

// Light / dark theme. The class on <html> is set before first paint by the
// inline script in index.html, so this hook only reads and toggles it.
export const THEME_KEY = 'samadhanai.theme'

const current = () => (document.documentElement.classList.contains('dark') ? 'dark' : 'light')

export function useTheme() {
  const [theme, setTheme] = useState(current)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.style.colorScheme = theme
    try { localStorage.setItem(THEME_KEY, theme) } catch { /* storage unavailable — theme lasts for this session */ }
  }, [theme])

  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), [])
  return { theme, toggle }
}
