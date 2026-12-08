// Light / dark theme. The choice lives in localStorage; "system" follows the OS setting.
// index.html applies the saved theme before first paint, so there is no flash of the wrong one.
import { useSyncExternalStore } from 'react'

export type ThemePref = 'light' | 'dark' | 'system'
export type Theme = 'light' | 'dark'

const KEY = 'hans_admin_theme'
const media = window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()

function readPref(): ThemePref {
  const saved = localStorage.getItem(KEY)
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}

function resolve(pref: ThemePref): Theme {
  if (pref === 'system') return media.matches ? 'dark' : 'light'
  return pref
}

function apply() {
  const theme = resolve(readPref())
  document.documentElement.dataset.theme = theme
  listeners.forEach((notify) => notify())
}

media.addEventListener('change', apply)
// Another tab changed the theme.
window.addEventListener('storage', (e) => {
  if (e.key === KEY) apply()
})

export function setThemePref(pref: ThemePref) {
  if (pref === 'system') localStorage.removeItem(KEY)
  else localStorage.setItem(KEY, pref)
  apply()
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  return () => listeners.delete(notify)
}

/** The saved choice ('system' when none) and the theme actually showing. */
export function useTheme() {
  const pref = useSyncExternalStore(subscribe, readPref)
  const theme = useSyncExternalStore(subscribe, () => resolve(readPref()))
  return { pref, theme, setPref: setThemePref }
}

apply()
