import 'server-only'
import { redirect } from 'next/navigation'
import type { AuthUser } from '@hans/shared'
import { getSession } from './session'

/** The signed-in customer, or null. Read this behind a <Suspense> boundary. */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const session = await getSession()
  return session?.user ?? null
}

/** The signed-in customer; sends visitors to /login. */
export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  return user
}
