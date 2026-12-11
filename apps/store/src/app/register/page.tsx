import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { AuthCardRow, AuthShell } from '@/components/AuthShell'
import { IconShield, IconTag, IconUser } from '@/components/icons'
import { campaign } from '@/lib/campaign'
import { getCountries } from '@/lib/locations'
import { RegisterForm } from './register-form'

export const metadata: Metadata = { title: 'Create an account' }

const TYPES = [
  { icon: <IconUser />, label: 'General user', detail: 'Browse the full Hans Biomed range' },
  { icon: <IconTag />, label: 'Medical professional', detail: 'Practice pricing and online ordering' },
  { icon: <IconShield />, label: 'Verified by our team', detail: 'Professional accounts are reviewed before ordering' },
]

export default function RegisterPage() {
  return (
    <AuthShell
      wide
      photo={campaign.signup}
      tone="#b8bb85"
      eyebrow="Create an account"
      title="One account for the app and the online store."
      card={TYPES.map((t, i) => (
        <AuthCardRow key={t.label} index={i} {...t} />
      ))}
    >
      <h1
        style={{ ['--d' as string]: '80ms' }}
        className="auth-title text-[clamp(34px,3.2vw,44px)] font-semibold leading-[1.05] tracking-[-0.04em] text-ink"
      >
        Sign up
      </h1>
      <p style={{ ['--d' as string]: '180ms' }} className="rise mt-3 text-[14px] text-ink-3">
        Already have an account?{' '}
        <Link
          href="/login"
          className="font-semibold text-navy transition-colors hover:text-navy-700"
        >
          Sign in
        </Link>
      </p>
      <div className="mt-8">
        <Suspense fallback={<FormSkeleton />}>
          <Form />
        </Suspense>
      </div>
    </AuthShell>
  )
}

async function Form() {
  return <RegisterForm countries={await getCountries()} />
}

function FormSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-5">
      <div className="h-12 skeleton rounded-full" />
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="h-[52px] skeleton rounded-[14px]" />
      ))}
    </div>
  )
}
