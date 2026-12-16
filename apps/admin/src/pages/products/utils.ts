// Product types and non-component helpers. Components live in shared.tsx, so Fast Refresh keeps working there.
import { useEffect, useState, type SyntheticEvent } from 'react'
import { API_BASE_URL } from '../../config'

export { API_BASE_URL }

export type ProductStatus = 'active' | 'hidden' | 'out_of_stock'
export type VisibilityStatus = 'active' | 'hidden'

export interface AdminProductVariant {
  id: string
  label: string | null
  sku: string | null
  price: number | null
  stockQty: number | null
}

export interface AdminProduct {
  id: string
  name: string
  description: string
  status: ProductStatus
  /** True admin-controlled status — unlike `status`, this never auto-changes based on stock count. */
  visibilityStatus: VisibilityStatus
  stockQty: number
  lowStockThreshold: number
  category: string | null
  vendor: string | null
  imageUrl: string | null
  /** Most units of this product one order may hold; null means no limit. */
  maxPerOrder?: number | null
  /** Discount codes skip this product's lines. */
  excludeFromDiscounts?: boolean
  variants?: AdminProductVariant[]
}

export const VISIBILITY_STATUS_LABEL: Record<VisibilityStatus, string> = {
  active: 'Active',
  hidden: 'Hidden',
}

export interface AdminCollection {
  id: string
  title: string
  slug: string
  description: string | null
  /** Automatic collections follow a vendor rule; manual ones hold hand-picked products. */
  type: 'automatic' | 'manual'
  ruleVendor: string | null
  productCount: number
  condition: string
  imageUrl: string | null
  /** Uploaded logo (uploads/ads/logo_*.png); null shows the built-in logo or the brand name. */
  logoUrl: string | null
}

export interface CollectionProductRow {
  id: string
  name: string
  vendor: string | null
  status: string
  imageUrl: string | null
}

export interface AdminCollectionDetail extends Omit<AdminCollection, 'imageUrl'> {
  products: CollectionProductRow[]
}

export interface AdminInventoryRow {
  id: string
  name: string
  sku: string | null
  imageUrl: string | null
  unavailable: number
  committed: number
  available: number
  onHand: number
  incoming: number
  lowStockThreshold?: number
}

export function resolveImageUrl(url: string | null) {
  if (!url) return null
  if (/^https?:\/\//.test(url)) return url
  return `${API_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`
}

export function hideBrokenImage(e: SyntheticEvent<HTMLImageElement>) {
  e.currentTarget.style.display = 'none'
}

export function authHeaders(token: string, json = false): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  }
}

export function usePagedSearch(delayMs = 350) {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, delayMs)
    return () => clearTimeout(timer)
  }, [search, delayMs])

  return { search, setSearch, debouncedSearch, page, setPage }
}
