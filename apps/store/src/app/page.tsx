import Link from 'next/link'
import { Suspense } from 'react'
import type { CommerceProductList } from '@hans/shared'
import { backendFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/auth'

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-12">
      <h1 className="text-3xl font-semibold">Hans Biomed Store</h1>
      <Suspense fallback={<p className="mt-6 text-neutral-500">Loading products…</p>}>
        <Catalog />
      </Suspense>
    </main>
  )
}

const money = (value: number | null, currency: string) =>
  value == null ? '' : new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value)

async function Catalog() {
  // The backend product catalog currently requires a signed-in USER or MED account.
  const user = await getCurrentUser()
  if (!user) {
    return (
      <p className="mt-6">
        <Link href="/login" className="underline">
          Sign in
        </Link>{' '}
        to browse products.
      </p>
    )
  }

  const { items } = await backendFetch<CommerceProductList>('/products?limit=24')
  if (items.length === 0) return <p className="mt-6 text-neutral-500">No products yet.</p>

  return (
    <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((product) => (
        <li key={product.id} className="rounded-lg border border-neutral-200 p-4">
          <p className="font-medium">{product.name}</p>
          {product.category && <p className="text-sm text-neutral-500">{product.category}</p>}
          <p className="mt-2">{money(product.price, product.currency || 'USD')}</p>
        </li>
      ))}
    </ul>
  )
}
