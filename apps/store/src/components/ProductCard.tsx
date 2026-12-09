import Image from 'next/image'
import Link from 'next/link'
import type { StorefrontProduct } from '@hans/shared'
import { formatMoney, productImage, type PriceBook } from '@/lib/catalog'
import { IconLock, IconShield } from './icons'
import { Morph } from './Morph'

export function ProductCard({
  product,
  prices,
  priority = false,
  morph = false,
}: {
  product: StorefrontProduct
  /** null for a guest: prices show only after sign-in. */
  prices: PriceBook | null
  priority?: boolean
  /** Name the photo so it morphs into the product page. Only where each product shows once. */
  morph?: boolean
}) {
  const src = productImage(product.imageUrl)
  const href = `/products/${product.id}`

  return (
    <article className="reveal group relative flex w-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-card-border bg-plate shadow-[var(--shadow-card)] transition-shadow duration-300 hover:shadow-[var(--shadow-lift)]">
      <Morph id={morph ? product.id : null}>
      <div className="relative aspect-[5/4] overflow-hidden bg-well">
        {src ? (
          <Image
            src={src}
            alt=""
            fill
            priority={priority}
            sizes="(min-width: 1280px) 300px, (min-width: 768px) 30vw, 50vw"
            className="object-cover transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.035]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm font-semibold text-ink-4">
            {product.brand ?? 'Hans Biomed'}
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.onSale && product.discountPercent != null && (
            <span className="chip bg-crimson text-white">−{product.discountPercent}%</span>
          )}
          {!product.inStock && <span className="chip bg-plate text-ink-3 shadow-[var(--shadow-card)]">Out of stock</span>}
        </div>
      </div>
      </Morph>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="text-[11px] font-semibold text-navy-700">{product.brand}</p>
        <h3 className="text-[13.5px] font-semibold leading-snug text-ink">
          <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
            {product.name}
          </Link>
        </h3>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-ink-3">
          {product.variantCount > 1 && <span>{product.variantCount} options</span>}
          {product.fdaCleared && (
            <span className="inline-flex items-center gap-1 text-good">
              <IconShield width={14} height={14} />
              FDA cleared
            </span>
          )}
        </div>
        <div className="mt-auto pt-3">
          <Price productId={product.id} prices={prices} />
        </div>
      </div>
    </article>
  )
}

function Price({ productId, prices }: { productId: string; prices: PriceBook | null }) {
  if (!prices) {
    return (
      <span className="relative z-10 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-ink-3">
        <IconLock width={15} height={15} />
        <Link href="/login" className="hover:text-navy hover:underline">
          Sign in for price
        </Link>
      </span>
    )
  }
  const price = prices.get(productId)
  if (!price || price.min == null) return <span className="text-[11.5px] text-ink-4">Price on request</span>
  const ranged = price.max != null && price.max !== price.min
  return (
    <p className="flex items-baseline gap-2">
      <span className="text-[15.5px] font-semibold tabular-nums tracking-tight text-ink">
        {ranged && <span className="mr-1 text-[11.5px] font-medium text-ink-3">From</span>}
        {formatMoney(price.min, price.currency)}
      </span>
      {price.compareAtPrice != null && price.price != null && price.compareAtPrice > price.price && (
        <s className="text-[11.5px] tabular-nums text-ink-4">{formatMoney(price.compareAtPrice, price.currency)}</s>
      )}
    </p>
  )
}
