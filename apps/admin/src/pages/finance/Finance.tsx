import { useState } from 'react'
import SalesChart from '../../components/SalesChart'
import StatDelta from '../../components/StatDelta'
import { useRemote } from '../orders/drafts/useRemote'
import {
  dailySeries,
  formatMoney,
  formatRange,
  getJson,
  percentChange,
  periodParams,
  REPORT_PERIODS as PERIODS,
  type FinancialSummary,
  type ReportPeriod as Period,
  type SalesReport,
} from '../../lib/sales'
import '../products/Products.css'
import '../orders/Orders.css'
import './Finance.css'

async function loadFinance(token: string, period: Period) {
  const query = periodParams(period).toString()
  const [summary, sales] = await Promise.all([
    getJson<FinancialSummary>(`/api/admin/commerce/reports/financial-summary?${query}`, token),
    getJson<SalesReport>(`/api/admin/commerce/reports/sales?${query}`, token),
  ])
  return { summary, points: dailySeries(sales) }
}

function Finance({ token }: { token: string }) {
  const [period, setPeriod] = useState<Period>('30d')
  const finance = useRemote(`finance:${token}:${period}`, () => loadFinance(token, period))
  const data = finance.data
  const f = data?.summary
  const active = PERIODS.find((p) => p.key === period)!
  const stale = finance.loading && !!data

  const tiles = f
    ? [
        {
          label: 'Paid orders',
          value: f.paidOrders.toLocaleString('en-US'),
          change: percentChange(f.paidOrders, f.previousPeriod.paidOrders),
          note: `vs. ${f.previousPeriod.paidOrders.toLocaleString('en-US')} ${active.previous}`,
        },
        {
          label: 'Average order value',
          value: formatMoney(f.averageOrderValue),
          change: null,
          note: 'Gross sales ÷ paid orders',
        },
        {
          label: 'Collected by card',
          value: formatMoney(f.cardCollected),
          change: null,
          note: 'Charged through Stripe',
        },
        {
          label: 'Paid with store credit',
          value: formatMoney(f.creditsRedeemed),
          change: null,
          note: 'Credit customers used at checkout',
        },
      ]
    : []

  return (
    <>
      <div className="dash-content-header">
        <h1>Finance</h1>
        {f && <span className="dash-count">{formatRange(f.dateRange.startDate, f.dateRange.endDate)}</span>}
        <div className="orders-tabs" role="tablist" aria-label="Period">
          {PERIODS.map((p) => (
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

      {finance.error && (
        <p className="finance-error" role="alert">
          Finance figures could not load: {finance.error}
        </p>
      )}

      {!data || !f ? (
        !finance.error && <div className="products-card products-empty">Loading finance figures&hellip;</div>
      ) : (
        <div className={`finance-body${stale ? ' finance-stale' : ''}`} aria-busy={stale}>
          <div className="finance-top">
            <section className="products-card navy-panel finance-net">
              <p className="navy-panel-caption">Net sales</p>
              <p className="navy-panel-total">{formatMoney(f.netSales)}</p>
              <p className="finance-net-compare">
                <StatDelta change={percentChange(f.netSales, f.previousPeriod.netSales)} />
                <span>
                  vs. {formatMoney(f.previousPeriod.netSales)} {active.previous}
                </span>
              </p>
              <dl className="navy-panel-lines finance-lines">
                <dt>Gross sales</dt>
                <dd>{formatMoney(f.grossSales)}</dd>
                <dt>Refunds</dt>
                <dd>{f.refunds ? `−${formatMoney(f.refunds)}` : formatMoney(0)}</dd>
                <dt>Forfeited credits</dt>
                <dd>{f.forfeitedCredits ? `−${formatMoney(f.forfeitedCredits)}` : formatMoney(0)}</dd>
                <dt className="finance-lines-total">Net sales</dt>
                <dd className="finance-lines-total">{formatMoney(f.netSales)}</dd>
              </dl>
              <p className="navy-panel-note">
                Sales count on the day an order was paid. Refunds count on the day they were made.
              </p>
            </section>

            <div className="finance-tiles">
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
          </div>

          <section className="dash-card">
            <div className="dash-card-head">
              <div>
                <h2>Sales by day</h2>
                <p className="dash-card-sub">Paid orders by the day they were placed, before refunds</p>
              </div>
            </div>
            <SalesChart points={data.points} label={`Daily sales, ${active.label.toLowerCase()}`} />
          </section>
        </div>
      )}
    </>
  )
}

export default Finance
