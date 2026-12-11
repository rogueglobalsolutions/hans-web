import 'server-only'
import type { ApiResponse } from '@hans/shared'
import { apiUrl } from './api'

export interface Country {
  code: string
  name: string
  emoji?: string
  phoneCode?: string
}

/** Every country the backend knows, for the sign-up address and phone pickers. */
export async function getCountries(): Promise<Country[]> {
  try {
    const res = await fetch(apiUrl('/locations/countries'), { headers: { Accept: 'application/json' }, cache: 'no-store' })
    const body = (await res.json().catch(() => null)) as ApiResponse<Country[]> | null
    return res.ok && body?.success && Array.isArray(body.data) ? body.data : []
  } catch {
    return []
  }
}
