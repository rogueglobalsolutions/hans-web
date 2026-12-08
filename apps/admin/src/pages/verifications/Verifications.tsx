import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import LedgerBand from '../../components/LedgerBand'
import Pill from '../../components/Pill'
import { useRemote } from '../orders/drafts/useRemote'
import { IconSearch } from '../products/shared'
import { API_BASE_URL, authHeaders } from '../products/utils'
import { ACCOUNT_STATUS, formatDateTime, type AccountStatus, type VerificationListItem } from './utils'
import '../products/Products.css'
import '../orders/Orders.css'
import './Verifications.css'

interface VerificationsProps {
  token: string
}

type Filter = 'pending' | 'approved' | 'rejected' | 'all'

const FILTERS: { key: Filter; label: string; matches: (s: AccountStatus) => boolean }[] = [
  { key: 'pending', label: 'Pending review', matches: (s) => s === 'PENDING_VERIFICATION' },
  { key: 'approved', label: 'Approved', matches: (s) => s === 'ACTIVE' },
  { key: 'rejected', label: 'Rejected', matches: (s) => s === 'REJECTED' || s === 'SUSPENDED' },
  { key: 'all', label: 'All', matches: () => true },
]

async function getJson<T>(url: string, token: string): Promise<T> {
  const res = await fetch(url, { headers: authHeaders(token) })
  const json = await res.json()
  if (!res.ok || !json.success) throw new Error(json.message || 'Failed to load verifications')
  return json.data as T
}

/** Everyone who submitted verification documents: MED users plus anyone still pending review. */
async function loadVerifications(token: string) {
  const [submitted, pending] = await Promise.all([
    getJson<VerificationListItem[]>(`${API_BASE_URL}/api/admin/verifications`, token),
    getJson<Omit<VerificationListItem, 'accountStatus'>[]>(`${API_BASE_URL}/api/admin/verifications/pending`, token),
  ])
  const byId = new Map(submitted.map((user) => [user.id, user]))
  for (const user of pending) {
    byId.set(user.id, { ...byId.get(user.id), ...user, accountStatus: 'PENDING_VERIFICATION' })
  }
  return [...byId.values()]
}

function Verifications({ token }: VerificationsProps) {
  const navigate = useNavigate()
  const [filter, setFilter] = useState<Filter>('pending')
  const [search, setSearch] = useState('')
  const list = useRemote(`verifications:${token}`, () => loadVerifications(token))
  const users = list.data ?? []

  const count = (key: Filter) => users.filter((u) => FILTERS.find((f) => f.key === key)!.matches(u.accountStatus)).length
  const query = search.trim().toLowerCase()
  const active = FILTERS.find((f) => f.key === filter)!
  const rows = users
    .filter((u) => active.matches(u.accountStatus))
    .filter(
      (u) =>
        !query ||
        u.fullName.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        (u.medicalLicenseNumber ?? '').toLowerCase().includes(query),
    )
    // The review queue reads oldest first; finished reviews read newest first.
    .sort((a, b) => (filter === 'pending' ? 1 : -1) * (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()))

  return (
    <>
      <div className="dash-content-header">
        <h1>Verifications</h1>
        {list.data && <span className="dash-count">{count('pending')} waiting for review</span>}
      </div>

      <LedgerBand
        caption="Medical professional verification"
        total={users.length}
        totalLabel={users.length === 1 ? 'submission' : 'submissions'}
        loading={list.loading && !list.data}
        segments={[
          { key: 'approved', label: 'Approved', value: count('approved'), color: '#1f8a5a' },
          { key: 'pending', label: 'Pending review', value: count('pending'), color: '#d58a1c' },
          { key: 'rejected', label: 'Rejected', value: count('rejected'), color: '#c8102e' },
        ]}
      />

      <div className="products-card products-list-card">
        <div className="products-toolbar">
          <div className="products-search">
            <IconSearch />
            <input
              type="text"
              placeholder="Search name, email, or license number"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="orders-tabs" role="tablist" aria-label="Filter verifications">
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
          <div className="products-empty">Loading verifications&hellip;</div>
        ) : list.error ? (
          <div className="products-empty products-error">{list.error}</div>
        ) : rows.length === 0 ? (
          <div className="products-empty">
            {query
              ? 'No one matches this search.'
              : filter === 'pending'
                ? 'No one is waiting for review. New submissions from the app appear here.'
                : 'No verifications in this list yet.'}
          </div>
        ) : (
          <div className="products-table-wrap">
            <table className="products-table verifications-table">
              <thead>
                <tr>
                  <th>Medical professional</th>
                  <th>License number</th>
                  <th>Phone</th>
                  <th>Signed up</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((user) => (
                  <tr
                    key={user.id}
                    className="products-row-clickable"
                    onClick={() => navigate(`/customers/verifications/${user.id}`)}
                  >
                    <td>
                      <div className="verifications-person">
                        <Avatar name={user.fullName} photoPath={user.profilePicturePath} token={token} />
                        <div className="orders-cell-customer">
                          <span>{user.fullName}</span>
                          <span className="orders-customer-email">{user.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="num">{user.medicalLicenseNumber || '—'}</td>
                    <td>{user.phoneNumber || '—'}</td>
                    <td className="orders-cell-date">{formatDateTime(user.createdAt)}</td>
                    <td>
                      <Pill tone={ACCOUNT_STATUS[user.accountStatus].tone}>{ACCOUNT_STATUS[user.accountStatus].label}</Pill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}

export default Verifications
