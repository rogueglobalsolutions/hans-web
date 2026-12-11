'use client'

import Link from 'next/link'
import { useActionState, useState } from 'react'
import { login, type LoginState } from '@/app/actions/auth'
import { IconLock, IconMail } from '@/components/icons'
import { authField, authIcon, delay as step } from '@/lib/auth-ui'

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {})
  const [shown, setShown] = useState(false)
  // Each failed attempt re-keys the message so the shake plays again.
  const [attempt, setAttempt] = useState(0)

  return (
    <form action={action} onSubmit={() => setAttempt((n) => n + 1)} className="flex flex-col gap-5">
      <div style={step(260)} className="rise flex flex-col gap-2">
        <label htmlFor="login-email" className="text-[12.5px] font-semibold text-ink-2">
          Email
        </label>
        <div className="auth-field relative">
          <IconMail width={18} height={18} className={authIcon} />
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="Enter your email"
            defaultValue={state.email}
            className={authField}
          />
        </div>
      </div>

      <div style={step(340)} className="rise flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <label htmlFor="login-password" className="text-[12.5px] font-semibold text-ink-2">
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-[12.5px] font-semibold text-navy transition-colors hover:text-navy-700"
          >
            Forgot password?
          </Link>
        </div>
        <div className="auth-field relative">
          <IconLock width={18} height={18} className={authIcon} />
          <input
            id="login-password"
            name="password"
            type={shown ? 'text' : 'password'}
            autoComplete="current-password"
            required
            placeholder="Enter password"
            className={`${authField} pr-14`}
          />
          <button
            type="button"
            onClick={() => setShown((s) => !s)}
            aria-label={shown ? 'Hide password' : 'Show password'}
            aria-pressed={shown}
            className="absolute inset-y-2 right-2 flex w-10 items-center justify-center rounded-[10px] text-ink-3 transition-colors hover:bg-navy-wash hover:text-navy"
          >
            <span key={String(shown)} className="pop flex">
              {shown ? <EyeOff /> : <Eye />}
            </span>
          </button>
        </div>
      </div>

      {state.error && (
        <p key={attempt} role="alert" className="shake rounded-[12px] bg-crimson-tint px-4 py-3 text-[12.5px] text-crimson-deep">
          {state.error}
        </p>
      )}
      {state.notice && !state.error && (
        <p role="status" className="tick rounded-[12px] bg-navy-wash px-4 py-3 text-[12.5px] text-navy">
          {state.notice}
        </p>
      )}

      <div style={step(420)} className="rise mt-1">
        <button type="submit" disabled={pending} className="btn btn-primary btn-sheen h-[52px] w-full text-[14px] disabled:opacity-70">
          {pending ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            'Sign in'
          )}
        </button>
      </div>
    </form>
  )
}

function Eye() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function EyeOff() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18" />
    </svg>
  )
}
