import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Suspense } from 'react'
import { backendFetch } from '@/lib/api'
import { requireUser } from '@/lib/auth'
import { formatMoney, productImage } from '@/lib/catalog'
import { orderDate, statusTone } from '@/lib/orders'

export const metadata: Metadata = { title: 'Order' }

interface Order {
  orderNumber: string
  status: string
  medStatus?: string
  trackingUrl?: string | null
  courierName?: string | null
  createdAt?: string
  subtotal: number
  shippingFee: number
  creditApplied: number
  cardAmount: number
  totalAmount: number
  trackingNumber: string | null
  shippingAddress: { address1: string; address2: string; city: string; state: string; zipCode: string; country: string }
  items: { id: string; productName: string; variantLabel: string | null; quantity: number; lineTotal: number; imageUrl?: string | null }[]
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
      <ul className="mt-6 divide-y divide-rule rounded-[var(--radius-card)] border border-card-border bg-plate">
        {order.items.map((item) => {
          const image = productImage(item.imageUrl)
          return (
          <li key={item.id} className="flex items-start gap-4 p-4 text-[13px]">
            <span className="relative size-14 shrink-0 overflow-hidden rounded-[10px] bg-well">
              {image && <Image src={image} alt="" fill sizes="56px" className="object-cover" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{item.productName}</p>
              {item.variantLabel && <p className="text-[11.5px] text-ink-3">{item.variantLabel}</p>}
              <p className="text-[11.5px] text-ink-3">Qty {item.quantity}</p>
            </div>
            <p className="tabular-nums">{formatMoney(item.lineTotal)}</p>
          </li>
          )
        })}
      </ul>
      <dl className="mt-4 ml-auto max-w-xs space-y-1.5 text-[13px]">
        <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd className="tabular-nums">{formatMoney(order.subtotal)}</dd></div>
        <div className="flex justify-between"><dt className="text-ink-2">Shipping</dt><dd className="tabular-nums">{formatMoney(order.shippingFee)}</dd></div>
        {order.creditApplied > 0 && <div className="flex justify-between text-good"><dt>Credits</dt><dd className="tabular-nums">âˆ’{formatMoney(order.creditApplied)}</dd></div>}
        <div className="flex justify-between border-t border-rule pt-2 font-semibold"><dt>Paid by card</dt><dd className="tabular-nums">{formatMoney(order.cardAmount)}</dd></div>
      </dl>
      <p className="mt-6 text-[12.5px] text-ink-2">
        Shipping to {a.address1}{a.address2 ? `, ${a.address2}` : ''}, {a.city}, {a.state} {a.zipCode}, {a.country}
      </p>
      {order.trackingNumber && (
        <p className="mt-1 text-[12.5px] text-ink-2">
          Tracking{order.courierName ? ` (${order.courierName})` : ''}:{' '}
          {order.trackingUrl ? (
            <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-navy underline">
              {order.trackingNumber}
            </a>
          ) : (
            order.trackingNumber
          )}
        </p>
      )}
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/orders" className="btn border border-navy bg-plate text-navy hover:bg-navy-wash">All my orders</Link>
        <Link href="/shop" className="btn btn-primary">Continue shopping</Link>
      </div>
    </>
  )
}
