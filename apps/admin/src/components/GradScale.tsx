import type { CSSProperties } from 'react'
import './GradScale.css'

export type GradTone = 'navy' | 'crimson' | 'good' | 'warn' | 'muted'

interface GradScaleProps {
  /** Fill level, 0 to 1. */
  fill: number
  /** Kept for call-site compatibility; the bar no longer draws tick marks. */
  majors?: number
  minorsPerMajor?: number
  tone?: GradTone
  /** Optional 0–1 position of a threshold mark, drawn in crimson. */
  marker?: number
  /** Cancelled or void: the bar is struck through instead of filled. */
  struck?: boolean
  width?: number
  /** Stagger index for the fill animation. */
  index?: number
  label: string
}

/** A small rounded progress bar: stock levels, seat counts, collection shares. */
function GradScale({ fill, tone = 'navy', marker, struck = false, width = 88, index = 0, label }: GradScaleProps) {
  const clamped = Math.min(Math.max(fill, 0), 1)

  return (
    <span
      className={`grad-scale grad-${struck ? 'crimson' : tone}${struck ? ' grad-struck' : ''}`}
      style={{ width, '--grad-i': index } as CSSProperties}
      role="img"
      aria-label={label}
    >
      {!struck && clamped > 0 && <span className="grad-fill" style={{ width: `${clamped * 100}%` }} />}
      {marker != null && <span className="grad-marker" style={{ left: `${marker * 100}%` }} />}
    </span>
  )
}

export default GradScale
