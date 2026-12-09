import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import MediaViewer, { type ViewerItem } from '../../components/MediaViewer'
import PrivateMedia from '../../components/PrivateMedia'
import { IconArrowLeft } from '../products/shared'
import { API_BASE_URL, authHeaders } from '../products/utils'
import { pairByLabel, sectionName, type GalleryEntry, type GalleryMedia } from './galleryUtils'
import '../products/Products.css'
import './Gallery.css'

interface GalleryDetailProps {
  token: string
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function ComparePhoto({
  item,
  side,
  token,
  onOpen,
}: {
  item: GalleryMedia | null
  side: string
  token: string
  onOpen: (item: GalleryMedia) => void
}) {
  if (!item) {
    return (
      <div className="gallery-compare-missing">
        <span>No {side.toLowerCase()} photo</span>
      </div>
    )
  }
  return (
    <button type="button" className="gallery-compare-photo" onClick={() => onOpen(item)} aria-label={`View ${side.toLowerCase()} photo`}>
      <PrivateMedia path={item.filePath} token={token} />
    </button>
  )
}

function GalleryDetail({ token }: GalleryDetailProps) {
  const { entryId } = useParams<{ entryId: string }>()
  const navigate = useNavigate()
  const [entry, setEntry] = useState<GalleryEntry | null>(null)
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [viewing, setViewing] = useState<number | null>(null)
  // Loading is derived from which request last finished, so the effect never sets state synchronously.
  const requestKey = JSON.stringify([token, entryId])
  const loading = loadedKey !== requestKey

  useEffect(() => {
    if (!entryId) return
    let cancelled = false

    fetch(`${API_BASE_URL}/api/admin/ba/entries/${entryId}`, {
      headers: authHeaders(token),
    })
      .then(async (res) => {
        const json = await res.json()
        if (!res.ok || !json.success) {
          throw new Error(json.message || 'Failed to load the entry')
        }
        if (!cancelled) {
          setError('')
          setEntry(json.data)
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load the entry')
      })
      .finally(() => {
        if (!cancelled) setLoadedKey(requestKey)
      })

    return () => {
      cancelled = true
    }
  }, [token, entryId, requestKey])

  const pairs = entry ? pairByLabel(entry.media) : []
  // The viewer steps through the photos in the order they appear on the page: each angle, before then after.
  const ordered = pairs.flatMap((pair) => [pair.before, pair.after]).filter((m): m is GalleryMedia => m !== null)
  const viewerItems: ViewerItem[] = ordered.map((m) => ({
    id: m.id,
    filePath: m.filePath,
    caption: `${sectionName(m.section)} · ${m.label}`,
  }))
  const beforeCount = entry ? entry.media.filter((m) => m.section === 'BEFORE').length : 0

  function open(item: GalleryMedia) {
    setViewing(ordered.findIndex((m) => m.id === item.id))
  }

  return (
    <>
      <div className="dash-content-header">
        <div className="product-detail-heading">
          <button type="button" className="product-detail-back" onClick={() => navigate('/customers/segments/gallery')}>
            <IconArrowLeft />
            Before &amp; After Gallery
          </button>
          <h1>{entry && !loading ? entry.title : 'Gallery entry'}</h1>
        </div>
      </div>

      {loading ? (
        <div className="products-card products-empty">Loading entry&hellip;</div>
      ) : error ? (
        <div className="products-card products-empty products-error">{error}</div>
      ) : entry ? (
        <div className="product-detail-grid">
          <div className="product-detail-main">
            <div className="products-card product-detail-section">
              <p className="product-detail-label">Before and after</p>
              {pairs.length === 0 ? (
                <p className="product-detail-readonly">No photos were uploaded with this entry.</p>
              ) : (
                <div className="gallery-compare">
                  <div className="gallery-compare-head" aria-hidden="true">
                    <span />
                    <span>Before</span>
                    <span>After</span>
                  </div>
                  {pairs.map((pair) => (
                    <div key={pair.before?.id ?? pair.after?.id} className="gallery-compare-row">
                      <p className="gallery-compare-label">{pair.label}</p>
                      <ComparePhoto item={pair.before} side="Before" token={token} onOpen={open} />
                      <ComparePhoto item={pair.after} side="After" token={token} onOpen={open} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="product-detail-side">
            <div className="products-card product-detail-section">
              <p className="product-detail-label">Description</p>
              <p className="product-detail-readonly gallery-description">
                {entry.description || 'No description provided.'}
              </p>
            </div>

            <div className="products-card product-detail-section">
              <p className="product-detail-label">Submitted by</p>
              <Link to={`/customers/${entry.user.id}`} className="gallery-person">
                <Avatar name={entry.user.fullName} size={36} photoPath={entry.user.profilePicturePath} token={token} />
                <span>
                  <span className="gallery-person-name">{entry.user.fullName}</span>
                  <span className="gallery-person-email">{entry.user.email}</span>
                </span>
              </Link>

              <p className="product-detail-label">Submitted on</p>
              <p className="product-detail-readonly">{formatDateTime(entry.createdAt)}</p>

              <p className="product-detail-label">Photos</p>
              <p className="product-detail-readonly">
                {beforeCount} before · {entry.media.length - beforeCount} after
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {entry && viewing !== null && viewing >= 0 && (
        <MediaViewer
          token={token}
          items={viewerItems}
          index={viewing}
          onClose={() => setViewing(null)}
          onNavigate={setViewing}
        />
      )}
    </>
  )
}

export default GalleryDetail
