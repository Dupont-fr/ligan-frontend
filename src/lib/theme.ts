export type ThemeMode = 'light' | 'dark'

const STORAGE_KEY = 'ligan-theme'

export function getInitialTheme(): ThemeMode {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored === 'dark') return 'dark'
  return 'light'
}

export function applyTheme(mode: ThemeMode): void {
  const root = document.documentElement
  const isDark = mode === 'dark'
  root.classList.toggle('dark', isDark)
  root.classList.remove('comfort')
  root.setAttribute('data-theme', isDark ? 'dark' : 'light')
  localStorage.setItem(STORAGE_KEY, mode)
}

export function initTheme(): void {
  applyTheme(getInitialTheme())
}
