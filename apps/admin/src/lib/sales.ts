// Sales and finance report types and helpers, shared by Home and Finance.
import { API_BASE_URL } from '../config'

export interface SalesDay {
  /** Day label from the backend, e.g. "Dec 9". */
  date: string
  revenue: number
  orderCount: number
}

/** `/admin/commerce/reports/sales`: paid orders by the day they were placed. */
export interface SalesReport {
  startDate: string
  endDate: string
  totalRevenue: number
  totalOrders: number
  averageOrderValue: number
  salesByDay: SalesDay[]
  previousRevenue: number
  previousOrders: number
}

/** `/admin/commerce/reports/financial-summary`: money in and out by the day it moved. */
export interface FinancialSummary {
  currency: string
  dateRange: { startDate: string; endDate: string }
  grossSales: number
  cardCollected: number
  creditsRedeemed: number
  refunds: number
  forfeitedCredits: number
  netSales: number
  paidOrders: number
  averageOrderValue: number
  previousPeriod: { grossSales: number; netSales: number; paidOrders: number }
}

export interface DailyPoint {
  label: string
  revenue: number
  orders: number
}

export async function getJson<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, { headers: { Authorization: `Bearer ${token}` } })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || !json.success) throw new Error(json.message || 'Request failed')
  return json.data as T
}

/**
 * A custom range as backend query params. The browser's time zone goes along so the backend counts
 * each sale on the same calendar day this page draws it on (dailySeries labels days locally).
 */
function rangeParams(start: Date) {
  return new URLSearchParams({
    filterType: 'custom',
    startDate: start.toISOString(),
    endDate: new Date().toISOString(),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  })
}

/** The last `days` days, today included, as backend query params. */
export function lastDaysParams(days: number) {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - (days - 1))
  return rangeParams(start)
}

export type ReportPeriod = 'week' | 'month' | '30d' | '90d'

export const REPORT_PERIODS: { key: ReportPeriod; label: string; previous: string }[] = [
  { key: 'week', label: 'This week', previous: 'the same days last week' },
  { key: 'month', label: 'This month', previous: 'the same number of days before' },
  { key: '30d', label: 'Last 30 days', previous: 'the 30 days before' },
  { key: '90d', label: 'Last 90 days', previous: 'the 90 days before' },
]

/** A report period as an explicit custom range (week starts Monday, as in the backend). */
export function periodParams(period: ReportPeriod) {
  if (period === '30d') return lastDaysParams(30)
  if (period === '90d') return lastDaysParams(90)
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  if (period === 'week') start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  else start.setDate(1)
  return rangeParams(start)
}

function dayLabel(date: Date) {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/** One point per calendar day of the report, with zero for days without sales. */
export function dailySeries(report: SalesReport): DailyPoint[] {
  const byDay = new Map(report.salesByDay.map((day) => [day.date, day]))
  const cursor = new Date(report.startDate)
  cursor.setHours(0, 0, 0, 0)
  const end = new Date(report.endDate)
  const points: DailyPoint[] = []
  while (cursor <= end && points.length < 400) {
    const label = dayLabel(cursor)
    const day = byDay.get(label)
    points.push({ label, revenue: day?.revenue ?? 0, orders: day?.orderCount ?? 0 })
    cursor.setDate(cursor.getDate() + 1)
  }
  return points
}

/** A round axis maximum at or above `value`. */
export function niceMax(value: number) {
  if (value <= 0) return 100
  const magnitude = 10 ** Math.floor(Math.log10(value))
  const step = [1, 2, 2.5, 5, 10].find((s) => s * magnitude >= value) ?? 10
  return step * magnitude
}

/** Percent change, or null when there is nothing to compare with. */
export function percentChange(current: number, previous: number) {
  if (!previous) return null
  return ((current - previous) / previous) * 100
}

export function formatMoney(value: number, compact = false) {
  return value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    ...(compact ? { notation: 'compact', maximumFractionDigits: 1 } : {}),
  })
}

export function formatRange(startDate: string, endDate: string) {
  const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }
  const start = new Date(startDate).toLocaleDateString('en-US', options)
  const end = new Date(endDate).toLocaleDateString('en-US', options)
  return start === end ? start : `${start} – ${end}`
}
