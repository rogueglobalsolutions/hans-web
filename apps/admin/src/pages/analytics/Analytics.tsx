import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import LedgerBand from '../../components/LedgerBand'
import SalesChart from '../../components/SalesChart'
import StatDelta from '../../components/StatDelta'
import { useRemote } from '../orders/drafts/useRemote'
import { IconProductPlaceholder } from '../products/shared'
import { hideBrokenImage, resolveImageUrl } from '../products/utils'
import {
  dailySeries,
  formatMoney,
  formatRange,
  getJson,
  percentChange,
  periodParams,
  REPORT_PERIODS,
  type ReportPeriod,
  type SalesReport,
} from '../../lib/sales'
import '../products/Products.css'
import '../orders/Orders.css'
import './Analytics.css'

type SortBy = 'quantity' | 'revenue'

interface OrdersBreakdown {
  statusCounts: { pending: number; processing: number; shipped: number; delivered: number; cancelled: number; refunded: number }
  totalOrders: number
}

interface TopProduct {
  productId: string | null
  productName: string
  imageUrl?: string
  quantitySold: number
  totalRevenue: number
  category: string
}

const unitsLabel = (n: number) => `${n} ${n === 1 ? 'unit' : 'units'}`

async function loadReports(token: string, period: ReportPeriod) {
  const params = periodParams(period)
  const range = `startDate=${encodeURIComponent(params.get('startDate')!)}&endDate=${encodeURIComponent(params.get('endDate')!)}`
  const [sales, breakdown] = await Promise.all([
    getJson<SalesReport>(`/api/admin/commerce/reports/sales?${params.toString()}`, token),
    getJson<OrdersBreakdown>(`/api/admin/commerce/reports/orders-breakdown?${range}`, token),
  ])
  return { sales, breakdown, points: dailySeries(sales), range }
}

function Analytics({ token }: { token: string }) {
  const navigate = useNavigate()
  const [period, setPeriod] = useState<ReportPeriod>('30d')
  const [sortBy, setSortBy] = useState<SortBy>('revenue')
  const reports = useRemote(`analytics:${token}:${period}`, () => loadReports(token, period))
  const range = reports.data?.range
  const top = useRemote(range ? `analytics-top:${token}:${range}:${sortBy}` : null, () =>
    getJson<TopProduct[]>(`/api/admin/commerce/reports/top-products?${range}&sortBy=${sortBy}&limit=10`, token),
  )

  const data = reports.data
  const active = REPORT_PERIODS.find((p) => p.key === period)!
  const stale = reports.loading && !!data
  const s = data?.sales
  const previousAverage = s && s.previousOrders ? s.previousRevenue / s.previousOrders : 0
  const counts = data?.breakdown.statusCounts
  const products = top.data ?? []
  const maxValue = Math.max(1, ...products.map((p) => (sortBy === 'revenue' ? p.totalRevenue : p.quantitySold)))

  const tiles = s
    ? [
        {
          label: 'Total sales',
          value: formatMoney(s.totalRevenue),
          change: percentChange(s.totalRevenue, s.previousRevenue),
          note: `vs. ${formatMoney(s.previousRevenue)} ${active.previous}`,
        },
        {
          label: 'Paid orders',
          value: s.totalOrders.toLocaleString('en-US'),
          change: percentChange(s.totalOrders, s.previousOrders),
          note: `vs. ${s.previousOrders.toLocaleString('en-US')} ${active.previous}`,
        },
        {
          label: 'Average order value',
          value: formatMoney(s.averageOrderValue),
          change: percentChange(s.averageOrderValue, previousAverage),
          note: `vs. ${formatMoney(previousAverage)} ${active.previous}`,
        },
        {
          label: 'All orders placed',
          value: (data?.breakdown.totalOrders ?? 0).toLocaleString('en-US'),
          change: null,
          note: 'Paid, unpaid and cancelled',
        },
      ]
    : []

  return (
    <>
      <div className="dash-content-header">
        <h1>Analytics</h1>
        {s && <span className="dash-count">{formatRange(s.startDate, s.endDate)}</span>}
        <div className="orders-tabs" role="tablist" aria-label="Period">
          {REPORT_PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              role="tab"
              aria-selected={period === p.key}
              className={`orders-tab ${period === p.key ? 'active' : ''}`}
              onClick={() => setPeriod(p.key)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {reports.error && (
        <p className="analytics-error" role="alert">
          Reports could not load: {reports.error}
        </p>
      )}

      {!data || !s || !counts ? (
        !reports.error && <div className="products-card products-empty">Loading reports&hellip;</div>
      ) : (
        <div className={`analytics-body${stale ? ' analytics-stale' : ''}`} aria-busy={stale}>
          <div className="dash-stats-row">
            {tiles.map((tile) => (
              <section key={tile.label} className="dash-card dash-stat">
                <p className="dash-stat-label">{tile.label}</p>
                <p className="dash-stat-value">{tile.value}</p>
                <p className="dash-stat-foot">
                  <StatDelta change={tile.change} />
                  <span>{tile.note}</span>
                </p>
              </section>
            ))}
          </div>

          <section className="dash-card">
            <div className="dash-card-head">
              <div>
                <h2>Sales by day</h2>
                <p className="dash-card-sub">Paid orders by the day they were placed</p>
              </div>
            </div>
            <SalesChart points={data.points} label={`Daily sales, ${active.label.toLowerCase()}`} />
          </section>

          <LedgerBand
            caption="Orders by status"
            total={data.breakdown.totalOrders}
            totalLabel={data.breakdown.totalOrders === 1 ? 'order placed' : 'orders placed'}
            segments={[
              { key: 'pending', label: 'Pending payment', value: counts.pending, color: '#d58a1c' },
              { key: 'processing', label: 'Processing', value: counts.processing, color: '#16305c' },
              { key: 'shipped', label: 'Shipped', value: counts.shipped, color: '#5576b3' },
              { key: 'delivered', label: 'Delivered', value: counts.delivered, color: '#1f8a5a' },
              { key: 'cancelled', label: 'Cancelled', value: counts.cancelled, color: '#c8102e' },
              { key: 'refunded', label: 'Refunded', value: counts.refunded, color: '#c9d0dc' },
            ]}
          />

          <section className="dash-card">
            <div className="dash-card-head">
              <div>
                <h2>Top products</h2>
                <p className="dash-card-sub">From paid orders, before refunds</p>
              </div>
              <div className="orders-tabs" role="tablist" aria-label="Rank by">
                {(['revenue', 'quantity'] as SortBy[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={sortBy === key}
                    className={`orders-tab ${sortBy === key ? 'active' : ''}`}
                    onClick={() => setSortBy(key)}
                  >
                    {key === 'revenue' ? 'By sales' : 'By units'}
                  </button>
                ))}
              </div>
            </div>

            {top.loading && !top.data ? (
              <p className="analytics-empty">Loading products&hellip;</p>
            ) : top.error ? (
              <p className="analytics-empty products-error">{top.error}</p>
            ) : products.length === 0 ? (
              <p className="analytics-empty">No products sold in this period.</p>
            ) : (
              <ol className="analytics-top">
                {products.map((product, index) => {
                  const image = resolveImageUrl(product.imageUrl ?? null)
                  const value = sortBy === 'revenue' ? product.totalRevenue : product.quantitySold
                  const content = (
                    <>
                      <span className="analytics-rank">{index + 1}</span>
                      <span className="analytics-thumb">
                        {image ? <img src={image} alt="" onError={hideBrokenImage} /> : <IconProductPlaceholder />}
                      </span>
                      <span className="analytics-product">
                        <span className="analytics-product-name">{product.productName}</span>
                        <span className="analytics-bar" aria-hidden="true">
                          <span style={{ width: `${(value / maxValue) * 100}%` }} />
                        </span>
                      </span>
                      <span className="analytics-figures">
                        <span className="analytics-primary">
                          {sortBy === 'revenue' ? formatMoney(product.totalRevenue) : unitsLabel(product.quantitySold)}
                        </span>
                        <span className="analytics-secondary">
                          {sortBy === 'revenue' ? unitsLabel(product.quantitySold) : formatMoney(product.totalRevenue)}
                        </span>
                      </span>
                    </>
                  )
                  return (
                    <li key={product.productId ?? product.productName}>
                      {product.productId ? (
                        <button
                          type="button"
                          className="analytics-row"
                          onClick={() => navigate('/products', { state: { productId: product.productId } })}
                        >
                          {content}
                        </button>
                      ) : (
                        <span className="analytics-row">{content}</span>
                      )}
                    </li>
                  )
                })}
              </ol>
            )}
          </section>
        </div>
      )}
    </>
  )
}

export default Analytics
