import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

// Public address of the store, for canonical links and share previews. Set STORE_URL in production.
function storeUrl(): URL {
  try {
    return new URL(process.env.STORE_URL ?? 'http://localhost:3000')
  } catch {
    return new URL('http://localhost:3000')
  }
}

export const metadata: Metadata = {
  metadataBase: storeUrl(),
  title: { default: 'Hans Biomed Store', template: '%s · Hans Biomed Store' },
  description: 'Shop Hans Biomed products online: MINT threads and cannulas, klardie skincare, and more.',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only z-50 rounded-full bg-navy px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        {/* Sign-in, sign-up and password reset are full-screen pages with their own frame: their
            <main class="auth-page"> hides .site-chrome through CSS (globals.css), so the layout
            needs no runtime pathname and the header is part of the prerendered shell. */}
        <div className="site-chrome contents">
          <SiteHeader />
        </div>
        <div id="main" className="flex flex-1 flex-col">
          {children}
        </div>
        <div className="site-chrome contents">
          <SiteFooter />
        </div>
      </body>
    </html>
  )
}
