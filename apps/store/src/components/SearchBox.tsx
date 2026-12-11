'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { IconSearch } from './icons'

interface Suggestion {
  id: string
  name: string
  brand: string | null
  image: string | null
  price: string | null
  inStock: boolean
}

export function SearchBox() {
  const router = useRouter()
  const listId = useId()
  const [q, setQ] = useState('')
  const [items, setItems] = useState<Suggestion[]>([])
  const [total, setTotal] = useState(0)
  const [signedIn, setSignedIn] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [loading, setLoading] = useState(false)
  const box = useRef<HTMLFormElement>(null)
  const seq = useRef(0)

  const trimmed = q.trim()

  useEffect(() => {
    if (!trimmed) return
    const mine = ++seq.current
    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/suggest?q=${encodeURIComponent(trimmed)}`)
        const data = (await res.json()) as { items: Suggestion[]; total: number; signedIn?: boolean }
        if (mine !== seq.current) return
        setItems(data.items)
        setTotal(data.total)
        setSignedIn(!!data.signedIn)
        setActive(-1)
      } catch {
        if (mine === seq.current) setItems([])
      } finally {
        if (mine === seq.current) setLoading(false)
      }
    }, 160)
    return () => clearTimeout(timer)
  }, [trimmed])

  useEffect(() => {
    const away = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', away)
    return () => document.removeEventListener('mousedown', away)
  }, [])

  const show = open && !!trimmed
  const go = (href: string) => {
    setOpen(false)
    router.push(href)
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      setOpen(false)
      return
    }
    if (!show || !items.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => (a + 1) % items.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => (a <= 0 ? items.length - 1 : a - 1))
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault()
      go(`/products/${items[active].id}`)
    }
  }

  return (
    <form
      ref={box}
      action="/shop"
      role="search"
      className="relative min-w-0 flex-1"
      onSubmit={() => setOpen(false)}
    >
      <label htmlFor="site-search" className="sr-only">
        Search products
      </label>
      <input
        id="site-search"
        name="q"
        type="search"
        autoComplete="off"
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        role="combobox"
        aria-expanded={show}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        placeholder="Search products"
        enterKeyHint="search"
        className="h-11 w-full rounded-full border border-rule-strong bg-plate-2 pl-11 pr-4 text-[14px] sm:pr-24 text-ink outline-none transition-[box-shadow,border-color] placeholder:text-ink-4 focus:border-navy focus:bg-plate focus:shadow-[0_0_0_3px_var(--color-navy-tint)]"
      />
      <IconSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3" width={18} height={18} />
      {/* On phones the keyboard's Search key submits, so the field keeps its width. */}
      <button type="submit" className="btn btn-primary btn-sm absolute right-1 top-1 hidden h-9 sm:inline-flex">
        Search
      </button>

      {show && (
        <div className="suggest-panel absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-[var(--radius-card)] border border-card-border bg-plate shadow-[var(--shadow-lift)]">
          {items.length > 0 ? (
            <>
              {/* Re-keyed per result set, so new results fade in as the query changes; the
                  previous results dim while the next search runs. */}
              <ul
                key={items.map((p) => p.id).join(',')}
                id={listId}
                role="listbox"
                aria-label="Suggestions"
                aria-busy={loading}
                className={`max-h-[460px] overflow-y-auto p-2 transition-opacity duration-200 ${loading ? 'opacity-55' : ''}`}
              >
                {items.map((p, i) => (
                  <li
                    key={p.id}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === active}
                    className="suggest-item"
                    style={{ '--i': Math.min(i, 5) } as React.CSSProperties}
                  >
                    <button
                      type="button"
                      onMouseEnter={() => setActive(i)}
                      onClick={() => go(`/products/${p.id}`)}
                      className={`flex w-full items-center gap-3 rounded-[10px] p-2 text-left ${i === active ? 'bg-navy-wash' : ''}`}
                    >
                      <span className="relative size-14 shrink-0 overflow-hidden rounded-[10px] bg-well">
                        {p.image && <Image src={p.image} alt="" fill sizes="56px" className="object-cover" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-semibold text-ink">{p.name}</span>
                        <span className="block truncate text-[11.5px] text-ink-3">
                          {p.brand}
                          {!p.inStock && ' · Out of stock'}
                        </span>
                      </span>
                      <span className="shrink-0 text-[12.5px] font-semibold tabular-nums text-ink">
                        {p.price ?? (signedIn ? '' : <span className="text-[11px] font-medium text-ink-4">Sign in for price</span>)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => go(`/shop?q=${encodeURIComponent(trimmed)}`)}
                className="w-full border-t border-rule px-4 py-3 text-left text-[12px] font-semibold text-navy hover:bg-navy-wash"
              >
                See all {total} {total === 1 ? 'result' : 'results'} for “{trimmed}”
              </button>
            </>
          ) : (
            <p id={listId} className="px-4 py-5 text-[12.5px] text-ink-3" aria-live="polite">
              {loading ? 'Searching…' : `No products match “${trimmed}”.`}
            </p>
          )}
        </div>
      )}
    </form>
  )
}
