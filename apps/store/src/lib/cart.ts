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

export async function getCart(): Promise<CartLine[]> {
  const value = (await cookies()).get(COOKIE_NAME)?.value
  if (!value) return []
  try {
    return clean(JSON.parse(value))
  } catch {
    return []
  }
}

export async function saveCart(lines: CartLine[]): Promise<void> {
  const jar = await cookies()
  if (!lines.length) {
    jar.delete(COOKIE_NAME)
    return
  }
  jar.set(COOKIE_NAME, JSON.stringify(clean(lines)), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 30 * 24 * 60 * 60,
  })
}

export const MAX_LINE_QTY = MAX_QTY
