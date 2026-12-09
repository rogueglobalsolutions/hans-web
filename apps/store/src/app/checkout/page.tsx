import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import type { ApiResponse } from '@hans/shared'
import { CheckoutForm, type Profile } from '@/components/CheckoutForm'
import { apiUrl, backendFetch } from '@/lib/api'
import { requireUser } from '@/lib/auth'
import { getCart } from '@/lib/cart'

export const metadata: Metadata = { title: 'Checkout' }

export default function CheckoutPage() {
  return (
    <main className="shell py-10">
      <h1 className="text-[clamp(23px,2.9vw,31px)] font-semibold tracking-[-0.03em]">Checkout</h1>
      <div className="mt-8">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius-panel)] bg-plate" />}>
          <Checkout />
        </Suspense>
      </div>
    </main>
  )
}

async function Checkout() {
  const user = await requireUser()
  if (user.role !== 'MED') {
    return (
      <p className="rounded-[var(--radius-card)] border border-card-border bg-plate p-6 text-[13.5px] text-ink-2">
        Ordering is available to verified medical accounts. <Link href="/cart" className="font-semibold text-navy underline">Back to cart</Link>
      </p>
    )
  }
  if (!(await getCart()).length) redirect('/cart')

  const loaded = await Promise.all([
    backendFetch<{ customerName: string; creditBalance: number; shippingAddress: Profile['address'] }>('/orders/checkout-profile'),
    fetch(apiUrl('/payments/config'), { cache: 'no-store' }).then((r) => r.json() as Promise<ApiResponse<{ publishableKey: string }>>),
  ]).catch(() => null)
  const key = loaded?.[1].data?.publishableKey
  if (!loaded || !key) {
    return <p className="rounded-[var(--radius-card)] bg-crimson-tint p-6 text-[13.5px] text-crimson-deep">Checkout is unavailable right now. Please try again in a few minutes.</p>
  }
  const profile = loaded[0]
  return (
    <CheckoutForm
      publishableKey={key}
      profile={{ customerName: profile.customerName, creditBalance: profile.creditBalance, address: profile.shippingAddress }}
    />
  )
}
