import { API_BASE_URL, authHeaders } from '../products/utils'

/** The backend keeps phone numbers in E.164 (+ then country code and number, no spaces). */
export function normalizePhone(value: string) {
  return value.replace(/[\s().-]/g, '')
}

export function isE164(value: string) {
  return /^\+[1-9]\d{7,14}$/.test(value)
}

export function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export const MIN_PASSWORD = 8

/** Sends JSON and returns `data`, or throws the backend's message (or its first validation error). */
export async function sendJson<T>(
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  token: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: authHeaders(token, body !== undefined),
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || !json.success) {
    const detail = Array.isArray(json.errors) && json.errors.length > 0 ? json.errors[0] : null
    throw new Error(detail || json.message || 'Request failed')
  }
  return json.data as T
}
