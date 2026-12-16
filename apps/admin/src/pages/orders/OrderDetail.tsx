import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconArrowLeft, OrderProgress, PaymentState, StatusPill } from './shared'
import { IconProductPlaceholder } from '../products/shared'
import { hideBrokenImage, resolveImageUrl } from '../products/utils'
import {
  API_BASE_URL,
  archivedAtOf,
  authHeaders,
  formatCurrency,
  formatDate,
  shippingMethodLabel,
  titleCase,
  type AdminOrderDetail,
  type OrderStatus,
} from './utils'
import type { Address, DuplicateSource } from './drafts/shared'
import Avatar from '../../components/Avatar'
import ConfirmDialog from '../../components/ConfirmDialog'
import OrderNotes from './OrderNotes'
import { printPackingSlip } from './packingSlip'
import '../products/Products.css'
import './Orders.css'

interface OrderDetailProps {
  id: string
  token: string
  /** The signed-in staff member, for note ownership. */
  userId: string
  onBack: () => void
  onChanged: (order: AdminOrderDetail) => void
}

// Carrier names are acronyms: "ups_ground" reads "UPS Ground", not "Ups Ground".
function addressLines(order: AdminOrderDetail) {
  const { address1, address2, city, state, zipCode, country } = order.shippingAddress
  const lines = [address1, address2, [city, state, zipCode].filter(Boolean).join(', '), country].filter(
    (line): line is string => Boolean(line && line.trim()),
  )
  return lines.length ? lines : ['No shipping address on file']
}

/** UPS often writes scans in capitals ("DELIVERED"); show them in sentence case. */
function upsWords(text: string) {
  return text === text.toUpperCase() ? text.charAt(0) + text.slice(1).toLowerCase() : text
}

function ManualTrackingForm({
  token,
  orderId,
  onSaved,
}: {
  token: string
  orderId: string
  onSaved: () => void
}) {
  const [open, setOpen] = useState(false)
  const [trackingNumber, setTrackingNumber] = useState('')
  const [courierName, setCourierName] = useState('UPS')
  const [trackingUrl, setTrackingUrl] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  if (!open) {
    return (
      <button type="button" className="dash-filter-btn" onClick={() => setOpen(true)}>
        Enter tracking manually
      </button>
    )
  }

  const handleSave = async () => {
    if (!trackingNumber.trim()) {
      setError('Tracking number is required.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/commerce/orders/${orderId}/tracking`, {
        method: 'PATCH',
        headers: authHeaders(token, true),
        body: JSON.stringify({
          trackingNumber: trackingNumber.trim(),
          courierName: courierName.trim() || 'UPS',
          trackingUrl: trackingUrl.trim() || undefined,
          note: 'Tracking added manually from Hans Web',
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to save tracking')
      onSaved()
      setOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save tracking')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="orders-manual-tracking">
      <div className="orders-manual-tracking-row">
        <input
          type="text"
          placeholder="Tracking number"
          value={trackingNumber}
          onChange={(e) => setTrackingNumber(e.target.value)}
        />
        <input
          type="text"
          placeholder="Carrier (e.g. UPS)"
          value={courierName}
          onChange={(e) => setCourierName(e.target.value)}
        />
        <input
          type="text"
          placeholder="Tracking URL (optional)"
          value={trackingUrl}
          onChange={(e) => setTrackingUrl(e.target.value)}
        />
      </div>
      {error && <p className="orders-error-text">{error}</p>}
      <div className="orders-manual-tracking-actions">
        <button type="button" className="dash-filter-btn" onClick={() => setOpen(false)} disabled={saving}>
          Cancel
        </button>
        <button type="button" className="dash-filter-btn dash-filter-btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save tracking'}
        </button>
      </div>
    </div>
  )
}

type ConfirmKind =
  | 'cancel'
  | 'refund'
  | 'cancellation-approve'
  | 'cancellation-decline'
  | 'archive'
  | 'unarchive'
  | 'verify'
  | 'status-processing'
  | 'status-shipped'
  | 'status-delivered'

function OrderDetail({ id, token, userId, onBack, onChanged }: OrderDetailProps) {
  const [order, setOrder] = useState<AdminOrderDetail | null>(null)
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const [loadError, setLoadError] = useState('')
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const [upsCheck, setUpsCheck] = useState('')
  const [confirming, setConfirming] = useState<ConfirmKind | null>(null)
  const navigate = useNavigate()
  // Loading is derived from which request last finished, so the effect never sets state synchronously.
  const requestKey = JSON.stringify([id, token])
  const loading = loadedKey !== requestKey

  useEffect(() => {
    let cancelled = false
    fetch(`${API_BASE_URL}/api/admin/commerce/orders/${id}`, { headers: authHeaders(token) })
      .then(async (res) => {
        const json = await res.json()
        if (!res.ok || !json.success) throw new Error(json.message || 'Failed to load order')
        if (!cancelled) {
          setLoadError('')
          setOrder(json.data)
        }
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Could not load order')
      })
      .finally(() => {
        if (!cancelled) setLoadedKey(requestKey)
      })
    return () => {
      cancelled = true
    }
  }, [id, token, requestKey])

  // Every mutating endpoint here (verify/status/cancel/refund/ups-label)
  // returns only a lightweight order summary or a label record - never the
  // full detail shape this page needs (items, shippingAddress, shippingLabels).
  // So after any action succeeds, reload the full order instead of trying to
  // patch state from that response.
  const reloadOrder = async (): Promise<AdminOrderDetail> => {
    const res = await fetch(`${API_BASE_URL}/api/admin/commerce/orders/${id}`, { headers: authHeaders(token) })
    const json = await res.json()
    if (!res.ok || !json.success) throw new Error(json.message || 'Failed to reload order')
    return json.data as AdminOrderDetail
  }

  /** Runs an action, then reloads the order. Resolves to whether it worked; the error is shown either way. */
  const runAction = async (key: string, request: () => Promise<unknown>) => {
    setActionLoading(key)
    setActionError('')
    try {
      await request()
      const refreshed = await reloadOrder()
      setOrder(refreshed)
      onChanged(refreshed)
      return true
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed')
      return false
    } finally {
      setActionLoading(null)
    }
  }

  const postJson = async (path: string, body?: unknown) => {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: authHeaders(token, true),
      body: body ? JSON.stringify(body) : undefined,
    })
    const json = await res.json()
    if (!res.ok || !json.success) throw new Error(json.message || 'Request failed')
    return json.data
  }

  const patchJson = async (path: string, body: unknown) => {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method: 'PATCH',
      headers: authHeaders(token, true),
      body: JSON.stringify(body),
    })
    const json = await res.json()
    if (!res.ok || !json.success) throw new Error(json.message || 'Request failed')
    return json.data
  }

  // Asks UPS for the package's latest scan now instead of waiting for the hourly check.
  const handleCheckUps = () =>
    runAction('ups-check', async () => {
      setUpsCheck('')
      const res = await fetch(`${API_BASE_URL}/api/admin/commerce/orders/${id}/tracking/refresh`, {
        method: 'POST',
        headers: authHeaders(token, true),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.message || 'Could not check UPS')
      const tracking = json.tracking as { description: string; changed: boolean } | undefined
      if (tracking && !tracking.changed) setUpsCheck(`UPS says “${tracking.description}”. Nothing to update.`)
    })

  const statusRequest = (status: OrderStatus) => {
    const body: Record<string, unknown> =
      status === 'shipped'
        ? { status, fulfillmentStatus: 'FULFILLED', deliveryStatus: 'IN_TRANSIT', note: 'Marked shipped from Hans Web' }
        : status === 'delivered'
        ? { status, fulfillmentStatus: 'FULFILLED', deliveryStatus: 'DELIVERED', note: 'Marked delivered from Hans Web' }
        : { status, note: `Marked ${status} from Hans Web` }
    return patchJson(`/api/admin/commerce/orders/${id}/status`, body)
  }

  // Consequential actions ask first in a modal; the request runs only from its confirm button.
  const confirmedRequests: Record<ConfirmKind, () => Promise<unknown>> = {
    cancel: () =>
      postJson(`/api/admin/commerce/orders/${id}/cancel`, { reason: 'Admin cancellation', note: 'Cancelled from Hans Web' }),
    refund: () => postJson(`/api/admin/commerce/orders/${id}/refund`, { reason: 'Admin refund' }),
    'cancellation-approve': () =>
      postJson(`/api/admin/commerce/orders/${id}/cancellation/approve`, { note: 'Approved from Hans Web' }),
    'cancellation-decline': () =>
      postJson(`/api/admin/commerce/orders/${id}/cancellation/decline`, { note: 'Declined from Hans Web' }),
    archive: () => postJson(`/api/admin/commerce/orders/${id}/archive`, { note: 'Archived from Hans Web' }),
    unarchive: () => postJson(`/api/admin/commerce/orders/${id}/unarchive`, { note: 'Unarchived from Hans Web' }),
    verify: () => postJson(`/api/admin/commerce/orders/${id}/verify`, { note: 'Verified from Hans Web' }),
    'status-processing': () => statusRequest('processing'),
    'status-shipped': () => statusRequest('shipped'),
    'status-delivered': () => statusRequest('delivered'),
  }

  const ask = (kind: ConfirmKind) => {
    setActionError('')
    setConfirming(kind)
  }

  const runConfirmed = async () => {
    if (!confirming) return
    const done = await runAction(confirming, confirmedRequests[confirming])
    if (done) setConfirming(null)
  }

  // The backend only returns what to copy; the copy becomes a new draft order the admin reviews and sends.
  const handleDuplicate = async () => {
    if (!order) return
    setActionLoading('duplicate')
    setActionError('')
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/commerce/orders/${id}/duplicate`, {
        method: 'POST',
        headers: authHeaders(token),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.success) throw new Error(json.message || 'Could not copy this order')
      const payload = json.data as {
        customer: DuplicateSource['customer']
        shippingAddress: Address
        items: { productId: string | null; variantId: string | null; quantity: number }[]
      }
      const source: DuplicateSource = {
        orderNumber: order.orderNumber,
        customer: payload.customer,
        shippingAddress: payload.shippingAddress,
        items: payload.items
          // A product deleted from the catalog leaves its order line without a product id.
          .filter((item): item is { productId: string; variantId: string | null; quantity: number } => !!item.productId)
          .map((item) => {
            const named = order.items.find((o) => o.productId === item.productId && o.variantId === item.variantId)
            return {
              ...item,
              productName: named?.productName ?? 'Product',
              variantLabel: named?.variantLabel ?? null,
            }
          }),
      }
      navigate('/orders/drafts/new', { state: { duplicate: source } })
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not copy this order')
      setActionLoading(null)
    }
  }

  const handleGenerateUpsLabel = () => {
    runAction('ups-label', () => postJson(`/api/admin/commerce/orders/${id}/shipping-labels/ups`))
  }

  const handleViewLabel = async (labelUrl: string) => {
    const path = labelUrl.replace(/^\/+/, '')
    if (!/^uploads\/shipping-labels\/[A-Za-z0-9._-]+$/.test(path)) {
      setActionError('This shipping label cannot be opened.')
      return
    }
    const preview = window.open('', '_blank')
    if (!preview) {
      setActionError('Allow pop-ups to view the shipping label.')
      return
    }
    preview.opener = null
    setActionLoading('view-label')
    setActionError('')
    try {
      const response = await fetch(`${API_BASE_URL}/${path}`, { headers: authHeaders(token) })
      if (!response.ok) throw new Error('Could not load the shipping label.')
      const objectUrl = URL.createObjectURL(await response.blob())
      preview.location.href = objectUrl
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 5 * 60 * 1000)
    } catch (error) {
      preview.close()
      setActionError(error instanceof Error ? error.message : 'Could not load the shipping label.')
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return (
      <>
        <div className="dash-content-header">
          <div className="product-detail-heading">
            <button type="button" className="product-detail-back" onClick={onBack}>
              <IconArrowLeft />
              Orders
            </button>
          </div>
        </div>
        <div className="products-empty">Loading order&hellip;</div>
      </>
    )
  }

  if (loadError || !order) {
    return (
      <>
        <div className="dash-content-header">
          <div className="product-detail-heading">
            <button type="button" className="product-detail-back" onClick={onBack}>
              <IconArrowLeft />
              Orders
            </button>
          </div>
        </div>
        <div className="products-empty products-error">{loadError || 'Order not found'}</div>
      </>
    )
  }

  const canRefund = ['paid', 'partially_refunded'].includes(order.paymentStatus)
  const canCancel = order.status !== 'cancelled' && order.status !== 'delivered'
  const latestLabel = order.shippingLabels[0]
  const archivedAt = archivedAtOf(order)
  // Only finished orders are archived: an open order hidden from the list could be forgotten.
  const canArchive = !archivedAt && (order.status === 'delivered' || order.status === 'cancelled')
  // History is newest first; the latest UPS entry is what the hourly check last found.
  const upsUpdate = order.statusHistory?.find((e) => e.action === 'ups_tracking' || e.action === 'ups_exception')
  const isUpsNumber = /^1Z[0-9A-Z]{16}$/i.test(order.trackingNumber?.trim() ?? '')
  const canCheckUps =
    isUpsNumber && (!order.courierName || /ups/i.test(order.courierName)) &&
    (order.status === 'processing' || order.status === 'shipped')

  return (
    <>
      <div className="dash-content-header">
        <div className="product-detail-heading">
          <button type="button" className="product-detail-back" onClick={onBack}>
            <IconArrowLeft />
            Orders
          </button>
          <div className="orders-detail-title">
            <h1 className="num">{order.orderNumber}</h1>
            <StatusPill status={order.status} cancellationRequested={order.cancellationRequested} />
            <PaymentState status={order.paymentStatus} />
          </div>
          <p className="orders-detail-meta">
            Placed {formatDate(order.createdAt)} · {order.items.length} {order.items.length === 1 ? 'item' : 'items'} ·{' '}
            <span className="num">{formatCurrency(order.totalAmount, order.currency)}</span>
          </p>
        </div>
      </div>

      <section className="products-card orders-progress-card">
        <OrderProgress status={order.status} cancellationRequested={order.cancellationRequested} />
        {order.status === 'cancelled' && <p className="orders-progress-note">This order was cancelled.</p>}
      </section>

      {actionError && <div className="orders-banner-error">{actionError}</div>}

      {archivedAt && (
        <div className="orders-banner-info" role="status">
          <strong>Archived {formatDate(archivedAt)}</strong>
          Hidden from the Orders list and the dashboard counts. Use Unarchive below to bring it back.
        </div>
      )}

      {order.cancellationRequested && (
        <div className="orders-banner-warning">
          <strong>Cancellation requested</strong>
          {order.cancellationRequestReason ? `Reason: "${order.cancellationRequestReason}"` : 'No reason provided.'}
          {order.cancellationRequestedAt ? ` · Requested ${formatDate(order.cancellationRequestedAt)}` : ''}
          <div className="orders-banner-warning-actions">
            <button
              type="button"
              className="dash-filter-btn dash-filter-btn-primary"
              onClick={() => ask('cancellation-approve')}
              disabled={actionLoading === 'cancellation-approve'}
            >
              {actionLoading === 'cancellation-approve' ? 'Approving…' : 'Approve & Refund'}
            </button>
            <button
              type="button"
              className="dash-filter-btn"
              onClick={() => ask('cancellation-decline')}
              disabled={actionLoading === 'cancellation-decline'}
            >
              {actionLoading === 'cancellation-decline' ? 'Declining…' : 'Decline'}
            </button>
          </div>
        </div>
      )}

      <div className="orders-detail-grid">
        <div className="orders-detail-col">
        <div className="products-card orders-detail-card">
          <h2>Items</h2>
          <table className="products-table orders-items-table">
            <thead>
              <tr>
                <th>Product</th>
                <th className="orders-col-qty">Qty</th>
                <th className="orders-col-money">Total</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => {
                const image = resolveImageUrl(item.imageUrl ?? null)
                return (
                <tr key={item.id}>
                  <td>
                    <div className="orders-item-product">
                      <span className="orders-item-thumb">
                        {image ? <img src={image} alt="" onError={hideBrokenImage} /> : <IconProductPlaceholder />}
                      </span>
                      <span>
                        {item.productName}
                        {item.variantLabel ? <span className="orders-variant-label">{item.variantLabel}</span> : null}
                      </span>
                    </div>
                  </td>
                  <td className="orders-col-qty num">{item.quantity}</td>
                  <td className="orders-col-money num">{formatCurrency(item.lineTotal, order.currency)}</td>
                </tr>
                )
              })}
            </tbody>
          </table>
          <dl className="orders-kv orders-kv-money">
            <dt>Subtotal</dt>
            <dd className="num">{formatCurrency(order.subtotal, order.currency)}</dd>
            {(order.discount ?? 0) > 0 && (
              <>
                <dt>Discount{order.discountCode ? ` (${order.discountCode})` : ''}</dt>
                <dd className="num">−{formatCurrency(order.discount ?? 0, order.currency)}</dd>
              </>
            )}
            <dt>Shipping</dt>
            <dd className="num">{formatCurrency(order.shippingFee, order.currency)}</dd>
            <dt>Tax</dt>
            <dd className="num">{formatCurrency(order.tax, order.currency)}</dd>
            <dt className="orders-kv-total">Total</dt>
            <dd className="orders-kv-total num">{formatCurrency(order.totalAmount, order.currency)}</dd>
          </dl>
        </div>

        <div className="products-card orders-detail-card">
          <h2>Shipping Label</h2>
          {latestLabel ? (
            <dl className="orders-kv">
              <dt>Carrier</dt>
              <dd>{latestLabel.carrier || '—'}</dd>
              <dt>Tracking</dt>
              <dd>
                {latestLabel.trackingUrl ? (
                  <a href={latestLabel.trackingUrl} target="_blank" rel="noreferrer">{latestLabel.trackingNumber}</a>
                ) : (
                  latestLabel.trackingNumber || '—'
                )}
              </dd>
              <dt>Label</dt>
              <dd>
                {latestLabel.labelUrl ? (
                  <button
                    type="button"
                    className="orders-label-link"
                    disabled={actionLoading === 'view-label'}
                    onClick={() => handleViewLabel(latestLabel.labelUrl!)}
                  >
                    {actionLoading === 'view-label' ? 'Opening label...' : 'View / print label'}
                  </button>
                ) : (
                  '—'
                )}
              </dd>
              <dt>Cost</dt>
              <dd>{latestLabel.costCents != null ? formatCurrency(latestLabel.costCents / 100, order.currency) : '—'}</dd>
              <dt>Status</dt>
              <dd>{titleCase(latestLabel.status)}</dd>
            </dl>
          ) : (
            <p className="orders-empty-hint">No shipping label yet.</p>
          )}

          <div className="orders-label-actions">
            <button
              type="button"
              className="dash-filter-btn dash-filter-btn-primary"
              onClick={handleGenerateUpsLabel}
              disabled={actionLoading === 'ups-label' || order.status === 'cancelled'}
            >
              {actionLoading === 'ups-label' ? 'Generating…' : 'Generate UPS label'}
            </button>
            <button
              type="button"
              className="dash-filter-btn"
              onClick={() => printPackingSlip(order)}
              disabled={order.status === 'cancelled'}
              title="What goes in the box and where it goes, for the person packing. No prices."
            >
              Print packing slip
            </button>
            <ManualTrackingForm
              token={token}
              orderId={id}
              onSaved={() => {
                reloadOrder().then((refreshed) => {
                  setOrder(refreshed)
                  onChanged(refreshed)
                })
              }}
            />
          </div>
          <p className="orders-hint">
            "Generate UPS label" books a real UPS Ground shipment and fills in the tracking number + printable label automatically.
          </p>
        </div>

        <OrderNotes
          key={order.id}
          token={token}
          orderId={order.id}
          userId={userId}
          initialNotes={order.adminNotes ?? []}
          customerNote={order.notes}
        />

        </div>

        <div className="orders-detail-col">
        <div className="products-card orders-detail-card">
          <h2>Customer</h2>
          <div className="orders-customer-head">
            <Avatar name={order.customer.name} size={40} />
            <span className="orders-customer-id">
              <span className="orders-customer-name">{order.customer.name}</span>
              <span className="orders-customer-email">{order.customer.email}</span>
            </span>
          </div>
          <dl className="orders-kv">
            <dt>Phone</dt>
            <dd>{order.customerPhone || 'N/A'}</dd>
          </dl>
        </div>

        <div className="products-card orders-detail-card">
          <h2>Shipping Address</h2>
          {addressLines(order).map((line) => (
            <p key={line} className="orders-address-line">{line}</p>
          ))}
          <dl className="orders-kv">
            <dt>Method</dt>
            <dd>{order.shippingMethod ? shippingMethodLabel(order.shippingMethod) : '—'}</dd>
            <dt>Tracking</dt>
            <dd>
              {order.trackingNumber ? (
                order.trackingUrl ? (
                  <a href={order.trackingUrl} target="_blank" rel="noreferrer">{order.trackingNumber}</a>
                ) : (
                  order.trackingNumber
                )
              ) : (
                'Not added'
              )}
            </dd>
            {upsUpdate && (
              <>
                <dt>Last UPS update</dt>
                <dd className={upsUpdate.action === 'ups_exception' ? 'orders-ups-exception' : undefined}>
                  {upsWords(upsUpdate.note?.replace(/^UPS:\s*/, '') ?? '—')} · {formatDate(upsUpdate.createdAt)}
                </dd>
              </>
            )}
          </dl>
          {canCheckUps && (
            <div className="orders-ups-check">
              <button
                type="button"
                className="dash-filter-btn"
                onClick={handleCheckUps}
                disabled={actionLoading === 'ups-check'}
              >
                {actionLoading === 'ups-check' ? 'Checking…' : 'Check UPS now'}
              </button>
              <p className="orders-ups-hint">
                {upsCheck || 'UPS is checked every hour. The order moves to Shipped and Delivered on its own.'}
              </p>
            </div>
          )}
        </div>

        <div className="products-card orders-detail-card">
          <h2>Fulfillment</h2>
          <dl className="orders-kv">
            <dt>Payment</dt>
            <dd>
              <PaymentState status={order.paymentStatus} />
            </dd>
            <dt>Verification</dt>
            <dd>{titleCase(order.verificationStatus)}</dd>
            <dt>Fulfillment</dt>
            <dd>{titleCase(order.fulfillmentStatus)}</dd>
            <dt>Delivery</dt>
            <dd>{titleCase(order.deliveryStatus)}</dd>
          </dl>
        </div>

        <div className="products-card orders-detail-card orders-detail-actions">
          <h2>Admin Actions</h2>
          <div className="orders-actions-grid">
            <button
              type="button"
              className="dash-filter-btn"
              onClick={() => ask('verify')}
              disabled={actionLoading === 'verify' || order.verificationStatus === 'verified'}
            >
              {actionLoading === 'verify' ? 'Verifying…' : 'Verify'}
            </button>
            <button
              type="button"
              className="dash-filter-btn"
              onClick={() => ask('status-processing')}
              disabled={actionLoading === 'status-processing' || order.status !== 'pending'}
            >
              Mark Processing
            </button>
            <button
              type="button"
              className="dash-filter-btn"
              onClick={() => ask('status-shipped')}
              disabled={actionLoading === 'status-shipped' || order.status !== 'processing'}
            >
              Mark Shipped
            </button>
            <button
              type="button"
              className="dash-filter-btn"
              onClick={() => ask('status-delivered')}
              disabled={actionLoading === 'status-delivered' || order.status !== 'shipped'}
            >
              Mark Delivered
            </button>
            <button
              type="button"
              className="dash-filter-btn orders-btn-danger"
              onClick={() => ask('refund')}
              disabled={actionLoading === 'refund' || !canRefund}
            >
              Refund
            </button>
            <button
              type="button"
              className="dash-filter-btn orders-btn-danger"
              onClick={() => ask('cancel')}
              disabled={actionLoading === 'cancel' || !canCancel}
            >
              Cancel Order
            </button>
            <button
              type="button"
              className="dash-filter-btn"
              onClick={handleDuplicate}
              disabled={actionLoading === 'duplicate'}
              title="Start a new draft order with the same products and address"
            >
              {actionLoading === 'duplicate' ? 'Copying…' : 'Duplicate as draft'}
            </button>
            {archivedAt ? (
              <button
                type="button"
                className="dash-filter-btn"
                onClick={() => ask('unarchive')}
                disabled={actionLoading === 'unarchive'}
                title="Bring this order back to the Orders list"
              >
                Unarchive
              </button>
            ) : (
              <button
                type="button"
                className="dash-filter-btn"
                onClick={() => ask('archive')}
                disabled={!canArchive}
                title={
                  canArchive
                    ? 'Hide this order from the Orders list'
                    : 'Only delivered or cancelled orders can be archived'
                }
              >
                Archive
              </button>
            )}
          </div>
        </div>
        </div>
      </div>

      {confirming &&
        (() => {
          const total = formatCurrency(order.totalAmount, order.currency)
          const who = order.customer.name
          const copy: Record<ConfirmKind, { title: string; label: string; busy: string; danger?: boolean; body: ReactNode }> = {
            'cancellation-approve': {
              title: 'Approve the cancellation?',
              label: 'Approve & refund',
              busy: 'Approving…',
              danger: true,
              body: (
                <>
                  <p className="dialog-copy">
                    Order {order.orderNumber} is cancelled and {who} gets the card payment back through Stripe, up to {total}.
                  </p>
                  <p className="dialog-hint">The customer is told in the app. This cannot be undone.</p>
                </>
              ),
            },
            'cancellation-decline': {
              title: 'Decline the cancellation?',
              label: 'Decline request',
              busy: 'Declining…',
              body: (
                <>
                  <p className="dialog-copy">
                    {who}&rsquo;s request is closed and order {order.orderNumber} continues as normal: no refund, and it
                    stays in fulfillment.
                  </p>
                  {order.cancellationRequestReason && (
                    <p className="dialog-hint">Their reason: &ldquo;{order.cancellationRequestReason}&rdquo;</p>
                  )}
                </>
              ),
            },
            refund: {
              title: `Refund order ${order.orderNumber}?`,
              label: 'Refund',
              busy: 'Refunding…',
              danger: true,
              body: (
                <>
                  <p className="dialog-copy">
                    Everything still paid by card on this order goes back to {who} through Stripe, up to {total}.
                  </p>
                  <p className="dialog-hint">A refund cannot be undone. The order status itself does not change.</p>
                </>
              ),
            },
            cancel: {
              title: `Cancel order ${order.orderNumber}?`,
              label: 'Cancel order',
              busy: 'Cancelling…',
              danger: true,
              body: (
                <>
                  <p className="dialog-copy">
                    The order stops here and will not be shipped. If {who} already paid, the payment is refunded through
                    Stripe.
                  </p>
                  <p className="dialog-hint">A cancelled order cannot be reopened.</p>
                </>
              ),
            },
            archive: {
              title: `Archive order ${order.orderNumber}?`,
              label: 'Archive order',
              busy: 'Archiving…',
              body: (
                <>
                  <p className="dialog-copy">
                    The order leaves the Orders list and stops counting on the dashboard. Nothing else changes: payment,
                    shipping and the customer&rsquo;s own order history stay as they are.
                  </p>
                  <p className="dialog-hint">
                    You can open it again with &ldquo;Show archived&rdquo; in Orders, and unarchive it from there.
                  </p>
                </>
              ),
            },
            verify: {
              title: `Verify order ${order.orderNumber}?`,
              label: 'Verify order',
              busy: 'Verifying…',
              body: (
                <>
                  <p className="dialog-copy">
                    You confirm that this order, {who}&rsquo;s details and the shipping address are correct. The order
                    status itself does not change.
                  </p>
                  <p className="dialog-hint">Only a verified order can be marked Shipped, by you or by UPS tracking.</p>
                </>
              ),
            },
            'status-processing': {
              title: `Mark order ${order.orderNumber} as Processing?`,
              label: 'Mark Processing',
              busy: 'Saving…',
              body: (
                <>
                  <p className="dialog-copy">
                    The order moves to Processing: it is paid and being prepared. {who} gets a notification in the app.
                  </p>
                  <p className="dialog-hint">Only a paid, pending order can move to Processing.</p>
                </>
              ),
            },
            'status-shipped': {
              title: `Mark order ${order.orderNumber} as Shipped?`,
              label: 'Mark Shipped',
              busy: 'Saving…',
              body: (
                <>
                  <p className="dialog-copy">
                    The order moves to Shipped and its delivery to In transit, with today as the ship date. {who} gets a
                    notification in the app.
                  </p>
                  <p className="dialog-hint">
                    {isUpsNumber
                      ? 'This order has a UPS tracking number, so UPS tracking does this on its own at the first scan. Use this only if UPS has not.'
                      : 'The order must be verified and have a tracking number first.'}
                  </p>
                </>
              ),
            },
            'status-delivered': {
              title: `Mark order ${order.orderNumber} as Delivered?`,
              label: 'Mark Delivered',
              busy: 'Saving…',
              body: (
                <>
                  <p className="dialog-copy">
                    The order moves to Delivered with today as the delivery date. {who} gets a notification in the app.
                  </p>
                  <p className="dialog-hint">
                    {isUpsNumber ? 'UPS tracking does this on its own when UPS reports the delivery. ' : ''}A delivered
                    order&rsquo;s status cannot be changed again.
                  </p>
                </>
              ),
            },
            unarchive: {
              title: `Unarchive order ${order.orderNumber}?`,
              label: 'Unarchive order',
              busy: 'Unarchiving…',
              body: (
                <p className="dialog-copy">
                  The order returns to the Orders list and counts on the dashboard again. Nothing else changes.
                </p>
              ),
            },
          }
          const c = copy[confirming]
          return (
            <ConfirmDialog
              title={c.title}
              confirmLabel={c.label}
              busyLabel={c.busy}
              danger={c.danger}
              busy={actionLoading === confirming}
              error={actionError}
              onConfirm={runConfirmed}
              onClose={() => setConfirming(null)}
            >
              {c.body}
            </ConfirmDialog>
          )
        })()}
    </>
  )
}

export default OrderDetail
