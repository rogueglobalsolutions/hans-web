import 'server-only'
import type { ApiResponse } from '@hans/shared'
import { getSession } from './session'

/**
 * Server-side calls to hans-mobile-api. API_URL is read on the server only, so the
 * browser talks to the store and never to the backend directly.
 */
export function apiUrl(path: string): string {
  const base = process.env.API_URL
  if (!base) throw new Error('API_URL is not set')
  return `${base.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

/**
 * True when the backend refused the customer's token itself: the account was deleted or suspended
 * (401), or the token expired or is invalid (403 "Invalid or expired token"). A 403 for a role that
 * may not use an endpoint is not one: that customer is still signed in.
 */
export function isSessionRejected(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false
  return error.status === 401 || (error.status === 403 && /invalid or expired token/i.test(error.message))
}

/** Calls the backend, sending the signed-in customer's token when there is one. */
export async function backendFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const session = await getSession()
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (session) headers.set('Authorization', `Bearer ${session.token}`)

  const res = await fetch(apiUrl(path), { ...init, headers, cache: 'no-store' })
  const body = (await res.json().catch(() => null)) as ApiResponse<T> | null

  if (!res.ok || !body?.success) {
    throw new ApiError(body?.message || body?.errors?.[0] || `Request failed (${res.status})`, res.status)
  }
  return body.data as T
}
