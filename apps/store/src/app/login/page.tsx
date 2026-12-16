import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { AuthCardRow, AuthShell } from '@/components/AuthShell'
import { IconTag, IconTruck, IconWallet } from '@/components/icons'
import { campaign } from '@/lib/campaign'
import { LoginForm } from './login-form'

export const metadata: Metadata = { title: 'Sign in' }

const PERKS = [
  { icon: <IconTag />, label: 'Practice pricing', detail: 'Your prices on every product' },
  { icon: <IconTruck />, label: 'Order tracking', detail: 'Status and tracking for each order' },
  { icon: <IconWallet />, label: 'Account credits', detail: 'Applied for you at checkout' },
]

type Search = Promise<{ expired?: string }>

/** "You were signed out" after /session-expired ended a sign-in the backend no longer accepts. */
async function ExpiredNote({ searchParams }: { searchParams: Search }) {
  if ((await searchParams).expired !== '1') return null
  return (
    <p role="status" className="rise mt-6 rounded-[12px] bg-navy-wash px-4 py-3 text-[12.5px] text-navy">
      You were signed out. Please sign in again to see prices and order.
    </p>
  )
}

export default function LoginPage({ searchParams }: { searchParams: Search }) {
  return (
    <AuthShell
      photo={campaign.fixPair}
      tone="#add1e2"
      eyebrow="For medical professionals"
      title="Everything your practice orders, in one account."
      card={PERKS.map((perk, i) => (
        <AuthCardRow key={perk.label} index={i} {...perk} />
      ))}
    >
      <h1
        style={{ ['--d' as string]: '80ms' }}
        className="auth-title text-[clamp(34px,3.2vw,44px)] font-semibold leading-[1.05] tracking-[-0.04em] text-ink"
      >
        Sign in
      </h1>
      <p style={{ ['--d' as string]: '180ms' }} className="rise mt-3 text-[14px] text-ink-3">
        Don’t have an account?{' '}
        <Link
          href="/register"
          className="font-semibold text-navy transition-colors hover:text-navy-700"
        >
          Create one now
        </Link>
      </p>
      <Suspense fallback={null}>
        <ExpiredNote searchParams={searchParams} />
      </Suspense>
      <div className="mt-9">
        <LoginForm />
      </div>
    </AuthShell>
  )
}
