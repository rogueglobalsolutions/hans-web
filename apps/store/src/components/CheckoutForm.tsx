'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { saveAddress } from '@/app/actions/addresses'
import { AddressFieldset, AddressLines } from '@/components/AddressFieldset'
import { emptyAddress, isComplete, MAX_SAVED_ADDRESSES, toFields, type AddressFields, type SavedAddress } from '@/lib/addresses'
import type { CheckoutMode } from '@/lib/cart'
import { loadStripe } from '@stripe/stripe-js'
import { CardElement, Elements, useElements, useStripe } from '@stripe/react-stripe-js'
import {
  createIntent,
  discardIntent,
  finalizeOrder,
  quoteOrder,
  type CheckoutInput,
  type Quote,
  type ShippingMethod,
} from '@/app/actions/checkout'

export interface Profile {
  customerName: string
  creditBalance: number
  /** The sign-up address: the default delivery address. */
  address: AddressFields
  /** Extra addresses the customer saved. */
  saved: SavedAddress[]
}

const money = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)

/** Which address the order ships to: the sign-up one, a saved one (its id), or one typed here. */
type ShipChoice = 'registered' | 'new' | string

/** One line of what is being bought, shown in the summary so the customer sees what they pay for. */
export interface CheckoutItem {
  key: string
  name: string
  variant: string | null
  quantity: number
  image: string | null
  lineTotal: number | null
}

export function CheckoutForm({
  profile,
  publishableKey,
  items,
  mode,
}: {
  profile: Profile
  publishableKey: string
  items: CheckoutItem[]
  mode: CheckoutMode
}) {
  const [stripePromise] = useState(() => loadStripe(publishableKey))
  return (
    <Elements stripe={stripePromise}>
      <Form profile={profile} items={items} mode={mode} />
    </Elements>
  )
}

/** One delivery address to pick, as a radio card. */
function ShipOption({
  checked,
  onSelect,
  title,
  tag,
  children,
}: {
  checked: boolean
  onSelect: () => void
  title: string
  tag?: string
  children?: React.ReactNode
}) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 rounded-[10px] border p-3.5 text-[13px] ${checked ? 'border-navy bg-navy-wash' : 'border-rule hover:border-rule-strong'}`}>
      <input type="radio" name="ship-to" checked={checked} onChange={onSelect} className="mt-0.5 accent-[var(--color-navy)]" />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2 font-semibold text-ink">
          {title}
          {tag && <span className="chip h-5 bg-navy px-2 text-[10.5px] text-white">{tag}</span>}
        </span>
        {children && <span className="mt-0.5 block">{children}</span>}
      </span>
    </label>
  )
}

function Form({ profile, items, mode }: { profile: Profile; items: CheckoutItem[]; mode: CheckoutMode }) {
  const stripe = useStripe()
  const elements = useElements()
  const router = useRouter()
  const [choice, setChoice] = useState<ShipChoice>(() =>
    isComplete(profile.address) ? 'registered' : (profile.saved[0]?.id ?? 'new'),
  )
  const [newAddr, setNewAddr] = useState<AddressFields>(emptyAddress)
  const [saveNew, setSaveNew] = useState(profile.saved.length < MAX_SAVED_ADDRESSES)
  const savedChoice = profile.saved.find((a) => a.id === choice)
  const addr: AddressFields =
    choice === 'registered' ? profile.address : savedChoice ? toFields(savedChoice) : newAddr
  const [method, setMethod] = useState<ShippingMethod>('GROUND')
  const [useCredits, setUseCredits] = useState(profile.creditBalance > 0)
  const [latestQuote, setQuote] = useState<Quote | null>(null)
  const [quoteError, setQuoteError] = useState<string | null>(null)
  const [quoting, startQuote] = useTransition()
  const [paying, setPaying] = useState(false)
  const [payError, setPayError] = useState<string | null>(null)
  const seq = useRef(0)

  const input: CheckoutInput = {
    address1: addr.address1,
    address2: addr.address2,
    city: addr.city,
    state: addr.state,
    zipCode: addr.zipCode,
    country: addr.country,
    shippingMethod: method,
    applyCredits: useCredits,
    mode,
  }
  const complete = isComplete(addr)
  const key = JSON.stringify(input)

  useEffect(() => {
    if (!complete) return
    const mine = ++seq.current
    const timer = setTimeout(() => {
      startQuote(async () => {
        const res = await quoteOrder(JSON.parse(key) as CheckoutInput)
        if (mine !== seq.current) return
        if (res.ok) {
          setQuote(res.data)
          setQuoteError(null)
        } else {
          setQuote(null)
          setQuoteError(res.error)
        }
      })
    }, 600)
    return () => clearTimeout(timer)
  }, [key, complete])

  const quote = complete ? latestQuote : null
  const cardlessTotal = quote != null && quote.amountDueUsd <= 0

  async function pay(e: React.FormEvent) {
    e.preventDefault()
    if (!stripe || !elements || !quote || paying) return
    setPayError(null)
    setPaying(true)
    try {
      const card = elements.getElement(CardElement)
      if (!card) throw new Error('The card field is not ready yet.')
      const created = await createIntent(input, Math.round(quote.amountDueUsd * 100))
      if (!created.ok) {
        setPayError(created.error)
        return
      }
      const result = await stripe.confirmCardPayment(created.data.clientSecret, {
        payment_method: { card, billing_details: { name: profile.customerName } },
      })
      if (result.error || result.paymentIntent?.status !== 'succeeded') {
        await discardIntent(created.data.paymentIntentId)
        setPayError(result.error?.message ?? 'The payment was not completed. You have not been charged.')
        return
      }
      const done = await finalizeOrder(created.data.paymentIntentId, mode)
      if (!done.ok) {
        setPayError(done.error)
        return
      }
      // The order is placed; keeping the new address for next time is a bonus, so a failure is ignored.
      if (choice === 'new' && saveNew) await saveAddress(newAddr).catch(() => null)
      router.push(`/orders/${done.data.orderId || created.data.orderId}?placed=1`)
    } catch (err) {
      setPayError(err instanceof Error ? err.message : 'Something went wrong. You have not been charged.')
    } finally {
      setPaying(false)
    }
  }

  return (
    <form onSubmit={pay} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col gap-8">
        <section aria-labelledby="ship-to" className="rounded-[var(--radius-card)] border border-card-border bg-plate p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="ship-to" className="text-[15.5px] font-semibold">
              Ship to
            </h2>
            <Link href="/account#addresses" className="text-[12px] font-medium text-navy hover:underline">
              Manage addresses
            </Link>
          </div>
          <fieldset className="mt-4 flex flex-col gap-2">
            <legend className="sr-only">Delivery address</legend>
            {isComplete(profile.address) && (
              <ShipOption checked={choice === 'registered'} onSelect={() => setChoice('registered')} title="Registered address" tag="Default">
                <AddressLines a={profile.address} />
              </ShipOption>
            )}
            {profile.saved.map((a) => (
              <ShipOption key={a.id} checked={choice === a.id} onSelect={() => setChoice(a.id)} title={a.label || a.address1}>
                <AddressLines a={a} />
              </ShipOption>
            ))}
            <ShipOption checked={choice === 'new'} onSelect={() => setChoice('new')} title="Ship somewhere else" />
          </fieldset>
          {choice === 'new' && (
            <div className="rise mt-4 flex flex-col gap-3">
              <AddressFieldset idPrefix="ship" value={newAddr} onChange={setNewAddr} />
              {profile.saved.length < MAX_SAVED_ADDRESSES && (
                <label className="flex cursor-pointer items-center gap-3 text-[13px]">
                  <input type="checkbox" checked={saveNew} onChange={(e) => setSaveNew(e.target.checked)} className="size-4 accent-[var(--color-navy)]" />
                  Save this address to my account
                </label>
              )}
            </div>
          )}
        </section>

        <section aria-labelledby="ship-method" className="rounded-[var(--radius-card)] border border-card-border bg-plate p-5 sm:p-6">
          <h2 id="ship-method" className="text-[15.5px] font-semibold">
            Shipping method
          </h2>
          <div className="mt-4 flex flex-col gap-2">
            {(
              [
                ['GROUND', 'Ground'],
                ['SECOND_DAY_AIR', '2nd Day Air'],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className={`flex cursor-pointer items-center gap-3 rounded-[10px] border p-3.5 text-[13px] ${method === value ? 'border-navy bg-navy-wash' : 'border-rule'}`}>
                <input type="radio" name="method" checked={method === value} onChange={() => setMethod(value)} className="accent-[var(--color-navy)]" />
                {label}
              </label>
            ))}
          </div>
          {profile.creditBalance > 0 && (
            <label className="mt-4 flex cursor-pointer items-center gap-3 text-[13px]">
              <input type="checkbox" checked={useCredits} onChange={(e) => setUseCredits(e.target.checked)} className="size-4 accent-[var(--color-navy)]" />
              Use my credits ({money(profile.creditBalance)} available)
            </label>
          )}
        </section>

        <section aria-labelledby="pay" className="rounded-[var(--radius-card)] border border-card-border bg-plate p-5 sm:p-6">
          <h2 id="pay" className="text-[15.5px] font-semibold">
            Payment
          </h2>
          {cardlessTotal ? (
            <p className="mt-4 rounded-[10px] bg-well p-3 text-[12px] text-ink-2">
              Your credits cover this whole order, so there is nothing to charge to a card. Untick “Use my credits” to pay by card, or contact us to place this order.
            </p>
          ) : (
            <div className="mt-4 rounded-[10px] border border-rule-strong bg-plate px-3.5 py-3.5 focus-within:border-navy">
              <CardElement options={{ hidePostalCode: false, style: { base: { fontSize: '15px', color: '#0e1a33', '::placeholder': { color: '#8a94a8' } } } }} />
            </div>
          )}
          <p className="mt-3 text-[11.5px] text-ink-3">Card details go straight to Stripe. Hans Biomed never sees or stores your card number.</p>
        </section>
      </div>

      <aside className="h-fit rounded-[var(--radius-card)] border border-card-border bg-plate p-5 shadow-[var(--shadow-card)] lg:sticky lg:top-40">
        <h2 className="text-[14.5px] font-semibold">{mode === 'buy' ? 'Buying now' : 'Your order'}</h2>
        <ul className="mt-3 flex flex-col gap-3 border-b border-rule pb-4">
          {items.map((item) => (
            <li key={item.key} className="flex items-center gap-3">
              <span className="relative size-12 shrink-0 overflow-hidden rounded-[8px] bg-well">
                {item.image && <Image src={item.image} alt="" fill sizes="48px" className="object-cover" />}
                <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-bl-[8px] bg-navy px-1 text-[10.5px] font-bold text-white">
                  {item.quantity}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-semibold text-ink">{item.name}</span>
                {item.variant && <span className="block truncate text-[11.5px] text-ink-3">{item.variant}</span>}
              </span>
              {item.lineTotal != null && <span className="shrink-0 text-[12.5px] font-semibold tabular-nums">{money(item.lineTotal)}</span>}
            </li>
          ))}
        </ul>
        {mode === 'buy' && <p className="mt-3 text-[11.5px] text-ink-3">Only this item is in this order. Your cart stays as it is.</p>}
        {quote ? (
          <dl className="mt-4 space-y-2 text-[13px]" aria-busy={quoting}>
            <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd key={quote.subtotalUsd} className="tick tabular-nums">{money(quote.subtotalUsd)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-2">Shipping{quote.serviceName ? ` (${quote.serviceName})` : ''}</dt><dd key={quote.shippingFeeUsd} className="tick tabular-nums">{money(quote.shippingFeeUsd)}</dd></div>
            {quote.creditAppliedUsd > 0 && (
              <div className="flex justify-between text-good"><dt>Credits</dt><dd className="tabular-nums">−{money(quote.creditAppliedUsd)}</dd></div>
            )}
            <div className="flex justify-between border-t border-rule pt-3 text-[14.5px] font-semibold"><dt>Pay now</dt><dd key={quote.amountDueUsd} className="tick tabular-nums">{money(quote.amountDueUsd)}</dd></div>
          </dl>
        ) : (
          <p className="mt-4 text-[12.5px] text-ink-3" aria-live="polite">
            {quoting ? 'Working out shipping…' : quoteError ?? (complete ? '' : 'Enter your address to see shipping and the total.')}
          </p>
        )}
        {quote && quoteError && <p className="mt-3 text-[11.5px] text-crimson-deep">{quoteError}</p>}
        {payError && <p role="alert" className="mt-4 rounded-[10px] bg-crimson-tint p-3 text-[12px] text-crimson-deep">{payError}</p>}
        <button type="submit" disabled={!quote || quoting || paying || cardlessTotal || !stripe} className="btn btn-primary mt-5 w-full justify-center disabled:cursor-not-allowed disabled:opacity-50">
          {paying ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Processing…
            </>
          ) : quote ? (
            `Pay ${money(quote.amountDueUsd)}`
          ) : (
            'Pay'
          )}
        </button>
      </aside>
    </form>
  )
}
