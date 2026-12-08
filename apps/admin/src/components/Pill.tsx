import './Pill.css'
import type { ReactNode } from 'react'

/** The four status signals (DESIGN.md): green done, amber waiting, navy moving, crimson stopped. */
export type PillTone = 'done' | 'waiting' | 'moving' | 'stopped' | 'neutral'

// Tone classes are defined in Pill.css.
const TONE_CLASS: Record<PillTone, string> = {
  done: 'status-pill-delivered',
  waiting: 'status-pill-pending',
  moving: 'status-pill-processing',
  stopped: 'status-pill-cancelled',
  neutral: 'status-pill-neutral',
}

const TONE_ICON: Record<PillTone, string | null> = {
  done: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM7 10.2l2 2 4-4.4',
  waiting: 'M10 5.5V10l3 2M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
  moving: 'M3.5 6.5 10 3l6.5 3.5v7L10 17l-6.5-3.5v-7ZM3.5 6.5 10 10l6.5-3.5M10 10v7',
  stopped: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM7.5 7.5l5 5M12.5 7.5l-5 5',
  neutral: null,
}

/** A tinted status pill with an icon. */
function Pill({ tone, children }: { tone: PillTone; children: ReactNode }) {
  const icon = TONE_ICON[tone]
  return (
    <span className={`status-pill ${TONE_CLASS[tone]}`}>
      {icon && (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={icon} />
        </svg>
      )}
      {children}
    </span>
  )
}

export default Pill
