import { useEffect, useState } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog'
import { getJson } from '../../lib/sales'
import { sendJson } from '../settings/utils'
import CollectionDialog from './CollectionDialog'
import { IconSearch } from './shared'
import { API_BASE_URL, authHeaders, hideBrokenImage, resolveImageUrl, type AdminCollection, type AdminCollectionDetail } from './utils'
import GradScale from '../../components/GradScale'
import LedgerBand, { type LedgerSegment } from '../../components/LedgerBand'
import './Products.css'
import mintLogo from '../../assets/brands/mint.png'
import klardieLogo from '../../assets/brands/klardie.png'

/* One navy shade per collection, shared by its band segment and its row tile. */
const SERIES = [
  { band: '#ffffff', tile: '#16305c', ink: '#ffffff' },
  { band: '#c5d3ee', tile: '#2f538f', ink: '#ffffff' },
  { band: '#8ea7d6', tile: '#5576b3', ink: '#ffffff' },
  { band: '#5f80c0', tile: '#a9bde3', ink: '#0e1a33' },
  { band: '#3d5f9e', tile: '#d6e0f2', ink: '#0e1a33' },
]
const OTHER = { band: 'rgba(255, 255, 255, 0.35)', tile: '#e1e5ec', ink: '#3f4b63' }
const seriesOf = (index: number) => SERIES[index] ?? OTHER

/** Brand logos from the mobile app (hans-native/assets/vendors). Lumina and MicronJet have none yet. */
const BRAND_LOGOS: Record<string, string> = { mint: mintLogo, klardie: klardieLogo }

function brandKey(name: string) {
  return name.normalize('NFD').replace(/[^a-zA-Z0-9]/g, '').toLowerCase()
}

function initials(title: string) {
  const words = title.trim().split(/\s+/).filter(Boolean)
  return (words.length > 1 ? words[0][0] + words[1][0] : title.slice(0, 2)).toUpperCase()
}

interface CollectionsProps {
  token: string
}

function Collections({ token }: CollectionsProps) {
  const [collections, setCollections] = useState<AdminCollection[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [version, setVersion] = useState(0)
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<AdminCollectionDetail | null>(null)
  const [deleting, setDeleting] = useState<AdminCollectionDetail | null>(null)
  const [opening, setOpening] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)

  async function openCollection(id: string) {
    setOpening(id)
    setActionError('')
    try {
      setEditing(await getJson<AdminCollectionDetail>(`/api/admin/commerce/collections/${id}`, token))
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not open the collection')
    } finally {
      setOpening(null)
    }
  }

  function saved() {
    setAdding(false)
    setEditing(null)
    setVersion((v) => v + 1)
  }

  async function remove() {
    if (!deleting) return
    setBusy(true)
    setActionError('')
    try {
      await sendJson('DELETE', `/api/admin/commerce/collections/${deleting.id}`, token)
      setDeleting(null)
      setVersion((v) => v + 1)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete the collection')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    fetch(`${API_BASE_URL}/api/admin/commerce/collections`, {
      headers: authHeaders(token),
    })
      .then(async (res) => {
        const json = await res.json()
        if (!res.ok || !json.success) {
          throw new Error(json.message || 'Failed to load collections')
        }
        if (!cancelled) setCollections(json.data ?? [])
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load collections')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [token, version])

  const query = search.trim().toLowerCase()
  const filtered = query ? collections.filter((c) => c.title.toLowerCase().includes(query)) : collections
  const totalProducts = collections.reduce((sum, c) => sum + c.productCount, 0)
  const largest = Math.max(1, ...collections.map((c) => c.productCount))
  // The API returns collections largest first; colour follows that rank.
  const rank = new Map(collections.map((c, index) => [c.id, index]))
  const segments: LedgerSegment[] = collections.slice(0, SERIES.length).map((c, index) => ({
    key: c.id,
    label: c.title,
    value: c.productCount,
    color: seriesOf(index).band,
  }))
  const rest = collections.slice(SERIES.length).reduce((sum, c) => sum + c.productCount, 0)
  if (rest > 0) segments.push({ key: 'other', label: 'Other collections', value: rest, color: OTHER.band })

  return (
    <>
      <div className="dash-content-header">
        <h1>Collections</h1>
        {!loading && !error && (
          <span className="dash-count">
            {(collections.length).toLocaleString('en-US')} {(collections.length) === 1 ? 'collection' : 'collections'}
          </span>
        )}
      </div>

      {!error && (
        <LedgerBand
          caption="Products across collections"
          total={totalProducts}
          totalLabel="products"
          loading={loading}
          segments={segments}
        />
      )}

      <div className="products-card products-list-card">
        <div className="products-toolbar">
          <div className="products-search">
            <IconSearch />
            <input
              type="text"
              placeholder="Search and filter"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="button" className="dash-filter-btn dash-filter-btn-primary" onClick={() => setAdding(true)}>
            Add collection
          </button>
        </div>
        {actionError && !deleting && <p className="dialog-error collections-action-error">{actionError}</p>}

        {loading ? (
          <div className="products-empty">Loading collections&hellip;</div>
        ) : error ? (
          <div className="products-empty products-error">{error}</div>
        ) : filtered.length === 0 ? (
          <div className="products-empty">No collections found.</div>
        ) : (
          <div className="products-table-wrap">
            <table className="products-table collections-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Products</th>
                  <th>Conditions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((collection, index) => {
                  const logo = BRAND_LOGOS[brandKey(collection.ruleVendor ?? collection.title)]
                  // A brand collection without a logo shows its name, as the app does; a manual one its cover photo.
                  const image = !logo && !collection.ruleVendor ? resolveImageUrl(collection.imageUrl) : null
                  const tone = seriesOf(rank.get(collection.id) ?? SERIES.length)
                  return (
                    <tr
                      key={collection.id}
                      className="products-row-clickable"
                      aria-busy={opening === collection.id}
                      onClick={() => {
                        if (!opening) openCollection(collection.id)
                      }}
                    >
                      <td>
                        <div className="products-cell-product">
                          {logo ? (
                            <span className="collection-tile collection-tile-logo" aria-hidden="true">
                              <img src={logo} alt="" />
                            </span>
                          ) : (
                            <span
                              className="collection-tile"
                              style={{ background: tone.tile, color: tone.ink }}
                              aria-hidden="true"
                            >
                              <span className="collection-tile-name">
                                {collection.ruleVendor ? collection.title : initials(collection.title)}
                              </span>
                              {image && <img src={image} alt="" onError={hideBrokenImage} />}
                            </span>
                          )}
                          <button
                            type="button"
                            className="collection-title collection-title-button"
                            onClick={(e) => {
                              e.stopPropagation()
                              if (!opening) openCollection(collection.id)
                            }}
                          >
                            {collection.title}
                          </button>
                        </div>
                      </td>
                      <td>
                        <span className="collection-share">
                          <span className="collection-count">
                            {collection.productCount} {collection.productCount === 1 ? 'product' : 'products'}
                            {totalProducts > 0 && (
                              <span className="collection-pct">
                                {Math.round((collection.productCount / totalProducts) * 100)}%
                              </span>
                            )}
                          </span>
                          <GradScale
                            fill={collection.productCount / largest}
                            majors={4}
                            minorsPerMajor={4}
                            width={120}
                            index={index}
                            label={`${collection.productCount} of ${totalProducts} products`}
                          />
                        </span>
                      </td>
                      <td>
                        <span className="collection-rule">{collection.condition}</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {(adding || editing) && (
        <CollectionDialog
          key={editing?.id ?? 'new'}
          token={token}
          collection={editing ?? undefined}
          onClose={() => {
            setAdding(false)
            setEditing(null)
          }}
          onSaved={saved}
          onDelete={
            editing
              ? () => {
                  setActionError('')
                  setDeleting(editing)
                  setEditing(null)
                }
              : undefined
          }
        />
      )}

      {deleting && (
        <ConfirmDialog
          title={`Delete “${deleting.title}”?`}
          confirmLabel="Delete collection"
          busyLabel="Deleting…"
          danger
          busy={busy}
          error={actionError}
          onConfirm={remove}
          onClose={() => setDeleting(null)}
        >
          <p>The collection goes away. Its products stay in the catalog, unchanged.</p>
        </ConfirmDialog>
      )}
    </>
  )
}

export default Collections
