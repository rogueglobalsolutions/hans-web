'use server'

import { redirect } from 'next/navigation'
import { STORE_ROLES, type ApiResponse, type LoginData } from '@hans/shared'
import { apiUrl } from '@/lib/api'
import { createSession, deleteSession } from '@/lib/session'

export interface LoginState {
  error?: string
  email?: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Server Actions only accept same-origin POSTs, which protects these from CSRF.
export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')

  if (!EMAIL_RE.test(email) || !password) {
    return { error: 'Enter your email and password.', email }
  }

  let data: LoginData | undefined
  try {
    const res = await fetch(apiUrl('/auth/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email, password }),
      cache: 'no-store',
    })
    const body = (await res.json().catch(() => null)) as ApiResponse<LoginData> | null
    if (res.status === 429) return { error: 'Too many attempts. Please wait and try again.', email }
    if (!res.ok || !body?.success || !body.data) {
      return { error: body?.message || 'Invalid email or password.', email }
    }
    data = body.data
  } catch {
    return { error: 'We could not reach the server. Please try again.', email }
  }

  // Staff accounts sign in on the admin site, never on the public store.
  if (!STORE_ROLES.includes(data.user.role)) {
    return { error: 'This account cannot sign in to the store.', email }
  }

  await createSession(data.token, data.user)
  redirect('/account')
}

export async function logout(): Promise<void> {
  await deleteSession()
  redirect('/')
}
