import type { Metadata } from 'next'
import { AuthCardRow, AuthShell } from '@/components/AuthShell'
import { IconLock, IconMail, IconShield } from '@/components/icons'
import { campaign } from '@/lib/campaign'
import { ResetForm } from './reset-form'

export const metadata: Metadata = { title: 'Reset password' }

const STEPS = [
  { icon: <IconMail />, label: 'Enter your email', detail: 'The one you sign in with' },
  { icon: <IconShield />, label: 'Type the 6-digit code', detail: 'We email it to you; it works for 10 minutes' },
  { icon: <IconLock />, label: 'Choose a new password', detail: 'At least 8 characters' },
]

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      photo={campaign.mintLine}
      tone="#add1e2"
      eyebrow="Account recovery"
      title="Back into your account in three steps."
      card={STEPS.map((s, i) => (
        <AuthCardRow key={s.label} index={i} {...s} />
      ))}
    >
      <ResetForm />
    </AuthShell>
  )
}
