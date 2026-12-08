import type { CSSProperties } from 'react'
import './LedgerBand.css'

export interface LedgerSegment {
  key: string
  label: string
  value: number
  /** Segment colour. Colours written for the old navy band are mapped to their light-card equivalents. */
  color: string
}

export interface LedgerFlag {
  key: string
  label: string
  value: number
  active?: boolean
  onClick?: () => void
  /** 'alert' (default) turns crimson above zero; 'info' never does. */
  tone?: 'alert' | 'info'
}

interface LedgerBandProps {
  /** What the whole bar measures, e.g. "Units on hand". */
  caption: string
  total: number
  totalLabel?: string
  segments: LedgerSegment[]
  /** Alert counts shown after the legend; crimson when non-zero, clickable to filter. */
  flags?: LedgerFlag[]
  loading?: boolean
}

// Callers pass either the old navy-band palette or its light-card twin; both map to a theme
// token (index.css --series-*), so the bar reads right in light and dark mode.
const SERIES: Record<string, string> = {
  '#ffffff': 'var(--series-1)',
  '#16305c': 'var(--series-1)',
  '#c5d3ee': 'var(--series-2)',
  '#2f538f': 'var(--series-2)',
  '#8ea7d6': 'var(--series-3)',
  '#5576b3': 'var(--series-3)',
  '#5f80c0': 'var(--series-4)',
  '#a9bde3': 'var(--series-4)',
  '#3d5f9e': 'var(--series-5)',
  '#d6e0f2': 'var(--series-5)',
  '#7fd1a8': 'var(--series-good)',
  '#1f8a5a': 'var(--series-good)',
  '#f3c77a': 'var(--series-warn)',
  '#d58a1c': 'var(--series-warn)',
  '#e8566d': 'var(--series-alert)',
  '#c8102e': 'var(--series-alert)',
  '#c9d0dc': 'var(--series-rest)',
}

function onLight(color: string) {
  const key = color.toLowerCase().replace(/\s+/g, '')
  if (key.startsWith('rgba(255,255,255')) return 'var(--series-rest)'
  return SERIES[key] ?? color
}

/**
 * The page's summary as one card: the whole quantity is the bar, its parts are the segments,
 * and the legend carries the exact counts. Alert flags sit at the end and can filter the table.
 */
function LedgerBand({ caption, total, totalLabel, segments, flags = [], loading = false }: LedgerBandProps) {
  const sum = segments.reduce((acc, segment) => acc + segment.value, 0)
  const scale = Math.max(sum, 1)

  return (
    <section className={`ledger-band${loading ? ' ledger-band-loading' : ''}`} aria-label={caption}>
      <div className="ledger-head">
        <span className="ledger-caption">{caption}</span>
        <span className="ledger-total">
          {loading ? '—' : total.toLocaleString('en-US')}
          {totalLabel && <span className="ledger-total-label"> {totalLabel}</span>}
        </span>
      </div>

      <div className="ledger-bar" role="img" aria-label={segments.map((s) => `${s.label} ${s.value}`).join(', ')}>
        {!loading &&
          segments
            .filter((segment) => segment.value > 0)
            .map((segment, index) => (
              <span
                key={segment.key}
                className="ledger-segment"
                style={
                  {
                    flexGrow: segment.value / scale,
                    background: onLight(segment.color),
                    '--ledger-i': index,
                  } as CSSProperties
                }
              />
            ))}
      </div>

      <div className="ledger-legend">
        {segments.map((segment) => (
          <span key={segment.key} className="ledger-item">
            <span className="ledger-swatch" style={{ background: onLight(segment.color) }} />
            <span className="ledger-item-label">{segment.label}</span>
            <span className="ledger-item-value">{loading ? '—' : segment.value.toLocaleString('en-US')}</span>
          </span>
        ))}
        {flags.length > 0 && <span className="ledger-divider" aria-hidden="true" />}
        {flags.map((flag) => {
          const content = (
            <>
              <span className="ledger-item-label">{flag.label}</span>
              <span className="ledger-item-value">{loading ? '—' : flag.value.toLocaleString('en-US')}</span>
            </>
          )
          const alert = (flag.tone ?? 'alert') === 'alert' && flag.value > 0
          const className = `ledger-flag${alert ? ' ledger-flag-alert' : ''}${flag.active ? ' active' : ''}`
          return flag.onClick ? (
            <button
              key={flag.key}
              type="button"
              className={className}
              aria-pressed={flag.active ?? false}
              onClick={flag.onClick}
            >
              {content}
            </button>
          ) : (
            <span key={flag.key} className={className}>
              {content}
            </span>
          )
        })}
      </div>
    </section>
  )
}

export default LedgerBand
