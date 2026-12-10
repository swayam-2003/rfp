import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  initialThemeMode,
  readStoredTheme,
  writeStoredTheme,
  type ThemeMode,
} from '@/lib/theme-storage'

type ThemeContextValue = {
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
  toggle: () => void
  isDark: boolean
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

const TRANSITION_MS = 380

function applyThemeClass(isDark: boolean) {
  const root = document.documentElement
  root.classList.add('theme-transition')
  if (isDark) {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
  root.style.colorScheme = isDark ? 'dark' : 'light'
  window.setTimeout(() => root.classList.remove('theme-transition'), TRANSITION_MS)
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() => initialThemeMode())

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next)
    writeStoredTheme(next)
    applyThemeClass(next === 'dark')
  }, [])

  const toggle = useCallback(() => {
    setModeState((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark'
      writeStoredTheme(next)
      applyThemeClass(next === 'dark')
      return next
    })
  }, [])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      if (readStoredTheme()) return
      const next: ThemeMode = media.matches ? 'dark' : 'light'
      setModeState(next)
      applyThemeClass(next === 'dark')
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  const value = useMemo(
    () => ({
      mode,
      setMode,
      toggle,
      isDark: mode === 'dark',
    }),
    [mode, setMode, toggle],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider')
  }
  return ctx
}