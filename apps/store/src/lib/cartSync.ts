import 'server-only'
import { cookies } from 'next/headers'
import { backendFetch } from './api'
import { getCurrentUser } from './auth'
import type { CartLine } from './cart'
import { getCommerceItems, getStorefront } from './catalog'

/**
 * Copies a medical professional's web cart to their account (PUT /api/cart), the same record
 * the app writes. Admins see it under Abandoned checkouts, and the backend emails a reminder when
 * it sits for a day. Best effort: the cookie cart works without it.
 */
export async function syncCartToAccount(lines: CartLine[]): Promise<void> {
  try {
    const user = await getCurrentUser()
    if (user?.role !== 'MED') return
    // Names, variant labels and prices only help the admin's Abandoned checkouts list (the app
    // sends them too); the backend looks the products up again for the email.
    let names = new Map<string, string>()
    let items: Awaited<ReturnType<typeof getCommerceItems>> = null
    if (lines.length) {
      const [storefront, commerce] = await Promise.all([getStorefront().catch(() => null), getCommerceItems()])
      names = new Map((storefront?.products ?? []).map((product) => [product.id, product.name]))
      items = commerce
    }
    await backendFetch('/cart', {
      method: 'PUT',
      body: JSON.stringify({
        items: lines.map((line) => {
          const item = items?.get(line.p)
          const variant = line.v ? item?.variants.find((v) => v.id === line.v) : null
          return {
            productId: line.p,
            variantId: line.v,
            variantLabel: variant?.label ?? null,
            quantity: line.q,
            productName: names.get(line.p),
            unitPrice: variant?.price ?? item?.price ?? null,
          }
        }),
      }),
    })
  } catch (error) {
    console.error('Could not copy the cart to the account:', error)
  }
}

/** Saved account cart, for the reminder email's "Go to my cart" link. */
export async function getAccountCart(): Promise<CartLine[]> {
  const saved = await backendFetch<{ items: { productId: string; variantId: string | null; quantity: number }[] }>('/cart')
  return (saved.items ?? []).map((item) => ({ p: item.productId, v: item.variantId ?? null, q: item.quantity }))
}

/** Where to go after signing in, set by a page that needs an account (only same-site paths). */
const AFTER_LOGIN_COOKIE = 'hans_after_login'
const ALLOWED_AFTER_LOGIN = new Set(['/cart/restore'])

export async function rememberAfterLogin(path: string): Promise<void> {
  if (!ALLOWED_AFTER_LOGIN.has(path)) return
  ;(await cookies()).set(AFTER_LOGIN_COOKIE, path, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 30 * 60,
  })
}

export async function takeAfterLogin(): Promise<string | null> {
  const jar = await cookies()
  const value = jar.get(AFTER_LOGIN_COOKIE)?.value ?? null
  if (value) jar.delete(AFTER_LOGIN_COOKIE)
  return value && ALLOWED_AFTER_LOGIN.has(value) ? value : null
}
