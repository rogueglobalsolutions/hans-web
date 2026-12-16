import 'server-only'
import { cache } from 'react'
import type { ApiResponse, CommerceProductList, Storefront, StorefrontProduct } from '@hans/shared'
import { redirect } from 'next/navigation'
import { apiUrl, backendFetch, isSessionRejected } from './api'
import { getSession } from './session'

/**
 * The public catalog (no prices). Read at request time behind <Suspense>, so a build never
 * depends on the API being up; the API caches it for a minute. Deduplicated per request.
 */
export const getStorefront = cache(async (): Promise<Storefront> => {
  const res = await fetch(apiUrl('/products/storefront'), {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  })
  const body = (await res.json().catch(() => null)) as ApiResponse<Storefront> | null
  if (!res.ok || !body?.success || !body.data) {
    throw new Error(body?.message || `Could not load the store (${res.status})`)
  }
  return body.data
})

/** A promo banner an admin set live for the store home (`GET /banners?placement=store`). */
export interface StoreBanner {
  id: string
  title: string
  subtitle: string | null
  showTitle: boolean
  imageUrl: string
  linkUrl: string | null
  linkLabel: string | null
}

/**
 * The live store banners, in the admin's order. A failure hides the banners rather than the
 * page: they are extras on top of the catalog.
 */
export const getBanners = cache(async (): Promise<StoreBanner[]> => {
  try {
    const res = await fetch(apiUrl('/banners?placement=store'), {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })
    const body = (await res.json().catch(() => null)) as ApiResponse<StoreBanner[]> | null
    return res.ok && body?.success && Array.isArray(body.data) ? body.data : []
  } catch {
    return []
  }
})

export interface ProductPrice {
  price: number | null
  /** Lowest and highest variant price, when the variants differ. */
  min: number | null
  max: number | null
  compareAtPrice: number | null
  currency: string
}

export type PriceBook = Map<string, ProductPrice>

/**
 * Prices for the signed-in customer, or null for a guest. Prices are never part of the public
 * catalog; they come from the authenticated product list.
 */
export const getPriceBook = cache(async (): Promise<PriceBook | null> => {
  const session = await getSession()
  if (!session) return null
  type PricedList = CommerceProductList & { items: (CommerceProductList['items'][number] & { compareAtPrice?: number | null })[] }
  let list: PricedList
  try {
    list = await backendFetch<PricedList>('/products?limit=100')
  } catch (e) {
    // The backend no longer accepts this sign-in (account removed or suspended, token expired):
    // end it, instead of showing a signed-in header over guest pages with no prices.
    if (isSessionRejected(e)) redirect('/session-expired')
    // Anything else (backend down) reads as a guest rather than breaking the page.
    return null
  }
  const book: PriceBook = new Map()
  for (const item of list.items) {
    const variantPrices = item.variants.map((v) => v.price).filter((p): p is number => p != null)
    const all = variantPrices.length ? variantPrices : item.price != null ? [item.price] : []
    book.set(item.id, {
      price: item.price,
      min: all.length ? Math.min(...all) : null,
      max: all.length ? Math.max(...all) : null,
      compareAtPrice: item.compareAtPrice ?? null,
      currency: item.currency || 'USD',
    })
  }
  return book
})

/** Absolute URL of a product photo served by the API host. */
export function productImage(path: string | null | undefined): string | null {
  if (!path) return null
  if (/^https?:\/\//.test(path)) return path
  const origin = new URL(apiUrl('/')).origin
  return `${origin}/${path.replace(/^\/+/, '')}`
}

export function byIds(products: StorefrontProduct[], ids: string[]) {
  const map = new Map(products.map((p) => [p.id, p]))
  return ids.map((id) => map.get(id)).filter((p): p is StorefrontProduct => !!p)
}

export function formatMoney(value: number, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
  }).format(value)
}

export interface CommerceVariant {
  id: string
  label: string
  price: number | null
  stockQty: number | null
}

export interface CommerceItem {
  id: string
  price: number | null
  currency: string
  stockQty: number
  variants: CommerceVariant[]
  /** Most units one order may hold, all options together; null = no limit. */
  maxPerOrder: number | null
  excludeFromDiscounts: boolean
}

/** Variant ids, prices and stock for the signed-in customer (null for a guest). */
export const getCommerceItems = cache(async (): Promise<Map<string, CommerceItem> | null> => {
  const session = await getSession()
  if (!session) return null
  try {
    const list = await backendFetch<CommerceProductList>('/products?limit=100')
    return new Map(
      list.items.map((item) => [
        item.id,
        {
          id: item.id,
          price: item.price,
          currency: item.currency || 'USD',
          stockQty: item.stockQty,
          maxPerOrder: item.maxPerOrder ?? null,
          excludeFromDiscounts: !!item.excludeFromDiscounts,
          variants: item.variants.map((v) => ({
            id: v.id,
            label: v.label || v.variant || 'Standard',
            price: v.price,
            stockQty: v.stockQty ?? null,
          })),
        },
      ]),
    )
  } catch {
    return null
  }
})
