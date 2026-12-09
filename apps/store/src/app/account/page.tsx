import type { Metadata } from 'next'
import { Suspense } from 'react'
import { logout } from '@/app/actions/auth'
import { requireUser } from '@/lib/auth'

export const metadata: Metadata = { title: 'My account' }

export default function AccountPage() {
  return (
    <main className="shell max-w-3xl flex-1 py-12">
      <h1 className="text-[28px] font-semibold tracking-[-0.03em]">My account</h1>
      <Suspense fallback={<p className="mt-4 text-ink-3">Loading…</p>}>
        <AccountDetails />
      </Suspense>
    </main>
  )
}

async function AccountDetails() {
  const user = await requireUser()
  return (
    <div className="mt-4 flex flex-col gap-4">
      <p>
        Signed in as <strong>{user.fullName}</strong> ({user.email})
      </p>
      <form action={logout}>
        <button type="submit" className="btn btn-sm border border-card-border bg-plate text-ink-2 hover:bg-plate-2">
          Sign out
        </button>
      </form>
    </div>
  )
}
