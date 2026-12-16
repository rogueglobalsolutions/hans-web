'use server'

import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getCart, lineKey, MAX_LINE_QTY, saveBuyNow, saveCart } from '@/lib/cart'
import { syncCartToAccount } from '@/lib/cartSync'

const text = (value: FormDataEntryValue | null) => (typeof value === 'string' ? value.trim() : '')

/** Only licensed medical professionals buy; a general account never gets lines saved. */
async function requireBuyer() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  return user.role === 'MED'
}

export async function addToCart(formData: FormData) {
  if (!(await requireBuyer())) return
  const p = text(formData.get('productId'))
  const v = text(formData.get('variantId')) || null
  const q = Math.floor(Number(formData.get('quantity')) || 1)
  if (!p) return
  const lines = await getCart()
  const key = lineKey({ p, v })
  const existing = lines.find((l) => lineKey(l) === key)
  if (existing) existing.q = Math.min(MAX_LINE_QTY, existing.q + Math.max(1, q))
  else lines.push({ p, v, q: Math.min(MAX_LINE_QTY, Math.max(1, q)) })
  await saveCart(lines)
  await syncCartToAccount(lines)
  // The product page adds in place (the photo flies to the cart); the no-script form still goes to /cart.
  if (formData.get('quiet') !== '1') redirect('/cart')
}

/** Checks out this one product straight away; the cart is left untouched. */
export async function buyNow(formData: FormData) {
  if (!(await requireBuyer())) return
  const p = text(formData.get('productId'))
  const v = text(formData.get('variantId')) || null
  const q = Math.min(MAX_LINE_QTY, Math.max(1, Math.floor(Number(formData.get('quantity')) || 1)))
  if (!p) return
  await saveBuyNow([{ p, v, q }])
  redirect('/checkout?buy=1')
}

export async function setLineQuantity(formData: FormData) {
  const key = text(formData.get('key'))
  const q = Math.floor(Number(formData.get('quantity')))
  const lines = await getCart()
  const next = lines.flatMap((l) => {
    if (lineKey(l) !== key) return [l]
    return q >= 1 ? [{ ...l, q: Math.min(MAX_LINE_QTY, q) }] : []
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
