'use client'

import { useActionState } from 'react'
import { login, type LoginState } from '@/app/actions/auth'

const field =
  'h-11 rounded-[10px] border border-rule-strong bg-plate px-3.5 text-[15px] font-normal text-ink outline-none transition-[box-shadow,border-color] focus:border-navy focus:shadow-[0_0_0_3px_var(--color-navy-tint)]'

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {})

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-[13.5px] font-semibold text-ink-2">
        Email
        <input name="email" type="email" autoComplete="email" required defaultValue={state.email} className={field} />
      </label>
      <label className="flex flex-col gap-1.5 text-[13.5px] font-semibold text-ink-2">
        Password
        <input name="password" type="password" autoComplete="current-password" required className={field} />
      </label>
      {state.error && (
        <p role="alert" className="rounded-[10px] bg-crimson-tint px-3.5 py-2.5 text-[13.5px] text-crimson-deep">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn btn-primary mt-2 w-full disabled:opacity-60">
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}
