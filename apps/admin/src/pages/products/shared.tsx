import GradScale from '../../components/GradScale'

export function IconSearch() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8.5" cy="8.5" r="5" />
      <path d="M17 17l-4.5-4.5" />
    </svg>
  )
}

export function IconChevron() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8l4 4 4-4" />
    </svg>
  )
}

export function IconProductPlaceholder() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10 10 3h7v7l-7 7-7-7Z" />
    </svg>
  )
}

export function IconArrowLeft() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 4 6 10l6 6" />
    </svg>
  )
}

export function IconClose() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M5 5l10 10M15 5 5 15" />
    </svg>
  )
}

export function IconTrash() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 6h12M8 6V4h4v2M6 6l.6 10a1 1 0 0 0 1 .9h4.8a1 1 0 0 0 1-.9L14 6" />
    </svg>
  )
}

/** Page numbers to show around the current page, with null marking a gap. */
function pageWindow(page: number, totalPages: number): (number | null)[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1)
  const pages = new Set([1, totalPages, page - 1, page, page + 1])
  if (page <= 3) [2, 3, 4].forEach((p) => pages.add(p))
  if (page >= totalPages - 2) [totalPages - 3, totalPages - 2, totalPages - 1].forEach((p) => pages.add(p))
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b)
  const out: (number | null)[] = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(null)
    out.push(p)
  })
  return out
}

function IconArrowRight() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  )
}

function IconArrowBack() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 10H4M9 5l-5 5 5 5" />
    </svg>
  )
}

export function Pagination({
  page,
  total,
  limit,
  hasMore,
  onPrev,
  onNext,
  onPage,
}: {
  page: number
  total: number
  limit: number
  hasMore: boolean
  onPrev: () => void
  onNext: () => void
  /** When given, numbered page buttons appear between Previous and Next. */
  onPage?: (page: number) => void
}) {
  if (total === 0) return null
  const totalPages = Math.max(Math.ceil(total / limit), 1)
  const first = (page - 1) * limit + 1
  const last = Math.min(page * limit, total)

  return (
    <nav className="products-pagination" aria-label="Pagination">
      <span className="products-pagination-label">
        Showing {first.toLocaleString('en-US')}&ndash;{last.toLocaleString('en-US')} of {total.toLocaleString('en-US')}
      </span>
      <div className="products-pagination-controls">
        <button type="button" className="dash-filter-btn" onClick={onPrev} disabled={page <= 1}>
          <IconArrowBack />
          Previous
        </button>
        {onPage && totalPages > 1 && (
          <div className="products-pagination-pages">
            {pageWindow(page, totalPages).map((p, i) =>
              p == null ? (
                <span key={`gap-${i}`} className="products-page-gap" aria-hidden="true">
                  &hellip;
                </span>
              ) : (
                <button
                  key={p}
                  type="button"
                  className="products-page-btn"
                  aria-current={p === page ? 'page' : undefined}
                  aria-label={`Page ${p}`}
                  onClick={() => onPage(p)}
                >
                  {p}
                </button>
              ),
            )}
          </div>
        )}
        <button type="button" className="dash-filter-btn" onClick={onNext} disabled={!hasMore}>
          Next
          <IconArrowRight />
        </button>
      </div>
    </nav>
  )
}

/** Stock read off a graduated scale; the crimson mark is the low-stock threshold. */
export function StockLevel({ qty, threshold, index = 0 }: { qty: number; threshold: number; index?: number }) {
  const safeThreshold = Math.max(threshold ?? 0, 0)
  const max = Math.max(safeThreshold * 4, 20)
  const low = qty <= safeThreshold
  const label = qty <= 0 ? 'Out of stock' : `${qty} in stock`

  return (
    <span className={`stock-level${low ? ' stock-level-low' : ''}`}>
      <span className="stock-level-label">{label}</span>
      <GradScale
        fill={qty / max}
        majors={4}
        minorsPerMajor={4}
        tone={low ? 'crimson' : 'navy'}
        marker={safeThreshold > 0 ? safeThreshold / max : undefined}
        width={96}
        index={index}
        label={`${label}${safeThreshold > 0 ? `, low-stock mark at ${safeThreshold}` : ''}`}
      />
    </span>
  )
}
