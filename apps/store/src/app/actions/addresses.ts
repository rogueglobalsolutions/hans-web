'use server'

import { revalidatePath } from 'next/cache'
import { ApiError, backendFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/auth'
import type { AddressFields, SavedAddress } from '@/lib/addresses'

export type AddressResult = { ok: true; address?: SavedAddress } | { ok: false; error: string }

function failure(error: unknown, fallback: string): AddressResult {
  if (error instanceof ApiError && error.status < 500) return { ok: false, error: error.message }
  return { ok: false, error: fallback }
}

async function signedInMed(): Promise<boolean> {
  const user = await getCurrentUser()
  return user?.role === 'MED'
}

/** Saves a new address, or changes one when `id` is given. */
export async function saveAddress(fields: AddressFields & { label?: string }, id?: string): Promise<AddressResult> {
  if (!(await signedInMed())) return { ok: false, error: 'Please sign in again.' }
  const body = JSON.stringify({
    label: fields.label?.trim() || null,
    address1: fields.address1,
    address2: fields.address2,
    city: fields.city,
    state: fields.state,
    zipCode: fields.zipCode,
    country: fields.country,
  })
  try {
    const address = id
      ? await backendFetch<SavedAddress>(`/orders/addresses/${encodeURIComponent(id)}`, { method: 'PATCH', body })
      : await backendFetch<SavedAddress>('/orders/addresses', { method: 'POST', body })
    revalidatePath('/account')
    return { ok: true, address }
  } catch (e) {
    return failure(e, 'We could not save this address. Please try again.')
  }
}

export async function deleteAddress(id: string): Promise<AddressResult> {
  if (!(await signedInMed())) return { ok: false, error: 'Please sign in again.' }
  try {
    await backendFetch(`/orders/addresses/${encodeURIComponent(id)}`, { method: 'DELETE' })
    revalidatePath('/account')
    return { ok: true }
  } catch (e) {
    return failure(e, 'We could not remove this address. Please try again.')
  }
}
