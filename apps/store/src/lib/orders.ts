import 'server-only'
import { backendFetch } from './api'

/** One order in the customer's list (GET /orders/my). Amounts are cents unless named otherwise. */
export interface OrderSummary {
  id: string
  orderNumber: string
  productName: string
  productId: string | null
  itemCount: number
  totalAmountCents: number
  currency: string
  /** Customer-facing status: Pending Payment, Processing, Shipped, Completed, Cancelled, Cancellation Requested. */
  status: string
  trackingNumber: string | null
  trackingUrl: string | null
  date: string
}

export async function getMyOrders(): Promise<OrderSummary[]> {
  return backendFetch<OrderSummary[]>('/orders/my')
}

/** The filter tabs on My orders, in the order a parcel moves through them. */
export const ORDER_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending payment', match: ['Pending Payment'] },
  { key: 'processing', label: 'Processing', match: ['Processing'] },
  { key: 'shipped', label: 'Shipped', match: ['Shipped'] },
  { key: 'completed', label: 'Completed', match: ['Completed'] },
  { key: 'cancelled', label: 'Cancelled', match: ['Cancelled', 'Cancellation Requested'] },
] as const

export type OrderFilter = (typeof ORDER_FILTERS)[number]['key']

export function matchesFilter(order: OrderSummary, filter: OrderFilter) {
  const tab = ORDER_FILTERS.find((f) => f.key === filter)
  return !tab || !('match' in tab) || (tab.match as readonly string[]).includes(order.status)
}

/** Status pill colours: waiting is amber, moving is navy, done is green, stopped is crimson. */
export function statusTone(status: string): string {
  switch (status) {
    case 'Pending Payment':
      return 'bg-[#fdf3e1] text-[#8a5a00]'
    case 'Processing':
      return 'bg-navy-tint text-navy-700'
    case 'Shipped':
      return 'bg-[#e6f1fb] text-[#1d5f99]'
    case 'Completed':
      return 'bg-good-tint text-good'
    case 'Cancelled':
    case 'Cancellation Requested':
      return 'bg-crimson-tint text-crimson-deep'
    default:
      return 'bg-well text-ink-2'
  }
}

export function orderDate(iso: string) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(iso))
}
