import Image from 'next/image'
import Link from 'next/link'
import { Suspense } from 'react'
import { getCurrentUser } from '@/lib/auth'
import { getStorefront } from '@/lib/catalog'
import { IconSearch, IconUser } from './icons'

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-card-border bg-plate/95 backdrop-blur-md">
      <div className="bg-navy-deep text-[12.5px] text-on-navy-2">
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

        <form action="/shop" role="search" className="relative ml-auto max-w-xl flex-1 sm:ml-0">
          <label htmlFor="site-search" className="sr-only">
            Search products
          </label>
          <input
            id="site-search"
            name="q"
            type="search"
            placeholder="Search products"
            className="h-11 w-full rounded-full border border-rule-strong bg-plate-2 pl-11 pr-24 text-[14px] text-ink outline-none transition-[box-shadow,border-color] placeholder:text-ink-4 focus:border-navy focus:bg-plate focus:shadow-[0_0_0_3px_var(--color-navy-tint)]"
          />
          <IconSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3" width={18} height={18} />
          <button type="submit" className="btn btn-primary btn-sm absolute right-1 top-1 h-9">
            Search
          </button>
        </form>

        <Suspense fallback={<span className="hidden w-24 sm:block" />}>
          <AccountLink />
        </Suspense>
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
      className="hidden shrink-0 items-center gap-2 rounded-full px-3 py-2 text-[14px] font-semibold text-ink-2 hover:bg-navy-wash hover:text-navy sm:inline-flex"
    >
      <span className="flex size-8 items-center justify-center rounded-full bg-navy-tint text-navy">
        <IconUser width={18} height={18} />
      </span>
      {label}
    </Link>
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
      <ul className="shell flex h-11 items-center gap-1 overflow-x-auto text-[13.5px] font-medium text-ink-2 [scrollbar-width:none]">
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
      </ul>
    </nav>
  )
}
