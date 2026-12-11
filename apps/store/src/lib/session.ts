import 'server-only'
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { io } from 'next/cache'
import { cookies } from 'next/headers'
import type { AuthUser } from '@hans/shared'

/**
 * The store keeps the backend JWT in an encrypted, httpOnly cookie. Browser JavaScript
 * never sees the token, so an XSS bug on the store cannot steal it. The cookie has no
 * Domain attribute, so it stays on the store's own host and is never sent to admin.
 */
const COOKIE_NAME = 'hans_store_session'
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60 // matches the backend JWT lifetime (7d)

export interface Session {
  token: string
  user: AuthUser
  expiresAt: number
}

function key(): Buffer {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must be set to at least 32 characters')
  }
  return createHash('sha256').update(secret).digest()
}

/** Encrypts and authenticates a value for an httpOnly cookie (AES-256-GCM). */
export function seal(value: { expiresAt: number }): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(), iv)
  const body = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url')
}

/** Opens a sealed cookie value; null when it was tampered with or has expired. */
export function unseal<T extends { expiresAt: number }>(value: string): T | null {
  try {
    const raw = Buffer.from(value, 'base64url')
    const decipher = createDecipheriv('aes-256-gcm', key(), raw.subarray(0, 12))
    decipher.setAuthTag(raw.subarray(12, 28))
    const json = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8')
    const parsed = JSON.parse(json) as T
    return parsed.expiresAt > Date.now() ? parsed : null
  } catch {
    return null
  }
}

export async function getSession(): Promise<Session | null> {
  const value = (await cookies()).get(COOKIE_NAME)?.value
  if (!value) return null
  // The expiry check reads the clock: mark it as request-time work so prerendering stops here.
  await io()
  return unseal<Session>(value)
}

export async function createSession(token: string, user: AuthUser): Promise<void> {
  const session: Session = {
    token,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      accountStatus: user.accountStatus,
      phoneNumber: user.phoneNumber ?? null,
    },
    expiresAt: Date.now() + MAX_AGE_SECONDS * 1000,
  }
  await writeSession(session)
}

async function writeSession(session: Session): Promise<void> {
  ;(await cookies()).set(COOKIE_NAME, seal(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: Math.max(0, Math.floor((session.expiresAt - Date.now()) / 1000)),
  })
}

/** Keeps the cookie's copy of the profile in step after the customer edits it. */
export async function updateSessionUser(patch: Pick<AuthUser, 'fullName' | 'phoneNumber'>): Promise<void> {
  const session = await getSession()
  if (!session) return
  await writeSession({ ...session, user: { ...session.user, ...patch } })
}

export async function deleteSession(): Promise<void> {
  ;(await cookies()).delete(COOKIE_NAME)
}

export const SESSION_COOKIE_NAME = COOKIE_NAME
