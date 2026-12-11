'use server'

import type { ApiResponse } from '@hans/shared'
import { apiUrl } from '@/lib/api'
import { endVerification, getPendingVerification, startVerification } from '@/lib/verification'

/* ─── States and cities for the sign-up address pickers ─── */

export interface Place {
  code: string
  name: string
}

const CODE_RE = /^[A-Za-z0-9-]{1,10}$/

async function places(path: string): Promise<{ code?: string; name: string }[]> {
  try {
    const res = await fetch(apiUrl(path), { headers: { Accept: 'application/json' }, cache: 'no-store' })
    const body = (await res.json().catch(() => null)) as ApiResponse<{ code?: string; name: string }[]> | null
    return res.ok && body?.success && Array.isArray(body.data) ? body.data : []
  } catch {
    return []
  }
}

export async function loadStates(countryCode: string): Promise<Place[]> {
  if (!CODE_RE.test(countryCode)) return []
  const list = await places(`/locations/states/${countryCode}`)
  return list.map((s) => ({ code: s.code ?? s.name, name: s.name }))
}

export async function loadCities(countryCode: string, stateCode: string): Promise<Place[]> {
  if (!CODE_RE.test(countryCode) || !CODE_RE.test(stateCode)) return []
  const list = await places(`/locations/cities/${countryCode}/${stateCode}`)
  return list.map((c) => ({ code: c.name, name: c.name }))
}

/* ─── Professional verification: license number and both sides of an ID ─── */

export interface VerifyState {
  done?: boolean
  error?: string
}

/** What the backend accepts for ID photos (see hans-mobile-api middleware/upload.ts). */
const ID_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
const ID_MAX_BYTES = 5 * 1024 * 1024

function checkPhoto(value: FormDataEntryValue | null, side: string): File | string {
  if (!(value instanceof File) || value.size === 0) return `Add a photo of the ${side} of your ID.`
  if (!ID_TYPES.includes(value.type)) return `The ${side} photo must be a JPEG, PNG, WebP or HEIC image.`
  if (value.size > ID_MAX_BYTES) return `The ${side} photo is larger than 5 MB.`
  return value
}

export async function submitVerification(_prev: VerifyState, formData: FormData): Promise<VerifyState> {
  const pending = await getPendingVerification()
  if (!pending) return { error: 'This page has expired. Please sign in again to continue.' }
  if (pending.submitted) return { done: true }

  const license = String(formData.get('medicalLicenseNumber') ?? '').trim()
  if (!license) return { error: 'Enter your medical license number.' }
  const front = checkPhoto(formData.get('idDocumentFront'), 'front')
  if (typeof front === 'string') return { error: front }
  const back = checkPhoto(formData.get('idDocumentBack'), 'back')
  if (typeof back === 'string') return { error: back }

  const upload = new FormData()
  upload.set('medicalLicenseNumber', license)
  upload.set('idDocumentFront', front, front.name || 'front.jpg')
  upload.set('idDocumentBack', back, back.name || 'back.jpg')

  try {
    const res = await fetch(apiUrl(pending.resubmit ? '/verification/resubmit' : '/verification/submit'), {
      method: 'POST',
      headers: { Accept: 'application/json', Authorization: `Bearer ${pending.token}` },
      body: upload,
      cache: 'no-store',
    })
    const body = (await res.json().catch(() => null)) as (ApiResponse<unknown> & { errors?: string[] }) | null
    if (res.status === 401) {
      await endVerification()
      return { error: 'This page has expired. Please sign in again to continue.' }
    }
    if (!res.ok || !body?.success) {
      return { error: body?.errors?.join(' ') || body?.message || 'We could not send your documents. Please try again.' }
    }
  } catch {
    return { error: 'We could not reach the server. Please try again.' }
  }

  // As in the app, the visitor stays signed out until an admin approves the account. The token is
  // dropped now; what remains only lets this page keep showing "in review" (and to whom).
  await startVerification({ token: '', email: pending.email, fullName: pending.fullName, resubmit: false, submitted: true })
  return { done: true }
}
