import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import OrderDetail from './OrderDetail'
import { IconSearch, Pagination, PaymentState, StatusPill } from './shared'
import { API_BASE_URL, authHeaders, formatCurrency, formatDate, usePagedSearch, type AdminOrderSummary, type OrderStatus } from './utils'
import { useOrderChangeMarks } from './useOrderChangeMarks'
import './Orders.css'

interface OrdersProps {
  token: string
  /** The signed-in staff member, for note ownership on the order detail. */
  userId: string
}

const PAGE_LIMIT = 20

const STATUS_TABS: { key: OrderStatus | 'all' | 'cancellation_requested'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'cancellation_requested', label: 'Cancellation requested' },
  { key: 'pending', label: 'Pending payment' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
]

const SUMMARY: { key: OrderStatus; label: string }[] = [
  { key: 'pending', label: 'Pending payment' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
]

function Orders({ token, userId }: OrdersProps) {
  const [orders, setOrders] = useState<AdminOrderSummary[]>([])
  const [total, setTotal] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const [error, setError] = useState('')
  // The open order lives in the URL (/orders/<id>), so a link to it can be shared, bookmarked or emailed.
  const navigate = useNavigate()
  const selectedId = useParams<{ orderId?: string }>().orderId ?? null
  const setSelectedId = (id: string | null) => navigate(id ? `/orders/${encodeURIComponent(id)}` : '/orders')
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all' | 'cancellation_requested'>('all')
  const { search, setSearch, debouncedSearch, page, setPage } = usePagedSearch()
  const { markFor, markSeen } = useOrderChangeMarks(orders)
  const [tabCounts, setTabCounts] = useState<Record<string, number>>({})
  // Archived orders are hidden by the API unless asked for.
  const [showArchived, setShowArchived] = useState(false)

  // Each tab's total, read with a one-row request per status.
  useEffect(() => {
    let cancelled = false
    Promise.all(
      STATUS_TABS.map(async (tab) => {
        const params = new URLSearchParams({ page: '1', limit: '1' })
        if (tab.key !== 'all') params.set('status', tab.key)
        if (showArchived) params.set('includeArchived', 'true')
        const res = await fetch(`${API_BASE_URL}/api/admin/commerce/orders?${params.toString()}`, {
          headers: authHeaders(token),
        })
        const json = await res.json()
        return [tab.key, res.ok && json.success ? (json.data.total ?? 0) : null] as const
      }),
    )
      .then((entries) => {
        if (cancelled) return
        const next: Record<string, number> = {}
        for (const [key, count] of entries) if (count != null) next[key] = count
        setTabCounts(next)
      })
      .catch(() => {
        // Counts are a convenience; the tabs still work without them.
      })
    return () => {
      cancelled = true
    }
  }, [token, selectedId, showArchived])

  // Loading is derived from which request last finished, so the effect never sets state synchronously.
  const requestKey = JSON.stringify([token, page, debouncedSearch, statusFilter, showArchived])
  const loading = loadedKey !== requestKey

  useEffect(() => {
    let cancelled = false
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_LIMIT) })
    if (debouncedSearch) params.set('search', debouncedSearch)
    if (statusFilter !== 'all') params.set('status', statusFilter)
    if (showArchived) params.set('includeArchived', 'true')

    fetch(`${API_BASE_URL}/api/admin/commerce/orders?${params.toString()}`, {
      headers: authHeaders(token),
    })
      .then(async (res) => {
        const json = await res.json()
        if (!res.ok || !json.success) throw new Error(json.message || 'Failed to load orders')
        if (!cancelled) {
          setError('')
          setOrders(json.data.items ?? [])
          setTotal(json.data.total ?? 0)
          setHasMore(json.data.hasMore ?? false)
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load orders')
      })
      .finally(() => {
        if (!cancelled) setLoadedKey(requestKey)
      })

    return () => {
      cancelled = true
    }
  }, [token, page, debouncedSearch, statusFilter, showArchived, requestKey])

  if (selectedId) {
    return (
      <OrderDetail
        id={selectedId}
        token={token}
        userId={userId}
        onBack={() => setSelectedId(null)}
        onChanged={(updated) => {
          setOrders((prev) => prev.map((o) => (o.id === updated.id ? { ...o, ...updated } : o)))
        }}
      />
    )
  }

  return (
    <>
      <div className="dash-content-header">
        <h1>Orders</h1>
        {!loading && !error && (
          <span className="dash-count">
            {total.toLocaleString('en-US')} {total === 1 ? 'order' : 'orders'}
          </span>
        )}
        <div className="products-search orders-header-search">
          <IconSearch />
          <input
            type="search"
            aria-label="Search orders"
            placeholder="Search order #, customer name, or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <section className="products-card orders-summary" aria-label="Orders by status">
        <div className="orders-summary-cell orders-summary-total">
          <span className="orders-summary-label">All orders</span>
          <span className="orders-summary-value">
            {'all' in tabCounts ? (tabCounts.all ?? 0).toLocaleString('en-US') : '–'}
          </span>
        </div>
        {SUMMARY.map((item) => {
          const value = tabCounts[item.key]
          const share = tabCounts.all ? ((value ?? 0) / tabCounts.all) * 100 : 0
          return (
            <div key={item.key} className={`orders-summary-cell orders-summary-${item.key}`}>
              <span className="orders-summary-label">{item.label}</span>
              <span className="orders-summary-value">{value != null ? value.toLocaleString('en-US') : '–'}</span>
              <span className="orders-summary-bar" aria-hidden="true">
                <span style={{ width: `${share}%` }} />
              </span>
            </div>
          )
        })}
        <button
          type="button"
          className={`orders-summary-cell orders-summary-alert${(tabCounts.cancellation_requested ?? 0) > 0 ? ' has-alerts' : ''}`}
          aria-pressed={statusFilter === 'cancellation_requested'}
          onClick={() => {
            setStatusFilter(statusFilter === 'cancellation_requested' ? 'all' : 'cancellation_requested')
            setPage(1)
          }}
        >
          <span className="orders-summary-label">Cancellation requests</span>
          <span className="orders-summary-value">
            {tabCounts.cancellation_requested != null ? tabCounts.cancellation_requested.toLocaleString('en-US') : '–'}
          </span>
          <span className="orders-summary-hint">
            {statusFilter === 'cancellation_requested' ? 'Showing requests · Clear' : 'Review requests'}
          </span>
        </button>
      </section>

      <div className="products-card products-list-card">
        <div className="products-toolbar">
          <div className="orders-tabs" role="tablist" aria-label="Filter by status">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.key}
                className={`orders-tab ${statusFilter === tab.key ? 'active' : ''}`}
                onClick={() => {
                  setStatusFilter(tab.key)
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
          <label className="orders-archived-toggle">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => {
                setShowArchived(e.target.checked)
                setPage(1)
              }}
            />
            Show archived
          </label>
        </div>

        {loading ? (
          <div className="products-empty">Loading orders&hellip;</div>
        ) : error ? (
          <div className="products-empty products-error">{error}</div>
        ) : orders.length === 0 ? (
          <div className="products-empty">No orders found.</div>
        ) : (
          <div className="products-table-wrap">
            <table className="products-table orders-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th className="orders-cell-total">Total</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const mark = markFor(order)
                  return (
                    <tr
                      key={order.id}
                      className={`products-row-clickable${mark ? ' orders-row-marked' : ''}`}
                      onClick={() => {
                        markSeen(order)
                        setSelectedId(order.id)
                      }}
                    >
                    <td>
                      <div className="orders-cell-order">
                        <span className="orders-number num">
                          {order.orderNumber}
                          {mark && (
                            <span className="orders-change-mark" title="Changed since you last opened this order">
                              {mark === 'new' ? 'New' : 'Updated'}
                            </span>
                          )}
                          {order.archivedAt && <span className="orders-archived-mark">Archived</span>}
                        </span>
                        <span className="orders-product-name">
                          {order.productName}
                          {order.itemCount > 1 ? ` +${order.itemCount - 1} more` : ''}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="orders-cell-customer">
                        <span>{order.customer.name}</span>
                        <span className="orders-customer-email">{order.customer.email}</span>
                      </div>
                    </td>
                    <td className="orders-cell-date">{formatDate(order.createdAt)}</td>
                    <td>
                      <StatusPill status={order.status} cancellationRequested={order.cancellationRequested} />
                    </td>
                    <td>
                      <PaymentState status={order.paymentStatus} />
                    </td>
                    <td className="orders-cell-total num">{formatCurrency(order.totalAmount, order.currency)}</td>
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
          hasMore={hasMore}
          onPrev={() => setPage((p) => Math.max(1, p - 1))}
          onNext={() => setPage((p) => p + 1)}
          onPage={setPage}
        />
      </div>
    </>
  )
}

export default Orders
