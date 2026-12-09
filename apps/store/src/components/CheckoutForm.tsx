'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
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
  address: { address1: string; address2: string; city: string; state: string; zipCode: string; country: string }
}

const money = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
const field =
  'h-11 w-full rounded-[10px] border border-rule-strong bg-plate px-3.5 text-[14px] text-ink outline-none placeholder:text-ink-4 focus:border-navy focus:shadow-[0_0_0_3px_var(--color-navy-tint)]'

export function CheckoutForm({ profile, publishableKey }: { profile: Profile; publishableKey: string }) {
  const [stripePromise] = useState(() => loadStripe(publishableKey))
  return (
    <Elements stripe={stripePromise}>
      <Form profile={profile} />
    </Elements>
  )
}

function Form({ profile }: { profile: Profile }) {
  const stripe = useStripe()
  const elements = useElements()
  const router = useRouter()
  const [addr, setAddr] = useState(profile.address)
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
  }
  const complete = !!(addr.address1.trim() && addr.city.trim() && addr.state.trim() && addr.zipCode.trim() && addr.country.trim())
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

  const set = (name: keyof typeof addr) => (e: React.ChangeEvent<HTMLInputElement>) => setAddr((a) => ({ ...a, [name]: e.target.value }))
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
      const done = await finalizeOrder(created.data.paymentIntentId)
      if (!done.ok) {
        setPayError(done.error)
        return
      }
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
          <h2 id="ship-to" className="text-[15.5px] font-semibold">
            Shipping address
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="mb-1 block text-[11.5px] font-medium text-ink-2">Address</span>
              <input required className={field} autoComplete="address-line1" value={addr.address1} onChange={set('address1')} />
            </label>
            <label className="sm:col-span-2">
              <span className="mb-1 block text-[11.5px] font-medium text-ink-2">Suite, unit (optional)</span>
              <input className={field} autoComplete="address-line2" value={addr.address2} onChange={set('address2')} />
            </label>
            <label>
              <span className="mb-1 block text-[11.5px] font-medium text-ink-2">City</span>
              <input required className={field} autoComplete="address-level2" value={addr.city} onChange={set('city')} />
            </label>
            <label>
              <span className="mb-1 block text-[11.5px] font-medium text-ink-2">State</span>
              <input required className={field} autoComplete="address-level1" value={addr.state} onChange={set('state')} />
            </label>
            <label>
              <span className="mb-1 block text-[11.5px] font-medium text-ink-2">ZIP code</span>
              <input required className={field} autoComplete="postal-code" value={addr.zipCode} onChange={set('zipCode')} />
            </label>
            <label>
              <span className="mb-1 block text-[11.5px] font-medium text-ink-2">Country</span>
              <input required className={field} autoComplete="country" value={addr.country} onChange={set('country')} />
            </label>
          </div>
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
              Your credits cover this whole order. Paying with credits only is not available on the web yet; remove the credits or use the app.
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
        <h2 className="text-[14.5px] font-semibold">Order total</h2>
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
