'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { addToCart } from '@/app/actions/cart'
import { IconCart } from './icons'

export interface VariantOption {
  id: string
  label: string
  price: string | null
  inStock: boolean
}

export function AddToCart({ productId, variants, inStock }: { productId: string; variants: VariantOption[]; inStock: boolean }) {
  const firstAvailable = variants.find((v) => v.inStock) ?? variants[0]
  const [variantId, setVariantId] = useState(firstAvailable?.id ?? '')
  const [quantity, setQuantity] = useState(1)
  const [pending, startTransition] = useTransition()
  const [added, setAdded] = useState(false)
  const selected = variants.find((v) => v.id === variantId)
  const available = variants.length ? !!selected?.inStock : inStock

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (pending) return
    const data = new FormData(e.currentTarget)
    data.set('quiet', '1')
    flyToCart()
    startTransition(async () => {
      await addToCart(data)
      setAdded(true)
      window.setTimeout(() => setAdded(false), 2600)
    })
  }

  return (
    <form action={addToCart} onSubmit={onSubmit} className="flex flex-col gap-4">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="variantId" value={variantId} />
      <input type="hidden" name="quantity" value={quantity} />

      {variants.length > 1 && (
        <fieldset>
          <legend className="text-[12.5px] font-semibold text-ink">Option</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVariantId(v.id)}
                aria-pressed={v.id === variantId}
                disabled={!v.inStock}
                className={`rounded-full border px-3.5 py-1.5 text-[12px] transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  v.id === variantId ? 'border-navy bg-navy text-white' : 'border-rule-strong bg-plate text-ink-2 hover:border-navy'
                }`}
              >
                {v.label}
                {v.price && <span className="ml-2 opacity-80">{v.price}</span>}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex items-center gap-3">
        <div className="inline-flex h-11 items-center rounded-full border border-rule-strong bg-plate">
          <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="h-11 w-11 text-[16px] text-ink-2 hover:text-navy">
            −
          </button>
          <span className="w-8 text-center text-[13.5px] font-semibold tabular-nums" aria-live="polite">
            {quantity}
          </span>
          <button type="button" aria-label="Increase quantity" onClick={() => setQuantity((q) => Math.min(99, q + 1))} className="h-11 w-11 text-[16px] text-ink-2 hover:text-navy">
            +
          </button>
        </div>
        <button type="submit" disabled={!available} className="btn btn-primary flex-1 disabled:cursor-not-allowed disabled:opacity-50">
          <IconCart width={18} height={18} />
          {!available ? 'Out of stock' : pending ? 'Adding…' : added ? 'Added' : 'Add to cart'}
        </button>
      </div>
      <p className="min-h-5 text-[12px] text-ink-3" aria-live="polite">
        {added && (
          <span className="rise inline-flex items-center gap-2 text-good">
            Added to your cart.
            <Link href="/cart" className="font-semibold text-navy underline">
              View cart
            </Link>
          </span>
        )}
      </p>
    </form>
  )
}

/** The product photo shrinks into the Cart icon. Skipped for reduced motion or when either end is missing. */
function flyToCart() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const source = document.querySelector<HTMLElement>('[data-fly-source]')
  const target = document.querySelector<SVGElement>('[data-cart-icon]')
  const img = source?.querySelector('img')
  if (!source || !target || !img) return
  const from = source.getBoundingClientRect()
  const to = target.getBoundingClientRect()
  const size = Math.min(from.width, from.height, 220)
  const ghost = document.createElement('div')
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${from.left + from.width / 2 - size / 2}px`,
    top: `${from.top + from.height / 2 - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: '18px',
    backgroundImage: `url("${img.currentSrc || img.src}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    boxShadow: '0 12px 32px rgb(14 26 51 / 0.25)',
    pointerEvents: 'none',
    zIndex: '60',
  })
  document.body.appendChild(ghost)
  const dx = to.left + to.width / 2 - (from.left + from.width / 2)
  const dy = to.top + to.height / 2 - (from.top + from.height / 2)
  const anim = ghost.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 1, borderRadius: '18px' },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.35 - 40}px) scale(0.45)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.08)`, opacity: 0.2, borderRadius: '50%' },
    ],
    { duration: 720, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
  )
  anim.onfinish = () => ghost.remove()
  anim.oncancel = () => ghost.remove()
}
