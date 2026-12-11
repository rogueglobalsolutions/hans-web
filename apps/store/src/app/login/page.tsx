import type { Metadata } from 'next'
import Link from 'next/link'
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

export default function LoginPage() {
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
      <div className="mt-9">
        <LoginForm />
      </div>
    </AuthShell>
  )
}
