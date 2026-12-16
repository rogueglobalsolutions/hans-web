'use client' // Error boundaries must be Client Components

import './globals.css'

/**
 * Last-resort page when the root layout itself fails (header, footer, fonts). It replaces the whole
 * document, so it brings its own <html>, <body> and styles, and links back with plain <a> tags.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-plate">
        <title>Something went wrong · Hans Biomed Store</title>
        <main className="shell flex max-w-2xl flex-1 flex-col justify-center py-16">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-crimson">Hans Biomed Store</p>
          <h1 className="mt-3 text-[clamp(26px,3.6vw,38px)] font-semibold tracking-[-0.03em] text-ink">
            The store didn’t load
          </h1>
          <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed text-ink-2">
            Something went wrong on our side. Please try again in a moment. If you just paid, do not pay again: your
            order is saved.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" onClick={() => retry()} className="btn btn-primary">
              Try again
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- the app shell is down; a full reload is the point */}
            <a href="/" className="btn border border-navy bg-plate text-navy hover:bg-navy-wash">
              Home page
            </a>
          </div>
        </main>
      </body>
    </html>
  )
}
