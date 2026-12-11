import 'server-only'
import { io } from 'next/cache'
import { cookies } from 'next/headers'
import { seal, unseal } from './session'

/**
 * A medical professional whose account is not yet approved never gets a store session: they
 * cannot see prices or order. While they upload their license and ID, the backend token sits in
 * this separate, short-lived cookie that only the verification page reads.
 */
const COOKIE_NAME = 'hans_store_verify'
const MAX_AGE_SECONDS = 60 * 60

export interface PendingVerification {
  token: string
  email: string
  fullName: string
  /** The last submission was rejected, so this one goes to the resubmit endpoint. */
  resubmit: boolean
  /** Documents are sent: the token is dropped and the page shows "in review". */
  submitted?: boolean
  expiresAt: number
}

export async function getPendingVerification(): Promise<PendingVerification | null> {
  const value = (await cookies()).get(COOKIE_NAME)?.value
  if (!value) return null
  await io()
  return unseal<PendingVerification>(value)
}

export async function startVerification(v: Omit<PendingVerification, 'expiresAt'>): Promise<void> {
  ;(await cookies()).set(COOKIE_NAME, seal({ ...v, expiresAt: Date.now() + MAX_AGE_SECONDS * 1000 }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  })
}

export async function endVerification(): Promise<void> {
  ;(await cookies()).delete(COOKIE_NAME)
}
