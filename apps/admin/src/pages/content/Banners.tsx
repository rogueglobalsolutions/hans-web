import { useRef, useState, type ChangeEvent } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog'
import Pill, { type PillTone } from '../../components/Pill'
import { getJson } from '../../lib/sales'
import { useRemote } from '../orders/drafts/useRemote'
import { API_BASE_URL, authHeaders, hideBrokenImage, resolveImageUrl } from '../products/utils'
import { sendJson } from '../settings/utils'
import { formatDateTime } from '../verifications/utils'
import '../products/Products.css'
import './Banners.css'

/** `/admin/banners`. */
interface Banner {
  id: string
  title: string
  subtitle: string | null
  showTitle: boolean
  imageUrl: string
  linkUrl: string | null
  linkLabel: string | null
  showInStore: boolean
  showInApp: boolean
  isActive: boolean
  startsAt: string | null
  endsAt: string | null
  sortOrder: number
  state: 'live' | 'scheduled' | 'ended' | 'off'
}

const API = '/api/admin/banners'
/** Same rule as the server (planBannerCrop): the 2:1 area of the photo must be at least this wide. */
const MIN_WIDTH = 600

/** The photo's size as it is shown (phone photos turned upright); null if the browser can't read it. */
async function imageSize(file: File): Promise<{ width: number; height: number } | null> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const size = { width: bitmap.width, height: bitmap.height }
    bitmap.close()
    return size
  } catch {
    return null
  }
}

interface UploadResult {
  imageUrl: string
  width: number
  height: number
  originalWidth?: number
  originalHeight?: number
  cropped?: boolean
  soft?: boolean
}

/** What the server did to the photo, in a sentence for the person who uploaded it. */
function describeUpload(r: UploadResult): string {
  const parts: string[] = []
  if (r.cropped) parts.push(`Cropped to the banner shape (2:1), now ${r.width} × ${r.height}px. Check the preview.`)
  if (r.soft) {
    parts.push(
      `${r.cropped ? 'It is' : `At ${r.width} × ${r.height}px it is`} on the small side and may look a little soft on large screens. A 2400 × 1200 image is sharpest.`,
    )
  }
  return parts.join(' ')
}

const STATE: Record<Banner['state'], { label: string; tone: PillTone }> = {
  live: { label: 'Live', tone: 'done' },
  scheduled: { label: 'Scheduled', tone: 'waiting' },
  ended: { label: 'Ended', tone: 'neutral' },
  off: { label: 'Off', tone: 'neutral' },
}

/** ISO time → the `YYYY-MM-DDTHH:mm` a datetime-local input shows, in this browser's zone. */
function toLocalInput(value: string | null) {
  if (!value) return ''
  const d = new Date(value)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function fromLocalInput(value: string) {
  return value ? new Date(value).toISOString() : null
}

function where(banner: Pick<Banner, 'showInStore' | 'showInApp'>) {
  if (banner.showInStore && banner.showInApp) return 'Web store and app'
  return banner.showInStore ? 'Web store' : 'App'
}

function when(banner: Banner) {
  if (!banner.startsAt && !banner.endsAt) return 'Always'
  if (banner.startsAt && banner.endsAt) return `${formatDateTime(banner.startsAt)} – ${formatDateTime(banner.endsAt)}`
  return banner.startsAt ? `From ${formatDateTime(banner.startsAt)}` : `Until ${formatDateTime(banner.endsAt)}`
}

function Banners({ token }: { token: string }) {
  const [version, setVersion] = useState(0)
  const list = useRemote(`banners:${token}:${version}`, () => getJson<Banner[]>(API, token))
  const [order, setOrder] = useState<Banner[] | null>(null)
  const banners = order ?? list.data ?? []
  const [editing, setEditing] = useState<Banner | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Banner | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [moving, setMoving] = useState(false)

  const reload = () => {
    setOrder(null)
    setVersion((v) => v + 1)
  }

  async function move(index: number, by: -1 | 1) {
    const next = [...banners]
    const [item] = next.splice(index, 1)
    next.splice(index + by, 0, item)
    setOrder(next)
    setMoving(true)
    setError('')
    try {
      setOrder(await sendJson<Banner[]>('PUT',`${API}/order`, token, { ids: next.map((b) => b.id) }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the order')
      setOrder(null)
    } finally {
      setMoving(false)
    }
  }

  async function remove() {
    if (!deleting) return
    setBusy(true)
    setError('')
    try {
      await sendJson('DELETE', `${API}/${deleting.id}`, token)
      setDeleting(null)
      reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the banner')
    } finally {
      setBusy(false)
    }
  }

  const live = banners.filter((b) => b.state === 'live')

  return (
    <>
      <div className="dash-content-header">
        <h1>Banners</h1>
        {list.data && (
          <span className="dash-count">
            {live.length} live of {banners.length}
          </span>
        )}
      </div>

      <div className="products-card products-list-card">
        <div className="products-toolbar">
          <p className="banners-intro">
            Banners show on the web store home page, under the main banner, in this order. The app shows the ones
            marked for it once the app is updated to read them.
          </p>
          <button type="button" className="dash-filter-btn dash-filter-btn-primary" onClick={() => setEditing('new')}>
            Add banner
          </button>
        </div>
        {error && !deleting && <p className="dialog-error banners-error">{error}</p>}

        {list.loading && !list.data ? (
          <div className="products-empty">Loading banners&hellip;</div>
        ) : list.error ? (
          <div className="products-empty products-error">{list.error}</div>
        ) : banners.length === 0 ? (
          <div className="products-empty">No banners yet. Add one to promote a product, brand or event.</div>
        ) : (
          <div className="products-table-wrap">
            <table className="products-table banners-table">
              <thead>
                <tr>
                  <th>Banner</th>
                  <th>Shows in</th>
                  <th>When</th>
                  <th>Status</th>
                  <th className="banners-order-head">Order</th>
                </tr>
              </thead>
              <tbody>
                {banners.map((banner, index) => (
                  <tr key={banner.id} className="products-row-clickable" onClick={() => setEditing(banner)}>
                    <td>
                      <div className="banners-cell">
                        <span className="banners-thumb">
                          <img src={resolveImageUrl(banner.imageUrl) ?? ''} alt="" onError={hideBrokenImage} />
                        </span>
                        <span className="banners-text">
                          <button
                            type="button"
                            className="banners-title"
                            onClick={(e) => {
                              e.stopPropagation()
                              setEditing(banner)
                            }}
                          >
                            {banner.title}
                          </button>
                          {banner.linkUrl && <span className="banners-link">{banner.linkUrl}</span>}
                        </span>
                      </div>
                    </td>
                    <td>{where(banner)}</td>
                    <td className="banners-when">{when(banner)}</td>
                    <td>
                      <Pill tone={STATE[banner.state].tone}>{STATE[banner.state].label}</Pill>
                    </td>
                    <td className="banners-order" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="dash-filter-btn"
                        disabled={moving || index === 0}
                        onClick={() => move(index, -1)}
                        aria-label={`Move ${banner.title} up`}
                      >
                        Up
                      </button>
                      <button
                        type="button"
                        className="dash-filter-btn"
                        disabled={moving || index === banners.length - 1}
                        onClick={() => move(index, 1)}
                        aria-label={`Move ${banner.title} down`}
                      >
                        Down
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <BannerDialog
          key={editing === 'new' ? 'new' : editing.id}
          token={token}
          banner={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            reload()
          }}
          onDelete={
            editing === 'new'
              ? undefined
              : () => {
                  setError('')
                  setDeleting(editing)
                  setEditing(null)
                }
          }
        />
      )}

      {deleting && (
        <ConfirmDialog
          title={`Delete “${deleting.title}”?`}
          confirmLabel="Delete banner"
          busyLabel="Deleting…"
          danger
          busy={busy}
          error={error}
          onConfirm={remove}
          onClose={() => setDeleting(null)}
        >
          <p>It disappears from the web store and the app straight away. To pause it instead, turn it off.</p>
        </ConfirmDialog>
      )}
    </>
  )
}

function BannerDialog({
  token,
  banner,
  onClose,
  onSaved,
  onDelete,
}: {
  token: string
  banner?: Banner
  onClose: () => void
  onSaved: () => void
  onDelete?: () => void
}) {
  const [form, setForm] = useState({
    title: banner?.title ?? '',
    subtitle: banner?.subtitle ?? '',
    showTitle: banner?.showTitle ?? true,
    imageUrl: banner?.imageUrl ?? '',
    linkUrl: banner?.linkUrl ?? '',
    linkLabel: banner?.linkLabel ?? '',
    showInStore: banner?.showInStore ?? true,
    showInApp: banner?.showInApp ?? true,
    isActive: banner?.isActive ?? true,
    startsAt: toLocalInput(banner?.startsAt ?? null),
    endsAt: toLocalInput(banner?.endsAt ?? null),
  })
  const [uploading, setUploading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [uploadNote, setUploadNote] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const text = (key: 'title' | 'subtitle' | 'linkUrl' | 'linkLabel' | 'startsAt' | 'endsAt') => ({
    value: form[key],
    onChange: (e: ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value })),
  })
  const check = (key: 'showTitle' | 'showInStore' | 'showInApp' | 'isActive') => ({
    checked: form[key],
    onChange: (e: ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.checked })),
  })

  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploadError('')
    setUploadNote('')
    setError('')
    // A photo too small to use is refused at once, next to the image box. Anything else goes up:
    // the server crops it to 2:1 and shrinks it if needed, and says what it did.
    const size = await imageSize(file)
    if (size && Math.min(size.width, size.height * 2) < MIN_WIDTH) {
      setUploadError(
        `This image is ${size.width} × ${size.height}px, too small for a banner. Use one at least ${MIN_WIDTH} × ${MIN_WIDTH / 2}px (2400 × 1200 is best).`,
      )
      return
    }
    setUploading(true)
    try {
      const body = new FormData()
      body.append('file', file)
      const res = await fetch(`${API_BASE_URL}${API}/upload`, { method: 'POST', headers: authHeaders(token), body })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.success) throw new Error(json.message || 'Upload failed')
      const result = json.data as UploadResult
      setForm((f) => ({ ...f, imageUrl: result.imageUrl }))
      setUploadNote(describeUpload(result))
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  async function save() {
    if (!form.imageUrl) return setError('Upload a banner image.')
    if (!form.title.trim()) return setError('Give the banner a title.')
    if (!form.showInStore && !form.showInApp) return setError('Show it in the web store, the app, or both.')
    if (form.linkLabel.trim() && !form.linkUrl.trim()) return setError('Button text needs a link.')
    setBusy(true)
    setError('')
    const body = {
      ...form,
      startsAt: fromLocalInput(form.startsAt),
      endsAt: fromLocalInput(form.endsAt),
    }
    try {
      if (banner) await sendJson('PATCH', `${API}/${banner.id}`, token, body)
      else await sendJson('POST', API, token, body)
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the banner')
      setBusy(false)
    }
  }

  const preview = resolveImageUrl(form.imageUrl || null)

  return (
    <ConfirmDialog
      title={banner ? 'Edit banner' : 'Add a banner'}
      confirmLabel={banner ? 'Save changes' : 'Create banner'}
      busyLabel="Saving…"
      busy={busy || uploading}
      error={error}
      onConfirm={save}
      onClose={onClose}
    >
      <div className="dialog-field">
        <span className="banners-label">Image</span>
        <div className={`banners-preview${preview ? '' : ' banners-preview-empty'}`}>
          {preview ? (
            <>
              <img src={preview} alt="" onError={hideBrokenImage} />
              {form.showTitle && form.title.trim() && (
                <span className="banners-preview-text">
                  <strong>{form.title}</strong>
                  {form.subtitle.trim() && <span>{form.subtitle}</span>}
                </span>
              )}
            </>
          ) : (
            <span>No image yet</span>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={upload} />
        <button type="button" className="dash-filter-btn banners-upload" disabled={uploading} onClick={() => fileRef.current?.click()}>
          {uploading ? 'Uploading…' : preview ? 'Replace image' : 'Choose image'}
        </button>
        {uploadError && (
          <p className="dialog-error banners-upload-error" role="alert">
            {uploadError}
          </p>
        )}
        {uploadNote && !uploadError && (
          <p className="banners-upload-note" role="status">
            {uploadNote}
          </p>
        )}
        <p className="dialog-hint">
          Any photo works: it is cropped to the banner shape (2:1) for you. 2400 × 1200 is sharpest. Keep text and
          faces near the middle; the edges can be cropped on phones.
        </p>
      </div>

      <div className="dialog-field">
        <label htmlFor="banner-title">Title</label>
        <input id="banner-title" type="text" autoComplete="off" maxLength={120} {...text('title')} />
        <label className="banners-check">
          <input type="checkbox" {...check('showTitle')} />
          Write the title on the banner (turn off if the image already has text)
        </label>
      </div>
      {form.showTitle && (
        <div className="dialog-field">
          <label htmlFor="banner-subtitle">Subtitle (optional)</label>
          <input id="banner-subtitle" type="text" autoComplete="off" maxLength={200} {...text('subtitle')} />
        </div>
      )}

      <div className="dialog-field-row">
        <div className="dialog-field">
          <label htmlFor="banner-link">Link (optional)</label>
          <input id="banner-link" type="text" autoComplete="off" placeholder="/shop?brand=MINT" {...text('linkUrl')} />
        </div>
        <div className="dialog-field">
          <label htmlFor="banner-label">Button text (optional)</label>
          <input id="banner-label" type="text" autoComplete="off" maxLength={40} placeholder="Shop now" {...text('linkLabel')} />
        </div>
      </div>
      <p className="dialog-hint">A store page starting with “/”, or a full https:// address.</p>

      <fieldset className="banners-fieldset">
        <legend>Show in</legend>
        <label className="banners-check">
          <input type="checkbox" {...check('showInStore')} />
          Web store home page
        </label>
        <label className="banners-check">
          <input type="checkbox" {...check('showInApp')} />
          App home screen
        </label>
      </fieldset>
      <p className="dialog-hint">The app shows banners only after its next update.</p>

      <div className="dialog-field-row">
        <div className="dialog-field">
          <label htmlFor="banner-start">Starts (optional)</label>
          <input id="banner-start" type="datetime-local" {...text('startsAt')} />
        </div>
        <div className="dialog-field">
          <label htmlFor="banner-end">Ends (optional)</label>
          <input id="banner-end" type="datetime-local" {...text('endsAt')} />
        </div>
      </div>

      <label className="banners-check">
        <input type="checkbox" {...check('isActive')} />
        On (turn off to pause it without deleting)
      </label>

      {onDelete && (
        <button type="button" className="collection-delete-link" onClick={onDelete} disabled={busy}>
          Delete this banner
        </button>
      )}
    </ConfirmDialog>
  )
}

export default Banners
