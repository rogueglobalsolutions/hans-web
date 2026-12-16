import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { AddToCart, type VariantOption } from '@/components/AddToCart'
import { IconChevronLeft, IconLock, IconShield, IconTruck } from '@/components/icons'
import { ProductGallery } from '@/components/ProductGallery'
import { ProductCard } from '@/components/ProductCard'
import { ProductReviews, ReviewSummaryLine } from '@/components/ProductReviews'
import { getProductReviews } from '@/lib/reviews'
import { getCurrentUser } from '@/lib/auth'
import { formatMoney, getCommerceItems, getPriceBook, getStorefront, productImage } from '@/lib/catalog'

/** First paragraph of the description as one line, cut at a word near 160 characters. */
function summary(text: string | null | undefined): string | undefined {
  const first = (text ?? '').split(/\n{2,}/).map((p) => p.replace(/\s+/g, ' ').trim()).find(Boolean)
  if (!first) return undefined
  if (first.length <= 160) return first
  const cut = first.slice(0, 157)
  return `${cut.slice(0, cut.lastIndexOf(' ') > 100 ? cut.lastIndexOf(' ') : 157).replace(/[,;:.\s]+$/, '')}…`
}

// Title, description and share preview per product. Uses only the public catalog (no prices,
// nothing about the visitor), so every visitor and crawler gets the same tags.
export async function generateMetadata({ params }: PageProps<'/products/[id]'>): Promise<Metadata> {
  const { id } = await params
  let product
  try {
    product = (await getStorefront()).products.find((p) => p.id === id)
  } catch {
    return { title: 'Product' }
  }
  // notFound() in the page already adds a noindex tag.
  if (!product) return { title: 'Product not found' }

  const title = product.brand && !product.name.toLowerCase().includes(product.brand.toLowerCase())
    ? `${product.name} by ${product.brand}`
    : product.name
  const description =
    summary(product.description) ?? `${product.name}${product.brand ? ` from ${product.brand}` : ''}, sold by Hans Biomed to licensed medical professionals.`
  const images = product.images.map(productImage).filter((src): src is string => !!src).slice(0, 4)
  const url = `/products/${product.id}`

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'website', url, title, description, siteName: 'Hans Biomed Store', images: images.map((src) => ({ url: src, alt: product.name })) },
    twitter: { card: images.length ? 'summary_large_image' : 'summary', title, description, images },
  }
}

export default function ProductPage({ params }: PageProps<'/products/[id]'>) {
  return (
    <main className="shell flex flex-col gap-16 pt-6">
      <Suspense fallback={<div aria-busy="true" className="min-h-[560px] skeleton rounded-[var(--radius-panel)]" />}>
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
  const user = await getCurrentUser()
  // Signed-in only, like prices: ratings, reviews and units sold.
  const reviews = user ? await getProductReviews(product.id) : null
  const commerce = (await getCommerceItems())?.get(product.id)
  // Options read cheapest first (1 pouch, 20 pouches, 40 ...), whatever order they were created in.
  const sortedVariants = [...(commerce?.variants ?? [])].sort(
    (a, b) => (a.price ?? Number.POSITIVE_INFINITY) - (b.price ?? Number.POSITIVE_INFINITY),
  )
  const variantOptions: VariantOption[] = sortedVariants.map((v) => ({
    id: v.id,
    label: v.label,
    price: v.price != null ? formatMoney(v.price, commerce?.currency) : null,
    amount: v.price ?? null,
    inStock: (v.stockQty ?? commerce?.stockQty ?? 0) > 0,
  }))
  const images = product.images.map(productImage).filter((src): src is string => !!src)
  const related = storefront.products
    .filter((p) => p.brand === product.brand && p.id !== product.id)
    .sort((a, b) => Number(!!b.imageUrl) - Number(!!a.imageUrl))
    .slice(0, 4)
  const paragraphs = (product.description ?? '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)

  const saleOff = price?.compareAtPrice != null && price.price != null && price.compareAtPrice > price.price
  // Every signed-in account gets the buy box; a general account is told, when it tries, that only
  // licensed medical professionals can order.
  const canBuy = !!user && !!commerce
  const canOrder = user?.role === 'MED'

  return (
    <>
      <div className="flex max-w-[1080px] flex-col gap-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[12px] text-ink-3">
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

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
          <div className="flex flex-col gap-10">
            <ProductGallery id={product.id} name={product.name} images={images} />

            {paragraphs.length > 0 && (
              <section aria-labelledby="about" className="max-w-[64ch]">
                <h2 id="about" className="text-[17px] font-semibold tracking-[-0.02em]">
                  About this product
                </h2>
                <div className="mt-3 space-y-3 text-[13.5px] leading-relaxed text-ink-2">
                  {paragraphs.map((p, i) => (
                    <p key={i} className="whitespace-pre-line">
                      {p}
                    </p>
                  ))}
                </div>
              </section>
            )}

            {product.variants.length > 1 && (
              <section aria-labelledby="options">
                <h2 id="options" className="text-[17px] font-semibold tracking-[-0.02em]">
                  Options
                </h2>
                <ul className="mt-3 divide-y divide-rule overflow-hidden rounded-[var(--radius-card)] border border-card-border bg-plate">
                  {(sortedVariants.length ? sortedVariants : product.variants.map((label) => ({ id: label, label, price: null, stockQty: null }))).map((v) => (
                    <li key={v.id} className="flex items-center justify-between gap-4 px-4 py-3 text-[13.5px]">
                      <span className="font-medium text-ink">{v.label}</span>
                      <span className="flex items-center gap-4 text-ink-3">
                        {v.stockQty != null && <span>{v.stockQty > 0 ? 'In stock' : 'Out of stock'}</span>}
                        {v.price != null && <span className="font-semibold tabular-nums text-ink">{formatMoney(v.price, commerce?.currency)}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside id="buy" className="flex flex-col gap-5 rounded-[var(--radius-panel)] border border-card-border bg-plate p-5 shadow-[var(--shadow-card)] lg:sticky lg:top-40">
            <div>
              <h1 className="text-[clamp(21px,2.2vw,26px)] font-semibold leading-[1.1] tracking-[-0.03em]">{product.name}</h1>
              <div className="mt-3 flex flex-wrap gap-2">
                {product.brand && (
                  <Link href={`/shop?brand=${encodeURIComponent(product.brand)}`} className="chip h-7 bg-navy-tint px-3 text-[11.5px] text-navy-700 hover:bg-navy-wash">
                    {product.brand}
                  </Link>
                )}
                {product.fdaCleared && (
                  <span className="chip h-7 bg-good-tint px-3 text-[11.5px] text-good">
                    <IconShield width={15} height={15} />
                    FDA cleared
                  </span>
                )}
                <span className={`chip h-7 px-3 text-[11.5px] ${product.inStock ? 'bg-good-tint text-good' : 'bg-well text-ink-3'}`}>
                  {product.inStock ? 'In stock' : 'Out of stock'}
                </span>
              </div>
              {reviews && <ReviewSummaryLine page={reviews} />}
            </div>

            {/* Buyers get a live price inside AddToCart (it follows the chosen option); others see the range here. */}
            {canBuy ? null : !prices ? (
              <div className="rounded-[var(--radius-card)] bg-well p-4">
                <p className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
                  <IconLock width={17} height={17} className="text-navy" />
                  Prices are shown after you sign in
                </p>
                <Link href="/login" className="btn btn-primary mt-3 w-full justify-center">
                  Sign in
                </Link>
              </div>
            ) : price && price.min != null ? (
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="text-[30px] font-semibold tabular-nums leading-none tracking-[-0.035em]">
                  {price.max != null && price.max !== price.min && <span className="mr-2 text-[13px] font-medium tracking-normal text-ink-3">From</span>}
                  {formatMoney(price.min, price.currency)}
                </span>
                {saleOff && price.compareAtPrice != null && (
                  <s className="text-[14px] tabular-nums text-ink-4">{formatMoney(price.compareAtPrice, price.currency)}</s>
                )}
              </p>
            ) : (
              <p className="text-[13.5px] text-ink-3">Price on request.</p>
            )}

            {canBuy && (
              <AddToCart
                productId={product.id}
                variants={variantOptions}
                inStock={product.inStock}
                basePrice={commerce?.price ?? null}
                compareAt={saleOff ? (price?.compareAtPrice ?? null) : null}
                currency={commerce?.currency}
                canOrder={canOrder}
                maxPerOrder={commerce?.maxPerOrder ?? null}
              />
            )}

            <ul className="flex flex-col gap-2.5 border-t border-rule pt-4 text-[12.5px] text-ink-3">
              <li className="flex items-center gap-2.5">
                <IconTruck width={17} height={17} className="shrink-0 text-navy" />
                Ships with UPS, with tracking
              </li>
              <li className="flex items-center gap-2.5">
                <IconLock width={17} height={17} className="shrink-0 text-navy" />
                Card payment is handled securely by Stripe
              </li>
            </ul>
          </aside>
        </div>
      </div>

      {reviews && <ProductReviews page={reviews} productId={product.id} productName={product.name} />}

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
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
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
