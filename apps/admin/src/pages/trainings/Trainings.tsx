import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import GradScale from '../../components/GradScale'
import LedgerBand from '../../components/LedgerBand'
import { useRemote } from '../orders/drafts/useRemote'
import { IconSearch } from '../products/shared'
import { hideBrokenImage, resolveImageUrl } from '../products/utils'
import { formatSchedule, formatUsd, isPast, trainingRequest, type Training } from './utils'
import '../products/Products.css'
import '../orders/Orders.css'
import './Trainings.css'

interface TrainingsProps {
  token: string
}

type Filter = 'upcoming' | 'past' | 'all'

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
  { key: 'all', label: 'All' },
]

function Seats({ filled, capacity }: { filled: number; capacity: number }) {
  const full = capacity > 0 && filled >= capacity
  return (
    <span className="seat-scale">
      <span className={`seat-scale-label${full ? ' seat-scale-full' : ''}`}>
        {filled} / {capacity} {full ? 'full' : 'seats'}
      </span>
      <GradScale fill={capacity > 0 ? filled / capacity : 0} tone={full ? 'good' : 'navy'} width={96} label={`${filled} of ${capacity} seats filled`} />
    </span>
  )
}

function Trainings({ token }: TrainingsProps) {
  const navigate = useNavigate()
  const [filter, setFilter] = useState<Filter>('upcoming')
  const [search, setSearch] = useState('')
  const list = useRemote(`trainings:${token}`, () => trainingRequest<Training[]>(token, '/api/trainings'))
  const trainings = list.data ?? []

  const upcoming = trainings.filter((t) => !isPast(t))
  const past = trainings.filter((t) => isPast(t))
  const seatsTaken = upcoming.reduce((sum, t) => sum + (t.enrolleeCount ?? 0), 0)
  const seatsTotal = upcoming.reduce((sum, t) => sum + t.maxEnrollees, 0)

  const query = search.trim().toLowerCase()
  const rows = (filter === 'upcoming' ? upcoming : filter === 'past' ? past : trainings)
    .filter(
      (t) =>
        !query ||
        t.title.toLowerCase().includes(query) ||
        t.speaker.toLowerCase().includes(query) ||
        (t.location ?? '').toLowerCase().includes(query) ||
        t.brand.toLowerCase().includes(query),
    )
    // Upcoming reads soonest first; past reads most recent first.
    .sort((a, b) => {
      const diff = new Date(a.scheduledAt ?? 0).getTime() - new Date(b.scheduledAt ?? 0).getTime()
      return filter === 'upcoming' ? diff : -diff
    })

  return (
    <>
      <div className="dash-content-header">
        <h1>Trainings</h1>
        {list.data && (
          <span className="dash-count">
            {upcoming.length} upcoming
          </span>
        )}
        <button type="button" className="dash-filter-btn dash-filter-btn-primary" onClick={() => navigate('/trainings/new')}>
          Create training
        </button>
      </div>

      <LedgerBand
        caption="Seats in upcoming trainings"
        total={seatsTotal}
        totalLabel="seats"
        loading={list.loading && !list.data}
        segments={[
          { key: 'taken', label: 'Taken', value: seatsTaken, color: '#16305c' },
          { key: 'open', label: 'Open', value: Math.max(0, seatsTotal - seatsTaken), color: '#c9d0dc' },
        ]}
        flags={[
          { key: 'upcoming', label: 'Upcoming trainings', value: upcoming.length, tone: 'info' },
          { key: 'past', label: 'Past trainings', value: past.length, tone: 'info' },
        ]}
      />

      <div className="products-card products-list-card">
        <div className="products-toolbar">
          <div className="products-search">
            <IconSearch />
            <input
              type="text"
              placeholder="Search title, speaker, brand, or location"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="orders-tabs" role="tablist" aria-label="Filter trainings">
            {FILTERS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={filter === tab.key}
                className={`orders-tab ${filter === tab.key ? 'active' : ''}`}
                onClick={() => setFilter(tab.key)}
              >
                {tab.label}
                {list.data && (
                  <span className="orders-tab-count">
                    {tab.key === 'upcoming' ? upcoming.length : tab.key === 'past' ? past.length : trainings.length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {list.loading && !list.data ? (
          <div className="products-empty">Loading trainings&hellip;</div>
        ) : list.error ? (
          <div className="products-empty products-error">{list.error}</div>
        ) : rows.length === 0 ? (
          <div className="products-empty">
            {query ? 'No trainings match this search.' : filter === 'upcoming' ? 'No upcoming trainings. Create one to open registration in the app.' : 'No trainings here yet.'}
          </div>
        ) : (
          <div className="products-table-wrap">
            <table className="products-table trainings-table">
              <thead>
                <tr>
                  <th>Training</th>
                  <th>Level</th>
                  <th>When</th>
                  <th>Location</th>
                  <th>Seats</th>
                  <th className="trainings-cell-price">Price</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((training) => {
                  const image = resolveImageUrl(training.backgroundImagePath)
                  return (
                    <tr key={training.id} className="products-row-clickable" onClick={() => navigate(`/trainings/${training.id}`)}>
                      <td>
                        <div className="trainings-cell-title">
                          <span className="trainings-thumb" aria-hidden="true">
                            {image ? <img src={image} alt="" onError={hideBrokenImage} /> : training.brand.slice(0, 1)}
                          </span>
                          <span className="orders-cell-customer">
                            <span>{training.title}</span>
                            <span className="orders-customer-email">
                              {training.brand} · {training.type === 'Online Training' ? 'Online' : 'Hands-on'}
                            </span>
                          </span>
                        </div>
                      </td>
                      <td>{training.level}</td>
                      <td className="orders-cell-date">{formatSchedule(training)}</td>
                      <td>{training.location || '—'}</td>
                      <td>
                        <Seats filled={training.enrolleeCount ?? 0} capacity={training.maxEnrollees} />
                      </td>
                      <td className="trainings-cell-price num">{formatUsd(training.price)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}

export default Trainings
