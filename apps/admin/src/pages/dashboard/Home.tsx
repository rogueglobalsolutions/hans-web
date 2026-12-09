import { useNavigate } from 'react-router-dom'
import SalesChart from '../../components/SalesChart'
import StatDelta from '../../components/StatDelta'
import { useRemote } from '../orders/drafts/useRemote'
import { StatusPill } from '../orders/shared'
import { formatDate, type OrderStatus } from '../orders/utils'
import { IconProductPlaceholder } from '../products/shared'
import { hideBrokenImage, resolveImageUrl } from '../products/utils'
import { dailySeries, formatMoney, formatRange, getJson, lastDaysParams, percentChange, type SalesReport } from '../../lib/sales'
import '../products/Products.css'
import '../orders/Orders.css'
import './Home.css'

const PERIOD_DAYS = 30

interface RecentOrder {
  id: string
  orderNumber: string
  customer: { name: string; email: string }
  totalAmount: number
  status: OrderStatus
  cancellationRequested: boolean
  createdAt: string
}

interface LowStockProduct {
  id: string
  name: string
  stockQty: number
  imageUrl: string | null
}

/** `/admin/dashboard/summary`. */
interface DashboardSummary {
  pendingVerifications: number
  pendingAppointments: number
  ordersToday: number
  ordersThisWeek: number
  lowStockProducts: LowStockProduct[]
  recentOrders: RecentOrder[]
}

async function loadSales(token: string) {
  const report = await getJson<SalesReport>(
    `/api/admin/commerce/reports/sales?${lastDaysParams(PERIOD_DAYS).toString()}`,
    token,
  )
  return { report, points: dailySeries(report) }
}

async function loadCancellationRequests(token: string) {
  const data = await getJson<{ total: number }>('/api/admin/commerce/orders?limit=1&status=cancellation_requested', token)
  return Number(data.total ?? 0)
}

function Home({ token }: { token: string }) {
  const navigate = useNavigate()
  const summary = useRemote(`home-summary:${token}`, () => getJson<DashboardSummary>('/api/admin/dashboard/summary', token))
  const sales = useRemote(`home-sales:${token}`, () => loadSales(token))
  const cancellations = useRemote(`home-cancellations:${token}`, () => loadCancellationRequests(token))

  const report = sales.data?.report
  const previousAverage = report && report.previousOrders ? report.previousRevenue / report.previousOrders : 0
  const s = summary.data

  const stats = [
    {
      label: 'Total sales',
      value: report ? formatMoney(report.totalRevenue) : '—',
      change: report ? percentChange(report.totalRevenue, report.previousRevenue) : null,
      note: report ? `vs. ${formatMoney(report.previousRevenue)} the 30 days before` : '',
    },
    {
      label: 'Paid orders',
      value: report ? report.totalOrders.toLocaleString('en-US') : '—',
      change: report ? percentChange(report.totalOrders, report.previousOrders) : null,
      note: report ? `vs. ${report.previousOrders.toLocaleString('en-US')} the 30 days before` : '',
    },
    {
      label: 'Average order value',
      value: report ? formatMoney(report.averageOrderValue) : '—',
      change: report ? percentChange(report.averageOrderValue, previousAverage) : null,
      note: report ? `vs. ${formatMoney(previousAverage)} the 30 days before` : '',
    },
    {
      label: 'Orders today',
      value: s ? s.ordersToday.toLocaleString('en-US') : '—',
      change: null,
      note: s ? `${s.ordersThisWeek.toLocaleString('en-US')} since Monday, paid or not` : '',
    },
  ]

  const attention = [
    {
      key: 'verifications',
      label: 'Verifications to review',
      value: s?.pendingVerifications,
      onClick: () => navigate('/customers/verifications'),
    },
    {
      key: 'cancellations',
      label: 'Cancellation requests',
      value: cancellations.data,
      onClick: () => navigate('/orders'),
    },
    {
      key: 'appointments',
      label: 'Appointment requests',
      value: s?.pendingAppointments,
      onClick: () => navigate('/appointments'),
    },
    {
      key: 'low-stock',
      label: 'Products low on stock',
      value: s?.lowStockProducts.length,
      onClick: () => navigate('/products/inventory'),
    },
  ]

  return (
    <>
      <div className="dash-content-header">
        <h1>Home</h1>
        {report && <span className="dash-period">Last 30 days · {formatRange(report.startDate, report.endDate)}</span>}
      </div>

      {(summary.error || sales.error) && (
        <p className="home-error" role="alert">
          Some figures could not load: {summary.error || sales.error}
        </p>
      )}

      <div className="dash-stats-row">
        {stats.map((stat) => (
          <section key={stat.label} className="dash-card dash-stat">
            <p className="dash-stat-label">{stat.label}</p>
            <p className="dash-stat-value">{stat.value}</p>
            <p className="dash-stat-foot">
              <StatDelta change={stat.change} />
              <span>{stat.note}</span>
            </p>
          </section>
        ))}
      </div>

      <section className="dash-card home-chart-card">
        <div className="dash-card-head">
          <div>
            <h2>Sales over time</h2>
            <p className="dash-card-sub">Paid orders by the day they were placed</p>
          </div>
        </div>
        {sales.data ? (
          <SalesChart points={sales.data.points} label="Daily sales, last 30 days" />
        ) : (
          <div className="home-chart-placeholder">{sales.error ? 'Sales could not load.' : 'Loading sales…'}</div>
        )}
      </section>

      <div className="home-grid">
        <section className="dash-card home-orders-card">
          <div className="dash-card-head">
            <div>
              <h2>Recent orders</h2>
              <p className="dash-card-sub">The latest orders, paid or not</p>
            </div>
            <button type="button" className="dash-filter-btn" onClick={() => navigate('/orders')}>
              All orders
            </button>
          </div>
          {!s ? (
            <p className="home-empty">{summary.error ? 'Orders could not load.' : 'Loading orders…'}</p>
          ) : s.recentOrders.length === 0 ? (
            <p className="home-empty">No orders yet.</p>
          ) : (
            <div className="products-table-wrap">
              <table className="products-table home-orders-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th className="num">Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {s.recentOrders.slice(0, 7).map((order) => (
                    <tr
                      key={order.id}
                      className="products-row-clickable"
                      onClick={() => navigate('/orders', { state: { orderId: order.id } })}
                    >
                      <td className="home-order-number">{order.orderNumber}</td>
                      <td>{order.customer.name || order.customer.email}</td>
                      <td className="orders-cell-date">{formatDate(order.createdAt)}</td>
                      <td className="num">{formatMoney(order.totalAmount)}</td>
                      <td>
                        <StatusPill status={order.status} cancellationRequested={order.cancellationRequested} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="home-side">
          <section className="dash-card">
            <div className="dash-card-head">
              <h2>Needs attention</h2>
            </div>
            <ul className="home-attention">
              {attention.map((item) => (
                <li key={item.key}>
                  <button type="button" className="home-attention-row" onClick={item.onClick}>
                    <span>{item.label}</span>
                    <span className={`home-attention-value${item.value ? ' alert' : ''}`}>{item.value ?? '—'}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="dash-card">
            <div className="dash-card-head">
              <div>
                <h2>Low stock</h2>
                <p className="dash-card-sub">5 or fewer on hand</p>
              </div>
            </div>
            {!s ? (
              <p className="home-empty">{summary.error ? 'Stock could not load.' : 'Loading stock…'}</p>
            ) : s.lowStockProducts.length === 0 ? (
              <p className="home-empty">Every product has stock.</p>
            ) : (
              <ul className="home-stock">
                {s.lowStockProducts.slice(0, 6).map((product) => {
                  const image = resolveImageUrl(product.imageUrl)
                  return (
                    <li key={product.id}>
                      <button
                        type="button"
                        className="home-stock-row"
                        onClick={() => navigate('/products', { state: { productId: product.id } })}
                      >
                        <span className="home-stock-thumb">
                          {image ? <img src={image} alt="" onError={hideBrokenImage} /> : <IconProductPlaceholder />}
                        </span>
                        <span className="home-stock-name">{product.name}</span>
                        <span className={`home-stock-qty${product.stockQty <= 0 ? ' out' : ''}`}>
                          {product.stockQty <= 0 ? 'Out of stock' : `${product.stockQty} left`}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
            {s && s.lowStockProducts.length > 6 && (
              <button type="button" className="home-more" onClick={() => navigate('/products/inventory')}>
                {s.lowStockProducts.length - 6} more in Inventory
              </button>
            )}
          </section>
        </div>
      </div>
    </>
  )
}

export default Home
