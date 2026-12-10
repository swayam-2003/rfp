export type ThemeMode = 'light' | 'dark'

const STORAGE_KEY = 'rfp-theme'

export function readStoredTheme(): ThemeMode | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === 'light' || raw === 'dark') return raw
    return null
  } catch {
    return null
  }
}

export function writeStoredTheme(mode: ThemeMode) {
  try {
    localStorage.setItem(STORAGE_KEY, mode)
  } catch {
    // private mode / quota
  }
}

export function systemPrefersDark(): boolean {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function initialThemeMode(): ThemeMode {
  return readStoredTheme() ?? (systemPrefersDark() ? 'dark' : 'light')
}