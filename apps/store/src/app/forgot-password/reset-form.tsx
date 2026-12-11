'use client'

import Link from 'next/link'
import { useActionState, useState } from 'react'
import { resetStep, type ResetState } from '@/app/actions/account'
import { IconLock, IconMail, IconShield } from '@/components/icons'
import { authField, authIcon, delay as step } from '@/lib/auth-ui'

const label = 'text-[12.5px] font-semibold text-ink-2'

const STEPS: ResetState['step'][] = ['email', 'code', 'password']

const COPY: Record<Exclude<ResetState['step'], 'done'>, { title: string; button: string }> = {
  email: { title: 'Reset your password', button: 'Send code' },
  code: { title: 'Check your email', button: 'Verify code' },
  password: { title: 'Choose a new password', button: 'Save new password' },
}

export function ResetForm() {
  const [state, action, pending] = useActionState<ResetState, FormData>(resetStep, { step: 'email' })
  // Each submit re-keys the error so its shake plays again.
  const [attempt, setAttempt] = useState(0)
  const index = STEPS.indexOf(state.step)

  if (state.step === 'done') {
    return (
      <div role="status" className="flex flex-col items-start gap-4">
        <svg width="56" height="56" viewBox="0 0 28 28" fill="none" aria-hidden className="text-good">
          <circle cx="14" cy="14" r="12" stroke="currentColor" strokeWidth="2" className="draw-ring" />
          <path d="m9 14.5 3.2 3.2L19 11" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="draw-check" />
        </svg>
        <h1 style={step(200)} className="auth-title text-[clamp(30px,2.8vw,38px)] font-semibold leading-[1.08] tracking-[-0.04em]">
          Password changed
        </h1>
        <p style={step(320)} className="rise text-[14px] text-ink-3">
          You can now sign in with your new password.
        </p>
        <div style={step(420)} className="rise mt-3 w-full">
          <Link href="/login" className="btn btn-primary btn-sheen h-[52px] w-full text-[14px]">
            Sign in
          </Link>
        </div>
      </div>
    )
  }

  const copy = COPY[state.step]
  const first = state.step === 'email'

  return (
    <div className="flex flex-col gap-7">
      <div>
        <ol style={step(60)} className="rise mb-6 flex gap-1.5" aria-label={`Step ${index + 1} of 3`}>
          {STEPS.map((s, i) => (
            <li key={s} className="h-1.5 flex-1 overflow-hidden rounded-full bg-rule">
              <span
                className="step-fill block h-full rounded-full bg-navy"
                style={{ transform: `scaleX(${i <= index ? 1 : 0})`, transitionDelay: `${i === index ? 120 : 0}ms` }}
              />
            </li>
          ))}
        </ol>
        {/* Re-keyed per step so the heading and its line play in again. */}
        <div key={state.step}>
          <h1
            style={step(first ? 80 : 0)}
            className="auth-title text-[clamp(30px,2.8vw,38px)] font-semibold leading-[1.08] tracking-[-0.04em] text-ink"
          >
            {copy.title}
          </h1>
          <p style={step(first ? 180 : 80)} className="rise mt-3 text-[14px] text-ink-3">
            {state.step === 'email' && 'Enter the email you sign in with and we will send you a 6-digit code.'}
            {state.step === 'code' && (
              <>
                If <strong className="font-semibold text-ink-2">{state.email}</strong> has an account, a 6-digit code is on its way.
                It works for 10 minutes.
              </>
            )}
            {state.step === 'password' && 'Use at least 8 characters.'}
          </p>
        </div>
      </div>

      <form key={state.step} action={action} onSubmit={() => setAttempt((n) => n + 1)} className="flex flex-col gap-5">
        <div style={step(first ? 260 : 140)} className="rise flex flex-col gap-5">
          {state.step === 'email' && (
            <Field id="reset-email" text="Email" icon={<IconMail width={18} height={18} className={authIcon} />}>
              <input
                id="reset-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="Enter your email"
                defaultValue={state.email}
                autoFocus
                className={authField}
              />
            </Field>
          )}
          {state.step === 'code' && (
            <Field id="reset-otp" text="6-digit code" icon={<IconShield width={18} height={18} className={authIcon} />}>
              <input
                id="reset-otp"
                name="otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                required
                autoFocus
                placeholder="••••••"
                className={`${authField} text-center text-[20px] font-semibold tracking-[0.5em] tabular-nums`}
              />
            </Field>
          )}
          {state.step === 'password' && (
            <>
              <Field id="reset-new" text="New password" icon={<IconLock width={18} height={18} className={authIcon} />}>
                <input id="reset-new" name="newPassword" type="password" autoComplete="new-password" minLength={8} required autoFocus className={authField} />
              </Field>
              <Field id="reset-confirm" text="Confirm new password" icon={<IconLock width={18} height={18} className={authIcon} />}>
                <input id="reset-confirm" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required className={authField} />
              </Field>
            </>
          )}
        </div>

        {state.error && (
          <p key={attempt} role="alert" className="shake rounded-[12px] bg-crimson-tint px-4 py-3 text-[12.5px] text-crimson-deep">
            {state.error}
          </p>
        )}
        {state.notice && !state.error && (
          <p role="status" className="tick rounded-[12px] bg-good-tint px-4 py-3 text-[12.5px] text-good">
            {state.notice}
          </p>
        )}

        <div style={step(first ? 340 : 200)} className="rise mt-1 flex flex-col gap-3">
          <button
            type="submit"
            name="intent"
            value={state.step === 'email' ? 'send' : state.step === 'code' ? 'verify' : 'reset'}
            disabled={pending}
            className="btn btn-primary btn-sheen h-[52px] w-full text-[14px] disabled:opacity-70"
          >
            {pending ? (
              <>
                <span className="spinner" aria-hidden="true" />
                Please wait…
              </>
            ) : (
              <>
                {copy.button}
              </>
            )}
          </button>

          {state.step === 'code' && (
            <button
              type="submit"
              name="intent"
              value="resend"
              formNoValidate
              disabled={pending}
              className="text-[12.5px] font-semibold text-navy underline decoration-navy/30 underline-offset-4 hover:decoration-navy disabled:opacity-60"
            >
              Send a new code
            </button>
          )}
        </div>
      </form>

      <Link
        href="/login"
        style={step(first ? 420 : 260)}
        className="rise self-center text-[12.5px] font-semibold text-ink-3 transition-colors hover:text-navy"
      >
        Back to sign in
      </Link>
    </div>
  )
}

function Field({ id, text, icon, children }: { id: string; text: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={label}>
        {text}
      </label>
      <div className="auth-field relative">
        {icon}
        {children}
      </div>
    </div>
  )
}
