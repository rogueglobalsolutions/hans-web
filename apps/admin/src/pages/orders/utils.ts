// Order types and non-component helpers. Components live in shared.tsx, so Fast Refresh keeps working there.
export { API_BASE_URL, authHeaders, resolveImageUrl, usePagedSearch } from '../products/utils'

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
export type PaymentStatus = 'pending' | 'paid' | 'partially_refunded' | 'refunded' | 'failed'

export interface AdminOrderItem {
  id: string
  productId: string | null
  variantId: string | null
  productName: string
  variantLabel: string | null
  sku: string | null
  quantity: number
  unitPrice: number
  lineTotal: number
  /** First product photo; null when the product was deleted or has none. */
  imageUrl?: string | null
}

export interface AdminShippingLabel {
  id: string
  status: string
  carrier: string | null
  serviceCode: string | null
  trackingNumber: string | null
  trackingUrl: string | null
  labelUrl: string | null
  labelFormat: string | null
  costCents: number | null
  createdAt: string
}

export interface AdminOrderSummary {
  id: string
  orderNumber: string
  customer: { name: string; email: string }
  productName: string
  itemCount: number
  totalAmount: number
  currency: string
  status: OrderStatus
  paymentStatus: PaymentStatus
  verificationStatus: string
  fulfillmentStatus: string
  deliveryStatus: string
  trackingNumber: string | null
  trackingUrl: string | null
  createdAt: string
  paidAt: string | null
  /** Set while the order is archived; null once it is unarchived. Older API builds omit it. */
  archivedAt?: string | null
  cancellationRequested: boolean
  cancellationRequestedAt: string | null
  cancellationRequestReason: string | null
}

export interface AdminOrderNote {
  id: string
  body: string
  createdAt: string
  authorId: string | null
  authorName: string
}

export interface AdminOrderDetail extends AdminOrderSummary {
  customerPhone: string | null
  shippingAddress: {
    address1: string | null
    address2: string | null
    city: string | null
    state: string | null
    zipCode: string | null
    country: string | null
  }
  subtotal: number
  /** Discount code used at checkout and the amount it took off the merchandise. */
  discountCode?: string | null
  discount?: number
  shippingFee: number
  tax: number
  notes: string | null
  shippingMethod: string | null
  courierName: string | null
  items: AdminOrderItem[]
  shippingLabels: AdminShippingLabel[]
  /** Staff-only notes; present on the admin order endpoints. */
  adminNotes?: AdminOrderNote[]
  /** Newest first. Archiving adds an entry with action "archive", unarchiving one with "unarchive". */
  statusHistory?: { id: string; action: string | null; note: string | null; createdAt: string }[]
}

/**
 * When the order was archived, or null. Reads `archivedAt` from the API; an older API build that
 * omits it falls back to the newest archive/unarchive entry in the status history.
 */
export function archivedAtOf(order: AdminOrderSummary | AdminOrderDetail) {
  if (order.archivedAt !== undefined) return order.archivedAt
  const history = 'statusHistory' in order ? order.statusHistory : undefined
  const latest = history?.find((entry) => entry.action === 'archive' || entry.action === 'unarchive')
  return latest?.action === 'archive' ? latest.createdAt : null
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Pending payment',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export function formatCurrency(value: number, currency = 'USD') {
  return value.toLocaleString('en-US', { style: 'currency', currency })
}

export function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function titleCase(value: string) {
  return value
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

const CARRIERS: Record<string, string> = { Ups: 'UPS', Usps: 'USPS', Dhl: 'DHL', Fedex: 'FedEx' }

/** "UPS_WORLDWIDE_SAVER" -> "UPS Worldwide Saver". */
export function shippingMethodLabel(method: string) {
  return titleCase(method.toLowerCase())
    .split(' ')
    .map((word) => CARRIERS[word] ?? word)
    .join(' ')
}
