import { useEffect, useState } from 'react'
import { IconSearch, IconTrash } from '../products/shared'
import { API_BASE_URL, authHeaders } from '../products/utils'
import ConfirmDialog from '../../components/ConfirmDialog'
import LedgerBand from '../../components/LedgerBand'
import MediaViewer from '../../components/MediaViewer'
import Pill from '../../components/Pill'
import PrivateMedia from '../../components/PrivateMedia'
import '../products/Products.css'
import '../orders/Orders.css'
import './Reviews.css'

type ReviewStatus = 'PENDING' | 'APPROVED' | 'HIDDEN'

interface AdminReview {
  id: string
  productId: string
  productName: string
  rating: number
  body: string
  status: ReviewStatus
  reviewerName: string
  customerName: string
  customerEmail: string | null
  orderNumber: string | null
  createdAt: string
  media: { id: string; kind: 'IMAGE' | 'VIDEO'; url: string }[]
}

interface ReviewList {
  items: AdminReview[]
  total: number
  hasMore: boolean
  counts: Record<ReviewStatus, number>
}

const TABS: { key: ReviewStatus | 'ALL'; label: string }[] = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'HIDDEN', label: 'Hidden' },
  { key: 'ALL', label: 'All' },
]

const STATUS_PILL: Record<ReviewStatus, { tone: 'waiting' | 'done' | 'stopped'; label: string }> = {
  PENDING: { tone: 'waiting', label: 'Pending' },
  APPROVED: { tone: 'done', label: 'Approved' },
  HIDDEN: { tone: 'stopped', label: 'Hidden' },
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

function Stars({ value }: { value: number }) {
  return (
    <span className="review-stars" role="img" aria-label={`${value} out of 5 stars`}>
      {'★★★★★'.slice(0, value)}
      <span className="review-stars-off">{'★★★★★'.slice(value)}</span>
    </span>
  )
}

/** Private upload path from the review's media URL (/uploads/review-media/x → uploads/review-media/x). */
const mediaPath = (url: string) => url.replace(/^\/+/, '')

function Reviews({ token }: { token: string }) {
  const [tab, setTab] = useState<ReviewStatus | 'ALL'>('PENDING')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<ReviewList | null>(null)
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const [deleting, setDeleting] = useState<AdminReview | null>(null)
  const [viewer, setViewer] = useState<{ review: AdminReview; index: number } | null>(null)
  const [reload, setReload] = useState(0)

  // Search waits for a pause in typing.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setQuery(search.trim())
      setPage(1)
    }, 300)
    return () => window.clearTimeout(t)
  }, [search])

  const requestKey = JSON.stringify([tab, query, page, token, reload])
  const loading = loadedKey !== requestKey

  useEffect(() => {
    let cancelled = false
    const params = new URLSearchParams({ page: String(page), limit: '20' })
    if (tab !== 'ALL') params.set('status', tab)
    if (query) params.set('search', query)
    fetch(`${API_BASE_URL}/api/admin/commerce/reviews?${params}`, { headers: authHeaders(token) })
      .then(async (res) => {
        const json = await res.json()
        if (!res.ok || !json.success) throw new Error(json.message || 'Failed to load reviews')
        if (!cancelled) {
          setData(json.data)
          setError('')
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load reviews')
      })
      .finally(() => {
        if (!cancelled) setLoadedKey(requestKey)
      })
    return () => {
      cancelled = true
    }
  }, [tab, query, page, token, requestKey])

  const setStatus = async (review: AdminReview, status: ReviewStatus) => {
    setBusyId(review.id)
    setActionError('')
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/commerce/reviews/${review.id}`, {
        method: 'PATCH',
        headers: authHeaders(token, true),
        body: JSON.stringify({ status }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to update the review')
      setReload((n) => n + 1)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update the review')
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (review: AdminReview) => {
    setBusyId(review.id)
    setActionError('')
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/commerce/reviews/${review.id}`, {
        method: 'DELETE',
        headers: authHeaders(token),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to delete the review')
      setDeleting(null)
      setReload((n) => n + 1)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete the review')
    } finally {
      setBusyId(null)
    }
  }

  const counts = data?.counts ?? { PENDING: 0, APPROVED: 0, HIDDEN: 0 }
  const all = counts.PENDING + counts.APPROVED + counts.HIDDEN

  return (
    <>
      <div className="dash-content-header">
        <h1>Reviews</h1>
        {data && <span className="dash-count">{all.toLocaleString('en-US')} {all === 1 ? 'review' : 'reviews'}</span>}
      </div>

      {!error && (
        <LedgerBand
          caption="Product reviews"
          total={all}
          totalLabel={all === 1 ? 'review' : 'reviews'}
          loading={!data}
          segments={[
            { key: 'approved', label: 'Approved', value: counts.APPROVED, color: '#7fd1a8' },
            { key: 'pending', label: 'Waiting for approval', value: counts.PENDING, color: '#f2c46b' },
            { key: 'hidden', label: 'Hidden', value: counts.HIDDEN, color: 'rgba(255, 255, 255, 0.3)' },
          ]}
          flags={counts.PENDING > 0 ? [{ key: 'pending', label: 'To check', value: counts.PENDING, tone: 'info' }] : []}
        />
      )}

      <div className="products-card products-list-card">
        <div className="products-toolbar">
          <div className="orders-tabs" role="tablist" aria-label="Review status">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                className={`orders-tab ${tab === t.key ? 'active' : ''}`}
                onClick={() => {
                  setTab(t.key)
                  setPage(1)
                }}
              >
                {t.label}
                {t.key !== 'ALL' && counts[t.key] > 0 && <span className="orders-tab-count">{counts[t.key]}</span>}
              </button>
            ))}
          </div>
          <div className="products-search">
            <IconSearch />
            <input type="text" placeholder="Search product, customer or text" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {actionError && <div className="products-empty products-error">{actionError}</div>}

        {loading && !data ? (
          <div className="products-empty">Loading reviews&hellip;</div>
        ) : error ? (
          <div className="products-empty products-error">{error}</div>
        ) : !data || data.items.length === 0 ? (
          <div className="products-empty">
            {query ? 'No reviews match your search.' : tab === 'PENDING' ? 'No reviews are waiting for approval.' : 'No reviews here yet.'}
          </div>
        ) : (
          <ul className={`reviews-list ${loading ? 'reviews-list-loading' : ''}`}>
            {data.items.map((review) => (
              <li key={review.id} className="review-row">
                <div className="review-row-main">
                  <div className="review-row-head">
                    <Stars value={review.rating} />
                    <span className="review-product">{review.productName}</span>
                    <Pill tone={STATUS_PILL[review.status].tone}>{STATUS_PILL[review.status].label}</Pill>
                  </div>
                  <p className="review-meta">
                    {review.customerName}
                    {review.customerEmail ? ` · ${review.customerEmail}` : ''}
                    {review.orderNumber ? ` · Order ${review.orderNumber}` : ''} · {formatDate(review.createdAt)}
                    <span className="review-meta-public"> · Shown as “{review.reviewerName}”</span>
                  </p>
                  {review.body ? <p className="review-body">{review.body}</p> : <p className="review-body review-body-empty">No text, rating only.</p>}
                  {review.media.length > 0 && (
                    <ul className="review-media">
                      {review.media.map((m, i) => (
                        <li key={m.id}>
                          <button
                            type="button"
                            className="review-media-thumb"
                            aria-label={`Open ${m.kind === 'VIDEO' ? 'video' : 'photo'} ${i + 1}`}
                            onClick={() => setViewer({ review, index: i })}
                          >
                            <PrivateMedia path={mediaPath(m.url)} token={token} video={m.kind === 'VIDEO'} />
                            {m.kind === 'VIDEO' && <span className="review-media-badge">Video</span>}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="review-row-actions">
                  {review.status !== 'APPROVED' && (
                    <button
                      type="button"
                      className="dash-filter-btn dash-filter-btn-primary"
                      disabled={busyId === review.id}
                      onClick={() => setStatus(review, 'APPROVED')}
                    >
                      Approve
                    </button>
                  )}
                  {review.status !== 'HIDDEN' && (
                    <button type="button" className="dash-filter-btn" disabled={busyId === review.id} onClick={() => setStatus(review, 'HIDDEN')}>
                      Hide
                    </button>
                  )}
                  <button
                    type="button"
                    className="products-icon-btn products-icon-btn-danger"
                    aria-label="Delete review"
                    disabled={busyId === review.id}
                    onClick={() => {
                      setActionError('')
                      setDeleting(review)
                    }}
                  >
                    <IconTrash />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {data && (page > 1 || data.hasMore) && (
          <div className="reviews-pager">
            <button type="button" className="dash-filter-btn" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
              Previous
            </button>
            <span className="dash-count">Page {page}</span>
            <button type="button" className="dash-filter-btn" disabled={!data.hasMore || loading} onClick={() => setPage((p) => p + 1)}>
              Next
            </button>
          </div>
        )}
      </div>

      {viewer && (
        <MediaViewer
          items={viewer.review.media.map((m) => ({ id: m.id, filePath: mediaPath(m.url), video: m.kind === 'VIDEO' }))}
          index={viewer.index}
          token={token}
          onClose={() => setViewer(null)}
          onNavigate={(index) => setViewer({ review: viewer.review, index })}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete this review?"
          confirmLabel="Delete review"
          busyLabel="Deleting…"
          danger
          busy={busyId === deleting.id}
          error={actionError}
          onConfirm={() => handleDelete(deleting)}
          onClose={() => setDeleting(null)}
        >
          <p className="dialog-copy">
            {deleting.customerName}&rsquo;s review of {deleting.productName} and its {deleting.media.length || 'no'} photos or videos will be removed.
          </p>
          <p className="dialog-hint">This cannot be undone, and the customer cannot review this product again. To take it off the product page and keep it, use Hide instead.</p>
        </ConfirmDialog>
      )}
    </>
  )
}

export default Reviews
