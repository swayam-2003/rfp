import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { applyThemeClass } from '@/lib/apply-theme-class'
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