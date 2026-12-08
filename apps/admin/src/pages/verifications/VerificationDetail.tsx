import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import ConfirmDialog from '../../components/ConfirmDialog'
import Pill from '../../components/Pill'
import { usePrivateFileUrl } from '../../lib/privateFile'
import { useRemote } from '../orders/drafts/useRemote'
import { IconArrowLeft, IconClose } from '../products/shared'
import { API_BASE_URL, authHeaders } from '../products/utils'
import { ACCOUNT_STATUS, formatDateTime, type VerificationDetail as Detail } from './utils'
import '../products/Products.css'
import '../orders/Orders.css'
import './Verifications.css'

interface VerificationDetailProps {
  token: string
}

/** One side of the ID document. Opens full size on click. */
function IdDocument({ label, path, token, onOpen }: { label: string; path: string | null; token: string; onOpen: (url: string, label: string) => void }) {
  const { url, loading, failed } = usePrivateFileUrl(path, token)
  return (
    <figure className="verification-doc">
      <figcaption>{label}</figcaption>
      {!path ? (
        <div className="verification-doc-empty">Not uploaded</div>
      ) : loading ? (
        <div className="verification-doc-empty">Loading&hellip;</div>
      ) : failed || !url ? (
        <div className="verification-doc-empty">Couldn&rsquo;t load this image</div>
      ) : (
        <button type="button" className="verification-doc-image" onClick={() => onOpen(url, label)} aria-label={`Open ${label} full size`}>
          <img src={url} alt={label} />
        </button>
      )}
    </figure>
  )
}

function Field({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{value?.trim() ? value : '—'}</dd>
    </>
  )
}

function joinParts(...parts: (string | null | undefined)[]) {
  return parts.filter((p) => p && p.trim()).join(', ') || null
}

function VerificationDetail({ token }: VerificationDetailProps) {
  const { userId = '' } = useParams<{ userId: string }>()
  const navigate = useNavigate()
  const [reload, setReload] = useState(0)
  const detail = useRemote(`verification:${userId}:${reload}`, async () => {
    const res = await fetch(`${API_BASE_URL}/api/admin/verifications/${userId}`, { headers: authHeaders(token) })
    const json = await res.json()
    if (!res.ok || !json.success) throw new Error(json.message || 'Failed to load this person')
    return json.data as Detail
  })
  const [confirm, setConfirm] = useState<'approve' | 'reject' | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [zoom, setZoom] = useState<{ url: string; label: string } | null>(null)

  const user = detail.data

  const runAction = async (action: 'approve' | 'reject') => {
    setBusy(true)
    setActionError('')
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/verifications/${userId}/${action}`, {
        method: 'POST',
        headers: authHeaders(token),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.message || `Could not ${action} this verification`)
      setConfirm(null)
      setNotice(action === 'approve' ? 'Approved. They can now buy products and enrol in trainings.' : 'Rejected. They can upload new documents from the app.')
      setReload((n) => n + 1)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  const back = (
    <button type="button" className="product-detail-back" onClick={() => navigate('/customers/verifications')}>
      <IconArrowLeft />
      Verifications
    </button>
  )

  if (!user) {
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

  const status = ACCOUNT_STATUS[user.accountStatus]
  const pending = user.accountStatus === 'PENDING_VERIFICATION'
  const director =
    user.medDirectorTitle === 'Other' && user.medDirectorTitleOther
      ? user.medDirectorTitleOther
      : user.medDirectorTitle

  return (
    <>
      <div className="dash-content-header">
        <div className="product-detail-heading">
          {back}
          <div className="orders-detail-title">
            <h1>{user.fullName}</h1>
            <Pill tone={status.tone}>{status.label}</Pill>
          </div>
          <p className="orders-detail-meta">
            Signed up {formatDateTime(user.createdAt)}
            {user.verifiedAt && !pending ? ` · Reviewed ${formatDateTime(user.verifiedAt)}` : ''}
          </p>
        </div>
      </div>

      {notice && <div className="verification-notice" role="status">{notice}</div>}

      <div className="orders-detail-grid">
        <div className="orders-detail-col">
          <section className="products-card orders-detail-card">
            <h2>ID documents</h2>
            <p className="orders-hint verification-doc-hint">Check that the name and photo match, and that the ID hasn&rsquo;t expired.</p>
            <div className="verification-docs">
              <IdDocument label="Front" path={user.idDocumentFrontPath} token={token} onOpen={(url, label) => setZoom({ url, label })} />
              <IdDocument label="Back" path={user.idDocumentBackPath} token={token} onOpen={(url, label) => setZoom({ url, label })} />
            </div>
          </section>

          <section className="products-card orders-detail-card">
            <h2>Practice</h2>
            <dl className="orders-kv">
              <Field label="Practice" value={user.practiceName} />
              <Field label="Address" value={joinParts(user.practiceAddressLine1, user.practiceAddressLine2)} />
              <Field label="City" value={joinParts(user.practiceCity, user.practiceState, user.practiceZipCode)} />
              <Field label="Phone" value={user.practicePhone} />
              <Field label="Existing customer" value={user.isExistingCustomer == null ? null : user.isExistingCustomer ? 'Yes' : 'No'} />
            </dl>
          </section>

          <section className="products-card orders-detail-card">
            <h2>Medical director</h2>
            <dl className="orders-kv">
              <Field label="Name" value={user.medDirectorFullName} />
              <Field label="Title" value={director} />
            </dl>
          </section>
        </div>

        <div className="orders-detail-col">
          <section className="products-card orders-detail-card verification-decision">
            <h2>Decision</h2>
            {pending ? (
              <>
                <p className="verification-decision-copy">
                  Approving lets {user.fullName.split(' ')[0]} buy products and enrol in trainings. Either way, they get an email.
                </p>
                <div className="verification-decision-actions">
                  <button type="button" className="dash-filter-btn dash-filter-btn-primary" onClick={() => { setActionError(''); setConfirm('approve') }}>
                    Approve
                  </button>
                  <button type="button" className="dash-filter-btn dash-filter-btn-danger-quiet" onClick={() => { setActionError(''); setConfirm('reject') }}>
                    Reject
                  </button>
                </div>
              </>
            ) : (
              <p className="verification-decision-copy">
                {user.accountStatus === 'ACTIVE'
                  ? 'Approved. Nothing to review.'
                  : user.accountStatus === 'REJECTED'
                    ? 'Rejected. If they upload new documents in the app, they come back to Pending review.'
                    : 'This account is suspended.'}
              </p>
            )}
          </section>

          <section className="products-card orders-detail-card">
            <h2>Contact</h2>
            <div className="orders-customer-head">
              <Avatar name={user.fullName} size={40} />
              <span className="orders-customer-id">
                <span className="orders-customer-name">{user.fullName}</span>
                <span className="orders-customer-email">{user.email}</span>
              </span>
            </div>
            <dl className="orders-kv">
              <Field label="Phone" value={user.phoneNumber} />
              <Field label="License" value={user.medicalLicenseNumber} />
              <Field label="Address" value={joinParts(user.address, user.city, user.stateProvince, user.zipCode)} />
              <Field label="Country" value={user.country} />
            </dl>
          </section>
        </div>
      </div>

      {confirm && (
        <ConfirmDialog
          title={confirm === 'approve' ? `Approve ${user.fullName}?` : `Reject ${user.fullName}?`}
          confirmLabel={confirm === 'approve' ? 'Approve' : 'Reject'}
          busyLabel={confirm === 'approve' ? 'Approving…' : 'Rejecting…'}
          danger={confirm === 'reject'}
          busy={busy}
          error={actionError}
          onConfirm={() => runAction(confirm)}
          onClose={() => setConfirm(null)}
        >
          <p className="dialog-copy">
            {confirm === 'approve'
              ? `${user.email} will get an email saying their account is approved, and they can start ordering right away.`
              : `${user.email} will get an email saying their verification was rejected. They can submit new documents from the app.`}
          </p>
        </ConfirmDialog>
      )}

      {zoom && (
        <div className="dialog-overlay verification-zoom" onClick={() => setZoom(null)}>
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={zoom.url} alt={`ID document, ${zoom.label}`} />
            <figcaption>
              ID document, {zoom.label.toLowerCase()}
              <button type="button" className="dialog-close" aria-label="Close" onClick={() => setZoom(null)}>
                <IconClose />
              </button>
            </figcaption>
          </figure>
        </div>
      )}
    </>
  )
}

export default VerificationDetail
