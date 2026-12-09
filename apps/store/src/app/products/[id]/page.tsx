import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { IconChevronLeft, IconLock, IconShield } from '@/components/icons'
import { ProductCard } from '@/components/ProductCard'
import { formatMoney, getPriceBook, getStorefront, productImage } from '@/lib/catalog'

export default function ProductPage({ params }: PageProps<'/products/[id]'>) {
  return (
    <main className="shell flex flex-col gap-16 pt-6">
      <Suspense fallback={<div aria-busy="true" className="min-h-[560px] animate-pulse rounded-[var(--radius-panel)] bg-plate" />}>
        <Product params={params} />
      </Suspense>
    </main>
  )
}

async function Product({ params }: { params: PageProps<'/products/[id]'>['params'] }) {
  const { id } = await params
  let storefront
  try {
    storefront = await getStorefront()
  } catch {
    return <p className="py-24 text-center text-ink-3">We could not load this product just now. Please refresh in a minute.</p>
  }
  const product = storefront.products.find((p) => p.id === id)
  if (!product) notFound()

  const prices = await getPriceBook()
  const price = prices?.get(product.id)
  const images = product.images.map(productImage).filter((src): src is string => !!src)
  const related = storefront.products
    .filter((p) => p.brand === product.brand && p.id !== product.id)
    .sort((a, b) => Number(!!b.imageUrl) - Number(!!a.imageUrl))
    .slice(0, 4)
  const paragraphs = (product.description ?? '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)

  return (
    <>
      <div className="flex flex-col gap-5">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[13.5px] text-ink-3">
          <IconChevronLeft width={16} height={16} />
          <Link href="/shop" className="hover:text-navy hover:underline">
            All products
          </Link>
          {product.brand && (
            <>
              <span aria-hidden="true">/</span>
              <Link href={`/shop?brand=${encodeURIComponent(product.brand)}`} className="hover:text-navy hover:underline">
                {product.brand}
              </Link>
            </>
          )}
        </nav>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12">
          <div className="flex flex-col gap-3">
            <div className="relative aspect-square overflow-hidden rounded-[var(--radius-panel)] border border-card-border bg-plate">
              {images[0] ? (
                <Image src={images[0]} alt={product.name} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-ink-4">No photo yet</div>
              )}
            </div>
            {images.length > 1 && (
              <ul className="grid grid-cols-4 gap-3">
                {images.slice(1, 5).map((src) => (
                  <li key={src} className="relative aspect-square overflow-hidden rounded-[var(--radius-card)] border border-card-border bg-plate">
                    <Image src={src} alt="" fill sizes="12vw" className="object-cover" />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col gap-6 lg:pt-4">
            <div>
              <p className="text-[14px] font-semibold text-navy-700">{product.brand}</p>
              <h1 className="mt-2 text-[clamp(30px,3.4vw,46px)] font-semibold leading-[1.04] tracking-[-0.035em]">{product.name}</h1>
              <div className="mt-4 flex flex-wrap gap-2">
                {product.fdaCleared && (
                  <span className="chip h-7 bg-good-tint px-3 text-[12.5px] text-good">
                    <IconShield width={15} height={15} />
                    FDA cleared
                  </span>
                )}
                <span className={`chip h-7 px-3 text-[12.5px] ${product.inStock ? 'bg-navy-tint text-navy-700' : 'bg-well text-ink-3'}`}>
                  {product.inStock ? 'In stock' : 'Out of stock'}
                </span>
              </div>
            </div>

            <div className="rounded-[var(--radius-card)] border border-card-border bg-plate p-5 shadow-[var(--shadow-card)]">
              {!prices ? (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="flex items-center gap-2 text-[15px] font-semibold text-ink">
                    <IconLock width={18} height={18} className="text-navy" />
                    Prices are shown after you sign in
                  </p>
                  <Link href="/login" className="btn btn-primary btn-sm">
                    Sign in
                  </Link>
                </div>
              ) : price && price.min != null ? (
                <div className="flex flex-col gap-1">
                  <p className="flex items-baseline gap-3">
                    <span className="text-[32px] font-semibold tabular-nums tracking-[-0.03em]">
                      {price.max != null && price.max !== price.min && <span className="mr-2 text-[15px] font-medium text-ink-3">From</span>}
                      {formatMoney(price.min, price.currency)}
                    </span>
                    {price.compareAtPrice != null && price.price != null && price.compareAtPrice > price.price && (
                      <s className="text-[17px] tabular-nums text-ink-4">{formatMoney(price.compareAtPrice, price.currency)}</s>
                    )}
                  </p>
                  <p className="text-[13.5px] text-ink-3">To order, use the Hans Biomed app for now.</p>
                </div>
              ) : (
                <p className="text-[15px] text-ink-3">Price on request.</p>
              )}
            </div>

            {product.variants.length > 1 && (
              <div>
                <h2 className="text-[14px] font-semibold text-ink">{product.variants.length} options</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {product.variants.map((variant) => (
                    <li key={variant} className="rounded-full border border-rule-strong bg-plate px-3.5 py-1.5 text-[13.5px] text-ink-2">
                      {variant}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {paragraphs.length > 0 && (
              <div className="max-w-[68ch] space-y-3 text-[15px] leading-relaxed text-ink-2">
                {paragraphs.map((p, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {p}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related">
          <div className="section-head">
            <h2 id="related" className="section-title">
              More from {product.brand}
            </h2>
            <Link href={`/shop?brand=${encodeURIComponent(product.brand ?? '')}`} className="section-link">
              View all
            </Link>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            {related.map((p) => (
              <li key={p.id} className="flex">
                <ProductCard product={p} prices={prices} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
