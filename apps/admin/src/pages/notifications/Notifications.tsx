import { useState } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog'
import { getJson } from '../../lib/sales'
import { useRemote } from '../orders/drafts/useRemote'
import { API_BASE_URL, authHeaders } from '../products/utils'
import { formatDateTime } from '../verifications/utils'
import '../products/Products.css'
import '../orders/Orders.css'
import './Notifications.css'

type Audience = 'ALL' | 'MED' | 'USER' | 'SALES_REP'

interface Broadcast {
  id: string
  title: string
  body: string
  audience: Audience
  recipientCount: number
  sentCount: number
  failedCount: number
  createdAt: string
  sentBy: { fullName: string } | null
}

/** `/admin/notifications/broadcasts`: who has the app installed, and the last 30 sends. */
interface PushConsole {
  reachable: Record<Audience, number>
  broadcasts: Broadcast[]
}

const AUDIENCES: { key: Audience; label: string }[] = [
  { key: 'ALL', label: 'Everyone' },
  { key: 'MED', label: 'Medical professionals' },
  { key: 'USER', label: 'Customers' },
  { key: 'SALES_REP', label: 'Sales reps' },
]

const AUDIENCE_LABEL: Record<Audience, string> = {
  ALL: 'Everyone',
  MED: 'Medical professionals',
  USER: 'Customers',
  SALES_REP: 'Sales reps',
}

const TITLE_MAX = 65
const BODY_MAX = 240

function Notifications({ token }: { token: string }) {
  const [version, setVersion] = useState(0)
  const console_ = useRemote(`push-console:${token}:${version}`, () =>
    getJson<PushConsole>('/api/admin/notifications/broadcasts', token),
  )
  const [audience, setAudience] = useState<Audience>('ALL')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const data = console_.data
  const reach = data?.reachable[audience] ?? 0
  const ready = title.trim().length > 0 && body.trim().length > 0 && reach > 0

  async function send() {
    setBusy(true)
    setError('')
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/notifications/broadcast`, {
        method: 'POST',
        headers: authHeaders(token, true),
        body: JSON.stringify({ title: title.trim(), body: body.trim(), audience }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.success) throw new Error(json.message || 'The notification did not send')
      const sent: Broadcast = json.data
      setNotice(
        sent.failedCount
          ? `Sent to ${sent.sentCount} of ${sent.sentCount + sent.failedCount} devices. ${sent.failedCount} could not be reached.`
          : `Sent to ${sent.sentCount} ${sent.sentCount === 1 ? 'device' : 'devices'}.`,
      )
      setTitle('')
      setBody('')
      setConfirming(false)
      setVersion((v) => v + 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The notification did not send')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="dash-content-header">
        <h1>Push notifications</h1>
      </div>

      {notice && (
        <div className="notifications-notice" role="status">
          {notice}
        </div>
      )}

      <div className="notifications-grid">
        <section className="products-card notifications-compose">
          <h2>New notification</h2>
          <p className="orders-hint">Goes to the phones of people who installed the Hans app and allowed notifications.</p>

          <fieldset className="notifications-audience">
            <legend>Send to</legend>
            {AUDIENCES.map((option) => {
              const count = data?.reachable[option.key]
              return (
                <label key={option.key} className={`notifications-option${audience === option.key ? ' active' : ''}`}>
                  <input
                    type="radio"
                    name="audience"
                    value={option.key}
                    checked={audience === option.key}
                    onChange={() => setAudience(option.key)}
                  />
                  <span className="notifications-option-label">{option.label}</span>
                  <span className="notifications-option-count">
                    {count == null ? '—' : `${count.toLocaleString('en-US')} ${count === 1 ? 'person' : 'people'}`}
                  </span>
                </label>
              )
            })}
          </fieldset>

          <div className="dialog-field">
            <label htmlFor="push-title">Title</label>
            <input
              id="push-title"
              type="text"
              maxLength={TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. New MINT Lift training dates"
            />
            <p className="dialog-hint notifications-counter">
              {title.length}/{TITLE_MAX}
            </p>
          </div>

          <div className="dialog-field">
            <label htmlFor="push-body">Message</label>
            <textarea
              id="push-body"
              rows={4}
              maxLength={BODY_MAX}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="What should people know?"
            />
            <p className="dialog-hint notifications-counter">
              {body.length}/{BODY_MAX}
            </p>
          </div>

          <div className="notifications-actions">
            {data && reach === 0 && <p className="orders-hint">No one in this group has notifications turned on.</p>}
            <button
              type="button"
              className="dash-filter-btn dash-filter-btn-primary"
              disabled={!ready}
              onClick={() => {
                setError('')
                setNotice('')
                setConfirming(true)
              }}
            >
              Review and send
            </button>
          </div>
        </section>

        <aside className="notifications-preview" aria-label="Preview">
          <p className="notifications-preview-caption">Preview</p>
          <div className="notifications-phone">
            <div className="notifications-banner">
              <span className="notifications-app">HANS</span>
              <span className="notifications-banner-title">{title.trim() || 'Title'}</span>
              <span className="notifications-banner-body">{body.trim() || 'Your message appears here.'}</span>
            </div>
          </div>
        </aside>
      </div>

      <section className="products-card notifications-history">
        <h2>Sent</h2>
        {console_.loading && !data ? (
          <p className="orders-hint">Loading&hellip;</p>
        ) : console_.error ? (
          <p className="orders-hint products-error">{console_.error}</p>
        ) : !data || data.broadcasts.length === 0 ? (
          <p className="orders-hint">Nothing sent yet.</p>
        ) : (
          <div className="products-table-wrap">
            <table className="products-table notifications-table">
              <thead>
                <tr>
                  <th>Notification</th>
                  <th>Sent to</th>
                  <th className="num">Delivered</th>
                  <th>Sent by</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {data.broadcasts.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <div className="orders-cell-customer">
                        <span className="notifications-title-cell">{b.title}</span>
                        <span className="orders-customer-email" title={b.body}>
                          {b.body}
                        </span>
                      </div>
                    </td>
                    <td>
                      {AUDIENCE_LABEL[b.audience] ?? b.audience}
                      <span className="notifications-sub"> · {b.recipientCount} people</span>
                    </td>
                    <td className="num">
                      {b.sentCount}
                      {b.failedCount > 0 && <span className="notifications-failed"> · {b.failedCount} failed</span>}
                    </td>
                    <td>{b.sentBy?.fullName ?? '—'}</td>
                    <td className="orders-cell-date">{formatDateTime(b.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {confirming && (
        <ConfirmDialog
          title={`Send to ${reach.toLocaleString('en-US')} ${reach === 1 ? 'person' : 'people'}?`}
          confirmLabel="Send now"
          busyLabel="Sending…"
          busy={busy}
          error={error}
          onConfirm={send}
          onClose={() => setConfirming(false)}
        >
          <p className="dialog-copy">
            &ldquo;{title.trim()}&rdquo; goes to {AUDIENCE_LABEL[audience].toLowerCase()} on their phones right away. A sent
            notification cannot be taken back.
          </p>
        </ConfirmDialog>
      )}
    </>
  )
}

export default Notifications
