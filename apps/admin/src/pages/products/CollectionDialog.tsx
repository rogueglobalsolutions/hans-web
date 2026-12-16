import { useEffect, useState, type ChangeEvent } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog'
import { getJson } from '../../lib/sales'
import { useDebounced, useRemote } from '../orders/drafts/useRemote'
import { sendJson } from '../settings/utils'
import { builtInLogo } from './brandLogos'
import { API_BASE_URL, authHeaders, resolveImageUrl } from './utils'
import type { AdminCollectionDetail, AdminProduct, CollectionProductRow } from './utils'

const API = '/api/admin/commerce/collections'

interface Vendor {
  vendor: string
  productCount: number
}

interface CollectionDialogProps {
  token: string
  /** The collection being edited; absent when adding one. */
  collection?: AdminCollectionDetail
  onClose: () => void
  onSaved: () => void
  /** Offered when editing: hands over to a separate delete confirmation. */
  onDelete?: () => void
}

/** Add or edit a collection: a vendor rule, or products picked by hand. */
export function CollectionDialog({ token, collection, onClose, onSaved, onDelete }: CollectionDialogProps) {
  const [title, setTitle] = useState(collection?.title ?? '')
  const [description, setDescription] = useState(collection?.description ?? '')
  const [type, setType] = useState<'automatic' | 'manual'>(collection?.type ?? 'manual')
  const [vendor, setVendor] = useState(collection?.ruleVendor ?? '')
  const [picked, setPicked] = useState<CollectionProductRow[]>(
    collection?.type === 'manual' ? collection.products : [],
  )
  const [search, setSearch] = useState('')
  const query = useDebounced(search.trim())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // Logo: a new file to upload after saving, or the uploaded one marked for removal.
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [removeLogo, setRemoveLogo] = useState(false)
  useEffect(() => () => {
    if (logoPreview) URL.revokeObjectURL(logoPreview)
  }, [logoPreview])

  const uploadedLogo = removeLogo ? null : resolveImageUrl(collection?.logoUrl ?? null)
  const fallbackLogo = builtInLogo(type === 'automatic' ? vendor || title : title)
  const shownLogo = logoPreview ?? uploadedLogo ?? fallbackLogo

  function pickLogo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(file.type)) return setError('Use a PNG, JPG or WebP image for the logo.')
    if (file.size > 15 * 1024 * 1024) return setError('The logo must be under 15 MB.')
    setError('')
    setLogoFile(file)
    setLogoPreview(URL.createObjectURL(file))
    setRemoveLogo(false)
  }

  function clearLogo() {
    setLogoFile(null)
    setLogoPreview(null)
    if (collection?.logoUrl) setRemoveLogo(true)
  }

  async function saveLogo(id: string) {
    if (logoFile) {
      const body = new FormData()
      body.append('file', logoFile)
      const res = await fetch(`${API_BASE_URL}${API}/${id}/logo`, { method: 'POST', headers: authHeaders(token), body })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.success) throw new Error(json.message || 'The collection was saved, but the logo could not be uploaded.')
    } else if (removeLogo && collection?.logoUrl) {
      await sendJson('DELETE', `${API}/${id}/logo`, token)
    }
  }

  const vendors = useRemote(`collection-vendors:${token}`, () => getJson<Vendor[]>(`${API}/vendors`, token))
  const results = useRemote(type === 'manual' ? `collection-picker:${token}:${query}` : null, () =>
    getJson<{ items: AdminProduct[] }>(
      `/api/admin/commerce/products?limit=100${query ? `&search=${encodeURIComponent(query)}` : ''}`,
      token,
    ),
  )
  const pickedIds = new Set(picked.map((p) => p.id))

  function toggle(product: CollectionProductRow) {
    setPicked((list) => (pickedIds.has(product.id) ? list.filter((p) => p.id !== product.id) : [...list, product]))
  }

  async function save() {
    if (!title.trim()) return setError('Give the collection a title.')
    if (type === 'automatic' && !vendor) return setError('Choose the vendor this collection follows.')
    setBusy(true)
    setError('')
    const body = {
      title: title.trim(),
      description: description.trim(),
      ruleVendor: type === 'automatic' ? vendor : null,
      ...(type === 'manual' ? { productIds: picked.map((p) => p.id) } : {}),
    }
    try {
      const saved = collection
        ? await sendJson<AdminCollectionDetail>('PATCH', `${API}/${collection.id}`, token, body)
        : await sendJson<AdminCollectionDetail>('POST', API, token, body)
      await saveLogo(saved.id)
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the collection')
      setBusy(false)
    }
  }

  const rows = results.data?.items ?? []

  return (
    <ConfirmDialog
      title={collection ? 'Edit collection' : 'Add a collection'}
      confirmLabel={collection ? 'Save changes' : 'Create collection'}
      busyLabel="Saving…"
      busy={busy}
      error={error}
      onConfirm={save}
      onClose={onClose}
    >
      <div className="dialog-field">
        <label htmlFor="collection-title">Title</label>
        <input id="collection-title" type="text" autoComplete="off" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="dialog-field">
        <label htmlFor="collection-description">Description (optional)</label>
        <textarea
          id="collection-description"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <div className="dialog-field">
        <span className="dialog-label" id="collection-logo-label">
          Logo (optional)
        </span>
        <div className="collection-logo-field" aria-labelledby="collection-logo-label">
          <span className="collection-logo-preview">
            {shownLogo ? <img src={shownLogo} alt="" /> : <span className="collection-logo-empty">No logo</span>}
          </span>
          <div className="collection-logo-actions">
            <label className="dash-filter-btn collection-logo-upload">
              {shownLogo ? 'Change logo' : 'Upload logo'}
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={pickLogo} disabled={busy} />
            </label>
            {(logoFile || uploadedLogo) && (
              <button type="button" className="collection-delete-link" onClick={clearLogo} disabled={busy}>
                Remove logo
              </button>
            )}
          </div>
        </div>
        <p className="dialog-hint">
          {logoFile
            ? 'Uploaded when you save.'
            : !uploadedLogo && fallbackLogo
              ? 'Showing the built-in logo. Upload one to replace it.'
              : 'Shown on the store’s brand tiles. A PNG with a transparent background works best.'}
        </p>
      </div>

      <div className="dialog-field">
        <label htmlFor="collection-type">Which products</label>
        <select id="collection-type" value={type} onChange={(e) => setType(e.target.value as 'automatic' | 'manual')}>
          <option value="manual">Pick products by hand</option>
          <option value="automatic">Every product from one vendor</option>
        </select>
      </div>

      {type === 'automatic' ? (
        <div className="dialog-field">
          <label htmlFor="collection-vendor">Vendor</label>
          <select id="collection-vendor" value={vendor} onChange={(e) => setVendor(e.target.value)}>
            <option value="">Choose a vendor</option>
            {(vendors.data ?? []).map((v) => (
              <option key={v.vendor} value={v.vendor}>
                {v.vendor} ({v.productCount})
              </option>
            ))}
          </select>
          <p className="dialog-hint">New products from this vendor join the collection on their own.</p>
        </div>
      ) : (
        <div className="dialog-field">
          <label htmlFor="collection-search">
            Products <span className="collection-picked-count">{picked.length} picked</span>
          </label>
          <input
            id="collection-search"
            type="search"
            autoComplete="off"
            placeholder="Search products"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <ul className="collection-picker" aria-busy={results.loading}>
            {results.error ? (
              <li className="collection-picker-note products-error">{results.error}</li>
            ) : results.loading && rows.length === 0 ? (
              <li className="collection-picker-note">Loading products&hellip;</li>
            ) : rows.length === 0 ? (
              <li className="collection-picker-note">No products match.</li>
            ) : (
              rows.map((product) => {
                const row: CollectionProductRow = {
                  id: product.id,
                  name: product.name,
                  vendor: product.vendor,
                  status: product.status,
                  imageUrl: product.imageUrl,
                }
                return (
                  <li key={product.id}>
                    <label className="collection-picker-row">
                      <input type="checkbox" checked={pickedIds.has(product.id)} onChange={() => toggle(row)} />
                      <span className="collection-picker-name">{product.name}</span>
                      {product.vendor && <span className="collection-picker-vendor">{product.vendor}</span>}
                    </label>
                  </li>
                )
              })
            )}
          </ul>
          {picked.length > 0 && (
            <p className="dialog-hint">
              Picked: {picked.map((p) => p.name).join(', ')}
            </p>
          )}
        </div>
      )}

      {onDelete && (
        <button type="button" className="collection-delete-link" onClick={onDelete} disabled={busy}>
          Delete this collection
        </button>
      )}
    </ConfirmDialog>
  )
}

export default CollectionDialog
