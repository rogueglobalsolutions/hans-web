'use server'

import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getCart, lineKey, MAX_LINE_QTY, saveCart } from '@/lib/cart'

const text = (value: FormDataEntryValue | null) => (typeof value === 'string' ? value.trim() : '')

export async function addToCart(formData: FormData) {
  if (!(await getCurrentUser())) redirect('/login')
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
  // The product page adds in place (the photo flies to the cart); the no-script form still goes to /cart.
  if (formData.get('quiet') !== '1') redirect('/cart')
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
}

export async function removeLine(formData: FormData) {
  const key = text(formData.get('key'))
  const lines = await getCart()
  await saveCart(lines.filter((l) => lineKey(l) !== key))
}
