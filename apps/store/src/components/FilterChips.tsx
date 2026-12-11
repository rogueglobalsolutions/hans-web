'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'

export interface Chip {
  href: string
  label: string
  count?: number
  active: boolean
}

/**
 * Brand filter. A tapped chip turns active at once (colour eases over) while the filtered list
 * loads; meanwhile the nav carries data-pending, which dims the product grid (see globals.css).
 * The page re-keys this component per filter, so the pending state ends with the navigation.
 * On narrow screens the active chip is scrolled into view.
 */
export function FilterChips({ chips, label }: { chips: Chip[]; label: string }) {
  const [pending, setPending] = useState<string | null>(null)
  const nav = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const el = nav.current?.querySelector<HTMLElement>('[aria-current="page"]')
    if (el && nav.current && nav.current.scrollWidth > nav.current.clientWidth) {
      nav.current.scrollLeft = el.offsetLeft - (nav.current.clientWidth - el.offsetWidth) / 2
    }
  }, [])

  return (
    <nav ref={nav} aria-label={label} data-pending={pending ? '' : undefined} className="filter-chips -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
      {chips.map((chip) => {
        const on = pending ? chip.href === pending : chip.active
        return (
          <Link
            key={chip.href}
            href={chip.href}
            aria-current={chip.active ? 'page' : undefined}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || chip.active) return
              setPending(chip.href)
            }}
            className={`filter-chip whitespace-nowrap rounded-full px-4 py-2 text-[12px] font-semibold ${
              on ? 'bg-navy text-on-navy' : 'bg-plate text-ink-2 shadow-[var(--shadow-card)] hover:bg-navy-wash hover:text-navy'
            }`}
          >
            {chip.label}
            {chip.count != null && <span className={`ml-1 ${on ? 'text-on-navy-2' : 'text-ink-4'}`}>{chip.count}</span>}
          </Link>
        )
      })}
    </nav>
  )
}
