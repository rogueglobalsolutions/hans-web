import { apiUrl } from '@/lib/api'
import { getSession } from '@/lib/session'

/**
 * Passes a review form (rating, text, photos and videos) to the backend with the customer's token.
 * A route handler, not a server action: actions cap the body at 1 MB and videos are far larger.
 */
export async function POST(request: Request, { params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params
  const session = await getSession()
  if (!session) return Response.json({ ok: false, error: 'Please sign in again to leave a review.' }, { status: 401 })
  if (session.user.role !== 'MED') {
    return Response.json({ ok: false, error: 'Only verified medical professionals can leave reviews.' }, { status: 403 })
  }

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return Response.json({ ok: false, error: 'We could not read the form. Please try again.' }, { status: 400 })
  }
  const out = new FormData()
  out.set('rating', String(form.get('rating') ?? ''))
  out.set('body', String(form.get('body') ?? '').slice(0, 2000))
  for (const file of form.getAll('media').slice(0, 6)) {
    if (file instanceof File && file.size > 0) out.append('media', file, file.name)
  }

  const res = await fetch(apiUrl(`/products/${encodeURIComponent(productId)}/reviews`), {
    method: 'POST',
    headers: { Authorization: `Bearer ${session.token}`, Accept: 'application/json' },
    body: out,
    cache: 'no-store',
  })
  const body = (await res.json().catch(() => null)) as { success?: boolean; message?: string } | null
  if (!res.ok || !body?.success) {
    return Response.json({ ok: false, error: body?.message || 'We could not save your review. Please try again.' }, { status: res.status >= 400 ? res.status : 400 })
  }
  return Response.json({ ok: true })
}
