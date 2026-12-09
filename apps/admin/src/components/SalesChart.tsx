import { useId, useState, type PointerEvent } from 'react'
import { formatMoney, niceMax, type DailyPoint } from '../lib/sales'

const WIDTH = 720
const HEIGHT = 220
const GRID_STEPS = 4

/** Daily sales as one line with an area fill; hover shows the day, sales and orders. */
function SalesChart({ points, label }: { points: DailyPoint[]; label: string }) {
  const gradientId = useId()
  const [hover, setHover] = useState<number | null>(null)
  const max = niceMax(Math.max(0, ...points.map((p) => p.revenue)))
  const grid = Array.from({ length: GRID_STEPS + 1 }, (_, i) => (max / GRID_STEPS) * i)
  const last = Math.max(points.length - 1, 1)
  const total = points.reduce((sum, p) => sum + p.revenue, 0)

  const x = (i: number) => (i / last) * WIDTH
  const y = (value: number) => HEIGHT - (value / max) * HEIGHT
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.revenue).toFixed(1)}`).join(' ')

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const ratio = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1)
    setHover(Math.round(ratio * last))
  }

  const ticks = points.length <= 1 ? [0] : [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(r * last))
  const hovered = hover != null ? points[hover] : null
  const hoverX = hover == null ? 0 : (hover / last) * 100
  const hoverY = hovered ? (y(hovered.revenue) / HEIGHT) * 100 : 0

  return (
    <>
      <div className="dash-chart">
        <div className="dash-chart-yaxis" aria-hidden="true">
          {[...grid].reverse().map((v) => (
            <span key={v}>{formatMoney(v, true)}</span>
          ))}
        </div>
        <div
          className="dash-chart-plot"
          onPointerMove={handleMove}
          onPointerLeave={() => setHover(null)}
          role="img"
          aria-label={`${label}: ${formatMoney(total)} over ${points.length} days`}
        >
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="dash-chart-svg" aria-hidden="true">
            <defs>
              <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" style={{ stopColor: 'var(--series-1)' }} stopOpacity="0.24" />
                <stop offset="100%" style={{ stopColor: 'var(--series-1)' }} stopOpacity="0" />
              </linearGradient>
            </defs>
            {grid.map((v) => (
              <line key={v} x1="0" y1={y(v)} x2={WIDTH} y2={y(v)} className="dash-chart-grid" />
            ))}
            {points.length > 0 && (
              <>
                <path d={`${line} L${x(points.length - 1)},${HEIGHT} L0,${HEIGHT} Z`} fill={`url(#${gradientId})`} />
                <path d={line} className="dash-chart-line-current" fill="none" />
              </>
            )}
          </svg>

          {total === 0 && <p className="dash-chart-empty">No paid sales in this period</p>}

          {hovered && (
            <>
              <span className="dash-chart-guide" style={{ left: `${hoverX}%` }} />
              <span className="dash-chart-dot" style={{ left: `${hoverX}%`, top: `${hoverY}%` }} />
              <span className={`dash-chart-tip${hoverX > 75 ? ' flip' : ''}`} style={{ left: `${hoverX}%`, top: `${hoverY}%` }}>
                <span className="dash-chart-tip-date">{hovered.label}</span>
                <span className="dash-chart-tip-value">{formatMoney(hovered.revenue)}</span>
                <span className="dash-chart-tip-prev">
                  {hovered.orders} paid {hovered.orders === 1 ? 'order' : 'orders'}
                </span>
              </span>
            </>
          )}
        </div>
        {/* Second grid row: the x-axis sits under the plot, past the y-axis column. */}
        <span aria-hidden="true" />
        <div className="dash-chart-axis dash-chart-axis-inline" aria-hidden="true">
          {ticks.map((i) => (
            <span key={i}>{points[i]?.label}</span>
          ))}
        </div>
      </div>
    </>
  )
}

export default SalesChart
