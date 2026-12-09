import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import LedgerBand from '../../components/LedgerBand'
import Pill from '../../components/Pill'
import { getJson } from '../../lib/sales'
import { useRemote } from '../orders/drafts/useRemote'
import { IconSearch } from '../products/shared'
import { formatDateTime } from '../verifications/utils'
import { APPOINTMENT_STATUS, formatSlot, slotKey, zoneLabel, type Appointment, type AppointmentStatus } from './utils'
import '../products/Products.css'
import '../orders/Orders.css'
import '../verifications/Verifications.css'
import './Appointments.css'

type Filter = AppointmentStatus | 'all'

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'PENDING', label: 'Waiting for review' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'all', label: 'All' },
]

function Appointments({ token }: { token: string }) {
  const navigate = useNavigate()
  const [filter, setFilter] = useState<Filter>('PENDING')
  const [search, setSearch] = useState('')
  const list = useRemote(`appointments:${token}`, () => getJson<Appointment[]>('/api/admin/appointments', token))
  const all = list.data ?? []

  const count = (key: Filter) => (key === 'all' ? all.length : all.filter((a) => a.status === key).length)
  const query = search.trim().toLowerCase()
  const rows = all
    .filter((a) => filter === 'all' || a.status === filter)
    .filter(
      (a) =>
        !query ||
        a.requesterName.toLowerCase().includes(query) ||
        a.requesterEmail.toLowerCase().includes(query) ||
        (a.salesRepName ?? '').toLowerCase().includes(query),
    )
    // Open requests read soonest first; finished ones read newest first.
    .sort((a, b) => {
      const order = slotKey(a).localeCompare(slotKey(b))
      return filter === 'PENDING' || filter === 'APPROVED' ? order : -order
    })

  return (
    <>
      <div className="dash-content-header">
        <h1>Appointments</h1>
        {list.data && <span className="dash-count">{count('PENDING')} waiting for review</span>}
      </div>

      <LedgerBand
        caption="Consultation requests"
        total={all.length}
        totalLabel={all.length === 1 ? 'request' : 'requests'}
        loading={list.loading && !list.data}
        segments={[
          { key: 'pending', label: 'Waiting for review', value: count('PENDING'), color: '#d58a1c' },
          { key: 'approved', label: 'Approved', value: count('APPROVED'), color: '#16305c' },
          { key: 'completed', label: 'Completed', value: count('COMPLETED'), color: '#1f8a5a' },
          { key: 'rejected', label: 'Rejected', value: count('REJECTED'), color: '#c8102e' },
        ]}
      />

      <div className="products-card products-list-card">
        <div className="products-toolbar">
          <div className="products-search">
            <IconSearch />
            <input
              type="text"
              placeholder="Search name, email, or sales rep"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="orders-tabs" role="tablist" aria-label="Filter appointments">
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
                {list.data && <span className="orders-tab-count">{count(tab.key)}</span>}
              </button>
            ))}
          </div>
        </div>

        {list.loading && !list.data ? (
          <div className="products-empty">Loading appointments&hellip;</div>
        ) : list.error ? (
          <div className="products-empty products-error">{list.error}</div>
        ) : rows.length === 0 ? (
          <div className="products-empty">
            {query
              ? 'No one matches this search.'
              : filter === 'PENDING'
                ? 'No requests waiting. New requests from the app appear here.'
                : 'No appointments in this list.'}
          </div>
        ) : (
          <div className="products-table-wrap">
            <table className="products-table appointments-table">
              <thead>
                <tr>
                  <th>Requested by</th>
                  <th>Requested time</th>
                  <th>Sales rep</th>
                  <th>Sent</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => {
                  const status = APPOINTMENT_STATUS[a.status]
                  return (
                    <tr key={a.id} className="products-row-clickable" onClick={() => navigate(`/appointments/${a.id}`)}>
                      <td>
                        <div className="verifications-person">
                          <Avatar name={a.requesterName} />
                          <div className="orders-cell-customer">
                            <span>{a.requesterName}</span>
                            <span className="orders-customer-email">{a.requesterEmail}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="orders-cell-customer">
                          <span>{formatSlot(a)}</span>
                          <span className="orders-customer-email">{zoneLabel(a.timeZone)}</span>
                        </div>
                      </td>
                      <td>{a.salesRepName ?? '—'}</td>
                      <td className="orders-cell-date">{formatDateTime(a.createdAt)}</td>
                      <td>
                        <Pill tone={status.tone}>{a.canComplete ? 'Ready to complete' : status.label}</Pill>
                      </td>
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

export default Appointments
