import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Suspense } from 'react'
import { backendFetch } from '@/lib/api'
import { getCurrentUser, requireUser } from '@/lib/auth'
import { getMyReviewedProducts } from '@/lib/reviews'
import { Stars } from '@/components/Stars'
import { formatMoney, getStorefront, productImage } from '@/lib/catalog'
import { orderDate, statusTone } from '@/lib/orders'
import OrderTracking, { type Tracking } from '@/components/OrderTracking'
import CancelOrderRequest from '@/components/CancelOrderRequest'

export const metadata: Metadata = { title: 'Order' }

interface Order {
  id: string
  orderNumber: string
  cancellationRequested?: boolean
  cancellationRequestReason?: string | null
  status: string
  medStatus?: string
  deliveryStatus?: string
  trackingUrl?: string | null
  courierName?: string | null
  createdAt?: string
  subtotal: number
  discountCode?: string | null
  discount?: number
  shippingFee: number
  creditApplied: number
  cardAmount: number
  totalAmount: number
  trackingNumber: string | null
  tracking?: Tracking | null
  shippingAddress: { address1: string; address2: string; city: string; state: string; zipCode: string; country: string }
  items: { id: string; productId?: string | null; productName: string; variantLabel: string | null; quantity: number; lineTotal: number; imageUrl?: string | null }[]
}

export default function OrderPage({ params, searchParams }: PageProps<'/orders/[id]'>) {
  return (
    <main className="shell max-w-3xl py-10">
      <Suspense fallback={<div className="h-64 skeleton rounded-[var(--radius-panel)]" />}>
        <OrderView params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  )
}

async function OrderView({ params, searchParams }: { params: PageProps<'/orders/[id]'>['params']; searchParams: PageProps<'/orders/[id]'>['searchParams'] }) {
  await requireUser()
  const { id } = await params
  const placed = (await searchParams).placed === '1'
  let order: Order
  try {
    order = await backendFetch<Order>(`/orders/${encodeURIComponent(id)}`)
  } catch {
    return <p className="text-ink-3">We could not find this order.</p>
  }
  const a = order.shippingAddress
  const status = order.medStatus ?? order.status
  // An item opens its product page while the product is still in the store; an item whose product
  // was since removed stays plain text instead of leading to "page not found".
  const live = new Set((await getStorefront().catch(() => null))?.products.map((p) => p.id) ?? [])
  // After delivery a medical professional may review each product (optional), once per product.
  const user = await getCurrentUser()
  const delivered = order.status !== 'cancelled' && (order.status === 'delivered' || order.deliveryStatus === 'delivered')
  const reviewed = delivered && user?.role === 'MED' ? await getMyReviewedProducts() : null
  return (
    <>
      {placed && (
        <div role="status" className="rise mb-6 flex items-center gap-4 rounded-[var(--radius-card)] bg-good-tint p-5 text-good">
          <svg viewBox="0 0 28 28" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
            <circle className="draw-ring" cx="14" cy="14" r="12" />
            <path className="draw-check" d="m8.5 14.5 3.8 3.8 7.2-8" />
          </svg>
          <p className="text-[15.5px] font-semibold">Thank you. Your order is placed.</p>
        </div>
      )}
      <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1 text-[12px] text-ink-3">
        <Link href="/account" className="hover:text-navy hover:underline">
          My account
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/orders" className="hover:text-navy hover:underline">
          My orders
        </Link>
      </nav>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-[clamp(21px,2.5vw,28px)] font-semibold tracking-[-0.03em]">Order {order.orderNumber}</h1>
        <span className={`chip ${statusTone(status)}`}>{status}</span>
      </div>
      {order.createdAt && <p className="mt-1 text-[12.5px] text-ink-3">Placed {orderDate(order.createdAt)}</p>}
      {order.cancellationRequested && (
        <div role="status" className="mt-5 rounded-[var(--radius-card)] bg-crimson-tint p-4 text-[13px] text-crimson-deep">
          <p className="font-semibold">Cancellation requested</p>
          <p className="mt-0.5">
            Our team is reviewing your request{order.cancellationRequestReason ? `: “${order.cancellationRequestReason}”` : '.'} The
            result shows on this page.
          </p>
        </div>
      )}
      {/* Delivery first: once paid, "where is my parcel" is the question this page answers. */}
      {status !== 'Cancelled' && status !== 'Pending Payment' && (
        <OrderTracking status={status} tracking={order.tracking ?? null} />
      )}
      {reviewed && order.items.some((i) => i.productId && live.has(i.productId) && !reviewed.has(i.productId)) && (
        <p className="mt-6 text-[13px] text-ink-2">
          Your order was delivered. If you have a moment, review the products below. It is optional and helps other medical professionals choose.
        </p>
      )}
      <ul className="mt-6 divide-y divide-rule overflow-hidden rounded-[var(--radius-card)] border border-card-border bg-plate">
        {order.items.map((item) => {
          const image = productImage(item.imageUrl)
          const href = item.productId && live.has(item.productId) ? `/products/${item.productId}` : null
          return (
          <li key={item.id} className={`relative flex items-start gap-4 p-4 text-[13px] ${href ? 'group transition-colors hover:bg-navy-wash' : ''}`}>
            <span className="relative size-14 shrink-0 overflow-hidden rounded-[10px] bg-well">
              {image && <Image src={image} alt="" fill sizes="56px" className="object-cover" />}
            </span>
            <div className="min-w-0 flex-1">
              {href ? (
                // The link covers the whole row, so the photo and the price open the product too.
                <Link href={href} className="font-semibold text-ink after:absolute after:inset-0 group-hover:text-navy group-hover:underline focus-visible:outline-none focus-visible:after:rounded-[var(--radius-card)] focus-visible:after:ring-2 focus-visible:after:ring-navy">
                  {item.productName}
                </Link>
              ) : (
                <p className="font-semibold">{item.productName}</p>
              )}
              {item.variantLabel && <p className="text-[11.5px] text-ink-3">{item.variantLabel}</p>}
              <p className="text-[11.5px] text-ink-3">Qty {item.quantity}</p>
              {reviewed && href && item.productId && (
                <ReviewState productId={item.productId} state={reviewed.get(item.productId)} />
              )}
            </div>
            <p className="tabular-nums">{formatMoney(item.lineTotal)}</p>
          </li>
          )
        })}
      </ul>
      <dl className="mt-4 ml-auto max-w-xs space-y-1.5 text-[13px]">
        <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd className="tabular-nums">{formatMoney(order.subtotal)}</dd></div>
        {(order.discount ?? 0) > 0 && <div className="flex justify-between text-good"><dt>Discount{order.discountCode ? ` (${order.discountCode})` : ''}</dt><dd className="tabular-nums">−{formatMoney(order.discount ?? 0)}</dd></div>}
        <div className="flex justify-between"><dt className="text-ink-2">Shipping</dt><dd className="tabular-nums">{formatMoney(order.shippingFee)}</dd></div>
        {order.creditApplied > 0 && <div className="flex justify-between text-good"><dt>Credits</dt><dd className="tabular-nums">−{formatMoney(order.creditApplied)}</dd></div>}
        <div className="flex justify-between border-t border-rule pt-2 font-semibold"><dt>Paid by card</dt><dd className="tabular-nums">{formatMoney(order.cardAmount)}</dd></div>
      </dl>
      <p className="mt-6 text-[12.5px] text-ink-2">
        Shipping to {a.address1}{a.address2 ? `, ${a.address2}` : ''}, {a.city}, {a.state} {a.zipCode}, {a.country}
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/orders" className="btn border border-navy bg-plate text-navy hover:bg-navy-wash">All my orders</Link>
        <Link href="/shop" className="btn btn-primary">Continue shopping</Link>
        {/* Same rule as the backend and the app: only before the order ships, one request at a time. */}
        {!order.cancellationRequested && (order.status === 'pending' || order.status === 'processing') && (
          <CancelOrderRequest orderId={order.id} />
        )}
      </div>
    </>
  )
}

/** Under a delivered item: a link to review it, or what became of the review already written. */
function ReviewState({ productId, state }: { productId: string; state?: { status: string; rating: number } }) {
  if (!state) {
    return (
      // Above the row's full-size product link, so this one is the one clicked.
      <Link
        href={`/products/${productId}#write-review`}
        className="relative z-10 mt-2 inline-flex h-8 items-center rounded-full border border-navy px-3.5 text-[12px] font-semibold text-navy hover:bg-plate"
      >
        Write a review
      </Link>
    )
  }
  return (
    <p className="mt-2 flex items-center gap-2 text-[11.5px] text-ink-3">
      <Stars value={state.rating} size={13} />
      {state.status === 'APPROVED' ? 'You reviewed this' : state.status === 'PENDING' ? 'Review waiting for approval' : 'Review not published'}
    </p>
  )
}
