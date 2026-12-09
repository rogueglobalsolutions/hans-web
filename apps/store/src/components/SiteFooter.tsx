import Image from 'next/image'
import Link from 'next/link'
import { Suspense } from 'react'
import { getCurrentUser } from '@/lib/auth'
import { getStorefront } from '@/lib/catalog'
import { IconArrowRight } from './icons'

export function SiteFooter() {
  return (
    <footer className="mt-20">
      <Suspense fallback={null}>
        <SignInBand />
      </Suspense>
      <div className="border-t border-card-border bg-plate">
        <div className="shell grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
          <div className="max-w-sm">
            <Image src="/hans-logo.png" alt="Hans Biomed" width={110} height={52} className="h-11 w-auto" />
            <p className="mt-4 text-[14px] leading-relaxed text-ink-3">
              The Hans Biomed online store.
            </p>
          </div>
          <Suspense fallback={<div />}>
            <BrandLinks />
          </Suspense>
          <div>
            <h2 className="text-[13px] font-semibold text-ink">Account</h2>
            <ul className="mt-4 space-y-2.5 text-[14px] text-ink-3">
              <li>
                <Link href="/login" className="hover:text-navy hover:underline">
                  Sign in
                </Link>
              </li>
              <li>
                <Link href="/account" className="hover:text-navy hover:underline">
                  My account
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-navy hover:underline">
                  All products
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-rule">
          <p className="shell py-5 text-[12.5px] text-ink-4">© Hans Biomed. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}

async function BrandLinks() {
  let brands: { name: string; productCount: number }[] = []
  try {
    brands = (await getStorefront()).brands
  } catch {
    brands = []
  }
  if (!brands.length) return <div />
  return (
    <div>
      <h2 className="text-[13px] font-semibold text-ink">Shop by brand</h2>
      <ul className="mt-4 space-y-2.5 text-[14px] text-ink-3">
        {brands.map((brand) => (
          <li key={brand.name}>
            <Link href={`/shop?brand=${encodeURIComponent(brand.name)}`} className="hover:text-navy hover:underline">
              {brand.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The reference's newsletter band, made honest: there is no newsletter, but there is sign-in. */
async function SignInBand() {
  const user = await getCurrentUser()
  if (user) return null
  return (
    <div className="shell mb-14">
      <div className="flex flex-col items-start justify-between gap-6 rounded-[var(--radius-panel)] bg-navy px-8 py-10 text-on-navy sm:flex-row sm:items-center sm:px-12">
        <div>
          <h2 className="text-[clamp(22px,2.4vw,30px)] font-semibold leading-tight tracking-[-0.03em]">
            Ordering for your practice?
          </h2>
          <p className="mt-2 max-w-xl text-[15px] text-on-navy-2">
            Sign in with your Hans Biomed account to see prices and place orders.
          </p>
        </div>
        <Link href="/login" className="btn btn-light">
          Sign in
          <IconArrowRight width={18} height={18} />
        </Link>
      </div>
    </div>
  )
}
