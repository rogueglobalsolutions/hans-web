'use server'

import { ApiError, backendFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/auth'
import { getCart, saveCart } from '@/lib/cart'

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
}

export interface Quote {
  subtotalUsd: number
  shippingFeeUsd: number
  totalUsd: number
  amountDueUsd: number
  creditAppliedUsd: number
  creditBalanceUsd: number
  serviceName?: string
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: string }

function fail(error: unknown, fallback: string): { ok: false; error: string } {
  if (error instanceof ApiError && error.status < 500) return { ok: false, error: error.message }
  return { ok: false, error: fallback }
}

async function body(input: CheckoutInput) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'MED') throw new ApiError('Only verified medical accounts can place orders.', 403)
  const lines = await getCart()
  if (!lines.length) throw new ApiError('Your cart is empty.', 400)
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

export async function finalizeOrder(paymentIntentId: string): Promise<Result<{ orderId: string }>> {
  try {
    const data = await backendFetch<{ order?: { id?: string } }>('/orders/confirm', {
      method: 'POST',
      body: JSON.stringify({ paymentIntentId }),
    })
    await saveCart([])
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
