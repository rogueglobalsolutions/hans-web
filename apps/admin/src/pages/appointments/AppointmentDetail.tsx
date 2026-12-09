import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import ConfirmDialog from '../../components/ConfirmDialog'
import Pill from '../../components/Pill'
import { getJson } from '../../lib/sales'
import { useRemote } from '../orders/drafts/useRemote'
import { IconArrowLeft } from '../products/shared'
import { API_BASE_URL, authHeaders } from '../products/utils'
import { formatDateTime } from '../verifications/utils'
import { APPOINTMENT_STATUS, formatSlot, zoneLabel, type Appointment } from './utils'
import '../products/Products.css'
import '../orders/Orders.css'
import '../verifications/Verifications.css'
import './Appointments.css'

type Action = 'approve' | 'reject' | 'complete'

async function loadAppointment(token: string, id: string) {
  const all = await getJson<Appointment[]>('/api/admin/appointments', token)
  const found = all.find((a) => a.id === id)
  if (!found) throw new Error('Appointment not found')
  return found
}

function AppointmentDetail({ token }: { token: string }) {
  const { appointmentId = '' } = useParams<{ appointmentId: string }>()
  const navigate = useNavigate()
  const [version, setVersion] = useState(0)
  const detail = useRemote(`appointment:${token}:${appointmentId}:${version}`, () => loadAppointment(token, appointmentId))
  const [confirm, setConfirm] = useState<Action | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  const a = detail.data

  const back = (
    <button type="button" className="product-detail-back" onClick={() => navigate('/appointments')}>
      <IconArrowLeft />
      Appointments
    </button>
  )

  if (!a) {
    return (
      <div className="dash-content-header">
        <div className="product-detail-heading">
          {back}
          {detail.error ? (
            <div className="products-empty products-error">{detail.error}</div>
          ) : (
            <div className="products-empty">Loading&hellip;</div>
          )}
        </div>
      </div>
    )
  }

  const firstName = a.requesterName.split(' ')[0]

  const open = (action: Action) => {
    setActionError('')
    setReason('')
    setConfirm(action)
  }

  async function run(action: Action) {
    if (action === 'reject' && !reason.trim()) {
      setActionError('Write the reason. It goes in the email.')
      return
    }
    setBusy(true)
    setActionError('')
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/appointments/${appointmentId}/${action}`, {
        method: 'POST',
        headers: authHeaders(token, true),
        body: action === 'reject' ? JSON.stringify({ reason: reason.trim() }) : undefined,
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.success) throw new Error(json.message || 'Something went wrong')
      setNotice(
        action === 'approve'
          ? json.data?.emailDelivered === false
            ? 'Approved, but the email did not go out. Contact them with the meeting link directly.'
            : `Approved. ${firstName} got an email with the meeting link.`
          : action === 'reject'
            ? `Rejected. ${firstName} got an email with your reason.`
            : 'Marked as completed.',
      )
      setConfirm(null)
      setVersion((v) => v + 1)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  const status = APPOINTMENT_STATUS[a.status]

  return (
    <>
      <div className="dash-content-header">
        <div className="product-detail-heading">
          {back}
          <div className="orders-detail-title">
            <h1>{a.requesterName}</h1>
            <Pill tone={status.tone}>{status.label}</Pill>
          </div>
          <p className="orders-detail-meta">Requested {formatDateTime(a.createdAt)}</p>
        </div>
      </div>

      {notice && (
        <div className="verification-notice" role="status">
          {notice}
        </div>
      )}

      <div className="orders-detail-grid">
        <div className="orders-detail-col">
          <section className="products-card orders-detail-card">
            <h2>Requested time</h2>
            <p className="appointment-slot">{formatSlot(a)}</p>
            <p className="orders-hint">{zoneLabel(a.timeZone)} ({a.timeZone})</p>
          </section>

          <section className="products-card orders-detail-card">
            <h2>Their note</h2>
            {a.notes ? <p className="appointment-notes">{a.notes}</p> : <p className="orders-hint">No note.</p>}
          </section>

          {a.status === 'REJECTED' && a.rejectionReason && (
            <section className="products-card orders-detail-card">
              <h2>Reason for rejecting</h2>
              <p className="appointment-notes">{a.rejectionReason}</p>
            </section>
          )}
        </div>

        <div className="orders-detail-col">
          <section className="products-card orders-detail-card verification-decision">
            <h2>Decision</h2>
            {a.status === 'PENDING' ? (
              <>
                <p className="verification-decision-copy">
                  Approving emails {firstName} the meeting link. Rejecting emails them your reason.
                </p>
                <div className="verification-decision-actions">
                  <button type="button" className="dash-filter-btn dash-filter-btn-primary" onClick={() => open('approve')}>
                    Approve
                  </button>
                  <button type="button" className="dash-filter-btn dash-filter-btn-danger-quiet" onClick={() => open('reject')}>
                    Reject
                  </button>
                </div>
              </>
            ) : a.status === 'APPROVED' ? (
              <>
                <p className="verification-decision-copy">
                  {a.canComplete
                    ? 'The meeting time has passed. Mark it completed once the call happened.'
                    : 'Approved. You can mark it completed after the meeting time.'}
                </p>
                <div className="verification-decision-actions">
                  <button
                    type="button"
                    className="dash-filter-btn dash-filter-btn-primary"
                    onClick={() => open('complete')}
                    disabled={!a.canComplete}
                    title={a.canComplete ? undefined : 'Available after the meeting time'}
                  >
                    Mark completed
                  </button>
                </div>
              </>
            ) : (
              <p className="verification-decision-copy">
                {a.status === 'COMPLETED' ? 'Completed. Nothing left to do.' : 'Rejected. Nothing left to do.'}
              </p>
            )}
          </section>

          <section className="products-card orders-detail-card">
            <h2>Requested by</h2>
            <div className="orders-customer-head">
              <Avatar name={a.requesterName} size={40} />
              <span className="orders-customer-id">
                <span className="orders-customer-name">{a.requesterName}</span>
                <span className="orders-customer-email">{a.requesterEmail}</span>
              </span>
            </div>
            <dl className="orders-kv">
              <dt>Sales rep</dt>
              <dd>{a.salesRepName ?? 'None assigned'}</dd>
            </dl>
          </section>
        </div>
      </div>

      {confirm && (
        <ConfirmDialog
          title={
            confirm === 'approve'
              ? `Approve ${firstName}'s appointment?`
              : confirm === 'reject'
                ? `Reject ${firstName}'s appointment?`
                : 'Mark this appointment completed?'
          }
          confirmLabel={confirm === 'approve' ? 'Approve and email' : confirm === 'reject' ? 'Reject and email' : 'Mark completed'}
          busyLabel={confirm === 'approve' ? 'Approving…' : confirm === 'reject' ? 'Rejecting…' : 'Saving…'}
          danger={confirm === 'reject'}
          busy={busy}
          error={actionError}
          onConfirm={() => run(confirm)}
          onClose={() => setConfirm(null)}
        >
          {confirm === 'reject' ? (
            <div className="dialog-field">
              <label htmlFor="appointment-reason">Reason, sent to {a.requesterEmail}</label>
              <textarea
                id="appointment-reason"
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. That time is fully booked. Please pick another day."
              />
            </div>
          ) : (
            <p className="dialog-copy">
              {confirm === 'approve'
                ? `${a.requesterEmail} will get an email with the meeting link for ${formatSlot(a)}.`
                : 'This records that the meeting took place. No email is sent.'}
            </p>
          )}
        </ConfirmDialog>
      )}
    </>
  )
}

export default AppointmentDetail
