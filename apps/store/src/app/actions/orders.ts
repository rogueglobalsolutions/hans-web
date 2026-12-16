'use server'

import { revalidatePath } from 'next/cache'
import { ApiError, backendFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/auth'

export type CancellationResult = { ok: true } | { ok: false; error: string }

/** Asks the shop to cancel an order that has not shipped yet. The admin approves or declines it. */
export async function requestCancellation(orderId: string, reason: string): Promise<CancellationResult> {
  const user = await getCurrentUser()
  if (user?.role !== 'MED') return { ok: false, error: 'Please sign in again.' }
  const text = reason.trim()
  if (!text) return { ok: false, error: 'Tell us why you want to cancel.' }
  if (text.length > 500) return { ok: false, error: 'Keep the reason under 500 characters.' }
  try {
    await backendFetch(`/orders/${encodeURIComponent(orderId)}/request-cancellation`, {
      method: 'POST',
      body: JSON.stringify({ reason: text }),
    })
    revalidatePath(`/orders/${orderId}`)
    revalidatePath('/orders')
    return { ok: true }
  } catch (e) {
    if (e instanceof ApiError && e.status < 500) return { ok: false, error: e.message }
    return { ok: false, error: 'We could not send your request. Please try again.' }
  }
}
