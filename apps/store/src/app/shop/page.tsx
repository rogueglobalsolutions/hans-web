import type { Metadata } from 'next'
import Image from 'next/image'
import { campaign } from '@/lib/campaign'
import Link from 'next/link'
import { Suspense } from 'react'
import { FilterChips } from '@/components/FilterChips'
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

  return (
    <>
      <div className="relative isolate flex min-h-[200px] flex-col justify-end gap-2 overflow-hidden rounded-[var(--radius-panel)] bg-[#a99fd2] p-7 sm:p-9">
        <Image
          src={campaign.mintFix}
          placeholder="blur"
          alt=""
          fill
          priority
          sizes="(min-width: 1200px) 1136px, 100vw"
          className="-z-10 object-cover object-[50%_42%]"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#a99fd2] via-[#a99fd2]/70 to-transparent" />
        <h1 className="text-[clamp(23px,2.5vw,31px)] font-semibold tracking-[-0.035em] text-[#1d1846]">{title}</h1>
        <p className="text-[13px] text-[#2f2866]" aria-live="polite">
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

      <FilterChips
        key={`${brand}|${sale}|${q}`}
        label="Filter by brand"
        chips={[
          { href: q ? `/shop?q=${encodeURIComponent(q)}` : '/shop', label: 'All', active: !brand && !sale },
          ...storefront.brands.map((b) => ({
            href: `/shop?brand=${encodeURIComponent(b.name)}${q ? `&q=${encodeURIComponent(q)}` : ''}`,
            label: b.name,
            count: b.productCount,
            active: b.name.toLowerCase() === brand.toLowerCase(),
          })),
        ]}
      />

      {items.length ? (
        <ul className="filter-results grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
          {items.map((product, i) => (
            <li key={product.id} className="flex">
              <ProductCard product={product} prices={prices} priority={i < 4} />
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
      <div className="h-10 w-64 skeleton rounded-lg" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="aspect-[3/4] skeleton rounded-[var(--radius-card)]" />
        ))}
      </div>
    </div>
  )
}
