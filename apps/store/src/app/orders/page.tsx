import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Suspense } from 'react'
import { IconArrowRight } from '@/components/icons'
import { requireUser } from '@/lib/auth'
import { formatMoney, getStorefront, productImage } from '@/lib/catalog'
import { getMyOrders, matchesFilter, ORDER_FILTERS, orderDate, statusTone, type OrderFilter, type OrderSummary } from '@/lib/orders'

export const metadata: Metadata = { title: 'My orders' }

export default function OrdersPage({ searchParams }: PageProps<'/orders'>) {
  return (
    <main className="shell max-w-4xl flex-1 py-10">
      <nav aria-label="Breadcrumb" className="text-[12px] text-ink-3">
        <Link href="/account" className="hover:text-navy hover:underline">
          My account
        </Link>
      </nav>
      <h1 className="mt-2 text-[clamp(23px,2.9vw,31px)] font-semibold tracking-[-0.03em]">My orders</h1>
      <Suspense fallback={<OrdersSkeleton />}>
        <Orders searchParams={searchParams} />
      </Suspense>
    </main>
  )
}

async function Orders({ searchParams }: { searchParams: PageProps<'/orders'>['searchParams'] }) {
  await requireUser()
  const raw = (await searchParams).status
  const filter = (ORDER_FILTERS.some((f) => f.key === raw) ? raw : 'all') as OrderFilter

  let orders: OrderSummary[]
  try {
    orders = await getMyOrders()
  } catch {
    return <p className="mt-8 rounded-[var(--radius-card)] bg-crimson-tint p-5 text-[13px] text-crimson-deep">We could not load your orders. Please refresh in a minute.</p>
  }
  const storefront = await getStorefront().catch(() => null)
  const imageOf = (id: string | null) => productImage(storefront?.products.find((p) => p.id === id)?.imageUrl)
  const shown = orders.filter((o) => matchesFilter(o, filter))

  if (!orders.length) {
    return (
      <div className="mt-8 flex flex-col items-center gap-3 rounded-[var(--radius-panel)] border border-card-border bg-plate px-6 py-16 text-center">
        <h2 className="text-[17px] font-semibold">No orders yet</h2>
        <p className="max-w-sm text-[13px] text-ink-3">Orders you place here or in the Hans Biomed app show up in this list, with their status and tracking.</p>
        <Link href="/shop" className="btn btn-primary btn-sm mt-2">
          Browse products
        </Link>
      </div>
    )
  }

  return (
    <>
      <nav aria-label="Filter orders" className="-mx-1 mt-6 flex gap-2 overflow-x-auto px-1 pb-1">
        {ORDER_FILTERS.map((f) => {
          const count = orders.filter((o) => matchesFilter(o, f.key)).length
          const active = f.key === filter
          if (f.key !== 'all' && !count && !active) return null
          return (
            <Link
              key={f.key}
              href={f.key === 'all' ? '/orders' : `/orders?status=${f.key}`}
              aria-current={active ? 'page' : undefined}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-[12px] font-semibold transition-colors ${
                active ? 'bg-navy text-on-navy' : 'bg-plate text-ink-2 shadow-[var(--shadow-card)] hover:bg-navy-wash hover:text-navy'
              }`}
            >
              {f.label} <span className={active ? 'text-on-navy-2' : 'text-ink-4'}>{count}</span>
            </Link>
          )
        })}
      </nav>

      {shown.length ? (
        <ul className="mt-5 flex flex-col gap-3">
          {shown.map((order) => {
            const src = imageOf(order.productId)
            return (
              <li key={order.id} className="group relative flex items-center gap-4 rounded-[var(--radius-card)] border border-card-border bg-plate p-4 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-lift)] sm:p-5">
                <span className="relative size-16 shrink-0 overflow-hidden rounded-[10px] bg-well">
                  {src && <Image src={src} alt="" fill sizes="64px" className="object-cover" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Link href={`/orders/${order.id}`} className="text-[14px] font-semibold text-ink after:absolute after:inset-0 after:content-['']">
                      Order {order.orderNumber}
                    </Link>
                    <span className={`chip ${statusTone(order.status)}`}>{order.status}</span>
                  </div>
                  <p className="mt-1 truncate text-[12.5px] text-ink-2">
                    {order.productName}
                    {/* itemCount is the number of pieces in the order, not of different products. */}
                    {order.itemCount > 1 && <span className="text-ink-3"> · {order.itemCount} items</span>}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-ink-3">
                    {orderDate(order.date)}
                    {order.trackingNumber && <> · Tracking {order.trackingNumber}</>}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-[14px] font-semibold tabular-nums">{formatMoney(order.totalAmountCents / 100, order.currency)}</span>
                  <IconArrowRight width={18} height={18} className="hidden text-ink-4 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-navy sm:block" />
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="mt-8 text-center text-[13px] text-ink-3">No orders with this status.</p>
      )}
    </>
  )
}

function OrdersSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading orders" className="mt-6 flex flex-col gap-3">
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="h-24 skeleton rounded-[var(--radius-card)]" />
      ))}
    </div>
  )
}
