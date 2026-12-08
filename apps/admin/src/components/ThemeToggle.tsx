import type { ReactElement } from 'react'
import { useTheme, type ThemePref } from '../lib/theme'
import './ThemeToggle.css'

function IconSun() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <circle cx="10" cy="10" r="3.2" />
      <path d="M10 2.5v1.6M10 15.9v1.6M2.5 10h1.6M15.9 10h1.6M4.7 4.7l1.1 1.1M14.2 14.2l1.1 1.1M4.7 15.3l1.1-1.1M14.2 5.8l1.1-1.1" />
    </svg>
  )
}

function IconMoon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16.5 12.2A6.5 6.5 0 0 1 7.8 3.5a6.5 6.5 0 1 0 8.7 8.7Z" />
    </svg>
  )
}

function IconMonitor() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2.5" y="3.5" width="15" height="10" rx="1.5" />
      <path d="M7 17h6M10 13.5V17" />
    </svg>
  )
}

const OPTIONS: { pref: ThemePref; label: string; icon: ReactElement }[] = [
  { pref: 'light', label: 'Light', icon: <IconSun /> },
  { pref: 'dark', label: 'Dark', icon: <IconMoon /> },
  { pref: 'system', label: 'Match system', icon: <IconMonitor /> },
]

/** Three-way switch: light, dark, or follow the operating system. */
function ThemeToggle() {
  const { pref, setPref } = useTheme()
  return (
    <div className="theme-toggle" role="group" aria-label="Theme">
      {OPTIONS.map((option) => (
        <button
          key={option.pref}
          type="button"
          className="theme-toggle-btn"
          aria-pressed={pref === option.pref}
          aria-label={option.label}
          title={option.label}
          onClick={() => setPref(option.pref)}
        >
          {option.icon}
        </button>
      ))}
    </div>
  )
}

export default ThemeToggle
