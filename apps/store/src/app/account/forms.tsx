'use client'

import { useActionState, useEffect, useRef } from 'react'
import { changePassword, updateProfile, type FormState } from '@/app/actions/account'

const field =
  'h-11 w-full rounded-[10px] border border-rule-strong bg-plate px-3.5 text-[13.5px] font-normal text-ink outline-none transition-[box-shadow,border-color] focus:border-navy focus:shadow-[0_0_0_3px_var(--color-navy-tint)] disabled:bg-well disabled:text-ink-3'
const label = 'flex flex-col gap-1.5 text-[12px] font-semibold text-ink-2'

function Feedback({ state }: { state: FormState }) {
  if (state.error) {
    return (
      <p role="alert" className="rounded-[10px] bg-crimson-tint px-3.5 py-2.5 text-[12px] text-crimson-deep">
        {state.error}
      </p>
    )
  }
  if (state.ok && state.message) {
    return (
      <p role="status" className="rise rounded-[10px] bg-good-tint px-3.5 py-2.5 text-[12px] text-good">
        {state.message}
      </p>
    )
  }
  return null
}

export function ProfileForm({ fullName, email, phoneNumber }: { fullName: string; email: string; phoneNumber: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, {})
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <label className={label}>
        Full name
        <input name="fullName" autoComplete="name" required defaultValue={fullName} className={field} />
      </label>
      <label className={label}>
        Phone number
        <input name="phoneNumber" type="tel" autoComplete="tel" required defaultValue={phoneNumber} className={field} />
      </label>
      <label className={`${label} sm:col-span-2`}>
        Email
        <input value={email} disabled readOnly className={field} />
        <span className="text-[11.5px] font-normal text-ink-3">Your sign-in email cannot be changed here. Contact us if it needs to change.</span>
      </label>
      <div className="flex flex-col gap-3 sm:col-span-2">
        <Feedback state={state} />
        <button type="submit" disabled={pending} className="btn btn-primary w-fit disabled:opacity-60">
          {pending ? 'Saving…' : 'Save details'}
        </button>
      </div>
    </form>
  )
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePassword, {})
  const form = useRef<HTMLFormElement>(null)
  // Clear the fields once the change went through.
  useEffect(() => {
    if (state.ok) form.current?.reset()
  }, [state])
  return (
    <form ref={form} action={action} className="grid gap-4 sm:grid-cols-2">
      <label className={`${label} sm:col-span-2`}>
        Current password
        <input name="currentPassword" type="password" autoComplete="current-password" required className={field} />
      </label>
      <label className={label}>
        New password
        <input name="newPassword" type="password" autoComplete="new-password" minLength={8} required className={field} />
      </label>
      <label className={label}>
        Confirm new password
        <input name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required className={field} />
      </label>
      <div className="flex flex-col gap-3 sm:col-span-2">
        <Feedback state={state} />
        <button type="submit" disabled={pending} className="btn w-fit border border-navy bg-plate text-navy hover:bg-navy-wash disabled:opacity-60">
          {pending ? 'Changing…' : 'Change password'}
        </button>
      </div>
    </form>
  )
}
