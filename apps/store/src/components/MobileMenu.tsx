'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { logout } from '@/app/actions/auth'

interface MenuUser {
  firstName: string
}

/**
 * Phone-width navigation. The header hides Cart and Account below the `sm` breakpoint, so this
 * menu carries them. The panel drops from under the header over a dimmed page; it closes on a
 * link, Escape, a tap outside, or when the page widens past the breakpoint. Closing is quicker
 * than opening.
 */
export function MobileMenu({ user, cartCount }: { user: MenuUser | null; cartCount: number }) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const pathname = usePathname()

  // A navigation closes the menu.
  const [lastPath, setLastPath] = useState(pathname)
  if (pathname !== lastPath) {
    setLastPath(pathname)
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    panel.current?.querySelector<HTMLElement>('a, button')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    const wide = window.matchMedia('(min-width: 640px)')
    const onWide = () => wide.matches && setOpen(false)
    document.addEventListener('keydown', onKey)
    wide.addEventListener('change', onWide)
    return () => {
      document.removeEventListener('keydown', onKey)
      wide.removeEventListener('change', onWide)
    }
  }, [open])

  const item = 'flex h-12 items-center justify-between rounded-[12px] px-4 text-[14px] font-semibold text-ink hover:bg-navy-wash active:bg-navy-tint'

  return (
    <div className="sm:hidden">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="btn btn-sm relative border border-rule-strong bg-plate text-ink-2"
      >
        {open ? 'Close' : 'Menu'}
        {!open && cartCount > 0 && (
          <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-crimson px-1 text-[10.5px] font-bold text-white">
            {cartCount}
          </span>
        )}
      </button>

      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        // The header's backdrop blur makes it the containing block for `fixed`, so the scrim hangs
        // below the header at full screen height instead.
        className={`menu-scrim absolute inset-x-0 top-full h-[100dvh] bg-ink/25 ${open ? 'is-open' : ''}`}
      />
      <div
        ref={panel}
        id={panelId}
        inert={!open}
        className={`menu-panel absolute inset-x-0 top-full border-b border-card-border bg-plate shadow-[var(--shadow-lift)] ${open ? 'is-open' : ''}`}
      >
        <nav aria-label="Menu" className="shell flex flex-col gap-1 py-3">
          {user ? (
            <>
              <p className="px-4 pb-1 pt-2 text-[12px] text-ink-3">Signed in as {user.firstName}</p>
              <Link href="/cart" className={item}>
                Cart
                {cartCount > 0 && <span className="chip bg-crimson text-white">{cartCount}</span>}
              </Link>
              <Link href="/orders" className={item}>
                My orders
              </Link>
              <Link href="/account" className={item}>
                My account
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className={item}>
                Sign in
              </Link>
              <Link href="/register" className={item}>
                Create an account
              </Link>
            </>
          )}
          <div className="my-2 border-t border-rule" />
          <Link href="/shop" className={item}>
            All products
          </Link>
          <Link href="/about" className={item}>
            About us
          </Link>
          <Link href="/contact" className={item}>
            Contact
          </Link>
          {user && (
            <form action={logout} className="mt-2 px-4 pb-2">
              <button type="submit" className="btn w-full border border-rule-strong bg-plate text-ink-2 hover:border-crimson hover:text-crimson-deep">
                Sign out
              </button>
            </form>
          )}
        </nav>
      </div>
    </div>
  )
}
