import Image from 'next/image'
import Link from 'next/link'
import { Suspense } from 'react'
import { getCurrentUser } from '@/lib/auth'
import { getCart, lineKey, type CartLine } from '@/lib/cart'
import { formatMoney, getCommerceItems, getStorefront, productImage } from '@/lib/catalog'
import { IconCart, IconUser } from './icons'
import { MobileMenu } from './MobileMenu'
import { SearchBox } from './SearchBox'

export function SiteHeader() {
  return (
    <header className="header-shadow sticky top-0 z-40 border-b border-card-border bg-plate/95 backdrop-blur-md">
      <div className="bg-navy-deep text-[11.5px] text-on-navy-2">
        <div className="shell flex h-9 items-center justify-between gap-4">
          <p className="truncate">Hans Biomed products for aesthetic practice</p>
          <Suspense fallback={<span className="hidden sm:inline">&nbsp;</span>}>
            <PriceNote />
          </Suspense>
        </div>
      </div>

      <div className="shell flex h-[72px] items-center gap-4 sm:gap-8">
        <Link href="/" className="shrink-0" aria-label="Hans Biomed store home">
          <Image src="/hans-logo.png" alt="Hans Biomed" width={110} height={52} priority className="h-10 w-auto" />
        </Link>

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <SearchBox />

          <Suspense fallback={<span className="hidden w-20 sm:block" />}>
            <CartLink />
          </Suspense>

          <Suspense fallback={<span className="hidden w-24 sm:block" />}>
            <AccountLink />
          </Suspense>

          <Suspense fallback={<span className="w-[68px] shrink-0 sm:hidden" />}>
            <PhoneMenu />
          </Suspense>
        </div>
      </div>

      <Suspense fallback={<div className="h-11 border-t border-rule" />}>
        <BrandNav />
      </Suspense>
    </header>
  )
}

async function PriceNote() {
  const user = await getCurrentUser()
  if (user) return <p className="hidden shrink-0 sm:block">Signed in · prices shown</p>
  return (
    <Link href="/login" className="hidden shrink-0 font-semibold text-on-navy hover:underline sm:block">
      Sign in to see prices and order
    </Link>
  )
}

async function AccountLink() {
  const user = await getCurrentUser()
  const label = user ? user.fullName.split(' ')[0] : 'Sign in'
  return (
    <Link
      href={user ? '/account' : '/login'}
      className="hidden shrink-0 items-center gap-2 rounded-full px-3 py-2 text-[12.5px] font-semibold text-ink-2 hover:bg-navy-wash hover:text-navy sm:inline-flex"
    >
      <span className="flex size-8 items-center justify-center rounded-full bg-navy-tint text-navy">
        <IconUser width={18} height={18} />
      </span>
      {label}
    </Link>
  )
}

/** Cart and account for phone widths, where the two links above are hidden. */
async function PhoneMenu() {
  const [user, lines] = await Promise.all([getCurrentUser(), getCart()])
  const count = user ? lines.reduce((sum, l) => sum + l.q, 0) : 0
  return (
    <MobileMenu
      user={user ? { firstName: user.fullName.split(' ')[0] } : null}
      cartCount={count}
    />
  )
}

const PREVIEW_LINES = 4

async function CartLink() {
  const [user, lines] = await Promise.all([getCurrentUser(), getCart()])
  // A guest has no cart to speak of, so a cookie left behind never shows as a count.
  const count = user ? lines.reduce((sum, l) => sum + l.q, 0) : 0
  return (
    <div className="group/cart relative hidden shrink-0 sm:block">
      <Link
        href="/cart"
        className="relative inline-flex items-center gap-2 rounded-full px-3 py-2 text-[12.5px] font-semibold text-ink-2 hover:bg-navy-wash hover:text-navy group-hover/cart:bg-navy-wash group-hover/cart:text-navy"
      >
        <IconCart data-cart-icon width={20} height={20} />
        Cart
        {count > 0 && (
          <span key={count} className="pop flex h-5 min-w-5 items-center justify-center rounded-full bg-crimson px-1.5 text-[11px] font-bold text-white">
            {count}
          </span>
        )}
      </Link>

      {/* Opens on hover (after 100ms, so a pointer passing by does not flash it) or keyboard focus at once.
          It stays 150ms after the pointer leaves and closes faster than it opens; the top padding
          bridges the gap so the pointer can reach it. */}
      <div
        id="cart-preview"
        className="invisible absolute right-0 top-full z-50 w-[340px] pt-2 opacity-0 transition-[opacity,visibility,translate] delay-150 duration-150 ease-[var(--ease-out-expo)] [translate:0_-6px] group-focus-within/cart:delay-0 group-hover/cart:delay-100 group-hover/cart:duration-200 group-focus-within/cart:visible group-focus-within/cart:opacity-100 group-focus-within/cart:[translate:0_0] group-hover/cart:visible group-hover/cart:opacity-100 group-hover/cart:[translate:0_0]"
      >
        <div className="overflow-hidden rounded-[var(--radius-card)] border border-card-border bg-plate shadow-[var(--shadow-lift)]">
          {!user ? (
            <PreviewNote text="Sign in to see prices and use your cart." href="/login" action="Sign in" />
          ) : !lines.length ? (
            <PreviewNote text="Your cart is empty." href="/shop" action="Browse products" />
          ) : (
            <CartPreview lines={lines} count={count} canOrder={user.role === 'MED'} />
          )}
        </div>
      </div>
    </div>
  )
}

function PreviewNote({ text, href, action }: { text: string; href: string; action: string }) {
  return (
    <div className="flex flex-col items-center gap-3 px-5 py-6 text-center">
      <p className="text-[12.5px] text-ink-2">{text}</p>
      <Link href={href} className="btn btn-primary btn-sm">
        {action}
      </Link>
    </div>
  )
}

async function CartPreview({ lines, count, canOrder }: { lines: CartLine[]; count: number; canOrder: boolean }) {
  const [storefront, items] = await Promise.all([getStorefront().catch(() => null), getCommerceItems()])
  const rows = lines.map((line) => {
    const product = storefront?.products.find((p) => p.id === line.p)
    const item = items?.get(line.p)
    const variant = item?.variants.find((v) => v.id === line.v)
    const unit = variant?.price ?? item?.price ?? null
    return { line, product, variant, unit }
  })
  const subtotal = rows.reduce((sum, r) => sum + (r.unit ?? 0) * r.line.q, 0)
  const hidden = rows.length - PREVIEW_LINES

  return (
    <>
      <p className="border-b border-rule px-4 py-3 text-[12px] font-semibold text-ink">
        {count} {count === 1 ? 'item' : 'items'} in your cart
      </p>
      <ul className="max-h-[320px] overflow-y-auto p-2">
        {rows.slice(0, PREVIEW_LINES).map(({ line, product, variant, unit }) => {
          const src = productImage(product?.imageUrl)
          return (
            <li key={lineKey(line)}>
              <Link href={`/products/${line.p}`} className="flex items-center gap-3 rounded-[10px] p-2 hover:bg-navy-wash">
                <span className="relative size-12 shrink-0 overflow-hidden rounded-[8px] bg-well">
                  {src && <Image src={src} alt="" fill sizes="48px" className="object-cover" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-semibold text-ink">
                    {product?.name ?? 'Product no longer available'}
                  </span>
                  <span className="block truncate text-[11.5px] text-ink-3">
                    {variant ? `${variant.label} · ` : ''}Qty {line.q}
                  </span>
                </span>
                {unit != null && (
                  <span className="shrink-0 text-[12.5px] font-semibold tabular-nums text-ink">{formatMoney(unit * line.q)}</span>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
      {hidden > 0 && (
        <p className="px-4 pb-2 text-[11.5px] text-ink-3">
          and {hidden} more {hidden === 1 ? 'product' : 'products'}
        </p>
      )}
      <div className="border-t border-rule px-4 py-3">
        <p className="flex items-center justify-between text-[13px]">
          <span className="text-ink-2">Subtotal</span>
          <span className="font-semibold tabular-nums">{formatMoney(subtotal)}</span>
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link href="/cart" className={`btn btn-sm justify-center border border-rule-strong text-ink hover:bg-navy-wash ${canOrder ? '' : 'col-span-2'}`}>
            View cart
          </Link>
          {canOrder && (
            <Link href="/checkout" className="btn btn-primary btn-sm justify-center">
              Checkout
            </Link>
          )}
        </div>
      </div>
    </>
  )
}

async function BrandNav() {
  let brands: { name: string }[] = []
  try {
    brands = (await getStorefront()).brands
  } catch {
    brands = []
  }
  return (
    <nav aria-label="Brands" className="border-t border-rule">
      <ul className="shell flex h-11 items-center gap-1 overflow-x-auto text-[12px] font-medium text-ink-2 [scrollbar-width:none]">
        <li>
          <Link href="/shop" className="whitespace-nowrap rounded-full px-3 py-1.5 hover:bg-navy-wash hover:text-navy">
            All products
          </Link>
        </li>
        {brands.map((brand) => (
          <li key={brand.name}>
            <Link
              href={`/shop?brand=${encodeURIComponent(brand.name)}`}
              className="whitespace-nowrap rounded-full px-3 py-1.5 hover:bg-navy-wash hover:text-navy"
            >
              {brand.name}
            </Link>
          </li>
        ))}
        <li className="ml-auto hidden shrink-0 sm:block">
          <Link href="/about" className="whitespace-nowrap rounded-full px-3 py-1.5 hover:bg-navy-wash hover:text-navy">
            About us
          </Link>
          <Link href="/contact" className="whitespace-nowrap rounded-full px-3 py-1.5 hover:bg-navy-wash hover:text-navy">
            Contact
          </Link>
        </li>
      </ul>
    </nav>
  )
}
