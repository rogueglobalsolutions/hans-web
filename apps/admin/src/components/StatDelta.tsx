/** Change against the previous period: an arrow and a percent, green up, crimson down. */
function StatDelta({ change }: { change: number | null }) {
  if (change == null || !Number.isFinite(change)) return null
  const rounded = Math.round(change)
  const direction = rounded > 0 ? 'up' : rounded < 0 ? 'down' : 'flat'
  const words = direction === 'up' ? 'Up' : direction === 'down' ? 'Down' : 'No change,'
  return (
    <span className={`dash-stat-delta ${direction}`} aria-label={`${words} ${Math.abs(rounded)}% on the previous period`}>
      {direction !== 'flat' && (
        <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={direction === 'up' ? 'M6 10V2M2.5 5.5 6 2l3.5 3.5' : 'M6 2v8M2.5 6.5 6 10l3.5-3.5'} />
        </svg>
      )}
      {Math.abs(rounded)}%
    </span>
  )
}

export default StatDelta
