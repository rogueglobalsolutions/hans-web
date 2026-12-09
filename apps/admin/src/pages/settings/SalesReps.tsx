import { useState } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog'
import Pill from '../../components/Pill'
import { getJson } from '../../lib/sales'
import { useRemote } from '../orders/drafts/useRemote'
import { formatDateTime } from '../verifications/utils'
import { isE164, isEmail, MIN_PASSWORD, normalizePhone, sendJson } from './utils'

/** The fields of `/admin/users` this card reads. */
interface Account {
  id: string
  fullName: string
  email: string
  phoneNumber: string | null
  role: string
  accountStatus: string
  createdAt: string
}

const EMPTY_FORM = { fullName: '', email: '', phone: '', password: '', confirm: '' }

/** Admin only: the sales rep accounts, and a form to add one (`POST /admin/sales-reps`). */
function SalesReps({ token }: { token: string }) {
  const [version, setVersion] = useState(0)
  const list = useRemote(`sales-reps:${token}:${version}`, () => getJson<Account[]>('/api/admin/users', token))
  const reps = (list.data ?? []).filter((a) => a.role === 'SALES_REP')

  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const set = (field: keyof typeof EMPTY_FORM) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }))

  function open() {
    setForm(EMPTY_FORM)
    setError('')
    setNotice('')
    setAdding(true)
  }

  async function create() {
    const fullName = form.fullName.trim()
    // The backend saves the email as sent, but sign-in lowercases it: send it lowercased.
    const email = form.email.trim().toLowerCase()
    const phoneNumber = normalizePhone(form.phone)
    if (!fullName) return setError('Enter the sales rep’s full name.')
    if (!isEmail(email)) return setError('Enter a valid email address.')
    if (!isE164(phoneNumber)) return setError('Enter the phone number with its country code, e.g. +1 555 123 4567.')
    if (form.password.length < MIN_PASSWORD) return setError(`The password needs at least ${MIN_PASSWORD} characters.`)
    if (form.password !== form.confirm) return setError('The passwords do not match.')

    setBusy(true)
    setError('')
    try {
      const rep = await sendJson<{ fullName: string; email: string }>('POST', '/api/admin/sales-reps', token, {
        fullName,
        email,
        phoneNumber,
        password: form.password,
      })
      setAdding(false)
      setForm(EMPTY_FORM)
      setNotice(`${rep.fullName} can now sign in with ${rep.email}. Give them the password privately.`)
      setVersion((v) => v + 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the account')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="products-card settings-card">
      <div className="settings-card-head">
        <div>
          <h2>Sales reps</h2>
          <p className="settings-sub">Sales reps sign in here to prepare draft orders, and in the app.</p>
        </div>
        <button type="button" className="dash-filter-btn dash-filter-btn-primary" onClick={open}>
          Add sales rep
        </button>
      </div>

      {notice && (
        <p className="settings-notice" role="status">
          {notice}
        </p>
      )}

      {list.loading && !list.data ? (
        <p className="settings-sub">Loading&hellip;</p>
      ) : list.error ? (
        <p className="dialog-error">{list.error}</p>
      ) : reps.length === 0 ? (
        <p className="settings-sub">No sales rep accounts yet.</p>
      ) : (
        <div className="products-table-wrap settings-table-wrap">
          <table className="products-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>Added</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {reps.map((rep) => (
                <tr key={rep.id}>
                  <td>
                    <div className="settings-person">
                      <span>{rep.fullName}</span>
                      <span className="settings-person-email">{rep.email}</span>
                    </div>
                  </td>
                  <td>{rep.phoneNumber || '—'}</td>
                  <td>{formatDateTime(rep.createdAt)}</td>
                  <td>
                    {rep.accountStatus === 'SUSPENDED' ? (
                      <Pill tone="stopped">Suspended</Pill>
                    ) : (
                      <Pill tone="done">Active</Pill>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {adding && (
        <ConfirmDialog
          title="Add a sales rep"
          confirmLabel="Create account"
          busyLabel="Creating…"
          busy={busy}
          error={error}
          onConfirm={create}
          onClose={() => setAdding(false)}
        >
          <div className="dialog-field">
            <label htmlFor="rep-name">Full name</label>
            <input id="rep-name" type="text" autoComplete="off" value={form.fullName} onChange={set('fullName')} />
          </div>
          <div className="dialog-field">
            <label htmlFor="rep-email">Email</label>
            <input id="rep-email" type="email" autoComplete="off" value={form.email} onChange={set('email')} />
            <p className="dialog-hint">They sign in with this email.</p>
          </div>
          <div className="dialog-field">
            <label htmlFor="rep-phone">Phone</label>
            <input
              id="rep-phone"
              type="tel"
              autoComplete="off"
              placeholder="+1 555 123 4567"
              value={form.phone}
              onChange={set('phone')}
            />
            <p className="dialog-hint">Include the country code.</p>
          </div>
          <div className="dialog-field-row">
            <div className="dialog-field">
              <label htmlFor="rep-password">Password</label>
              <input id="rep-password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} />
            </div>
            <div className="dialog-field">
              <label htmlFor="rep-confirm">Repeat password</label>
              <input id="rep-confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} />
            </div>
          </div>
          <p className="dialog-hint">
            At least {MIN_PASSWORD} characters. They can change it later in Settings.
          </p>
        </ConfirmDialog>
      )}
    </section>
  )
}

export default SalesReps
