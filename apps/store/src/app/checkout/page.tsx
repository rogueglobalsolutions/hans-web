import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import type { ApiResponse } from '@hans/shared'
import { CheckoutForm, type CheckoutItem, type Profile } from '@/components/CheckoutForm'
import { apiUrl, backendFetch } from '@/lib/api'
import { requireUser } from '@/lib/auth'
import { getCheckoutLines, lineKey, type CheckoutMode } from '@/lib/cart'
import { getCommerceItems, getStorefront, productImage } from '@/lib/catalog'

export const metadata: Metadata = { title: 'Checkout' }

export default function CheckoutPage({ searchParams }: PageProps<'/checkout'>) {
  return (
    <main className="shell py-10">
      <h1 className="text-[clamp(23px,2.9vw,31px)] font-semibold tracking-[-0.03em]">Checkout</h1>
      <div className="mt-8">
        <Suspense fallback={<div className="h-96 skeleton rounded-[var(--radius-panel)]" />}>
          <Checkout searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  )
}

async function Checkout({ searchParams }: { searchParams: PageProps<'/checkout'>['searchParams'] }) {
  const user = await requireUser()
  if (user.role !== 'MED') {
    return (
      <p className="rounded-[var(--radius-card)] border border-card-border bg-plate p-6 text-[13.5px] text-ink-2">
        Ordering is available to verified medical accounts. <Link href="/cart" className="font-semibold text-navy underline">Back to cart</Link>
      </p>
    )
  }

  const mode: CheckoutMode = (await searchParams).buy === '1' ? 'buy' : 'cart'
  const lines = await getCheckoutLines(mode)
  if (!lines.length) redirect(mode === 'buy' ? '/shop' : '/cart')

  const [loaded, storefront, commerce] = await Promise.all([
    Promise.all([
      backendFetch<{ customerName: string; creditBalance: number; shippingAddress: Profile['address']; savedAddresses?: Profile['saved'] }>(
        '/orders/checkout-profile',
      ),
      fetch(apiUrl('/payments/config'), { cache: 'no-store' }).then((r) => r.json() as Promise<ApiResponse<{ publishableKey: string }>>),
    ]).catch(() => null),
    getStorefront().catch(() => null),
    getCommerceItems(),
  ])
  const key = loaded?.[1].data?.publishableKey
  if (!loaded || !key) {
    return <p className="rounded-[var(--radius-card)] bg-crimson-tint p-6 text-[13.5px] text-crimson-deep">Checkout is unavailable right now. Please try again in a few minutes.</p>
  }

  // What is being paid for, priced the same way as the cart (the backend still recomputes the total).
  const items: CheckoutItem[] = lines.map((line) => {
    const product = storefront?.products.find((p) => p.id === line.p)
    const item = commerce?.get(line.p)
    const variant = item?.variants.find((v) => v.id === line.v)
    const unit = variant?.price ?? item?.price ?? null
    return {
      key: lineKey(line),
      name: product?.name ?? 'Product',
      variant: variant && variant.label !== 'Default' ? variant.label : null,
      quantity: line.q,
      image: productImage(product?.imageUrl),
      lineTotal: unit != null ? unit * line.q : null,
    }
  })

  const profile = loaded[0]
  return (
    <CheckoutForm
      publishableKey={key}
      items={items}
      mode={mode}
      profile={{ customerName: profile.customerName, creditBalance: profile.creditBalance, address: profile.shippingAddress, saved: profile.savedAddresses ?? [] }}
    />
  )
}
