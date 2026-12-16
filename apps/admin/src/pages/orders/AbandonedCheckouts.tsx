import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import { getJson } from '../../lib/sales'
import { useRemote } from './drafts/useRemote'
import { formatCurrency, formatDate } from './utils'
import '../products/Products.css'
import './Orders.css'

/** One line of the cart the app mirrors to the server (`Cart.items`). */
interface CartLine {
  productId: string
  variantId: string | null
  variantLabel: string | null
  productName: string
  unitPrice: number | null
  quantity: number
}

/** `/admin/carts/abandoned`: carts with items that have not changed for `hours`, newest first, at most 100. */
interface AbandonedCart {
  id: string
  user: { id: string; fullName: string; email: string; role: string; profilePicturePath: string | null }
  items: CartLine[]
  itemCount: number
  subtotal: number
  updatedAt: string
  /** When the backend emailed the customer about this cart (only with ABANDONED_CART_EMAILS=on). */
  reminderSentAt?: string | null
}

const IDLE_OPTIONS = [
  { hours: 24, label: '1 day' },
  { hours: 72, label: '3 days' },
  { hours: 168, label: '1 week' },
  { hours: 720, label: '30 days' },
]

const ROLE_LABEL: Record<string, string> = {
  MED: 'Medical professional',
  USER: 'Customer',
  SALES_REP: 'Sales rep',
  ADMIN: 'Admin',
}

function idleFor(value: string) {
  const hours = (Date.now() - new Date(value).getTime()) / 3_600_000
  if (hours < 48) return `${Math.max(1, Math.round(hours))} hours`
  const days = Math.round(hours / 24)
  return days < 60 ? `${days} days` : `${Math.round(days / 30)} months`
}

function lineName(line: CartLine) {
  return line.variantLabel ? `${line.productName} (${line.variantLabel})` : line.productName
}

function AbandonedCheckouts({ token }: { token: string }) {
  const navigate = useNavigate()
  const [hours, setHours] = useState(24)
  const list = useRemote(`abandoned-carts:${token}:${hours}`, () =>
    getJson<AbandonedCart[]>(`/api/admin/carts/abandoned?hours=${hours}`, token),
  )
  const carts = list.data ?? []
  const value = carts.reduce((sum, cart) => sum + cart.subtotal, 0)

  return (
    <>
      <div className="dash-content-header">
        <h1>Abandoned checkouts</h1>
        {list.data && (
          <span className="dash-count">
            {carts.length} {carts.length === 1 ? 'cart' : 'carts'} · {formatCurrency(value)}
          </span>
        )}
      </div>

      <p className="orders-hint abandoned-intro">
        Carts in the Hans app and web store that still hold products but have not changed for a while. A cart leaves this list when
        the customer checks out or empties it.
      </p>

      <div className="products-card products-list-card">
        <div className="products-toolbar">
          <div className="orders-tabs" role="tablist" aria-label="Untouched for at least">
            {IDLE_OPTIONS.map((option) => (
              <button
                key={option.hours}
                type="button"
                role="tab"
                aria-selected={hours === option.hours}
                className={`orders-tab ${hours === option.hours ? 'active' : ''}`}
                onClick={() => setHours(option.hours)}
              >
                {option.label}+
              </button>
            ))}
          </div>
        </div>

        {list.loading && !list.data ? (
          <div className="products-empty">Loading carts&hellip;</div>
        ) : list.error ? (
          <div className="products-empty products-error">{list.error}</div>
        ) : list.loading ? (
          <div className="products-empty">Loading carts&hellip;</div>
        ) : carts.length === 0 ? (
          <div className="empty-state empty-state-inline">
            <p className="empty-state-title">No abandoned carts</p>
            <p className="empty-state-text">
              No cart has sat untouched for {IDLE_OPTIONS.find((o) => o.hours === hours)?.label ?? `${hours} hours`} or
              more.
            </p>
          </div>
        ) : (
          <div className="products-table-wrap">
            <table className="products-table abandoned-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>In the cart</th>
                  <th className="num">Units</th>
                  <th className="num">Value</th>
                  <th>Last change</th>
                </tr>
              </thead>
              <tbody>
                {carts.map((cart) => {
                  const [first, ...rest] = cart.items
                  return (
                    <tr
                      key={cart.id}
                      className="products-row-clickable"
                      onClick={() => navigate(`/customers/${cart.user.id}`)}
                      title={`Open ${cart.user.fullName}`}
                    >
                      <td>
                        <div className="abandoned-person">
                          <Avatar name={cart.user.fullName} photoPath={cart.user.profilePicturePath} token={token} />
                          <div className="orders-cell-customer">
                            <span>{cart.user.fullName}</span>
                            <span className="orders-customer-email">
                              {cart.user.email} · {ROLE_LABEL[cart.user.role] ?? cart.user.role}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="orders-cell-customer" title={cart.items.map((l) => `${l.quantity} × ${lineName(l)}`).join('\n')}>
                          <span>{first ? lineName(first) : '—'}</span>
                          {rest.length > 0 && (
                            <span className="orders-customer-email">
                              +{rest.length} more {rest.length === 1 ? 'product' : 'products'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="num">{cart.itemCount}</td>
                      <td className="num">{formatCurrency(cart.subtotal)}</td>
                      <td>
                        <div className="orders-cell-customer">
                          <span>{idleFor(cart.updatedAt)} ago</span>
                          <span className="orders-customer-email">{formatDate(cart.updatedAt)}</span>
                          {cart.reminderSentAt && (
                            <span className="orders-customer-email" title={formatDate(cart.reminderSentAt)}>
                              Reminder emailed
                            </span>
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

        {carts.length === 100 && (
          <p className="orders-hint abandoned-cap">Showing the 100 most recent carts.</p>
        )}
      </div>
    </>
  )
}

export default AbandonedCheckouts
