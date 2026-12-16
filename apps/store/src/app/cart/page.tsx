import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Suspense } from 'react'
import { removeLine, setLineQuantity } from '@/app/actions/cart'
import { CartRow } from '@/components/CartRow'
import { CountUp } from '@/components/CountUp'
import { getCurrentUser } from '@/lib/auth'
import { getCart, lineKey } from '@/lib/cart'
import { formatMoney, getCommerceItems, getStorefront, productImage } from '@/lib/catalog'

export const metadata: Metadata = { title: 'Cart' }

export default function CartPage() {
  return (
    <main className="shell py-10">
      <h1 className="text-[clamp(23px,2.9vw,31px)] font-semibold tracking-[-0.03em]">Your cart</h1>
      <Suspense fallback={<div className="mt-8 h-64 skeleton rounded-[var(--radius-panel)]" />}>
        <Cart />
      </Suspense>
    </main>
  )
}

async function Cart() {
  const user = await getCurrentUser()
  if (!user) {
    return (
      <div className="mt-8 rounded-[var(--radius-card)] border border-card-border bg-plate p-8 text-center">
        <p className="text-[13.5px] text-ink-2">Sign in to see prices and use your cart.</p>
        <Link href="/login" className="btn btn-primary mt-5 inline-flex">
          Sign in
        </Link>
      </div>
    )
  }

  const lines = await getCart()
  if (!lines.length) {
    return (
      <div className="mt-8 rounded-[var(--radius-card)] border border-card-border bg-plate p-8 text-center">
        <p className="text-[13.5px] text-ink-2">Your cart is empty.</p>
        <Link href="/shop" className="btn btn-primary mt-5 inline-flex">
          Browse products
        </Link>
      </div>
    )
  }

  const [storefront, items] = await Promise.all([getStorefront().catch(() => null), getCommerceItems()])
  const rows = lines.map((line) => {
    const product = storefront?.products.find((p) => p.id === line.p)
    const item = items?.get(line.p)
    const variant = item?.variants.find((v) => v.id === line.v)
    const unit = variant?.price ?? item?.price ?? null
    const stock = variant ? variant.stockQty : item?.stockQty
    return { line, product, variant, unit, stock, max: item?.maxPerOrder ?? null, missing: !product || !item }
  })
  // "Limit 2 per order" counts every option of a product together.
  const unitsOf = (productId: string) => lines.reduce((sum, l) => sum + (l.p === productId ? l.q : 0), 0)
  const overLimit = (r: (typeof rows)[number]) => r.max != null && unitsOf(r.line.p) > r.max
  const subtotal = rows.reduce((sum, r) => sum + (r.unit ?? 0) * r.line.q, 0)
  const canOrder = rows.every((r) => !r.missing && r.unit != null && !overLimit(r))

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <ul className="flex flex-col">
        {rows.map((row) => {
          const { line, product, variant, unit, stock, max, missing } = row
          const key = lineKey(line)
          const src = productImage(product?.imageUrl)
          const atLimit = max != null && unitsOf(line.p) >= max
          return (
            <CartRow key={key}>
            <div className="flex gap-4 rounded-[var(--radius-card)] border border-card-border bg-plate p-4">
              <div className="relative size-24 shrink-0 overflow-hidden rounded-[10px] bg-well">
                {src && <Image src={src} alt="" fill sizes="96px" className="object-cover" />}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/products/${line.p}`} className="block truncate text-[13.5px] font-semibold text-ink hover:text-navy">
                      {product?.name ?? 'Product no longer available'}
                    </Link>
                    {variant && <p className="text-[11.5px] text-ink-3">{variant.label}</p>}
                    {missing && <p className="text-[11.5px] text-crimson-deep">Remove this item to continue.</p>}
                    {stock != null && stock <= 0 && <p className="text-[11.5px] text-crimson-deep">Out of stock</p>}
                    {max != null &&
                      (overLimit(row) ? (
                        <p className="text-[11.5px] text-crimson-deep">Limit {max} per order. Lower the quantity to continue.</p>
                      ) : (
                        <p className="text-[11.5px] text-ink-3">Limit {max} per order</p>
                      ))}
                  </div>
                  <p className="shrink-0 text-[13.5px] font-semibold tabular-nums">{unit != null ? formatMoney(unit * line.q) : ''}</p>
                </div>
                <div className="mt-auto flex items-center justify-between gap-3">
                  <form action={setLineQuantity} className="inline-flex h-9 items-center rounded-full border border-rule-strong">
                    <input type="hidden" name="key" value={key} />
                    <button name="quantity" value={line.q - 1} aria-label="Decrease quantity" className="h-9 w-9 text-ink-2 hover:text-navy">
                      −
                    </button>
                    <span className="w-8 text-center text-[12.5px] font-semibold tabular-nums">{line.q}</span>
                    <button
                      name="quantity"
                      value={line.q + 1}
                      aria-label="Increase quantity"
                      disabled={atLimit}
                      className="h-9 w-9 text-ink-2 hover:text-navy disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:text-ink-2"
                    >
                      +
                    </button>
                  </form>
                  <form action={removeLine} data-remove>
                    <input type="hidden" name="key" value={key} />
                    <button className="text-[11.5px] font-medium text-ink-3 underline-offset-2 hover:text-crimson-deep hover:underline">Remove</button>
                  </form>
                </div>
              </div>
            </div>
            </CartRow>
          )
        })}
      </ul>

      <aside className="h-fit rounded-[var(--radius-card)] border border-card-border bg-plate p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-[14.5px] font-semibold">Order summary</h2>
        <dl className="mt-4 flex items-center justify-between text-[13.5px]">
          <dt className="text-ink-2">Subtotal</dt>
          <dd>
            <CountUp value={subtotal} className="font-semibold tabular-nums" />
          </dd>
        </dl>
        <p className="mt-2 text-[11.5px] text-ink-3">Shipping and any credits are worked out at checkout.</p>
        {user.role === 'MED' ? (
          canOrder ? (
            <Link href="/checkout" className="btn btn-primary mt-5 w-full justify-center">
              Checkout
            </Link>
          ) : (
            <p className="mt-5 text-[12px] text-crimson-deep">
              {rows.some(overLimit) ? 'Lower the quantity of items over their per-order limit to continue.' : 'Remove unavailable items to continue.'}
            </p>
          )
        ) : (
          <p className="mt-5 rounded-[10px] bg-well p-3 text-[12px] text-ink-2">
            Ordering is available to verified medical accounts. Verify your licence in the Hans Biomed app to place orders.
          </p>
        )}
      </aside>
    </div>
  )
}
