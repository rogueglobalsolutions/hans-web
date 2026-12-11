import 'server-only'
import { cookies } from 'next/headers'

/**
 * The cart is a plain cookie of product ids and quantities. It holds no prices: totals are
 * always recomputed by the backend (quote and payment), so editing the cookie cannot change
 * what a customer pays.
 */
const COOKIE_NAME = 'hans_store_cart'
const MAX_LINES = 50
const MAX_QTY = 99

export interface CartLine {
  p: string
  v: string | null
  q: number
}

export const lineKey = (line: Pick<CartLine, 'p' | 'v'>) => `${line.p}:${line.v ?? ''}`

function clean(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return []
  const out: CartLine[] = []
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue
    const { p, v, q } = raw as Record<string, unknown>
    if (typeof p !== 'string' || !p || p.length > 120) continue
    if (v != null && (typeof v !== 'string' || v.length > 120)) continue
    const qty = Math.min(MAX_QTY, Math.max(1, Math.floor(Number(q) || 1)))
    out.push({ p, v: (v as string | null) ?? null, q: qty })
    if (out.length >= MAX_LINES) break
  }
  return out
}

async function readLines(name: string): Promise<CartLine[]> {
  const value = (await cookies()).get(name)?.value
  if (!value) return []
  try {
    return clean(JSON.parse(value))
  } catch {
    return []
  }
}

async function writeLines(name: string, lines: CartLine[], maxAge: number): Promise<void> {
  const jar = await cookies()
  if (!lines.length) {
    jar.delete(name)
    return
  }
  jar.set(name, JSON.stringify(clean(lines)), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge,
  })
}

export const getCart = () => readLines(COOKIE_NAME)
export const saveCart = (lines: CartLine[]) => writeLines(COOKIE_NAME, lines, 30 * 24 * 60 * 60)

/**
 * "Buy now" checks out one product on its own, leaving the cart as it was. The line lives in a
 * separate short-lived cookie that checkout reads when it is opened with `?buy=1`.
 */
const BUY_NOW_COOKIE = 'hans_store_buy_now'
export const getBuyNow = () => readLines(BUY_NOW_COOKIE)
export const saveBuyNow = (lines: CartLine[]) => writeLines(BUY_NOW_COOKIE, lines.slice(0, 1), 60 * 60)

export type CheckoutMode = 'cart' | 'buy'
export const getCheckoutLines = (mode: CheckoutMode) => (mode === 'buy' ? getBuyNow() : getCart())
export const clearCheckoutLines = (mode: CheckoutMode) => (mode === 'buy' ? saveBuyNow([]) : saveCart([]))

/** Signing out empties both, so the next person on this browser does not inherit them. */
export async function clearAllLines(): Promise<void> {
  await Promise.all([saveCart([]), saveBuyNow([])])
}

export const MAX_LINE_QTY = MAX_QTY
