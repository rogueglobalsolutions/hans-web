import 'server-only'
import type { ProductReviewsPage } from '@hans/shared'
import { backendFetch, isSessionRejected } from './api'
import { getSession } from './session'
import { redirect } from 'next/navigation'

/** Reviews and sales count of a product for a signed-in viewer; null for guests or when the backend fails. */
export async function getProductReviews(productId: string, page = 1): Promise<ProductReviewsPage | null> {
  if (!(await getSession())) return null
  try {
    return await backendFetch<ProductReviewsPage>(`/products/${encodeURIComponent(productId)}/reviews?page=${page}&limit=20`)
  } catch (e) {
    if (isSessionRejected(e)) redirect('/session-expired')
    return null
  }
}

/** The customer's own reviews by product, to show "Reviewed" or "Write a review" on order pages. */
export async function getMyReviewedProducts(): Promise<Map<string, { status: string; rating: number }>> {
  try {
    const list = await backendFetch<{ productId: string; status: string; rating: number }[]>('/products/reviews/mine')
    return new Map(list.map((r) => [r.productId, { status: r.status, rating: r.rating }]))
  } catch {
    return new Map()
  }
}

/** Review photos and videos are private on the backend; the store serves them through /review-media. */
export function reviewMediaSrc(url: string): string {
  const file = url.split('/').pop() ?? ''
  return `/review-media/${encodeURIComponent(file)}`
}
