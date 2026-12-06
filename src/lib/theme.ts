const THEME_KEY = 'deadlines.theme'

export type Theme = 'light' | 'dark'

export function storedTheme(): Theme | null {
  const value = localStorage.getItem(THEME_KEY)
  return value === 'light' || value === 'dark' ? value : null
}

export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

export function setTheme(theme: Theme) {
  localStorage.setItem(THEME_KEY, theme)
  applyTheme(theme)
}

export function currentTheme(): Theme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

/** Stored choice wins; otherwise follow the OS and keep following it. */
export function initTheme() {
  const stored = storedTheme()
  if (stored) {
    applyTheme(stored)
    return
  }

  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const sync = () => {
    if (!storedTheme()) applyTheme(media.matches ? 'dark' : 'light')
  }
  sync()
  media.addEventListener('change', sync)
}
