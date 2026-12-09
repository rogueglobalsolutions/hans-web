import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import ConfirmDialog from '../../components/ConfirmDialog'
import Pill from '../../components/Pill'
import { IconProductPlaceholder, IconSearch } from '../products/shared'
import PrivateMedia from '../../components/PrivateMedia'
import ContestActions from './ContestActions'
import { contestWeekState, formatContestWeek, resolveContestTie, toggleContestLike, type AdminContestEntry } from './contestUtils'
import '../products/Products.css'
import './Contest.css'

interface ContestProps {
  token: string
  entries: AdminContestEntry[]
  loading: boolean
  error: string
  tabs: ReactNode
  /** Updates one entry in place after a like, without reloading the list. */
  onEntryChange: (id: string, change: Partial<AdminContestEntry>) => void
  /** Reloads the list, for changes that affect a whole week (a resolved tie). */
  onReload: () => void
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

function Contest({ token, entries, loading, error, tabs, onEntryChange, onReload }: ContestProps) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [likingId, setLikingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const [choosing, setChoosing] = useState<AdminContestEntry | null>(null)
  const [resolving, setResolving] = useState(false)
  const [resolveError, setResolveError] = useState('')

  const query = search.trim().toLowerCase()
  const filtered = query
    ? entries.filter(
        (entry) =>
          entry.title.toLowerCase().includes(query) ||
          entry.user.fullName.toLowerCase().includes(query) ||
          entry.user.email.toLowerCase().includes(query),
      )
    : entries

  // One group per contest week, newest week first, most-liked entry first inside a week.
  const weeks = new Map<string, AdminContestEntry[]>()
  for (const entry of filtered) {
    const group = weeks.get(entry.weekKey) ?? []
    group.push(entry)
    weeks.set(entry.weekKey, group)
  }
  const groups = [...weeks.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([weekKey, items]) => ({ weekKey, items: items.sort((a, b) => b.heartCount - a.heartCount) }))

  async function like(entry: AdminContestEntry) {
    setLikingId(entry.id)
    setActionError('')
    try {
      const { liked } = await toggleContestLike(token, entry.id)
      onEntryChange(entry.id, {
        hearted: liked,
        heartCount: Math.max(entry.heartCount + (liked ? 1 : -1), 0),
      })
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update the like')
    } finally {
      setLikingId(null)
    }
  }

  async function chooseWinner() {
    if (!choosing) return
    setResolving(true)
    setResolveError('')
    try {
      await resolveContestTie(token, choosing.weekKey, choosing.id)
      setChoosing(null)
      onReload()
    } catch (err) {
      setResolveError(err instanceof Error ? err.message : 'Could not choose the winner')
    } finally {
      setResolving(false)
    }
  }

  return (
    <>
      <div className="products-toolbar">
        <div className="products-search">
          <IconSearch />
          <input
            type="text"
            placeholder="Search by entry title or submitter"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {tabs}
      </div>

      {actionError && (
        <p className="contest-action-error" role="alert">
          {actionError}
        </p>
      )}

      {loading ? (
        <div className="products-empty">Loading contest entries&hellip;</div>
      ) : error ? (
        <div className="products-empty products-error">{error}</div>
      ) : groups.length === 0 ? (
        entries.length === 0 ? (
          <div className="empty-state empty-state-inline">
            <p className="empty-state-title">No contest entries yet</p>
            <p className="empty-state-text">Before &amp; After submissions from the app appear here for review.</p>
          </div>
        ) : (
          <div className="products-empty">No entries match your search.</div>
        )
      ) : (
        <div className="products-table-wrap">
          <table className="products-table contest-table">
            <thead>
              <tr>
                <th>Entry</th>
                <th>Submitted by</th>
                <th>Submitted</th>
                <th className="contest-num">Likes</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            {groups.map(({ weekKey, items }) => {
              const state = contestWeekState(items[0].weekStatus)
              return (
                <tbody key={weekKey}>
                  <tr className="contest-week-row">
                    <th colSpan={5} scope="rowgroup">
                      <span className="contest-week-label">Week of {formatContestWeek(weekKey)}</span>
                      <Pill tone={state.tone}>{state.label}</Pill>
                      <span className="contest-week-count">
                        {items.length} {items.length === 1 ? 'entry' : 'entries'}
                      </span>
                    </th>
                  </tr>
                  {items.map((entry) => {
                    const thumb = entry.media.find((m) => m.fileType !== 'video')
                    return (
                      <tr
                        key={entry.id}
                        className="products-row-clickable"
                        onClick={() => navigate(`/customers/segments/contest/${entry.id}`)}
                      >
                        <td>
                          <div className="products-cell-product">
                            <span className="products-thumb">
                              {thumb ? (
                                <PrivateMedia path={thumb.filePath} token={token} fallback={<IconProductPlaceholder />} />
                              ) : (
                                <IconProductPlaceholder />
                              )}
                            </span>
                            {entry.title}
                          </div>
                        </td>
                        <td>
                          <div className="contest-person">
                            <span>{entry.user.fullName}</span>
                            <span className="contest-person-email">{entry.user.email}</span>
                          </div>
                        </td>
                        <td>{formatDate(entry.createdAt)}</td>
                        <td className="contest-num">{entry.heartCount}</td>
                        <td className="contest-action-cell" onClick={(e) => e.stopPropagation()}>
                          <ContestActions
                            entry={entry}
                            liking={likingId === entry.id}
                            disabled={likingId !== null}
                            onLike={() => like(entry)}
                            onChooseWinner={() => {
                              setResolveError('')
                              setChoosing(entry)
                            }}
                          />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              )
            })}
          </table>
        </div>
      )}

      {choosing && (
        <ConfirmDialog
          title="Choose this week's winner?"
          confirmLabel="Choose winner"
          busyLabel="Choosing…"
          busy={resolving}
          error={resolveError}
          onConfirm={chooseWinner}
          onClose={() => setChoosing(null)}
        >
          <p className="dialog-copy">
            &ldquo;{choosing.title}&rdquo; by {choosing.user.fullName} becomes the winner for the week of{' '}
            {formatContestWeek(choosing.weekKey)}. The other tied entries lose the tie. This cannot be changed later.
          </p>
        </ConfirmDialog>
      )}
    </>
  )
}

export default Contest
