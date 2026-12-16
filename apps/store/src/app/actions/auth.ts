'use server'

import { redirect } from 'next/navigation'
import { STORE_ROLES, type ApiResponse, type LoginData } from '@hans/shared'
import { apiUrl } from '@/lib/api'
import { clearAllLines } from '@/lib/cart'
import { takeAfterLogin } from '@/lib/cartSync'
import { createSession, deleteSession } from '@/lib/session'
import { endVerification, startVerification } from '@/lib/verification'

export interface LoginState {
  error?: string
  /** A neutral message, e.g. an account still under review. */
  notice?: string
  email?: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type LoginResult = { data: LoginData } | { error: string }

async function backendLogin(email: string, password: string): Promise<LoginResult> {
  try {
    const res = await fetch(apiUrl('/auth/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email, password }),
      cache: 'no-store',
    })
    const body = (await res.json().catch(() => null)) as ApiResponse<LoginData> | null
    if (res.status === 429) return { error: 'Too many attempts. Please wait and try again.' }
    if (!res.ok || !body?.success || !body.data) return { error: body?.message || 'Invalid email or password.' }
    // Admin accounts answer with a sign-in code step instead of a session; they use the admin site.
    if (!body.data.token || !body.data.user) return { error: 'This account cannot sign in to the store.' }
    return { data: body.data }
  } catch {
    return { error: 'We could not reach the server. Please try again.' }
  }
}

/**
 * Where a signed-in account goes next, following the mobile app: an approved account gets a
 * store session; a medical professional who has not sent (or must resend) their license and ID
 * goes to verification; one already under review is told to wait. Returns state only when the
 * visitor stays on the form.
 */
async function routeAccount({ token, user }: LoginData, email: string): Promise<LoginState> {
  // Staff accounts sign in on the admin site, never on the public store.
  if (!STORE_ROLES.includes(user.role)) return { error: 'This account cannot sign in to the store.', email }

  switch (user.accountStatus) {
    case 'SUSPENDED':
      return { error: 'This account is suspended. Please contact us.', email }
    case 'PENDING_VERIFICATION':
      if (user.hasSubmittedVerification) {
        return {
          notice: 'Your professional account is still being reviewed. We will email you as soon as it is approved.',
          email,
        }
      }
      await startVerification({ token, email: user.email, fullName: user.fullName, resubmit: false })
      redirect('/register/verify')
    case 'REJECTED':
      await startVerification({ token, email: user.email, fullName: user.fullName, resubmit: true })
      redirect('/register/verify')
  }

  await endVerification()
  await createSession(token, user)
  // e.g. the cart reminder email's link sent a signed-out visitor here first.
  redirect((await takeAfterLogin()) ?? '/')
}

// Server Actions only accept same-origin POSTs, which protects these from CSRF.
export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')

  if (!EMAIL_RE.test(email) || !password) {
    return { error: 'Enter your email and password.', email }
  }

  const result = await backendLogin(email, password)
  if ('error' in result) return { error: result.error, email }
  return routeAccount(result.data, email)
}

export async function logout(): Promise<void> {
  await Promise.all([deleteSession(), clearAllLines(), endVerification()])
  redirect('/')
}

/* ─── Sign up: the same two account types and fields as the mobile app ─── */

export type AccountType = 'USER' | 'MED'

export interface RegisterState {
  error?: string
  /** Messages keyed by field name, shown under the field. */
  fields?: Record<string, string>
}

const MED_TITLES = ['MD', 'DO', 'NP', 'PA', 'RN', 'APRN', 'DNP', 'Other']

const text = (formData: FormData, name: string) => {
  const value = formData.get(name)
  return typeof value === 'string' ? value.trim() : ''
}

/** "+1" and "(555) 010-2030" become "+15550102030"; the backend checks the number itself. */
const phone = (dial: string, number: string) => {
  const digits = number.replace(/\D/g, '')
  return digits ? `+${dial.replace(/\D/g, '')}${digits}` : ''
}

export async function register(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const role: AccountType = text(formData, 'role') === 'MED' ? 'MED' : 'USER'
  const isMed = role === 'MED'
  const email = text(formData, 'email').toLowerCase()
  const password = String(formData.get('password') ?? '')
  const confirmPassword = String(formData.get('confirmPassword') ?? '')
  const titleOther = text(formData, 'medDirectorTitleOther')
  const existing = text(formData, 'isExistingCustomer')

  const payload = {
    role,
    fullName: text(formData, 'fullName'),
    email,
    phoneNumber: phone(text(formData, 'phoneDial'), text(formData, 'phoneNumber')),
    password,
    confirmPassword,
    country: text(formData, 'country') || undefined,
    stateProvince: text(formData, 'stateProvince') || undefined,
    city: text(formData, 'city') || undefined,
    zipCode: text(formData, 'zipCode') || undefined,
    address: text(formData, 'address') || undefined,
    ...(isMed && {
      medDirectorFullName: text(formData, 'medDirectorFullName'),
      medDirectorTitle: text(formData, 'medDirectorTitle'),
      medDirectorTitleOther: text(formData, 'medDirectorTitle') === 'Other' ? titleOther : undefined,
      practiceName: text(formData, 'practiceName'),
      practiceAddressLine1: text(formData, 'practiceAddressLine1'),
      practiceAddressLine2: text(formData, 'practiceAddressLine2') || undefined,
      practiceCountry: text(formData, 'practiceCountry'),
      practiceState: text(formData, 'practiceState'),
      practiceCity: text(formData, 'practiceCity'),
      practiceZipCode: text(formData, 'practiceZipCode'),
      practicePhone: phone(text(formData, 'practicePhoneDial'), text(formData, 'practicePhone')),
      isExistingCustomer: existing === 'yes' ? true : existing === 'no' ? false : undefined,
      agreedToTerms: formData.get('agreedToTerms') === 'on',
      subscribedToUpdates: formData.get('subscribedToUpdates') === 'on',
    }),
  }

  // The same checks as the app, so the visitor sees every problem at once.
  const fields: Record<string, string> = {}
  if (!payload.fullName) fields.fullName = 'Enter your full name.'
  if (!EMAIL_RE.test(email)) fields.email = 'Enter a valid email.'
  if (!payload.phoneNumber) fields.phoneNumber = 'Enter your phone number.'
  if (!payload.country) fields.country = 'Choose your country.'
  if (!payload.stateProvince) fields.stateProvince = 'Enter your state or province.'
  if (!payload.city) fields.city = 'Enter your city.'
  if (!payload.zipCode) fields.zipCode = 'Enter your zip code.'
  if (!payload.address) fields.address = 'Enter your address.'
  if (password.length < 8) fields.password = 'Use at least 8 characters.'
  if (!confirmPassword) fields.confirmPassword = 'Confirm your password.'
  else if (password !== confirmPassword) fields.confirmPassword = 'The passwords do not match.'
  if (payload.medDirectorTitle !== undefined) {
    if (!payload.medDirectorFullName) fields.medDirectorFullName = 'Enter the medical director’s name.'
    if (!MED_TITLES.includes(payload.medDirectorTitle)) fields.medDirectorTitle = 'Choose a title.'
    if (payload.medDirectorTitle === 'Other' && !titleOther) fields.medDirectorTitleOther = 'Enter the title.'
    if (!payload.practiceName) fields.practiceName = 'Enter the practice name.'
    if (!payload.practiceAddressLine1) fields.practiceAddressLine1 = 'Enter the practice address.'
    if (!payload.practiceAddressLine2) fields.practiceAddressLine2 = 'Enter the suite, unit or floor.'
    if (!payload.practiceCountry) fields.practiceCountry = 'Choose a country.'
    if (!payload.practiceState) fields.practiceState = 'Enter the state.'
    if (!payload.practiceCity) fields.practiceCity = 'Enter the city.'
    if (!payload.practiceZipCode) fields.practiceZipCode = 'Enter the zip code.'
    if (!payload.practicePhone) fields.practicePhone = 'Enter the practice phone number.'
    if (payload.isExistingCustomer === undefined) fields.isExistingCustomer = 'Choose yes or no.'
    if (!payload.agreedToTerms) fields.agreedToTerms = 'You need to agree to the Terms of Service.'
  }
  if (Object.keys(fields).length) return { error: 'Please check the highlighted fields.', fields }

  try {
    const res = await fetch(apiUrl('/auth/register'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store',
    })
    const body = (await res.json().catch(() => null)) as (ApiResponse<unknown> & { errors?: string[] }) | null
    if (!res.ok || !body?.success) {
      const messages = body?.errors?.length ? body.errors : [body?.message || 'We could not create your account.']
      return { error: messages.join(' '), fields: fieldsFromMessages(messages) }
    }
  } catch {
    return { error: 'We could not reach the server. Please try again.' }
  }

  // The account exists: sign straight in, which also sends a professional on to verification.
  const result = await backendLogin(email, password)
  if ('error' in result) redirect('/login')
  await routeAccount(result.data, email)
  return {}
}

/** Points backend messages at the field they are about, as the app does. */
function fieldsFromMessages(messages: string[]): Record<string, string> {
  const fields: Record<string, string> = {}
  for (const m of messages) {
    const l = m.toLowerCase()
    if (l.includes('practice phone')) fields.practicePhone = m
    else if (l.includes('phone')) fields.phoneNumber = m
    else if (l.includes('email')) fields.email = m
    else if (l.includes('password')) fields.password = m
  }
  return fields
}
