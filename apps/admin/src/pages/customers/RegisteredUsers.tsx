import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import LedgerBand from '../../components/LedgerBand'
import Pill, { type PillTone } from '../../components/Pill'
import { getJson } from '../../lib/sales'
import { useRemote } from '../orders/drafts/useRemote'
import { IconSearch, Pagination } from '../products/shared'
import { formatDateTime, type AccountStatus } from '../verifications/utils'
import '../products/Products.css'
import '../orders/Orders.css'
import '../verifications/Verifications.css'

type Role = 'USER' | 'MED' | 'SALES_REP' | 'ADMIN'

/** `/admin/users`: every account, newest first. */
interface RegisteredUser {
  id: string
  fullName: string
  email: string
  phoneNumber: string | null
  role: Role
  accountStatus: AccountStatus
  hasSubmittedVerification: boolean
  profilePicturePath: string | null
  createdAt: string
}

type Filter = 'all' | Role

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'MED', label: 'Medical professionals' },
  { key: 'USER', label: 'Customers' },
  { key: 'SALES_REP', label: 'Sales reps' },
  { key: 'ADMIN', label: 'Admins' },
]

const ROLE_LABEL: Record<Role, string> = {
  MED: 'Medical professional',
  USER: 'Customer',
  SALES_REP: 'Sales rep',
  ADMIN: 'Admin',
}

const PAGE_LIMIT = 50

function accountState(user: RegisteredUser): { label: string; tone: PillTone } {
  switch (user.accountStatus) {
    case 'SUSPENDED':
      return { label: 'Suspended', tone: 'stopped' }
    case 'REJECTED':
      return { label: 'Rejected', tone: 'stopped' }
    case 'PENDING_VERIFICATION':
      return user.hasSubmittedVerification
        ? { label: 'Pending review', tone: 'waiting' }
        : { label: 'No documents yet', tone: 'neutral' }
    default:
      return user.role === 'MED' ? { label: 'Verified', tone: 'done' } : { label: 'Active', tone: 'done' }
  }
}

function RegisteredUsers({ token }: { token: string }) {
  const navigate = useNavigate()
  const [filter, setFilter] = useState<Filter>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const list = useRemote(`registered-users:${token}`, () => getJson<RegisteredUser[]>('/api/admin/users', token))
  const users = list.data ?? []

  const count = (key: Filter) => (key === 'all' ? users.length : users.filter((u) => u.role === key).length)
  const query = search.trim().toLowerCase()
  const rows = users
    .filter((u) => filter === 'all' || u.role === filter)
    .filter(
      (u) =>
        !query ||
        u.fullName.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        (u.phoneNumber ?? '').toLowerCase().includes(query),
    )
  const pageRows = rows.slice((page - 1) * PAGE_LIMIT, page * PAGE_LIMIT)

  const changeFilter = (next: Filter) => {
    setFilter(next)
    setPage(1)
  }

  return (
    <>
      <div className="dash-content-header">
        <h1>Registered users</h1>
        {list.data && (
          <span className="dash-count">
            {users.length.toLocaleString('en-US')} {users.length === 1 ? 'account' : 'accounts'}
          </span>
        )}
      </div>

      <LedgerBand
        caption="Accounts by role"
        total={users.length}
        totalLabel={users.length === 1 ? 'account' : 'accounts'}
        loading={list.loading && !list.data}
        segments={[
          { key: 'med', label: 'Medical professionals', value: count('MED'), color: '#16305c' },
          { key: 'user', label: 'Customers', value: count('USER'), color: '#5576b3' },
          { key: 'rep', label: 'Sales reps', value: count('SALES_REP'), color: '#a9bde3' },
          { key: 'admin', label: 'Admins', value: count('ADMIN'), color: '#c9d0dc' },
        ]}
      />

      <div className="products-card products-list-card">
        <div className="products-toolbar">
          <div className="products-search">
            <IconSearch />
            <input
              type="text"
              placeholder="Search name, email, or phone"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
            />
          </div>
          <div className="orders-tabs" role="tablist" aria-label="Filter by role">
            {FILTERS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={filter === tab.key}
                className={`orders-tab ${filter === tab.key ? 'active' : ''}`}
                onClick={() => changeFilter(tab.key)}
              >
                {tab.label}
                {list.data && <span className="orders-tab-count">{count(tab.key)}</span>}
              </button>
            ))}
          </div>
        </div>

        {list.loading && !list.data ? (
          <div className="products-empty">Loading accounts&hellip;</div>
        ) : list.error ? (
          <div className="products-empty products-error">{list.error}</div>
        ) : rows.length === 0 ? (
          <div className="products-empty">{query ? 'No one matches this search.' : 'No accounts in this list.'}</div>
        ) : (
          <div className="products-table-wrap">
            <table className="products-table verifications-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Phone</th>
                  <th>Signed up</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((user) => {
                  const state = accountState(user)
                  return (
                    <tr key={user.id} className="products-row-clickable" onClick={() => navigate(`/customers/${user.id}`)}>
                      <td>
                        <div className="verifications-person">
                          <Avatar name={user.fullName} photoPath={user.profilePicturePath} token={token} />
                          <div className="orders-cell-customer">
                            <span>{user.fullName}</span>
                            <span className="orders-customer-email">{user.email}</span>
                          </div>
                        </div>
                      </td>
                      <td>{ROLE_LABEL[user.role] ?? user.role}</td>
                      <td>{user.phoneNumber || '—'}</td>
                      <td className="orders-cell-date">{formatDateTime(user.createdAt)}</td>
                      <td>
                        <Pill tone={state.tone}>{state.label}</Pill>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={page}
          total={rows.length}
          limit={PAGE_LIMIT}
          hasMore={page * PAGE_LIMIT < rows.length}
          onPrev={() => setPage((p) => Math.max(1, p - 1))}
          onNext={() => setPage((p) => p + 1)}
        />
      </div>
    </>
  )
}

export default RegisteredUsers
