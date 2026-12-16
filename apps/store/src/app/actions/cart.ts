'use server'

import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getCommerceItems } from '@/lib/catalog'
import { getCart, lineKey, MAX_LINE_QTY, saveBuyNow, saveCart, type CartLine } from '@/lib/cart'
import { syncCartToAccount } from '@/lib/cartSync'

const text = (value: FormDataEntryValue | null) => (typeof value === 'string' ? value.trim() : '')

/** Only licensed medical professionals buy; a general account never gets lines saved. */
async function requireBuyer() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  return user.role === 'MED'
}

/** The product's "Limit N per order", or null when it has none (or the catalog cannot be read). */
async function perOrderLimit(productId: string): Promise<number | null> {
  return (await getCommerceItems())?.get(productId)?.maxPerOrder ?? null
}

/** Units of a product already in the cart on other lines (its other options), which count toward its limit. */
const unitsElsewhere = (lines: CartLine[], productId: string, exceptKey: string) =>
  lines.reduce((sum, l) => sum + (l.p === productId && lineKey(l) !== exceptKey ? l.q : 0), 0)

export type AddResult = { ok: true; limited: string | null } | { ok: false; error: string }

/** Adds a line; with a per-order limit, only up to the limit. Says so when it had to hold back. */
async function addLine(formData: FormData): Promise<AddResult> {
  const p = text(formData.get('productId'))
  const v = text(formData.get('variantId')) || null
  const q = Math.max(1, Math.floor(Number(formData.get('quantity')) || 1))
  if (!p) return { ok: false, error: 'Choose a product.' }
  const lines = await getCart()
  const key = lineKey({ p, v })
  const existing = lines.find((l) => lineKey(l) === key)
  const wanted = Math.min(MAX_LINE_QTY, (existing?.q ?? 0) + q)
  const max = await perOrderLimit(p)
  const room = max == null ? MAX_LINE_QTY : Math.max(0, max - unitsElsewhere(lines, p, key))
  const next = Math.min(wanted, room)
  const limited = max != null && next < wanted ? `Limit ${max} per order. Your cart already has ${max}.` : null
  if (next <= (existing?.q ?? 0)) return { ok: true, limited }
  if (existing) existing.q = next
  else lines.push({ p, v, q: next })
  await saveCart(lines)
  await syncCartToAccount(lines)
  return { ok: true, limited }
}

/** No-script form action: adds and opens the cart. */
export async function addToCart(formData: FormData) {
  if (!(await requireBuyer())) return
  await addLine(formData)
  redirect('/cart')
}

/** The product page adds in place (the photo flies to the cart) and shows the result. */
export async function addToCartQuietly(formData: FormData): Promise<AddResult> {
  if (!(await requireBuyer())) return { ok: false, error: 'Only verified medical accounts can order.' }
  return addLine(formData)
}

/** Checks out this one product straight away; the cart is left untouched. */
export async function buyNow(formData: FormData) {
  if (!(await requireBuyer())) return
  const p = text(formData.get('productId'))
  const v = text(formData.get('variantId')) || null
  if (!p) return
  const max = await perOrderLimit(p)
  const q = Math.min(max ?? MAX_LINE_QTY, MAX_LINE_QTY, Math.max(1, Math.floor(Number(formData.get('quantity')) || 1)))
  await saveBuyNow([{ p, v, q }])
  redirect('/checkout?buy=1')
}

export async function setLineQuantity(formData: FormData) {
  const key = text(formData.get('key'))
  const q = Math.floor(Number(formData.get('quantity')))
  const lines = await getCart()
  const line = lines.find((l) => lineKey(l) === key)
  if (!line) return
  const max = await perOrderLimit(line.p)
  const cap = max == null ? MAX_LINE_QTY : Math.max(1, max - unitsElsewhere(lines, line.p, key))
  const next = lines.flatMap((l) => {
    if (lineKey(l) !== key) return [l]
    return q >= 1 ? [{ ...l, q: Math.min(MAX_LINE_QTY, cap, q) }] : []
  })
  await saveCart(next)
  await syncCartToAccount(next)
}

export async function removeLine(formData: FormData) {
  const key = text(formData.get('key'))
  const lines = await getCart()
  const next = lines.filter((l) => lineKey(l) !== key)
  await saveCart(next)
  await syncCartToAccount(next)
}
