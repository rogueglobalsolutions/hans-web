'use client'

import Link from 'next/link'
import { startTransition, useActionState, useEffect, useState } from 'react'
import { submitVerification, type VerifyState } from '@/app/actions/verification'
import { IconShield } from '@/components/icons'
import { authField, authIcon, delay } from '@/lib/auth-ui'

const ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif'
const MAX_BYTES = 5 * 1024 * 1024

/** Shown once the documents are sent, and again if the visitor comes back to this page. */
export function VerifyDone({ firstName, email }: { firstName: string; email: string }) {
  return (
      <div role="status" className="flex flex-col items-start gap-4">
        <svg width="56" height="56" viewBox="0 0 28 28" fill="none" aria-hidden className="text-good">
          <circle cx="14" cy="14" r="12" stroke="currentColor" strokeWidth="2" className="draw-ring" />
          <path d="m9 14.5 3.2 3.2L19 11" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="draw-check" />
        </svg>
        <h1 style={delay(200)} className="auth-title text-[clamp(30px,2.8vw,38px)] font-semibold leading-[1.08] tracking-[-0.04em] text-ink">
          Verification in progress
        </h1>
        <p style={delay(320)} className="rise text-[14px] text-ink-3">
          Thanks, {firstName}. Our team is reviewing your documents. We will email <strong className="font-semibold text-ink-2">{email}</strong>{' '}
          when your account is approved; then sign in to see your prices and order.
        </p>
        <div style={delay(420)} className="rise mt-3 grid w-full gap-3 sm:grid-cols-2">
          <Link href="/shop" className="btn btn-primary btn-sheen h-[52px] text-[14px]">
            Browse products
          </Link>
          <Link href="/" className="btn h-[52px] border border-rule-strong text-[14px] text-ink hover:bg-navy-wash">
            Back to the store
          </Link>
        </div>
      </div>
  )
}

export function VerifyForm({ firstName, email, resubmit }: { firstName: string; email: string; resubmit: boolean }) {
  const [state, action, pending] = useActionState<VerifyState, FormData>(submitVerification, {})
  const [attempt, setAttempt] = useState(0)

  if (state.done) return <VerifyDone firstName={firstName} email={email} />

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        setAttempt((n) => n + 1)
        startTransition(() => action(data))
      }}
      className="flex flex-col gap-6"
    >
      <div>
        <h1 style={delay(80)} className="auth-title text-[clamp(30px,2.8vw,38px)] font-semibold leading-[1.08] tracking-[-0.04em] text-ink">
          {resubmit ? 'Send your documents again' : 'Verify your account'}
        </h1>
        <p style={delay(180)} className={`rise mt-3 text-[14px] ${resubmit ? 'text-crimson-deep' : 'text-ink-3'}`}>
          {resubmit
            ? 'Your last submission could not be approved. Please check your details and send clear photos of your ID.'
            : `Hi ${firstName}. Add your medical license number and a photo of each side of your ID. Our team reviews them before you can order.`}
        </p>
      </div>

      <div style={delay(260)} className="rise flex flex-col gap-2">
        <label htmlFor="verify-license" className="text-[12.5px] font-semibold text-ink-2">
          Medical license number
        </label>
        <div className="auth-field relative">
          <IconShield width={18} height={18} className={authIcon} />
          <input id="verify-license" name="medicalLicenseNumber" required placeholder="Enter your license number" className={authField} />
        </div>
      </div>

      <div style={delay(340)} className="rise grid gap-4 sm:grid-cols-2">
        <PhotoDrop name="idDocumentFront" label="Front of your ID" />
        <PhotoDrop name="idDocumentBack" label="Back of your ID" />
      </div>

      {state.error && (
        <p key={attempt} role="alert" className="shake rounded-[12px] bg-crimson-tint px-4 py-3 text-[12.5px] text-crimson-deep">
          {state.error}
        </p>
      )}

      <div style={delay(420)} className="rise">
        <button type="submit" disabled={pending} className="btn btn-primary btn-sheen h-[52px] w-full text-[14px] disabled:opacity-70">
          {pending ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Sending your documents…
            </>
          ) : (
            <>
              Submit for review
            </>
          )}
        </button>
      </div>
    </form>
  )
}

/** A photo slot: click or drop an image; it shows a preview once chosen. */
function PhotoDrop({ name, label }: { name: string; label: string }) {
  const [preview, setPreview] = useState<string | null>(null)
  const [problem, setProblem] = useState('')
  const [over, setOver] = useState(false)

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview)
  }, [preview])

  function pick(input: HTMLInputElement) {
    const file = input.files?.[0]
    setProblem('')
    if (!file) return setPreview(null)
    if (file.size > MAX_BYTES) {
      input.value = ''
      setPreview(null)
      return setProblem('This photo is larger than 5 MB.')
    }
    // HEIC cannot be previewed in most browsers; it still uploads.
    setPreview(file.type.includes('hei') ? '' : URL.createObjectURL(file))
  }

  return (
    <div className="flex flex-col gap-2">
      <label
        onDragOver={() => setOver(true)}
        onDragLeave={() => setOver(false)}
        onDrop={() => setOver(false)}
        className={`relative flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-[16px] border-2 border-dashed text-center transition-[border-color,background-color] duration-200 has-[:focus-visible]:shadow-[0_0_0_4px_var(--color-navy-tint)] ${
          over ? 'border-navy bg-navy-wash' : preview !== null ? 'border-navy/40 bg-plate' : 'border-rule-strong bg-[#f7f9fc] hover:border-navy/50 hover:bg-navy-wash/60'
        }`}
      >
        {/* The file input covers the slot, so a dropped file lands on it natively. */}
        <input
          type="file"
          name={name}
          accept={ACCEPT}
          required
          onChange={(e) => pick(e.currentTarget)}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- a local object URL preview
          <img src={preview} alt="" className="pop pointer-events-none absolute inset-0 size-full object-cover" />
        ) : preview === '' ? (
          <span className="pop pointer-events-none text-[13px] font-semibold text-navy">Photo added</span>
        ) : (
          <>
            <span className="pointer-events-none flex size-11 items-center justify-center rounded-[12px] bg-plate text-navy shadow-sm">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 16V5m0 0-4 4m4-4 4 4" />
                <path d="M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" />
              </svg>
            </span>
            <span className="pointer-events-none text-[13px] font-semibold text-ink-2">{label}</span>
            <span className="pointer-events-none text-[12px] text-ink-4">Click or drop a photo · up to 5 MB</span>
          </>
        )}
      </label>
      {preview !== null && <span className="text-[12px] font-semibold text-ink-3">{label} · click to change</span>}
      {problem && <span className="tick text-[12px] text-crimson-deep">{problem}</span>}
    </div>
  )
}
