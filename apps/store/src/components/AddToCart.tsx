'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { addToCart, addToCartQuietly, buyNow } from '@/app/actions/cart'
import { IconShield } from './icons'

export interface VariantOption {
  id: string
  label: string
  price: string | null
  /** Unit price as a number, for the line total. */
  amount: number | null
  inStock: boolean
}

export function AddToCart({
  productId,
  variants,
  inStock,
  basePrice,
  compareAt = null,
  currency = 'USD',
  canOrder = true,
  maxPerOrder = null,
}: {
  productId: string
  variants: VariantOption[]
  inStock: boolean
  /** Unit price when the product has no variants. */
  basePrice: number | null
  /** The pre-sale unit price, struck through when the chosen price is below it. */
  compareAt?: number | null
  currency?: string
  /** False for a general account: the buttons explain that only licensed professionals can buy. */
  canOrder?: boolean
  /** "Limit 2 kits per order": the most one order may hold, all options together; null = no limit. */
  maxPerOrder?: number | null
}) {
  const maxQty = Math.min(99, maxPerOrder ?? 99)
  const [limited, setLimited] = useState<string | null>(null)
  const [notice, setNotice] = useState(false)
  const firstAvailable = variants.find((v) => v.inStock) ?? variants[0]
  const [variantId, setVariantId] = useState(firstAvailable?.id ?? '')
  const [quantity, setQuantity] = useState(1)
  const [pending, startTransition] = useTransition()
  const [added, setAdded] = useState(false)
  const [buying, setBuying] = useState(false)
  const selected = variants.find((v) => v.id === variantId)
  const available = variants.length ? !!selected?.inStock : inStock
  const unit = variants.length ? (selected?.amount ?? null) : basePrice
  // Same style as the option chips: whole amounts without cents ($140), cents only when there are some.
  const money = (value: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(value)

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (!canOrder) {
      e.preventDefault()
      setNotice(true)
      return
    }
    // "Buy now" submits normally: its own formAction saves the line and opens checkout.
    if ((e.nativeEvent as SubmitEvent).submitter?.hasAttribute('data-buy-now')) {
      setBuying(true)
      return
    }
    e.preventDefault()
    if (pending) return
    const data = new FormData(e.currentTarget)
    setLimited(null)
    startTransition(async () => {
      const res = await addToCartQuietly(data)
      if (!res.ok) return
      // At the per-order limit nothing more goes in: say so instead of "Added".
      if (res.limited) {
        setLimited(res.limited)
        return
      }
      flyToCart()
      setAdded(true)
      window.setTimeout(() => setAdded(false), 2600)
    })
  }

  return (
    <form action={addToCart} onSubmit={onSubmit} className="flex flex-col gap-4">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="variantId" value={variantId} />
      <input type="hidden" name="quantity" value={quantity} />

      {/* The price follows the chosen option and quantity; re-keyed so each change ticks in. */}
      {unit != null ? (
        <div aria-live="polite">
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span key={`${variantId}:${quantity}`} className="tick text-[30px] font-semibold tabular-nums leading-none tracking-[-0.035em]">
              {money(unit * quantity)}
            </span>
            {compareAt != null && compareAt > unit && (
              <s className="text-[14px] tabular-nums text-ink-4">{money(compareAt * quantity)}</s>
            )}
          </p>
          <p className="mt-1.5 min-h-4 text-[12px] text-ink-3">
            {quantity > 1 ? `${money(unit)} each × ${quantity}` : selected ? selected.label : ''}
          </p>
        </div>
      ) : (
        <p className="text-[13.5px] text-ink-3">Price on request.</p>
      )}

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
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
            disabled={quantity >= maxQty}
            className="h-11 w-11 text-[16px] text-ink-2 hover:text-navy disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:text-ink-2"
          >
            +
          </button>
        </div>
        <button
          type="submit"
          disabled={!available || buying}
          className="btn flex-1 border border-navy bg-plate text-navy hover:bg-navy-wash disabled:cursor-not-allowed disabled:opacity-50"
        >
          {!available ? 'Out of stock' : pending ? 'Adding…' : added ? 'Added' : 'Add to cart'}
        </button>
      </div>
      {maxPerOrder != null && (
        <p className="-mt-1 text-[12px] font-medium text-ink-2">Limit {maxPerOrder} per order.</p>
      )}
      {available && (
        <button
          type="submit"
          data-buy-now
          formAction={buyNow}
          disabled={buying || pending}
          className="btn btn-primary h-11 w-full disabled:cursor-not-allowed disabled:opacity-60"
        >
          {buying ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Opening checkout…
            </>
          ) : (
            'Buy now'
          )}
        </button>
      )}
      <p className="min-h-5 text-[12px] text-ink-3" aria-live="polite">
        {added && (
          <span className="rise inline-flex items-center gap-2 text-good">
            Added to your cart.
            <Link href="/cart" className="font-semibold text-navy underline">
              View cart
            </Link>
          </span>
        )}
        {limited && !added && (
          <span className="rise inline-flex flex-wrap items-center gap-2 text-crimson-deep">
            {limited}
            <Link href="/cart" className="font-semibold text-navy underline">
              View cart
            </Link>
          </span>
        )}
      </p>
      <ProfessionalsOnly open={notice} onClose={() => setNotice(false)} />
    </form>
  )
}

/** Explains, in a modal, that ordering is for licensed medical professionals. */
function ProfessionalsOnly({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-labelledby="pro-only-title"
      className="pro-dialog m-auto w-[min(440px,calc(100vw-32px))] rounded-[24px] border border-card-border bg-plate p-0 text-ink shadow-[0_30px_80px_rgb(14_26_51/0.3)] backdrop:bg-navy-deep/45 backdrop:backdrop-blur-[2px]"
    >
      <div className="flex flex-col items-start gap-4 p-7">
        <span className="flex size-12 items-center justify-center rounded-[14px] bg-navy-tint text-navy">
          <IconShield width={24} height={24} />
        </span>
        <div>
          <h2 id="pro-only-title" className="text-[20px] font-semibold tracking-[-0.03em]">
            For licensed medical professionals only
          </h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-ink-3">
            Hans Biomed products can only be bought by licensed medical professionals with a verified professional account.
            Your account is a general account, so you can browse products and prices but not order.
          </p>
        </div>
        <div className="mt-2 grid w-full gap-3 sm:grid-cols-2">
          <button type="button" autoFocus onClick={onClose} className="btn btn-primary h-11 justify-center">
            OK, got it
          </button>
          <Link href="/contact" className="btn h-11 justify-center border border-rule-strong text-ink hover:bg-navy-wash">
            Contact us
          </Link>
        </div>
      </div>
    </dialog>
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
