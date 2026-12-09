import type { Metadata } from 'next'
import { LoginForm } from './login-form'

export const metadata: Metadata = { title: 'Sign in' }

export default function LoginPage() {
  return (
    <main className="shell flex flex-1 items-start justify-center py-16">
      <div className="w-full max-w-[420px] rounded-[var(--radius-panel)] border border-card-border bg-plate p-8 shadow-[var(--shadow-card)] sm:p-10">
        <h1 className="text-[28px] font-semibold tracking-[-0.03em]">Sign in</h1>
        <p className="mt-2 text-[14.5px] text-ink-3">Use your Hans Biomed account to see prices and order.</p>
        <div className="mt-7">
          <LoginForm />
        </div>
      </div>
    </main>
  )
}
