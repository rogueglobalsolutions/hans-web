// Types shared by the admin and store apps. They mirror hans-mobile-api responses.

export type Role = 'USER' | 'MED' | 'ADMIN' | 'SALES_REP'

export type AccountStatus = 'ACTIVE' | 'PENDING_VERIFICATION' | 'REJECTED' | 'SUSPENDED'

export interface ApiResponse<T = unknown> {
  success: boolean
  message?: string
  data?: T
  errors?: string[]
}

export interface AuthUser {
  id: string
  fullName: string
  email: string
  role: Role
  accountStatus?: AccountStatus
  phoneNumber?: string | null
  /** A medical professional has sent their license and ID for review. */
  hasSubmittedVerification?: boolean
}

export interface LoginData {
  token: string
  user: AuthUser
}

/** Roles that may sign in to the public online store. Staff use the admin site. */
export const STORE_ROLES: readonly Role[] = ['USER', 'MED']

/** Roles that may sign in to the admin site. */
export const ADMIN_ROLES: readonly Role[] = ['ADMIN', 'SALES_REP']

export interface CommerceProductVariant {
  id: string
  variant?: string | null
  label?: string | null
  price: number | null
  stockQty?: number | null
  sku?: string | null
}

export type ProductReviewStatus = 'PENDING' | 'APPROVED' | 'HIDDEN'

export interface ProductReviewMedia {
  id: string
  kind: 'IMAGE' | 'VIDEO'
  /** Backend path such as /uploads/review-media/<file>; private, so it needs the customer's token. */
  url: string
  mimeType: string
}

export interface ProductReview {
  id: string
  productId: string
  rating: number
  body: string
  status: ProductReviewStatus
  /** First name and last initial, e.g. "Maria S." */
  reviewerName: string
  createdAt: string
  media: ProductReviewMedia[]
}

export interface ProductReviewSummary {
  /** Mean of approved ratings, one decimal; null when there are none. */
  averageRating: number | null
  reviewCount: number
  /** Units in paid orders that were not cancelled. */
  totalSold: number
}

export interface ProductReviewsPage {
  summary: ProductReviewSummary
  reviews: ProductReview[]
  hasMore: boolean
  /** The viewer's own review in any status, so they can see it while it waits for approval. */
  mine: ProductReview | null
  /** True for a medical professional with a delivered order of this product and no review yet. */
  canReview: boolean
}

export interface CommerceProduct {
  id: string
  name: string
  description?: string | null
  price: number | null
  currency: string
  stockQty: number
  status: string
  category?: string | null
  vendor?: string | null
  imageUrl?: string | null
  variants: CommerceProductVariant[]
  /** Most units one order may hold (all options together); null = no limit. */
  maxPerOrder?: number | null
  /** Discount codes take nothing off this product. */
  excludeFromDiscounts?: boolean
}

/** Public store catalog (`GET /api/products/storefront`): no prices, readable without signing in. */
export interface StorefrontProduct {
  id: string
  name: string
  description: string | null
  brand: string | null
  /** Path on the API host, e.g. `/assets/products/...`. */
  imageUrl: string | null
  images: string[]
  fdaCleared: boolean
  variantCount: number
  variants: string[]
  inStock: boolean
  /** A real compare-at price above the price. */
  onSale: boolean
  discountPercent: number | null
  createdAt: string
}

export interface StorefrontBrand {
  name: string
  productCount: number
  /** The photo the admin picked for this brand (Store home), else its first product's photo. */
  imageUrl: string | null
  /** The first product's photo, used when the admin has not picked one. */
  defaultImageUrl?: string | null
  /** Logo uploaded on the brand's collection (admin, Collections), for the round brand tiles. */
  logoUrl?: string | null
}

export interface Storefront {
  products: StorefrontProduct[]
  brands: StorefrontBrand[]
  /** Most units sold in paid orders over the last 90 days; empty when nothing sold. */
  bestSellerIds: string[]
  onSaleIds: string[]
  /** The hero's three photos picked in the admin (Store home); null = the store's built-in photo. */
  heroImages?: (string | null)[]
}

export interface CommerceProductList {
  items: CommerceProduct[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}
