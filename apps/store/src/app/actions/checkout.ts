'use server'

import { ApiError, backendFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/auth'
import { clearCheckoutLines, getCheckoutLines, type CheckoutMode } from '@/lib/cart'
import { syncCartToAccount } from '@/lib/cartSync'

export type ShippingMethod = 'GROUND' | 'SECOND_DAY_AIR'

export interface CheckoutInput {
  address1: string
  address2: string
  city: string
  state: string
  zipCode: string
  country: string
  shippingMethod: ShippingMethod
  applyCredits: boolean
  notes?: string
  /** Discount code the customer applied; the backend checks it again on every quote and at payment. */
  discountCode?: string
  /** 'buy' checks out the single "Buy now" line instead of the cart. */
  mode?: CheckoutMode
}

export interface Quote {
  subtotalUsd: number
  /** The applied code (upper case) and what it took off the merchandise; null / 0 when none. */
  discountCode: string | null
  discountUsd: number
  shippingFeeUsd: number
  totalUsd: number
  amountDueUsd: number
  creditAppliedUsd: number
  creditBalanceUsd: number
  serviceName?: string
  /** UPS estimate per service (YYYY-MM-DD); null when UPS had no answer. */
  deliveryEstimates?: Record<ShippingMethod, DeliveryEstimate | null> | null
}

export interface DeliveryEstimate {
  date: string
  businessDays: number
}

export interface CheckedAddress {
  address1: string
  address2: string
  city: string
  state: string
  zipCode: string
  country: string
}

/** UPS's view of an address: fine, a corrected version, a few possible matches, or not found. */
export interface AddressCheck {
  status: 'valid' | 'corrected' | 'ambiguous' | 'not_found' | 'unavailable'
  classification: 'commercial' | 'residential' | 'unknown'
  candidates: CheckedAddress[]
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: string }

function fail(error: unknown, fallback: string): { ok: false; error: string } {
  if (error instanceof ApiError && error.status < 500) return { ok: false, error: error.message }
  return { ok: false, error: fallback }
}

async function body(input: CheckoutInput) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'MED') throw new ApiError('Only verified medical accounts can place orders.', 403)
  const lines = await getCheckoutLines(input.mode === 'buy' ? 'buy' : 'cart')
  if (!lines.length) throw new ApiError(input.mode === 'buy' ? 'This checkout has expired. Open the product and choose Buy now again.' : 'Your cart is empty.', 400)
  return {
    items: lines.map((l) => ({ productId: l.p, variantId: l.v ?? undefined, quantity: l.q })),
    shippingAddress1: input.address1.trim(),
    shippingAddress2: input.address2.trim(),
    shippingCity: input.city.trim(),
    shippingState: input.state.trim(),
    shippingZipCode: input.zipCode.trim(),
    shippingCountry: input.country.trim(),
    shippingMethod: input.shippingMethod === 'SECOND_DAY_AIR' ? 'SECOND_DAY_AIR' : 'GROUND',
    applyCredits: !!input.applyCredits,
    notes: input.notes?.trim().slice(0, 500) || undefined,
    discountCode: input.discountCode?.trim().slice(0, 64) || undefined,
  }
}

export async function quoteOrder(input: CheckoutInput): Promise<Result<Quote>> {
  try {
    const data = await backendFetch<Quote>('/orders/quote', { method: 'POST', body: JSON.stringify(await body(input)) })
    return { ok: true, data }
  } catch (e) {
    return fail(e, 'We could not price this order. Check the address and try again.')
  }
}

/** Asks UPS whether the address exists. Any failure is "unavailable": the check is a help, never a blocker. */
export async function checkAddress(a: Omit<CheckedAddress, 'country'> & { country?: string }): Promise<AddressCheck> {
  const unavailable: AddressCheck = { status: 'unavailable', classification: 'unknown', candidates: [] }
  try {
    const user = await getCurrentUser()
    if (!user || user.role !== 'MED') return unavailable
    const clip = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)
    const data = await backendFetch<AddressCheck>('/orders/address-check', {
      method: 'POST',
      body: JSON.stringify({
        address1: clip(a.address1, 200),
        address2: clip(a.address2, 200),
        city: clip(a.city, 100),
        state: clip(a.state, 100),
        zipCode: clip(a.zipCode, 20),
        country: clip(a.country, 60) || 'US',
      }),
    })
    if (!data || !['valid', 'corrected', 'ambiguous', 'not_found'].includes(data.status)) return unavailable
    return {
      status: data.status,
      classification: data.classification ?? 'unknown',
      candidates: (data.candidates ?? []).slice(0, 3).map((c) => ({
        address1: clip(c.address1, 200),
        address2: clip(c.address2, 200),
        city: clip(c.city, 100),
        state: clip(c.state, 100),
        zipCode: clip(c.zipCode, 20),
        country: clip(c.country, 60) || 'US',
      })),
    }
  } catch {
    return unavailable
  }
}

export interface Intent {
  clientSecret: string
  paymentIntentId: string
  orderId: string
  orderNumber: string
}

/** Creates the order and the card payment. `expectedCents` is the amount the customer saw. */
export async function createIntent(input: CheckoutInput, expectedCents: number): Promise<Result<Intent>> {
  try {
    const data = await backendFetch<Intent>('/orders/create-intent', {
      method: 'POST',
      body: JSON.stringify({ ...(await body(input)), expectedTotalAmountCents: expectedCents }),
    })
    return { ok: true, data }
  } catch (e) {
    return fail(e, 'We could not start the payment. Please try again.')
  }
}

export async function finalizeOrder(paymentIntentId: string, mode: CheckoutMode = 'cart'): Promise<Result<{ orderId: string }>> {
  try {
    const data = await backendFetch<{ order?: { id?: string } }>('/orders/confirm', {
      method: 'POST',
      body: JSON.stringify({ paymentIntentId }),
    })
    // Only what was paid for is cleared: a "Buy now" order leaves the cart as it was.
    await clearCheckoutLines(mode === 'buy' ? 'buy' : 'cart')
    if (mode !== 'buy') await syncCartToAccount([])
    return { ok: true, data: { orderId: String(data.order?.id ?? '') } }
  } catch (e) {
    return fail(e, 'Your payment went through but we could not confirm the order yet. Do not pay again; check your orders or contact us.')
  }
}

export async function discardIntent(paymentIntentId: string): Promise<void> {
  try {
    await backendFetch('/orders/discard-intent', { method: 'POST', body: JSON.stringify({ paymentIntentId }) })
  } catch {
    // The backend also releases abandoned intents; nothing to tell the customer.
  }
}
