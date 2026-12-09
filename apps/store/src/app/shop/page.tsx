import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { ProductCard } from '@/components/ProductCard'
import { getPriceBook, getStorefront } from '@/lib/catalog'

export const metadata: Metadata = { title: 'All products' }

export default function ShopPage({ searchParams }: PageProps<'/shop'>) {
  return (
    <main className="shell flex flex-col gap-8 pt-8">
      <Suspense fallback={<ShopSkeleton />}>
        <Catalog searchParams={searchParams} />
      </Suspense>
    </main>
  )
}

async function Catalog({ searchParams }: { searchParams: PageProps<'/shop'>['searchParams'] }) {
  const params = await searchParams
  const q = typeof params.q === 'string' ? params.q.trim() : ''
  const brand = typeof params.brand === 'string' ? params.brand : ''
  const sale = params.sale === '1'

  let storefront
  try {
    storefront = await getStorefront()
  } catch {
    return <p className="py-24 text-center text-ink-3">We could not load the products just now. Please refresh in a minute.</p>
  }
  const prices = await getPriceBook()

  // Every word must match somewhere in the name, brand or options, in any order ("mint 25g" finds "MINT Microcannula 25G").
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const items = storefront.products.filter(
    (p) =>
      (!brand || p.brand?.toLowerCase() === brand.toLowerCase()) &&
      (!sale || p.onSale) &&
      words.every((word) =>
        [p.name, p.brand ?? '', ...p.variants].some((field) => field.toLowerCase().includes(word)),
      ),
  )

  const title = sale ? 'On sale' : brand ? (storefront.brands.find((b) => b.name.toLowerCase() === brand.toLowerCase())?.name ?? brand) : 'All products'
  const chipBase = 'whitespace-nowrap rounded-full px-4 py-2 text-[12px] font-semibold transition-colors'

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[clamp(23px,2.5vw,31px)] font-semibold tracking-[-0.035em]">{title}</h1>
        <p className="text-[13px] text-ink-3" aria-live="polite">
          {items.length} {items.length === 1 ? 'product' : 'products'}
          {q && (
            <>
              {' '}
              for “{q}” ·{' '}
              <Link href={brand ? `/shop?brand=${encodeURIComponent(brand)}` : '/shop'} className="font-semibold text-navy hover:underline">
                Clear search
              </Link>
            </>
          )}
        </p>
      </div>

      <nav aria-label="Filter by brand" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <Link
          href={q ? `/shop?q=${encodeURIComponent(q)}` : '/shop'}
          aria-current={!brand && !sale ? 'page' : undefined}
          className={`${chipBase} ${!brand && !sale ? 'bg-navy text-on-navy' : 'bg-plate text-ink-2 shadow-[var(--shadow-card)] hover:bg-navy-wash hover:text-navy'}`}
        >
          All
        </Link>
        {storefront.brands.map((b) => {
          const active = b.name.toLowerCase() === brand.toLowerCase()
          const href = `/shop?brand=${encodeURIComponent(b.name)}${q ? `&q=${encodeURIComponent(q)}` : ''}`
          return (
            <Link
              key={b.name}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`${chipBase} ${active ? 'bg-navy text-on-navy' : 'bg-plate text-ink-2 shadow-[var(--shadow-card)] hover:bg-navy-wash hover:text-navy'}`}
            >
              {b.name} <span className={active ? 'text-on-navy-2' : 'text-ink-4'}>{b.productCount}</span>
            </Link>
          )
        })}
      </nav>

      {items.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
          {items.map((product, i) => (
            <li key={product.id} className="flex">
              <ProductCard morph product={product} prices={prices} priority={i < 4} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-[var(--radius-panel)] border border-card-border bg-plate py-20 text-center">
          <h2 className="text-[18px] font-semibold">Nothing matches that search</h2>
          <p className="max-w-sm text-[13px] text-ink-3">Try a product name like “MINT FIX” or “Cellup”, or browse every brand.</p>
          <Link href="/shop" className="btn btn-primary btn-sm mt-2">
            Show all products
          </Link>
        </div>
      )}
    </>
  )
}

function ShopSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading products" className="flex flex-col gap-8">
      <div className="h-10 w-64 animate-pulse rounded-lg bg-plate" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="aspect-[3/4] animate-pulse rounded-[var(--radius-card)] bg-plate" />
        ))}
      </div>
    </div>
  )
}
