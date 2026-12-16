import Image from 'next/image'
import Link from 'next/link'
import { Suspense } from 'react'
import type { Storefront, StorefrontBrand, StorefrontProduct } from '@hans/shared'
import { IconArrowRight, IconTag } from '@/components/icons'
import { SampleReviews } from '@/components/SampleReviews'
import { ProductCard } from '@/components/ProductCard'
import { builtInBrandLogo } from '@/lib/brandLogos'
import { campaign } from '@/lib/campaign'
import { byIds, getBanners, getPriceBook, getStorefront, productImage, type PriceBook, type StoreBanner } from '@/lib/catalog'

export default function HomePage() {
  return (
    <main className="shell flex flex-col gap-16 pt-6 sm:gap-20">
      <Suspense fallback={<HomeSkeleton />}>
        <Home />
      </Suspense>
    </main>
  )
}

async function Home() {
  let storefront: Storefront
  try {
    storefront = await getStorefront()
  } catch {
    return <Unavailable />
  }
  const [prices, banners] = await Promise.all([getPriceBook(), getBanners()])
  const { products, brands } = storefront
  if (!products.length) return <Unavailable empty />

  const featured = roundRobin(products, 10)
  const featuredIds = new Set(featured.map((p) => p.id))
  const bestSellers = byIds(products, storefront.bestSellerIds)
  const onSale = byIds(products, storefront.onSaleIds)
  const brandRows = brands
    .map((brand) => ({
      brand,
      items: products.filter((p) => p.brand === brand.name && p.imageUrl && !featuredIds.has(p.id)).slice(0, 5),
    }))
    .filter((row) => row.items.length >= 5)

  return (
    <>
      <Hero products={products} brands={brands} heroImages={storefront.heroImages ?? []} signedIn={!!prices} />
      <PromoBanners banners={banners} />
      <BrandCircles brands={brands} />

      <section aria-labelledby="featured">
        <div className="section-head">
          <h2 id="featured" className="section-title">
            Featured products
          </h2>
          <Link href="/shop" className="section-link">
            View all {products.length}
          </Link>
        </div>
        <ProductGrid products={featured} prices={prices} />
      </section>

      <Spotlights products={products} brands={brands} />

      {bestSellers.length > 0 && (
        <section aria-labelledby="best">
          <div className="section-head">
            <h2 id="best" className="section-title">
              Best sellers
            </h2>
            <p className="text-[11.5px] text-ink-3">Most ordered in the last 90 days</p>
          </div>
          <ProductGrid products={bestSellers.slice(0, 8)} prices={prices} />
        </section>
      )}

      {onSale.length > 0 && (
        <section aria-labelledby="sale" className="rounded-[var(--radius-panel)] bg-crimson-tint p-5 sm:p-8">
          <div className="section-head">
            <h2 id="sale" className="section-title flex items-center gap-2 text-crimson-deep">
              <IconTag width={24} height={24} />
              On sale now
            </h2>
            <Link href="/shop?sale=1" className="section-link text-crimson-deep">
              See all
            </Link>
          </div>
          <ProductGrid products={onSale.slice(0, 4)} prices={prices} />
        </section>
      )}

      {brandRows.map(({ brand, items }) => (
        <section key={brand.name} aria-labelledby={`row-${slug(brand.name)}`}>
          <div className="section-head">
            <h2 id={`row-${slug(brand.name)}`} className="section-title">
              More from {brand.name}
            </h2>
            <Link href={`/shop?brand=${encodeURIComponent(brand.name)}`} className="section-link">
              All {brand.productCount}
            </Link>
          </div>
          <ProductGrid products={items} prices={prices} />
        </section>
      ))}

      <SampleReviews />
    </>
  )
}

/* ─── Hero: a navy stage with real product photos, plus two brand promo cards ─── */

function Hero({
  products,
  brands,
  heroImages,
  signedIn,
}: {
  products: StorefrontProduct[]
  brands: StorefrontBrand[]
  /** Photos picked in the admin (Store home), by position; null = the built-in photo. */
  heroImages: (string | null)[]
  signedIn: boolean
}) {
  const promos = brands.slice(0, 2)

  return (
    <section className="grid gap-4 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]" aria-labelledby="hero-title">
      <div className="relative isolate grid min-h-[380px] overflow-hidden rounded-[var(--radius-panel)] bg-navy text-on-navy md:grid-cols-[1.05fr_1fr]">
        <div className="flex flex-col justify-center gap-6 p-8 sm:p-12">
          <h1 id="hero-title" className="hero-title text-[clamp(28px,3.7vw,45px)] font-semibold leading-[1.02] tracking-[-0.035em]">
            Shop the Hans&nbsp;Biomed range online
          </h1>
          <p className="rise max-w-md text-[14.5px] leading-relaxed text-on-navy-2" style={{ ["--d" as string]: "140ms" }}>
            {products.length} products from {listNames(brands.map((b) => b.name))}.
            {signedIn ? ' Your prices are shown on every product.' : ' Browse freely; sign in to see prices and order.'}
          </p>
          <div className="rise flex flex-wrap gap-3" style={{ ["--d" as string]: "260ms" }}>
            <Link href="/shop" className="btn btn-light">
              Shop all products
            </Link>
            {!signedIn && (
              <Link href="/login" className="btn btn-ghost-light">
                Sign in for prices
              </Link>
            )}
          </div>
        </div>

        <div className="relative hidden min-h-[300px] md:block" aria-hidden="true">
          {HERO_PHOTOS.map((photo, i) => {
            // A photo picked in the admin is already cropped to this frame's shape, so it is centred.
            const picked = productImage(heroImages[i])
            return (
            <div
              key={i}
              className={`drift absolute ${photo.place}`}
              style={{ zIndex: i === 0 ? 2 : 1, ["--drift" as string]: `${-18 - i * 14}px` }}
            >
              <div
                className="settle relative size-full overflow-hidden rounded-[18px] bg-plate shadow-[0_18px_40px_rgb(5_14_32/0.35)]"
                style={{ animationDelay: `${120 + i * 140}ms` }}
              >
                {picked ? (
                  <Image src={picked} alt="" fill priority sizes="(min-width: 1024px) 24vw, 40vw" className="object-cover" />
                ) : (
                  <Image src={photo.src} alt="" fill priority placeholder="blur" sizes="(min-width: 1024px) 24vw, 40vw" className={`object-cover ${photo.focus}`} />
                )}
              </div>
            </div>
            )
          })}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        {promos.map((brand, i) => (
          <PromoCard key={brand.name} brand={brand} tone={i === 0 ? 'navy' : 'well'} />
        ))}
      </div>
    </section>
  )
}

/** The hero's three stacked photos (public/campaign), each cropped to where its products sit. The admin can
 *  replace each one (Store home: hero-1..3); the frame shapes there match these (4:3, 1:1, 4:3). */
const HERO_PHOTOS = [
  { src: campaign.kit, place: 'left-[1%] top-[24%] aspect-[4/3] w-[60%] rotate-[-4deg]', focus: 'object-[55%_70%]' },
  { src: campaign.mintLine, place: 'right-[4%] top-[6%] aspect-square w-[42%] rotate-[4deg]', focus: 'object-[50%_55%]' },
  { src: campaign.mintFix, place: 'right-[8%] bottom-[6%] aspect-[4/3] w-[48%] rotate-[-2deg]', focus: 'object-[52%_52%]' },
]

function PromoCard({ brand, tone }: { brand: StorefrontBrand; tone: 'navy' | 'well' }) {
  const src = productImage(brand.imageUrl)
  const href = `/shop?brand=${encodeURIComponent(brand.name)}`
  return (
    <Link
      href={href}
      className={`group relative flex min-h-[160px] overflow-hidden rounded-[var(--radius-panel)] border transition-shadow hover:shadow-[var(--shadow-lift)] ${
        tone === 'navy' ? 'border-navy-tint bg-navy-tint' : 'border-card-border bg-plate'
      }`}
    >
      <div className="relative z-10 flex flex-col justify-between gap-4 p-6">
        <div>
          <p className="text-[11.5px] font-semibold text-navy-700">{brand.productCount} products</p>
          <h2 className="mt-1 text-[22px] font-semibold leading-none tracking-[-0.03em] text-ink">{brand.name}</h2>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-navy">
          Shop {brand.name}
          <IconArrowRight width={17} height={17} className="transition-transform duration-300 group-hover:translate-x-1" />
        </span>
      </div>
      {src && (
        <div className="absolute inset-y-0 right-0 w-[52%]">
          <Image
            src={src}
            alt=""
            fill
            sizes="(min-width: 1024px) 14vw, 40vw"
            className="object-cover transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
          />
        </div>
      )}
    </Link>
  )
}

/* ─── Promo banners: set live in the admin (Banners), in the admin's order ─── */

function PromoBanners({ banners }: { banners: StoreBanner[] }) {
  if (!banners.length) return null
  const single = banners.length === 1
  return (
    <section aria-label="Promotions">
      <ul className={single ? 'grid' : 'flex snap-x snap-mandatory gap-4 overflow-x-auto pb-1 [scrollbar-width:none]'}>
        {banners.map((banner, i) => (
          <li
            key={banner.id}
            className={single ? '' : 'w-[86%] shrink-0 snap-start sm:w-[calc(50%-8px)]'}
          >
            <PromoBanner banner={banner} wide={single} eager={i === 0} />
          </li>
        ))}
      </ul>
    </section>
  )
}

function PromoBanner({ banner, wide, eager }: { banner: StoreBanner; wide: boolean; eager: boolean }) {
  const src = productImage(banner.imageUrl)
  const body = (
    <>
      {src && (
        <Image
          src={src}
          alt={banner.showTitle ? '' : banner.title}
          fill
          priority={eager}
          sizes={wide ? '(min-width: 1280px) 1200px, 100vw' : '(min-width: 640px) 50vw, 86vw'}
          className="object-cover transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.03]"
        />
      )}
      {banner.showTitle && (
        <div className="absolute inset-0 flex flex-col justify-end gap-3 bg-[linear-gradient(90deg,rgb(14_26_51/0.8),rgb(14_26_51/0.12)_72%)] p-6 text-on-navy sm:p-9">
          <div className="max-w-[min(34rem,78%)]">
            <h2 className="text-[clamp(19px,2.3vw,30px)] font-semibold leading-[1.05] tracking-[-0.03em]">{banner.title}</h2>
            {banner.subtitle && <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-on-navy-2 sm:text-[14px]">{banner.subtitle}</p>}
          </div>
          {banner.linkUrl && banner.linkLabel && <span className="btn btn-sm btn-light w-fit">{banner.linkLabel}</span>}
        </div>
      )}
    </>
  )
  const frame = `group relative block overflow-hidden rounded-[var(--radius-panel)] bg-navy ${
    wide ? 'aspect-[2/1] sm:aspect-[3/1]' : 'aspect-[2/1]'
  }`

  // The link's name comes from the heading, or from the image's alt text when no title is written.
  if (!banner.linkUrl) return <div className={frame}>{body}</div>
  if (banner.linkUrl.startsWith('/')) {
    return (
      <Link href={banner.linkUrl} className={frame}>
        {body}
      </Link>
    )
  }
  return (
    <a href={banner.linkUrl} className={frame} target="_blank" rel="noopener noreferrer">
      {body}
    </a>
  )
}

/* ─── Round brand tiles ("Start exploring") ─── */

function BrandCircles({ brands }: { brands: StorefrontBrand[] }) {
  if (brands.length < 2) return null
  return (
    <section aria-labelledby="brands">
      <div className="section-head">
        <h2 id="brands" className="section-title">
          Shop by brand
        </h2>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(132px,1fr))] gap-x-4 gap-y-8 rounded-[var(--radius-panel)] border border-card-border bg-plate px-4 py-8 shadow-[var(--shadow-card)]">
        {brands.map((brand) => {
          // A logo is shown whole on white; without one, the brand photo fills the circle.
          const logo = productImage(brand.logoUrl ?? null) ?? builtInBrandLogo(brand.name)
          const src = logo ? null : productImage(brand.imageUrl)
          return (
            <li key={brand.name} className="flex justify-center">
              <Link href={`/shop?brand=${encodeURIComponent(brand.name)}`} className="group flex flex-col items-center gap-3 text-center">
                <span
                  className={`relative size-[clamp(80px,8vw,108px)] overflow-hidden rounded-full border border-card-border ring-navy ring-offset-4 transition-[box-shadow] group-hover:ring-2 ${logo ? 'bg-white' : 'bg-well'}`}
                >
                  {logo && (
                    <Image
                      src={logo}
                      alt=""
                      fill
                      sizes="108px"
                      className="object-contain p-[18%] transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.06]"
                    />
                  )}
                  {src && <Image src={src} alt="" fill sizes="108px" className="object-cover transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.06]" />}
                </span>
                <span>
                  <span className="block text-[13.5px] font-semibold text-ink group-hover:text-navy">{brand.name}</span>
                  <span className="text-[11.5px] text-ink-3">
                    {brand.productCount} {brand.productCount === 1 ? 'product' : 'products'}
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* ─── Product spotlights: the reference's big promo banners, made from real products ─── */

function Spotlights({ products, brands }: { products: StorefrontProduct[]; brands: StorefrontBrand[] }) {
  const picks = brands
    .map((brand) =>
      products.find((p) => p.brand === brand.name && p.imageUrl && p.description && p.variantCount > 1) ??
      products.find((p) => p.brand === brand.name && p.imageUrl && p.description),
    )
    .filter((p): p is StorefrontProduct => !!p)
    .slice(0, 2)
  if (picks.length < 2) return null

  return (
    <section className="grid gap-4 md:grid-cols-2" aria-label="Product spotlights">
      {picks.map((product, i) => {
        const src = productImage(product.imageUrl)
        const dark = i === 0
        return (
          <Link
            key={product.id}
            href={`/products/${product.id}`}
            className={`group grid min-h-[240px] overflow-hidden rounded-[var(--radius-panel)] sm:grid-cols-[1.1fr_1fr] ${
              dark ? 'bg-navy-deep text-on-navy' : 'border border-card-border bg-plate text-ink'
            }`}
          >
            <div className="flex flex-col justify-between gap-6 p-7 sm:p-9">
              <div>
                <p className={`text-[11.5px] font-semibold ${dark ? 'text-on-navy-2' : 'text-navy-700'}`}>{product.brand}</p>
                <h2 className="mt-2 text-[clamp(20px,2vw,25px)] font-semibold leading-[1.08] tracking-[-0.03em]">
                  {product.name}
                </h2>
                <p className={`mt-3 line-clamp-3 text-[13px] leading-relaxed ${dark ? 'text-on-navy-2' : 'text-ink-3'}`}>
                  {firstSentence(product.description)}
                </p>
              </div>
              <span className={`btn btn-sm w-fit ${dark ? 'btn-light' : 'btn-primary'}`}>
                View product
              </span>
            </div>
            {src && (
              <div className="relative min-h-[180px] bg-plate">
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 24vw, 100vw"
                  className="object-cover transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
                />
              </div>
            )}
          </Link>
        )
      })}
    </section>
  )
}

/* ─── Shared bits ─── */

function ProductGrid({ products, prices }: { products: StorefrontProduct[]; prices: PriceBook | null }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
      {products.map((product) => (
        <li key={product.id} className="flex">
          <ProductCard product={product} prices={prices} />
        </li>
      ))}
    </ul>
  )
}

function HomeSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading the store" className="flex flex-col gap-16">
      <div className="grid gap-4 lg:grid-cols-[1.85fr_1fr]">
        <div className="min-h-[380px] skeleton skeleton-dark rounded-[var(--radius-panel)]" />
        <div className="grid gap-4">
          <div className="min-h-[160px] skeleton rounded-[var(--radius-panel)]" />
          <div className="min-h-[160px] skeleton rounded-[var(--radius-panel)]" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="aspect-[3/4] skeleton rounded-[var(--radius-card)]" />
        ))}
      </div>
    </div>
  )
}

function Unavailable({ empty = false }: { empty?: boolean }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-24 text-center">
      <h1 className="text-[21px] font-semibold tracking-[-0.03em]">
        {empty ? 'No products yet' : 'The store is taking a moment'}
      </h1>
      <p className="text-[13.5px] text-ink-3">
        {empty
          ? 'Products will appear here as soon as they are published.'
          : 'We could not load the products just now. Please refresh the page in a minute.'}
      </p>
    </div>
  )
}

/** Up to `count` products, taking turns between brands so one brand does not fill the row. */
function roundRobin(products: StorefrontProduct[], count: number) {
  const groups = new Map<string, StorefrontProduct[]>()
  for (const product of products.filter((p) => p.imageUrl)) {
    const key = product.brand ?? ''
    groups.set(key, [...(groups.get(key) ?? []), product])
  }
  const queues = [...groups.values()].sort((a, b) => b.length - a.length)
  const picked: StorefrontProduct[] = []
  while (picked.length < count && queues.some((q) => q.length)) {
    for (const queue of queues) {
      const next = queue.shift()
      if (next) picked.push(next)
      if (picked.length === count) break
    }
  }
  return picked
}

function firstSentence(text: string | null) {
  if (!text) return ''
  const clean = text.replace(/\s+/g, ' ').trim()
  const match = clean.match(/^.{40,260}?[.!?](?=\s|$)/)
  return match ? match[0] : clean.slice(0, 220)
}

function listNames(names: string[]) {
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

function slug(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-')
}
