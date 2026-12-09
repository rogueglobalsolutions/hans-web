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

function seal(session: Session): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(), iv)
  const body = Buffer.concat([cipher.update(JSON.stringify(session), 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url')
}

function unseal(value: string): Session | null {
  try {
    const raw = Buffer.from(value, 'base64url')
    const decipher = createDecipheriv('aes-256-gcm', key(), raw.subarray(0, 12))
    decipher.setAuthTag(raw.subarray(12, 28))
    const json = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8')
    const session = JSON.parse(json) as Session
    return session.expiresAt > Date.now() ? session : null
  } catch {
    return null
  }
}

export async function getSession(): Promise<Session | null> {
  const value = (await cookies()).get(COOKIE_NAME)?.value
  if (!value) return null
  // The expiry check reads the clock: mark it as request-time work so prerendering stops here.
  await io()
  return unseal(value)
}

export async function createSession(token: string, user: AuthUser): Promise<void> {
  const session: Session = {
    token,
    user: { id: user.id, fullName: user.fullName, email: user.email, role: user.role },
    expiresAt: Date.now() + MAX_AGE_SECONDS * 1000,
  }
  ;(await cookies()).set(COOKIE_NAME, seal(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  })
}

export async function deleteSession(): Promise<void> {
  ;(await cookies()).delete(COOKIE_NAME)
}

export const SESSION_COOKIE_NAME = COOKIE_NAME
