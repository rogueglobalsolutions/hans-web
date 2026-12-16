'use client' // Error boundaries must be Client Components

import { useEffect } from 'react'
import Link from 'next/link'

/**
 * Shown when a page breaks while loading (for example the backend is down). The header and footer
 * stay, so the customer can still move around. Server errors arrive without their message in
 * production; the digest matches the server log line.
 */
export default function StoreError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  const digest = error instanceof Error && 'digest' in error ? String((error as Error & { digest?: string }).digest ?? '') : ''

  return (
    <main className="shell flex max-w-2xl flex-1 flex-col justify-center py-16 sm:py-24">
      <title>Something went wrong · Hans Biomed Store</title>
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-crimson">Something went wrong</p>
      <h1 className="mt-3 text-[clamp(26px,3.6vw,38px)] font-semibold tracking-[-0.03em] text-ink">
        This page didn’t load
      </h1>
      <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed text-ink-2">
        It’s on our side, not yours. Try again in a moment. Nothing in your cart was lost, and if you just paid, do
        not pay again: check My orders first.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={() => retry()} className="btn btn-primary">
          Try again
        </button>
        <Link href="/orders" className="btn border border-navy bg-plate text-navy hover:bg-navy-wash">
          My orders
        </Link>
        <Link href="/" className="btn border border-rule-strong bg-plate text-ink-2 hover:border-navy hover:text-navy">
          Home page
        </Link>
      </div>
      {digest && <p className="mt-10 text-[11.5px] text-ink-3">Reference: {digest}</p>}
    </main>
  )
}
