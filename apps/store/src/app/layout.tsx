import type { Metadata } from 'next'
import Link from 'next/link'
import { Geist } from 'next/font/google'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: { default: 'Hans Biomed Store', template: '%s · Hans Biomed Store' },
  description: 'Shop Hans Biomed products online.',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="border-b border-neutral-200">
          <nav className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-4">
            <Link href="/" className="font-semibold">
              Hans Biomed
            </Link>
            <Link href="/account" className="text-sm">
              Account
            </Link>
          </nav>
        </header>
        {children}
      </body>
    </html>
  )
}
