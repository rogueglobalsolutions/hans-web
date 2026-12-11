'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import type { ApiResponse } from '@hans/shared'
import { ApiError, apiUrl, backendFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/auth'
import { updateSessionUser } from '@/lib/session'

export interface FormState {
  ok?: boolean
  error?: string
  message?: string
}

const text = (value: FormDataEntryValue | null) => (typeof value === 'string' ? value.trim() : '')
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function failure(error: unknown, fallback: string): FormState {
  if (error instanceof ApiError && error.status < 500) return { error: error.message }
  return { error: fallback }
}

/* ─── Profile and password (signed in) ─── */

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await getCurrentUser())) return { error: 'Please sign in again.' }
  const fullName = text(formData.get('fullName'))
  const phoneNumber = text(formData.get('phoneNumber'))
  if (!fullName) return { error: 'Enter your full name.' }
  if (!phoneNumber) return { error: 'Enter your phone number.' }
  try {
    await backendFetch('/auth/profile', { method: 'PATCH', body: JSON.stringify({ fullName, phoneNumber }) })
    await updateSessionUser({ fullName, phoneNumber })
    revalidatePath('/', 'layout')
    return { ok: true, message: 'Your details are saved.' }
  } catch (e) {
    return failure(e, 'We could not save your details. Please try again.')
  }
}

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await getCurrentUser())) return { error: 'Please sign in again.' }
  const currentPassword = String(formData.get('currentPassword') ?? '')
  const newPassword = String(formData.get('newPassword') ?? '')
  const confirmPassword = String(formData.get('confirmPassword') ?? '')
  if (!currentPassword) return { error: 'Enter your current password.' }
  if (newPassword.length < 8) return { error: 'The new password needs at least 8 characters.' }
  if (newPassword !== confirmPassword) return { error: 'The new passwords do not match.' }
  try {
    await backendFetch('/auth/change-password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
    })
    return { ok: true, message: 'Your password is changed.' }
  } catch (e) {
    return failure(e, 'We could not change your password. Please try again.')
  }
}

/* ─── Forgot password (signed out): email → 6-digit code → new password ─── */

/**
 * The reset token from a verified code stays in a short-lived httpOnly cookie, so it never
 * reaches browser JavaScript. Only the email (not secret) travels back to the form.
 */
const RESET_COOKIE = 'hans_store_reset'

async function publicPost<T>(path: string, body: unknown): Promise<ApiResponse<T> & { status: number }> {
  const res = await fetch(apiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  const json = (await res.json().catch(() => null)) as ApiResponse<T> | null
  return { ...(json ?? { success: false }), status: res.status }
}

export interface ResetState {
  step: 'email' | 'code' | 'password' | 'done'
  email?: string
  error?: string
  notice?: string
}

export async function resetStep(prev: ResetState, formData: FormData): Promise<ResetState> {
  const intent = text(formData.get('intent'))
  try {
    if (intent === 'send' || intent === 'resend') {
      const email = text(formData.get('email')).toLowerCase() || prev.email || ''
      if (!EMAIL_RE.test(email)) return { step: 'email', email, error: 'Enter the email you use to sign in.' }
      const res = await publicPost('/auth/forgot-password', { email })
      if (res.status === 429) return { ...prev, email, error: 'Too many requests. Please wait a few minutes and try again.' }
      // The backend answers the same way whether or not the email is registered.
      return {
        step: 'code',
        email,
        notice: intent === 'resend' ? 'We sent a new code.' : undefined,
      }
    }

    if (intent === 'verify') {
      const email = prev.email ?? ''
      const otp = text(formData.get('otp')).replace(/\D/g, '')
      if (otp.length !== 6) return { ...prev, error: 'Enter the 6-digit code from the email.' }
      const res = await publicPost<{ resetToken: string }>('/auth/verify-otp', { email, otp })
      if (res.status === 429) return { ...prev, error: 'Too many attempts. Please wait and request a new code.' }
      if (!res.success || !res.data?.resetToken) return { ...prev, error: 'That code is wrong or has expired.' }
      ;(await cookies()).set(RESET_COOKIE, res.data.resetToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
        maxAge: 15 * 60,
      })
      return { step: 'password', email }
    }

    if (intent === 'reset') {
      const newPassword = String(formData.get('newPassword') ?? '')
      const confirmPassword = String(formData.get('confirmPassword') ?? '')
      if (newPassword.length < 8) return { ...prev, error: 'The new password needs at least 8 characters.' }
      if (newPassword !== confirmPassword) return { ...prev, error: 'The passwords do not match.' }
      const jar = await cookies()
      const resetToken = jar.get(RESET_COOKIE)?.value
      if (!resetToken) return { step: 'email', email: prev.email, error: 'This reset has expired. Please start again.' }
      const res = await publicPost('/auth/reset-password', { resetToken, newPassword, confirmPassword })
      if (!res.success) return { ...prev, error: res.message || 'We could not reset your password. Please start again.' }
      jar.delete(RESET_COOKIE)
      return { step: 'done', email: prev.email }
    }
  } catch {
    return { ...prev, error: 'We could not reach the server. Please try again.' }
  }
  return prev
}
