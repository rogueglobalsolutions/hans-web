import Image from 'next/image'
import { campaign } from '@/lib/campaign'
import Link from 'next/link'
import { Suspense } from 'react'
import { getCurrentUser } from '@/lib/auth'
import { getStorefront } from '@/lib/catalog'

export function SiteFooter() {
  return (
    <footer className="mt-20">
      <Suspense fallback={null}>
        <SignInBand />
      </Suspense>
      <div className="bg-navy-deep text-on-navy">
        <div className="shell grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1fr]">
          <div className="max-w-sm">
            <span className="inline-block rounded-[12px] bg-plate px-3 py-2">
              <Image src="/hans-logo.png" alt="Hans Biomed" width={110} height={52} className="h-9 w-auto" />
            </span>
            <p className="mt-4 text-[12.5px] leading-relaxed text-on-navy-2">The Hans Biomed online store.</p>
          </div>
          <FooterColumn title="Company" links={[['About us', '/about'], ['Contact', '/contact']]} />
          <FooterColumn
            title="Customer support"
            links={[['Shipping information', '/shipping'], ['Returns and refunds', '/returns'], ['My orders', '/orders'], ['My account', '/account']]}
          />
          <Suspense fallback={<div />}>
            <BrandLinks />
          </Suspense>
          <FooterColumn title="Legal" links={[['Terms and conditions', '/terms'], ['Privacy policy', '/privacy']]} />
        </div>
        <div className="border-t border-white/10">
          <p className="shell py-5 text-[11.5px] text-on-navy-2">© Hans Biomed. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}

function FooterColumn({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h2 className="text-[13px] font-semibold text-on-navy">{title}</h2>
      <ul className="mt-4 space-y-2.5 text-[12.5px] text-on-navy-2">
        {links.map(([label, href]) => (
          <li key={href}>
            <Link href={href} className="hover:text-white hover:underline">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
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
      <h2 className="text-[13px] font-semibold text-on-navy">Shop by brand</h2>
      <ul className="mt-4 space-y-2.5 text-[13px] text-on-navy-2">
        {brands.map((brand) => (
          <li key={brand.name}>
            <Link href={`/shop?brand=${encodeURIComponent(brand.name)}`} className="hover:text-white hover:underline">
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
      <div className="relative isolate flex flex-col items-start justify-between gap-6 overflow-hidden rounded-[var(--radius-panel)] bg-navy px-8 py-10 text-on-navy sm:flex-row sm:items-center sm:px-12">
        <Image src={campaign.kit} alt="" fill placeholder="blur" sizes="(min-width: 1200px) 1136px, 100vw" className="-z-20 scale-110 object-cover object-[50%_75%] blur-[6px]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy from-25% to-navy/75" />
        <div>
          <h2 className="text-[clamp(18px,2vw,23px)] font-semibold leading-tight tracking-[-0.03em]">
            Ordering for your practice?
          </h2>
          <p className="mt-2 max-w-xl text-[13.5px] text-on-navy-2">
            Sign in with your Hans Biomed account to see prices and place orders.
          </p>
        </div>
        <Link href="/login" className="btn btn-light">
          Sign in
        </Link>
      </div>
    </div>
  )
}
