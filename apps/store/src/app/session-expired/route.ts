import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE_NAME } from '@/lib/session'

/**
 * Ends a sign-in the backend no longer accepts (account removed or suspended, token expired) and
 * sends the visitor to sign in again with a short note. The cart is left as it is.
 * Pages cannot change cookies while they render, so they redirect here.
 */
export function GET(request: NextRequest) {
  const res = NextResponse.redirect(new URL('/login?expired=1', request.url))
  res.cookies.delete(SESSION_COOKIE_NAME)
  return res
}
