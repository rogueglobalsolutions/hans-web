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
}

export interface CommerceProductList {
  items: CommerceProduct[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}
