import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ConfirmDialog from '../../components/ConfirmDialog'
import Pill from '../../components/Pill'
import { IconArrowLeft } from '../products/shared'
import { API_BASE_URL, authHeaders } from '../products/utils'
import MediaViewer from '../../components/MediaViewer'
import PrivateMedia from '../../components/PrivateMedia'
import ContestActions from './ContestActions'
import {
  contestWeekState,
  formatContestWeek,
  resolveContestTie,
  toggleContestLike,
  type AdminContestEntry,
  type ContestMedia,
} from './contestUtils'
import '../products/Products.css'
import './Contest.css'

interface ContestDetailProps {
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

function MediaGrid({
  title,
  items,
  token,
  onSelect,
}: {
  title: string
  items: ContestMedia[]
  token: string
  onSelect: (item: ContestMedia) => void
}) {
  if (items.length === 0) {
    return (
      <div className="product-detail-section">
        <p className="product-detail-label">{title}</p>
        <p className="product-detail-readonly">No {title.toLowerCase()} media uploaded.</p>
      </div>
    )
  }

  return (
    <div className="product-detail-section">
      <p className="product-detail-label">{title}</p>
      <div className="contest-media-grid">
        {items.map((item) => (
          <button key={item.id} type="button" className="contest-media-item" onClick={() => onSelect(item)}>
            <PrivateMedia path={item.filePath} token={token} video={item.fileType === 'video'} />
          </button>
        ))}
      </div>
    </div>
  )
}

function ContestDetail({ token }: ContestDetailProps) {
  const { entryId } = useParams<{ entryId: string }>()
  const navigate = useNavigate()
  const [entry, setEntry] = useState<AdminContestEntry | null>(null)
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [activeMediaIndex, setActiveMediaIndex] = useState<number | null>(null)
  const [version, setVersion] = useState(0)
  const [liking, setLiking] = useState(false)
  const [actionError, setActionError] = useState('')
  const [choosing, setChoosing] = useState(false)
  const [resolving, setResolving] = useState(false)
  const [resolveError, setResolveError] = useState('')
  // Loading is derived from which request last finished, so the effect never sets state synchronously.
  // A reload after an action keeps showing the entry instead of the loading card.
  const requestKey = JSON.stringify([token, entryId, version])
  const loading = loadedKey !== requestKey && entry?.id !== entryId

  async function like() {
    if (!entry) return
    setLiking(true)
    setActionError('')
    try {
      const { liked } = await toggleContestLike(token, entry.id)
      setEntry({ ...entry, hearted: liked, heartCount: Math.max(entry.heartCount + (liked ? 1 : -1), 0) })
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update the like')
    } finally {
      setLiking(false)
    }
  }

  async function chooseWinner() {
    if (!entry) return
    setResolving(true)
    setResolveError('')
    try {
      await resolveContestTie(token, entry.weekKey, entry.id)
      setChoosing(false)
      setVersion((v) => v + 1)
    } catch (err) {
      setResolveError(err instanceof Error ? err.message : 'Could not choose the winner')
    } finally {
      setResolving(false)
    }
  }

  useEffect(() => {
    if (!entryId) return
    let cancelled = false

    fetch(`${API_BASE_URL}/api/admin/ba/contest/${entryId}`, {
      headers: authHeaders(token),
    })
      .then(async (res) => {
        const json = await res.json()
        if (!res.ok || !json.success) {
          throw new Error(json.message || 'Failed to load contest entry')
        }
        if (!cancelled) {
          setError('')
          setEntry(json.data)
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load contest entry')
      })
      .finally(() => {
        if (!cancelled) setLoadedKey(requestKey)
      })

    return () => {
      cancelled = true
    }
  }, [token, entryId, requestKey])

  return (
    <>
      <div className="dash-content-header">
        <div className="product-detail-heading">
          <button
            type="button"
            className="product-detail-back"
            onClick={() => navigate('/customers/segments/contest')}
          >
            <IconArrowLeft />
            Before &amp; After Contest
          </button>
          <h1>{entry?.title ?? 'Contest entry'}</h1>
        </div>
      </div>

      {loading ? (
        <div className="products-card products-empty">Loading contest entry&hellip;</div>
      ) : error ? (
        <div className="products-card products-empty products-error">{error}</div>
      ) : entry ? (
        <div className="product-detail-grid">
          <div className="product-detail-main">
            <div className="products-card">
              <MediaGrid
                token={token}
                title="Before"
                items={entry.media.filter((m) => m.section === 'BEFORE')}
                onSelect={(item) => setActiveMediaIndex(entry.media.findIndex((m) => m.id === item.id))}
              />
            </div>
            <div className="products-card">
              <MediaGrid
                token={token}
                title="After"
                items={entry.media.filter((m) => m.section === 'AFTER')}
                onSelect={(item) => setActiveMediaIndex(entry.media.findIndex((m) => m.id === item.id))}
              />
            </div>
          </div>

          <div className="product-detail-side">
            <div className="products-card product-detail-section">
              <p className="product-detail-label">Description</p>
              <p className="product-detail-readonly">{entry.description || 'No description provided.'}</p>
            </div>

            <div className="products-card product-detail-section">
              <p className="product-detail-label">Submitted by</p>
              <p className="product-detail-readonly">{entry.user.fullName}</p>
              <p className="product-detail-readonly">{entry.user.email}</p>

              <p className="product-detail-label">Submitted on</p>
              <p className="product-detail-readonly">{formatDateTime(entry.createdAt)}</p>

              <p className="product-detail-label">Likes</p>
              <p className="product-detail-readonly">{entry.heartCount}</p>
            </div>

            <div className="products-card product-detail-section">
              <p className="product-detail-label">Contest week</p>
              <p className="contest-detail-week">{formatContestWeek(entry.weekKey)}</p>
              <div className="contest-detail-status">
                <Pill tone={contestWeekState(entry.weekStatus).tone}>{contestWeekState(entry.weekStatus).label}</Pill>
                <ContestActions
                  entry={entry}
                  liking={liking}
                  disabled={liking}
                  onLike={like}
                  onChooseWinner={() => {
                    setResolveError('')
                    setChoosing(true)
                  }}
                />
              </div>
              {actionError && <p className="dialog-error">{actionError}</p>}
            </div>
          </div>
        </div>
      ) : null}

      {entry && activeMediaIndex !== null && (
        <MediaViewer
          token={token}
          items={entry.media.map((m) => ({
            id: m.id,
            filePath: m.filePath,
            video: m.fileType === 'video',
            caption: m.section === 'BEFORE' ? 'Before' : 'After',
          }))}
          index={activeMediaIndex}
          onClose={() => setActiveMediaIndex(null)}
          onNavigate={setActiveMediaIndex}
        />
      )}

      {entry && choosing && (
        <ConfirmDialog
          title="Choose this week's winner?"
          confirmLabel="Choose winner"
          busyLabel="Choosing…"
          busy={resolving}
          error={resolveError}
          onConfirm={chooseWinner}
          onClose={() => setChoosing(false)}
        >
          <p className="dialog-copy">
            &ldquo;{entry.title}&rdquo; by {entry.user.fullName} becomes the winner for the week of{' '}
            {formatContestWeek(entry.weekKey)}. The other tied entries lose the tie. This cannot be changed later.
          </p>
        </ConfirmDialog>
      )}
    </>
  )
}

export default ContestDetail
