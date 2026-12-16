import type { Metadata } from 'next'
import Link from 'next/link'

// Shown for any address the store has no page for, and for notFound() (e.g. a removed product).
// Next adds the noindex tag itself. Kept as a Server Component: it ships with every page.
export const metadata: Metadata = { title: 'Page not found' }

export default function NotFound() {
  return (
    <main className="shell flex max-w-2xl flex-1 flex-col justify-center py-16 sm:py-24">
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-crimson">Error 404</p>
      <h1 className="mt-3 text-[clamp(26px,3.6vw,38px)] font-semibold tracking-[-0.03em] text-ink">
        We can’t find that page
      </h1>
      <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed text-ink-2">
        The link may be old, or the product may no longer be sold. Everything we carry is in the shop, and your
        orders are under My account.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/shop" className="btn btn-primary">
          Browse the shop
        </Link>
        <Link href="/" className="btn border border-navy bg-plate text-navy hover:bg-navy-wash">
          Go to the home page
        </Link>
      </div>
      <p className="mt-10 text-[12.5px] text-ink-3">
        Still stuck?{' '}
        <Link href="/contact" className="font-medium text-navy hover:underline">
          Contact us
        </Link>{' '}
        and tell us what you were looking for.
      </p>
    </main>
  )
}
