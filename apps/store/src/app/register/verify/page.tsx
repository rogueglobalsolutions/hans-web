import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { AuthCardRow, AuthShell } from '@/components/AuthShell'
import { IconLock, IconShield, IconUser } from '@/components/icons'
import { campaign } from '@/lib/campaign'
import { getPendingVerification } from '@/lib/verification'
import { VerifyDone, VerifyForm } from './verify-form'

export const metadata: Metadata = { title: 'Verify your account' }

const STEPS = [
  { icon: <IconUser />, label: 'Account created', detail: 'Your details are saved' },
  { icon: <IconShield />, label: 'License and ID', detail: 'Both sides of a photo ID, up to 5 MB each' },
  { icon: <IconLock />, label: 'Review by our team', detail: 'We email you when you can order' },
]

export default function VerifyPage() {
  return (
    <AuthShell
      photo={campaign.mintFix}
      tone="#aca1d4"
      eyebrow="Professional verification"
      title="A quick check before practice pricing."
      card={STEPS.map((s, i) => (
        <AuthCardRow key={s.label} index={i} {...s} />
      ))}
    >
      <Suspense fallback={null}>
        <Content />
      </Suspense>
    </AuthShell>
  )
}

async function Content() {
  const pending = await getPendingVerification()

  if (!pending) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="auth-title text-[clamp(30px,2.8vw,38px)] font-semibold leading-[1.08] tracking-[-0.04em] text-ink">
          Sign in to continue
        </h1>
        <p className="rise text-[14px] text-ink-3" style={{ ['--d' as string]: '120ms' }}>
          This page has expired. Sign in with your professional account and we will bring you back here.
        </p>
        <Link href="/login" style={{ ['--d' as string]: '200ms' }} className="rise btn btn-primary btn-sheen mt-3 h-[52px] w-full text-[14px]">
          Sign in
        </Link>
      </div>
    )
  }

  const firstName = pending.fullName.split(' ')[0] || pending.fullName
  if (pending.submitted) return <VerifyDone firstName={firstName} email={pending.email} />
  return <VerifyForm firstName={firstName} email={pending.email} resubmit={pending.resubmit} />
}
