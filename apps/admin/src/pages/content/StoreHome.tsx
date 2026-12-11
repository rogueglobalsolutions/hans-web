import { useRef, useState, type ChangeEvent } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog'
import { getJson } from '../../lib/sales'
import { useRemote } from '../orders/drafts/useRemote'
import { API_BASE_URL, authHeaders, hideBrokenImage, resolveImageUrl } from '../products/utils'
import { sendJson } from '../settings/utils'
// The web store's built-in hero photos (apps/store/public/campaign), shown here when none is picked.
import kit from '../../assets/kit.webp'
import mintFix from '../../assets/mint-fix.webp'
import mintLine from '../../assets/mint-line.webp'
import '../products/Products.css'
import './Banners.css'
import './StoreHome.css'

const API = '/api/admin/store-home'
const BUILT_IN_HERO: Record<string, string> = { 'hero-1': kit, 'hero-2': mintLine, 'hero-3': mintFix }

interface HeroSpot {
  slot: string
  label: string
  ratio: number
  imageUrl: string | null
}

interface BrandSpot {
  slot: string
  name: string
  productCount: number
  imageUrl: string | null
  defaultImageUrl: string | null
}

interface Settings {
  hero: HeroSpot[]
  brands: BrandSpot[]
}

interface UploadInfo {
  width: number
  height: number
  cropped: boolean
  soft: boolean
}

/** What the server did to the photo, in a sentence for the person who uploaded it. */
function describeUpload(u: UploadInfo): string {
  const parts: string[] = []
  if (u.cropped) parts.push(`Cropped to fit this spot, now ${u.width} × ${u.height}px.`)
  if (u.soft) parts.push('It is on the small side and may look a little soft on large screens.')
  return parts.join(' ') || 'Saved. It shows on the store now.'
}

/** One spot whose photo the admin can replace. */
interface Spot {
  slot: string
  title: string
  detail: string
  ratio: number
  /** The admin's photo, or null. */
  custom: string | null
  /** What the store shows when there is no custom photo. */
  fallback: string | null
}

/** `/online-store`: the photos on the web store home page. */
function StoreHome({ token }: { token: string }) {
  const remote = useRemote(`store-home:${token}`, () => getJson<Settings>(API, token))
  const [settings, setSettings] = useState<Settings | null>(null)
  const data = settings ?? remote.data
  const [resetting, setResetting] = useState<Spot | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function reset() {
    if (!resetting) return
    setBusy(true)
    setError('')
    try {
      setSettings(await sendJson<Settings>('DELETE', `${API}/${encodeURIComponent(resetting.slot)}/image`, token))
      setResetting(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change the photo')
    } finally {
      setBusy(false)
    }
  }

  const hero: Spot[] = (data?.hero ?? []).map((h) => ({
    slot: h.slot,
    title: h.label,
    detail: h.ratio === 1 ? 'Square' : '4:3',
    ratio: h.ratio,
    custom: h.imageUrl,
    fallback: BUILT_IN_HERO[h.slot] ?? null,
  }))
  const brands: Spot[] = (data?.brands ?? []).map((b) => ({
    slot: b.slot,
    title: b.name,
    detail: `${b.productCount} ${b.productCount === 1 ? 'product' : 'products'}`,
    ratio: 1,
    custom: b.imageUrl,
    fallback: resolveImageUrl(b.defaultImageUrl),
  }))

  return (
    <>
      <div className="dash-content-header">
        <h1>Online store</h1>
      </div>

      {remote.loading && !data ? (
        <div className="products-card products-empty">Loading the store photos&hellip;</div>
      ) : remote.error && !data ? (
        <div className="products-card products-empty products-error">{remote.error}</div>
      ) : (
        <div className="store-home">
          <section className="products-card store-home-card" aria-labelledby="hero-photos">
            <div className="store-home-head">
              <h2 id="hero-photos">Main banner photos</h2>
              <p>
                The three photos on the right of the main banner at the top of the store&rsquo;s home page. Each
                photo is cropped to its frame for you.
              </p>
            </div>
            <div className="store-home-grid store-home-grid-hero">
              {hero.map((spot) => (
                <SpotTile key={spot.slot} spot={spot} token={token} onSaved={setSettings} onReset={() => setResetting(spot)} />
              ))}
            </div>
          </section>

          <section className="products-card store-home-card" aria-labelledby="brand-photos">
            <div className="store-home-head">
              <h2 id="brand-photos">Brand photos</h2>
              <p>
                Shown on the brand cards next to the main banner (the first two brands) and on the round brand
                tiles. Without one, the store uses the brand&rsquo;s first product photo.
              </p>
            </div>
            {brands.length === 0 ? (
              <p className="store-home-empty">No brands have products in the store yet.</p>
            ) : (
              <div className="store-home-grid">
                {brands.map((spot) => (
                  <SpotTile key={spot.slot} spot={spot} token={token} onSaved={setSettings} onReset={() => setResetting(spot)} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {resetting && (
        <ConfirmDialog
          title={`Go back to the original photo for “${resetting.title}”?`}
          confirmLabel="Use original photo"
          busyLabel="Saving…"
          busy={busy}
          error={error}
          onConfirm={reset}
          onClose={() => {
            setResetting(null)
            setError('')
          }}
        >
          <p>The photo you uploaded is removed and the store shows its original photo again.</p>
        </ConfirmDialog>
      )}
    </>
  )
}

function SpotTile({
  spot,
  token,
  onSaved,
  onReset,
}: {
  spot: Spot
  token: string
  onSaved: (settings: Settings) => void
  onReset: () => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const shown = spot.custom ? resolveImageUrl(spot.custom) : spot.fallback

  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    setError('')
    setNote('')
    try {
      const body = new FormData()
      body.append('file', file)
      const res = await fetch(`${API_BASE_URL}${API}/${encodeURIComponent(spot.slot)}/image`, {
        method: 'POST',
        headers: authHeaders(token),
        body,
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.success) throw new Error(json.message || 'Upload failed')
      onSaved(json.data.settings as Settings)
      setNote(describeUpload(json.data.upload as UploadInfo))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="store-home-spot">
      <div className="store-home-frame" style={{ aspectRatio: String(spot.ratio) }}>
        {shown ? <img src={shown} alt="" onError={hideBrokenImage} /> : <span>No photo</span>}
      </div>
      <div className="store-home-meta">
        <span className="store-home-title">{spot.title}</span>
        <span className="store-home-detail">
          {spot.detail} · {spot.custom ? 'Your photo' : 'Original photo'}
        </span>
      </div>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={upload} />
      <div className="store-home-actions">
        <button type="button" className="dash-filter-btn" disabled={uploading} onClick={() => fileRef.current?.click()}>
          {uploading ? 'Uploading…' : 'Change photo'}
        </button>
        {spot.custom && (
          <button type="button" className="dash-filter-btn" disabled={uploading} onClick={onReset}>
            Use original
          </button>
        )}
      </div>
      {error && (
        <p className="dialog-error banners-upload-error" role="alert">
          {error}
        </p>
      )}
      {note && !error && (
        <p className="banners-upload-note" role="status">
          {note}
        </p>
      )}
    </div>
  )
}

export default StoreHome
