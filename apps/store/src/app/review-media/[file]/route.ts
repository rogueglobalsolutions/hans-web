import { apiUrl } from '@/lib/api'
import { getSession } from '@/lib/session'

/**
 * Streams a review photo or video from the backend with the customer's token, which the browser
 * never holds. Range requests pass through so videos can seek and play on iPhone.
 */
export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  if (!/^[A-Za-z0-9._-]+$/.test(file)) return new Response(null, { status: 404 })
  const session = await getSession()
  if (!session) return new Response(null, { status: 401 })

  const origin = new URL(apiUrl('/')).origin
  const headers = new Headers({ Authorization: `Bearer ${session.token}` })
  const range = request.headers.get('range')
  if (range) headers.set('Range', range)
  const upstream = await fetch(`${origin}/uploads/review-media/${file}`, { headers, cache: 'no-store' })
  if (!upstream.ok && upstream.status !== 206) return new Response(null, { status: upstream.status === 401 || upstream.status === 403 ? 404 : upstream.status })

  const out = new Headers({ 'Cache-Control': 'private, max-age=300' })
  for (const name of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'etag', 'last-modified']) {
    const value = upstream.headers.get(name)
    if (value) out.set(name, value)
  }
  return new Response(upstream.body, { status: upstream.status, headers: out })
}
