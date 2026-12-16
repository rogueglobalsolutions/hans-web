import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ConfirmDialog from '../../components/ConfirmDialog'
import Pill, { type PillTone } from '../../components/Pill'
import { getJson } from '../../lib/sales'
import { useRemote } from './drafts/useRemote'
import { Pagination } from './shared'
import { API_BASE_URL, authHeaders, formatCurrency, formatDate } from './utils'
import '../products/Products.css'
import '../trainings/Trainings.css'
import './Orders.css'

type LabelStatus = 'pending' | 'created' | 'printed' | 'voided' | 'failed'

/** One row of `GET /admin/commerce/shipping-labels`, newest first. */
interface ShippingLabelRow {
  id: string
  orderId: string
  orderNumber: string
  customerName: string
  items: number
  cost: number | null
  currency: string | null
  status: LabelStatus
  shippingMethod: string | null
  carrier: string | null
  trackingNumber: string | null
  trackingUrl: string | null
  labelUrl: string | null
  deliveryStatus: string
  printedAt: string | null
  createdAt: string
}

interface LabelPage {
  items: ShippingLabelRow[]
  total: number
  hasMore: boolean
}

const PAGE_LIMIT = 20

const TABS: { key: LabelStatus | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'created', label: 'Ready to print' },
  { key: 'printed', label: 'Printed' },
  { key: 'voided', label: 'Voided' },
  { key: 'failed', label: 'Failed' },
]

const STATUS: Record<LabelStatus, { label: string; tone: PillTone }> = {
  pending: { label: 'Creating', tone: 'waiting' },
  created: { label: 'Ready to print', tone: 'waiting' },
  printed: { label: 'Printed', tone: 'done' },
  voided: { label: 'Voided', tone: 'neutral' },
  failed: { label: 'Failed', tone: 'stopped' },
}

const METHOD_LABEL: Record<string, string> = {
  GROUND: 'Ground',
  SECOND_DAY_AIR: '2nd Day Air',
}

const canVoid = (label: ShippingLabelRow) => label.status === 'created' || label.status === 'printed'

/** Only label files the backend writes are fetched, never an arbitrary path. */
function labelPath(labelUrl: string) {
  const path = labelUrl.replace(/^\/+/, '')
  return /^uploads\/shipping-labels\/[A-Za-z0-9._-]+$/.test(path) ? path : null
}

/**
 * Prints a label image through a hidden frame, so no pop-up is needed. UPS returns a landscape
 * GIF meant for a 4×6 in label, so a wide image is turned upright and fitted to 4×6 in.
 */
function printImage(objectUrl: string) {
  return new Promise<void>((resolve, reject) => {
    const frame = document.createElement('iframe')
    frame.setAttribute('aria-hidden', 'true')
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden'
    frame.srcdoc = `<!doctype html><html><head><title>Shipping label</title><style>
      @page { margin: 0.25in; }
      html, body { margin: 0; }
      .box { width: 4in; height: 6in; display: flex; align-items: center; justify-content: center; overflow: hidden; }
      img { display: block; }
      img.upright { width: 4in; height: 6in; object-fit: contain; }
      img.turned { width: 6in; height: 4in; object-fit: contain; transform: rotate(90deg); }
    </style></head><body><div class="box"><img src="${objectUrl}" alt="Shipping label"></div></body></html>`
    // The frame's load event waits for the image, so it is decoded (or failed) by then.
    frame.onload = () => {
      const img = frame.contentDocument?.querySelector('img')
      const win = frame.contentWindow
      if (!img || !win || !img.naturalWidth) {
        frame.remove()
        reject(new Error('The label image could not be read.'))
        return
      }
      img.className = img.naturalWidth > img.naturalHeight ? 'turned' : 'upright'
      // The frame stays until the print dialog closes; afterprint fires in every current browser.
      win.addEventListener('afterprint', () => window.setTimeout(() => frame.remove(), 500))
      win.focus()
      win.print()
      resolve()
    }
    document.body.appendChild(frame)
  })
}

function ShippingLabels({ token }: { token: string }) {
  const navigate = useNavigate()
  const [status, setStatus] = useState<LabelStatus | 'all'>('all')
  const [page, setPage] = useState(1)
  // Bumped after an action so the list and the tab counts read again.
  const [version, setVersion] = useState(0)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [voiding, setVoiding] = useState<ShippingLabelRow | null>(null)
  const [voidError, setVoidError] = useState('')

  const list = useRemote(`shipping-labels:${token}:${status}:${page}:${version}`, () => {
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_LIMIT) })
    if (status !== 'all') params.set('status', status.toUpperCase())
    return getJson<LabelPage>(`/api/admin/commerce/shipping-labels?${params.toString()}`, token)
  })

  // Each tab's total, read with a one-row request per status.
  const counts = useRemote(`shipping-label-counts:${token}:${version}`, async () => {
    const entries = await Promise.all(
      TABS.map(async (tab) => {
        const params = new URLSearchParams({ page: '1', limit: '1' })
        if (tab.key !== 'all') params.set('status', tab.key.toUpperCase())
        try {
          const data = await getJson<LabelPage>(`/api/admin/commerce/shipping-labels?${params.toString()}`, token)
          return [tab.key, data.total] as const
        } catch {
          return [tab.key, null] as const
        }
      }),
    )
    const next: Record<string, number> = {}
    for (const [key, count] of entries) if (count != null) next[key] = count
    return next
  })
  const tabCounts = counts.data ?? {}

  const labels = list.data?.items ?? []
  const total = list.data?.total ?? 0

  const send = async (path: string, method: 'PATCH' | 'POST') => {
    const res = await fetch(`${API_BASE_URL}${path}`, { method, headers: authHeaders(token) })
    const json = await res.json().catch(() => ({}))
    if (!res.ok || !json.success) throw new Error(json.message || 'Request failed')
    return json.data
  }

  const handlePrint = async (label: ShippingLabelRow) => {
    const path = label.labelUrl ? labelPath(label.labelUrl) : null
    if (!path) {
      setError(`The label for ${label.orderNumber} has no file to print.`)
      return
    }
    setBusy(`print:${label.id}`)
    setError('')
    try {
      const res = await fetch(`${API_BASE_URL}/${path}`, { headers: authHeaders(token) })
      if (!res.ok) throw new Error('Could not load the label file.')
      const objectUrl = URL.createObjectURL(await res.blob())
      await printImage(objectUrl)
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not print the label.')
    } finally {
      setBusy(null)
    }
  }

  const handleMarkPrinted = async (label: ShippingLabelRow) => {
    setBusy(`printed:${label.id}`)
    setError('')
    try {
      await send(`/api/admin/commerce/shipping-labels/${label.id}/printed`, 'PATCH')
      setVersion((v) => v + 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not mark the label printed.')
    } finally {
      setBusy(null)
    }
  }

  const handleVoid = async () => {
    if (!voiding) return
    setBusy(`void:${voiding.id}`)
    setVoidError('')
    try {
      await send(`/api/admin/commerce/shipping-labels/${voiding.id}/void`, 'POST')
      setVoiding(null)
      setVersion((v) => v + 1)
    } catch (err) {
      setVoidError(err instanceof Error ? err.message : 'Could not void the label.')
    } finally {
      setBusy(null)
    }
  }

  const openOrder = (orderId: string) => navigate(`/orders/${encodeURIComponent(orderId)}`)

  return (
    <>
      <div className="dash-content-header">
        <h1>Shipping labels</h1>
        {list.data && (
          <span className="dash-count">
            {total.toLocaleString('en-US')} {total === 1 ? 'label' : 'labels'}
          </span>
        )}
      </div>

      <p className="orders-hint labels-intro">
        Labels are created from an order (Order detail › Shipping Label). Print them here, mark them printed once they
        are on the box, or void one that will not be used.
      </p>

      {error && <div className="orders-banner-error">{error}</div>}

      <div className="products-card products-list-card">
        <div className="products-toolbar">
          <div className="orders-tabs" role="tablist" aria-label="Filter by label status">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={status === tab.key}
                className={`orders-tab ${status === tab.key ? 'active' : ''}`}
                onClick={() => {
                  setStatus(tab.key)
                  setPage(1)
                }}
              >
                {tab.label}
                {tabCounts[tab.key] != null && (
                  <span className="orders-tab-count">{tabCounts[tab.key].toLocaleString('en-US')}</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {list.loading && !list.data ? (
          <div className="products-empty">Loading labels&hellip;</div>
        ) : list.error ? (
          <div className="products-empty products-error">{list.error}</div>
        ) : labels.length === 0 ? (
          <div className="empty-state empty-state-inline">
            <p className="empty-state-title">
              {status === 'all' ? 'No shipping labels yet' : `No ${TABS.find((t) => t.key === status)?.label.toLowerCase()} labels`}
            </p>
            <p className="empty-state-text">
              {status === 'all'
                ? 'Open a paid order and choose “Generate UPS label” to create the first one.'
                : 'Labels show up here when they reach this status.'}
            </p>
          </div>
        ) : (
          <div className="products-table-wrap">
            <table className="products-table labels-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Tracking</th>
                  <th className="num">Units</th>
                  <th className="num">Cost</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {labels.map((label) => {
                  const info = STATUS[label.status] ?? { label: label.status, tone: 'neutral' as PillTone }
                  return (
                    <tr key={label.id} className={label.status === 'voided' ? 'labels-row-voided' : undefined}>
                      <td>
                        <div className="orders-cell-customer">
                          <button
                            type="button"
                            className="labels-order-link num"
                            onClick={() => openOrder(label.orderId)}
                            title={`Open order ${label.orderNumber}`}
                          >
                            {label.orderNumber}
                          </button>
                          <span className="orders-customer-email">{label.customerName}</span>
                        </div>
                      </td>
                      <td>
                        <div className="orders-cell-customer">
                          <span className="num">
                            {label.trackingNumber ? (
                              label.trackingUrl ? (
                                <a href={label.trackingUrl} target="_blank" rel="noreferrer">
                                  {label.trackingNumber}
                                </a>
                              ) : (
                                label.trackingNumber
                              )
                            ) : (
                              '—'
                            )}
                          </span>
                          <span className="orders-customer-email">
                            {[label.carrier, label.shippingMethod ? (METHOD_LABEL[label.shippingMethod] ?? label.shippingMethod) : null]
                              .filter(Boolean)
                              .join(' · ') || '—'}
                          </span>
                        </div>
                      </td>
                      <td className="num">{label.items}</td>
                      <td className="num">
                        {label.cost != null ? formatCurrency(label.cost, label.currency || 'USD') : '—'}
                      </td>
                      <td>
                        <Pill tone={info.tone}>{info.label}</Pill>
                      </td>
                      <td>
                        <div className="orders-cell-customer">
                          <span>{formatDate(label.createdAt)}</span>
                          {label.printedAt && (
                            <span className="orders-customer-email">Printed {formatDate(label.printedAt)}</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="training-row-actions">
                          {label.labelUrl && label.status !== 'voided' && label.status !== 'failed' && (
                            <button
                              type="button"
                              className="dash-filter-btn training-small-btn"
                              onClick={() => handlePrint(label)}
                              disabled={busy != null}
                            >
                              {busy === `print:${label.id}` ? 'Opening…' : 'Print'}
                            </button>
                          )}
                          {label.status === 'created' && (
                            <button
                              type="button"
                              className="dash-filter-btn dash-filter-btn-primary training-small-btn"
                              onClick={() => handleMarkPrinted(label)}
                              disabled={busy != null}
                            >
                              {busy === `printed:${label.id}` ? 'Saving…' : 'Mark printed'}
                            </button>
                          )}
                          {canVoid(label) && (
                            <button
                              type="button"
                              className="dash-filter-btn dash-filter-btn-danger-quiet training-small-btn"
                              onClick={() => {
                                setVoidError('')
                                setVoiding(label)
                              }}
                              disabled={busy != null}
                            >
                              Void
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={page}
          total={total}
          limit={PAGE_LIMIT}
          hasMore={list.data?.hasMore ?? false}
          onPrev={() => setPage((p) => Math.max(1, p - 1))}
          onNext={() => setPage((p) => p + 1)}
          onPage={setPage}
        />
      </div>

      {voiding && (
        <ConfirmDialog
          title={`Void the label for ${voiding.orderNumber}?`}
          confirmLabel="Void label"
          busyLabel="Voiding…"
          busy={busy === `void:${voiding.id}`}
          error={voidError}
          danger
          onConfirm={handleVoid}
          onClose={() => setVoiding(null)}
        >
          <p>
            {voiding.carrier?.toUpperCase() === 'UPS'
              ? `UPS cancels ${voiding.trackingNumber ? `shipment ${voiding.trackingNumber}` : 'the shipment'} and the charge for it.`
              : 'The label is marked void.'}{' '}
            The order loses this tracking number and goes back to not shipped.
          </p>
          <p>This cannot be undone. To ship the order, create a new label from the order.</p>
        </ConfirmDialog>
      )}
    </>
  )
}

export default ShippingLabels
