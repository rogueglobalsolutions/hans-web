import { NextResponse, type NextRequest } from 'next/server'

// Must match SESSION_COOKIE_NAME in lib/session.ts. Proxy should not import server modules.
const SESSION_COOKIE = 'hans_store_session'

/**
 * Fast, optimistic gate: visitors with no session cookie are sent to /login before the
 * page renders. The real check (decrypting and validating the session) happens on the
 * server in requireUser(), and the backend still enforces roles on every API call.
 */
export function proxy(request: NextRequest) {
  if (!request.cookies.has(SESSION_COOKIE)) {
    const url = new URL('/login', request.url)
    return NextResponse.redirect(url)
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/account/:path*', '/checkout/:path*', '/orders/:path*', '/cart'],
}
