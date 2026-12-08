import type { Metadata } from 'next'
import { Suspense } from 'react'
import { logout } from '@/app/actions/auth'
import { requireUser } from '@/lib/auth'

export const metadata: Metadata = { title: 'My account' }

export default function AccountPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
      <h1 className="text-2xl font-semibold">My account</h1>
      <Suspense fallback={<p className="mt-4 text-neutral-500">Loading…</p>}>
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
        <button type="submit" className="rounded-md border border-neutral-300 px-4 py-2">
          Sign out
        </button>
      </form>
    </div>
  )
}
