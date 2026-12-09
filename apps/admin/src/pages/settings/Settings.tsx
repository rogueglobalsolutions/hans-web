import { useState, type FormEvent } from 'react'
import type { AuthUser } from '../auth/Login'
import SalesReps from './SalesReps'
import { isE164, MIN_PASSWORD, normalizePhone, sendJson } from './utils'
import '../products/Products.css'
import './Settings.css'

interface SettingsProps {
  user: AuthUser
  token: string
  onUserUpdate: (change: Partial<AuthUser>) => void
}

function ProfileCard({ user, token, onUserUpdate }: SettingsProps) {
  const [fullName, setFullName] = useState(user.fullName)
  const [phone, setPhone] = useState(user.phoneNumber ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const changed = fullName.trim() !== user.fullName || normalizePhone(phone) !== (user.phoneNumber ?? '')

  async function save(e: FormEvent) {
    e.preventDefault()
    setNotice('')
    const name = fullName.trim()
    const phoneNumber = normalizePhone(phone)
    if (!name) return setError('Enter your full name.')
    if (!isE164(phoneNumber)) return setError('Enter the phone number with its country code, e.g. +1 555 123 4567.')

    setBusy(true)
    setError('')
    try {
      const saved = await sendJson<{ fullName: string; phoneNumber: string }>('PATCH', '/api/auth/profile', token, {
        fullName: name,
        phoneNumber,
      })
      onUserUpdate({ fullName: saved.fullName, phoneNumber: saved.phoneNumber })
      setFullName(saved.fullName)
      setPhone(saved.phoneNumber)
      setNotice('Profile saved.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="products-card settings-card" onSubmit={save} noValidate>
      <h2>Profile</h2>
      <p className="settings-sub">Your name shows on orders, notes and drafts you create.</p>

      <div className="dialog-field">
        <label htmlFor="settings-name">Full name</label>
        <input
          id="settings-name"
          type="text"
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
      </div>

      <div className="dialog-field-row">
        <div className="dialog-field">
          <label htmlFor="settings-phone">Phone</label>
          <input
            id="settings-phone"
            type="tel"
            autoComplete="tel"
            placeholder="+1 555 123 4567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <p className="dialog-hint">Include the country code.</p>
        </div>
        <div className="dialog-field">
          <label htmlFor="settings-email">Email</label>
          <input id="settings-email" type="email" value={user.email} readOnly disabled />
          <p className="dialog-hint">Your sign-in email cannot be changed here.</p>
        </div>
      </div>

      <div className="settings-actions">
        {error && (
          <p className="dialog-error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="settings-notice" role="status">
            {notice}
          </p>
        )}
        <button type="submit" className="dash-filter-btn dash-filter-btn-primary" disabled={!changed || busy}>
          {busy ? 'Saving…' : 'Save profile'}
        </button>
      </div>
    </form>
  )
}

function PasswordCard({ token }: { token: string }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function save(e: FormEvent) {
    e.preventDefault()
    setNotice('')
    if (!current) return setError('Enter your current password.')
    if (next.length < MIN_PASSWORD) return setError(`The new password needs at least ${MIN_PASSWORD} characters.`)
    if (next !== confirm) return setError('The new passwords do not match.')
    if (next === current) return setError('Choose a password different from the current one.')

    setBusy(true)
    setError('')
    try {
      await sendJson('PATCH', '/api/auth/change-password', token, {
        currentPassword: current,
        newPassword: next,
        confirmPassword: confirm,
      })
      setCurrent('')
      setNext('')
      setConfirm('')
      setNotice('Password changed. Use the new one the next time you sign in.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change your password')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="products-card settings-card" onSubmit={save} noValidate>
      <h2>Password</h2>
      <p className="settings-sub">Also used to sign in to the Hans mobile app.</p>

      <div className="dialog-field">
        <label htmlFor="settings-current">Current password</label>
        <input
          id="settings-current"
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
      </div>

      <div className="dialog-field-row">
        <div className="dialog-field">
          <label htmlFor="settings-new">New password</label>
          <input
            id="settings-new"
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
          <p className="dialog-hint">At least {MIN_PASSWORD} characters.</p>
        </div>
        <div className="dialog-field">
          <label htmlFor="settings-confirm">Repeat new password</label>
          <input
            id="settings-confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
      </div>

      <div className="settings-actions">
        {error && (
          <p className="dialog-error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="settings-notice" role="status">
            {notice}
          </p>
        )}
        <button
          type="submit"
          className="dash-filter-btn dash-filter-btn-primary"
          disabled={busy || !current || !next || !confirm}
        >
          {busy ? 'Changing…' : 'Change password'}
        </button>
      </div>
    </form>
  )
}

function Settings({ user, token, onUserUpdate }: SettingsProps) {
  return (
    <>
      <div className="dash-content-header">
        <h1>Settings</h1>
      </div>

      <div className="settings-stack">
        <ProfileCard user={user} token={token} onUserUpdate={onUserUpdate} />
        <PasswordCard token={token} />
        {user.role === 'ADMIN' && <SalesReps token={token} />}
      </div>
    </>
  )
}

export default Settings
