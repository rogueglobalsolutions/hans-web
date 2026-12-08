import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import ConfirmDialog from '../../components/ConfirmDialog'
import GradScale from '../../components/GradScale'
import Pill from '../../components/Pill'
import { downloadPrivateFile } from '../../lib/privateFile'
import { useRemote } from '../orders/drafts/useRemote'
import { IconArrowLeft, IconTrash } from '../products/shared'
import { hideBrokenImage, resolveImageUrl } from '../products/utils'
import {
  ATTENDANCE,
  REQUEST_STATUS,
  formatFileSize,
  formatSchedule,
  formatUsd,
  isPast,
  trainingRequest,
  type ChangeRequest,
  type Enrollment,
  type Training,
  type TrainingFolder,
} from './utils'
import '../products/Products.css'
import '../orders/Orders.css'
import './Trainings.css'

interface TrainingDetailProps {
  token: string
}

type Confirm =
  | { kind: 'cancel' }
  | { kind: 'delete' }
  | { kind: 'complete' | 'no-show'; enrollment: Enrollment }
  | { kind: 'review'; request: ChangeRequest; approve: boolean; person: string }
  | { kind: 'delete-folder'; folder: TrainingFolder }
  | { kind: 'delete-file'; id: string; name: string }

/** What the API accepts for training documents (mirrors trainingDocFileFilter, 20 MB max). */
const DOC_TYPES = 'image/jpeg,image/png,image/webp,image/heic,application/pdf,.doc,.docx,.xls,.xlsx'
const DOC_MAX_BYTES = 20 * 1024 * 1024

function confirmTitle(c: Confirm) {
  switch (c.kind) {
    case 'cancel':
      return 'Cancel this training?'
    case 'delete':
      return 'Delete this training?'
    case 'complete':
      return `Mark ${c.enrollment.user.fullName} completed?`
    case 'no-show':
      return `Mark ${c.enrollment.user.fullName} as a no-show?`
    case 'review':
      return `${c.approve ? 'Approve' : 'Decline'} ${c.person}’s request?`
    case 'delete-folder':
      return `Delete the folder “${c.folder.name}”?`
    case 'delete-file':
      return `Delete ${c.name}?`
  }
}

function confirmLabel(c: Confirm) {
  switch (c.kind) {
    case 'cancel':
      return 'Cancel training'
    case 'complete':
      return 'Mark completed'
    case 'no-show':
      return 'Mark no-show'
    case 'review':
      return c.approve ? 'Approve' : 'Decline'
    default:
      return 'Delete'
  }
}

function formatDay(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function FolderTree({ folder, onUpload, onDownload, onDeleteFolder, onDeleteFile, busy }: {
  folder: TrainingFolder
  onUpload: (folderId: string, file: File) => void
  onDownload: (path: string, name: string) => void
  onDeleteFolder: (folder: TrainingFolder) => void
  onDeleteFile: (id: string, name: string) => void
  busy: boolean
}) {
  const inputId = `upload-${folder.id}`
  return (
    <div className="training-folder">
      <div className="training-folder-head">
        <span>{folder.name}</span>
        <label htmlFor={inputId} className={`dash-filter-btn training-small-btn${busy ? ' is-disabled' : ''}`}>
          Upload
        </label>
        <input
          id={inputId}
          type="file"
          accept={DOC_TYPES}
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) onUpload(folder.id, file)
          }}
        />
        <button type="button" className="training-icon-btn" aria-label={`Delete folder ${folder.name}`} onClick={() => onDeleteFolder(folder)}>
          <IconTrash />
        </button>
      </div>
      {folder.files.length > 0 && (
        <ul className="training-files">
          {folder.files.map((file) => (
            <li key={file.id} className="training-file">
              <button type="button" onClick={() => onDownload(file.filePath, file.fileName)}>
                {file.fileName}
              </button>
              <span className="training-file-size">{formatFileSize(file.fileSize)}</span>
              <button type="button" className="training-icon-btn" aria-label={`Delete ${file.fileName}`} onClick={() => onDeleteFile(file.id, file.fileName)}>
                <IconTrash />
              </button>
            </li>
          ))}
        </ul>
      )}
      {folder.children?.map((child) => (
        <FolderTree key={child.id} folder={child} onUpload={onUpload} onDownload={onDownload} onDeleteFolder={onDeleteFolder} onDeleteFile={onDeleteFile} busy={busy} />
      ))}
    </div>
  )
}

function TrainingDetail({ token }: TrainingDetailProps) {
  const { trainingId = '' } = useParams<{ trainingId: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const [reload, setReload] = useState(0)
  const [docsReload, setDocsReload] = useState(0)
  const [notice, setNotice] = useState<string>((location.state as { notice?: string } | null)?.notice ?? '')
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [adminNote, setAdminNote] = useState('')
  const [waive, setWaive] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [folderName, setFolderName] = useState('')
  const [docsBusy, setDocsBusy] = useState(false)
  const [docsError, setDocsError] = useState('')

  const detail = useRemote(`training:${trainingId}:${reload}`, () => trainingRequest<Training>(token, `/api/trainings/${trainingId}`))
  const enrollees = useRemote(`training-enrollees:${trainingId}:${reload}`, () =>
    trainingRequest<Enrollment[]>(token, `/api/admin/trainings/${trainingId}/enrollees`),
  )
  const folders = useRemote(`training-folders:${trainingId}:${docsReload}`, () =>
    trainingRequest<TrainingFolder[]>(token, `/api/admin/trainings/${trainingId}/folders`),
  )

  const training = detail.data
  const back = (
    <button type="button" className="product-detail-back" onClick={() => navigate('/trainings')}>
      <IconArrowLeft />
      Trainings
    </button>
  )

  if (!training) {
    return (
      <div className="dash-content-header">
        <div className="product-detail-heading">
          {back}
          <div className={`products-empty${detail.error ? ' products-error' : ''}`}>{detail.error || 'Loading…'}</div>
        </div>
      </div>
    )
  }

  const past = isPast(training)
  const cancelled = training.status === 'CANCELLED'
  const registrations = (training._count?.enrollments ?? 0) + (training._count?.applications ?? 0)
  const locked = registrations > 0
  const people = enrollees.data ?? []
  const trainees = people.filter((e) => e.type === 'ENROLLEE')
  const observers = people.filter((e) => e.type === 'OBSERVER')
  const requests = people.flatMap((e) => e.changeRequests.map((request) => ({ request, person: e.user.fullName })))
  const openRequests = requests.filter((r) => r.request.status === 'PENDING')
  const filled = training.enrolleeCount ?? trainees.length
  const cover = resolveImageUrl(training.backgroundImagePath)
  const speakerPhoto = resolveImageUrl(training.speakerImagePath)

  const openConfirm = (next: Confirm) => {
    setActionError('')
    setAdminNote('')
    setWaive(false)
    setConfirm(next)
  }

  const runConfirm = async () => {
    if (!confirm) return
    setBusy(true)
    setActionError('')
    try {
      const base = `/api/admin/trainings/${trainingId}`
      switch (confirm.kind) {
        case 'cancel': {
          const res = await trainingRequest<{ message?: string }>(token, `${base}/cancel`, { method: 'POST' })
          setNotice(res.message || 'Training cancelled. Paid enrollees are being refunded.')
          setReload((n) => n + 1)
          break
        }
        case 'delete':
          await trainingRequest(token, base, { method: 'DELETE' })
          navigate('/trainings')
          return
        case 'complete':
          await trainingRequest(token, `${base}/enrollments/${confirm.enrollment.id}/complete`, { method: 'POST' })
          setNotice(`${confirm.enrollment.user.fullName} marked completed. Their product credits were issued.`)
          setReload((n) => n + 1)
          break
        case 'no-show':
          await trainingRequest(token, `${base}/enrollments/${confirm.enrollment.id}/no-show`, { method: 'POST' })
          setNotice(`${confirm.enrollment.user.fullName} marked as a no-show.`)
          setReload((n) => n + 1)
          break
        case 'review':
          await trainingRequest(token, `/api/admin/training-requests/${confirm.request.id}/review`, {
            method: 'POST',
            body: JSON.stringify({ approve: confirm.approve, adminNote: adminNote.trim() || undefined, waivePenalty: waive || undefined }),
          })
          setNotice(`${confirm.person}’s request was ${confirm.approve ? 'approved' : 'declined'}. They get an email.`)
          setReload((n) => n + 1)
          break
        case 'delete-folder':
          await trainingRequest(token, `${base}/folders/${confirm.folder.id}`, { method: 'DELETE' })
          setDocsReload((n) => n + 1)
          break
        case 'delete-file':
          await trainingRequest(token, `${base}/documents/${confirm.id}`, { method: 'DELETE' })
          setDocsReload((n) => n + 1)
          break
      }
      setConfirm(null)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  const createFolder = async (e: FormEvent) => {
    e.preventDefault()
    const name = folderName.trim()
    if (!name) return
    setDocsBusy(true)
    setDocsError('')
    try {
      await trainingRequest(token, `/api/admin/trainings/${trainingId}/folders`, { method: 'POST', body: JSON.stringify({ name }) })
      setFolderName('')
      setDocsReload((n) => n + 1)
    } catch (err) {
      setDocsError(err instanceof Error ? err.message : 'Could not create the folder')
    } finally {
      setDocsBusy(false)
    }
  }

  const upload = async (folderId: string, file: File) => {
    if (file.size > DOC_MAX_BYTES) {
      setDocsError(`${file.name} is over 20 MB.`)
      return
    }
    const body = new FormData()
    body.append('file', file)
    setDocsBusy(true)
    setDocsError('')
    try {
      await trainingRequest(token, `/api/admin/trainings/${trainingId}/folders/${folderId}/upload`, { method: 'POST', body })
      setDocsReload((n) => n + 1)
    } catch (err) {
      // The API answers a rejected file type with a bare 500, so say what it accepts.
      setDocsError(`Couldn’t upload ${file.name}. Use a PDF, Word, Excel or image file up to 20 MB.`)
      console.warn('Training document upload failed', err)
    } finally {
      setDocsBusy(false)
    }
  }

  const download = async (path: string, name: string) => {
    setDocsError('')
    try {
      await downloadPrivateFile(path, token, name)
    } catch {
      setDocsError(`Couldn’t download ${name}.`)
    }
  }

  const statusPill = cancelled ? (
    <Pill tone="stopped">Cancelled</Pill>
  ) : past ? (
    <Pill tone="neutral">Finished</Pill>
  ) : (
    <Pill tone="moving">Open for registration</Pill>
  )

  return (
    <>
      <div className="dash-content-header">
        <div className="product-detail-heading">
          {back}
          <div className="orders-detail-title">
            <h1>{training.title}</h1>
            {statusPill}
          </div>
          <p className="orders-detail-meta">
            {formatSchedule(training)} · {training.location || 'No location'} · {training.brand}
          </p>
        </div>
        {!cancelled && (
          <div className="training-header-actions">
            <button
              type="button"
              className="dash-filter-btn"
              disabled={locked}
              title={locked ? 'Someone already applied or enrolled, so this training can’t be edited.' : undefined}
              onClick={() => navigate(`/trainings/${trainingId}/edit`)}
            >
              Edit
            </button>
            {!past && (
              <button type="button" className="dash-filter-btn dash-filter-btn-danger-quiet" onClick={() => openConfirm({ kind: 'cancel' })}>
                Cancel training
              </button>
            )}
            {!locked && (
              <button type="button" className="dash-filter-btn dash-filter-btn-danger-quiet" onClick={() => openConfirm({ kind: 'delete' })}>
                Delete
              </button>
            )}
          </div>
        )}
      </div>

      {notice && <div className="training-notice" role="status">{notice}</div>}

      <div className="orders-detail-grid">
        <div className="orders-detail-col">
          <section className="products-card orders-detail-card">
            <h2>Enrollees</h2>
            {enrollees.loading && !enrollees.data ? (
              <div className="products-empty">Loading enrollees…</div>
            ) : enrollees.error ? (
              <div className="products-empty products-error">{enrollees.error}</div>
            ) : people.length === 0 ? (
              <div className="products-empty">No one has paid for a seat yet.</div>
            ) : (
              <div className="products-table-wrap">
                <table className="products-table training-enrollees">
                  <thead>
                    <tr>
                      <th>Person</th>
                      <th>Seat</th>
                      <th>Paid</th>
                      <th>Attendance</th>
                      {past && !cancelled && <th aria-label="Actions" />}
                    </tr>
                  </thead>
                  <tbody>
                    {people.map((e) => {
                      const attendance = ATTENDANCE[e.attendanceStatus]
                      const canMark = past && !cancelled && e.type === 'ENROLLEE' && e.attendanceStatus === 'PENDING' && e.status === 'ACTIVE'
                      return (
                        <tr key={e.id}>
                          <td>
                            <span className="training-table-person">
                              <span>{e.user.fullName}</span>
                              <span className="orders-customer-email">{e.user.email}</span>
                            </span>
                          </td>
                          <td>{e.type === 'OBSERVER' ? 'Observer' : 'Trainee'}</td>
                          <td className="num">
                            {formatUsd(e.paidAmount)}
                            {e.paymentStatus === 'REFUNDED' ? ' · refunded' : e.paymentStatus === 'PARTIALLY_REFUNDED' ? ' · part refunded' : ''}
                          </td>
                          <td>
                            {/* A no-show also cancels the enrollment, so attendance wins over status. */}
                            {e.status === 'CANCELLED' && e.attendanceStatus === 'PENDING' ? (
                              <Pill tone="neutral">Cancelled</Pill>
                            ) : (
                              <Pill tone={attendance.tone}>{attendance.label}</Pill>
                            )}
                            {e.noShowFeeAmount ? (
                              <span className="training-fee-note">
                                {formatUsd(e.noShowFeeAmount)} fee · {e.noShowFeeStatus === 'COMPLETED' ? 'paid' : 'unpaid'}
                              </span>
                            ) : null}
                          </td>
                          {past && !cancelled && (
                            <td>
                              {canMark && (
                                <span className="training-row-actions">
                                  <button type="button" className="dash-filter-btn training-small-btn" onClick={() => openConfirm({ kind: 'complete', enrollment: e })}>
                                    Completed
                                  </button>
                                  <button type="button" className="dash-filter-btn dash-filter-btn-danger-quiet training-small-btn" onClick={() => openConfirm({ kind: 'no-show', enrollment: e })}>
                                    No-show
                                  </button>
                                </span>
                              )}
                            </td>
                          )}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {!past && !cancelled && people.length > 0 && (
              <p className="orders-hint">You can mark attendance after the final session ({formatDay(training.endsAt ?? training.scheduledAt)}).</p>
            )}
          </section>

          {requests.length > 0 && (
            <section className="products-card orders-detail-card">
              <h2>Change requests{openRequests.length > 0 ? ` · ${openRequests.length} to review` : ''}</h2>
              <ul className="training-requests">
                {requests.map(({ request, person }) => {
                  const status = REQUEST_STATUS[request.status]
                  return (
                    <li key={request.id} className="training-request">
                      <div className="training-request-head">
                        <strong>
                          {person} · {request.type === 'CANCELLATION' ? 'Cancel' : 'Reschedule'}
                        </strong>
                        <Pill tone={status.tone}>{status.label}</Pill>
                        <span className="training-request-meta">Sent {formatDay(request.createdAt)}</span>
                      </div>
                      <p className="training-copy">{request.reason}</p>
                      {request.requestedTraining && (
                        <p className="training-request-meta">
                          Move to: {request.requestedTraining.title} · {formatSchedule(request.requestedTraining)}
                        </p>
                      )}
                      {request.emergencyDetails && (
                        <>
                          <p className="training-copy-label">Emergency details</p>
                          <p className="training-copy">{request.emergencyDetails}</p>
                        </>
                      )}
                      {request.supportingDocumentPath && (
                        <button
                          type="button"
                          className="dash-filter-btn training-small-btn"
                          onClick={() => download(request.supportingDocumentPath!, 'supporting-document')}
                        >
                          Supporting document
                        </button>
                      )}
                      {request.adminNote && <p className="training-request-meta">Note: {request.adminNote}</p>}
                      {request.status === 'PENDING' && (
                        <div className="training-request-actions">
                          <button type="button" className="dash-filter-btn dash-filter-btn-primary training-small-btn" onClick={() => openConfirm({ kind: 'review', request, approve: true, person })}>
                            Approve
                          </button>
                          <button type="button" className="dash-filter-btn dash-filter-btn-danger-quiet training-small-btn" onClick={() => openConfirm({ kind: 'review', request, approve: false, person })}>
                            Decline
                          </button>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          <section className="products-card orders-detail-card">
            <h2>Documents</h2>
            <p className="orders-hint">Only admins can see these files. PDF, Word, Excel or images, up to 20 MB each.</p>
            <form className="training-docs-toolbar" onSubmit={createFolder}>
              <div className="dialog-field">
                <input type="text" aria-label="New folder name" placeholder="New folder name" value={folderName} onChange={(e) => setFolderName(e.target.value)} disabled={docsBusy} />
              </div>
              <button type="submit" className="dash-filter-btn" disabled={docsBusy || !folderName.trim()}>
                Add folder
              </button>
            </form>
            {docsError && <p className="dialog-error">{docsError}</p>}
            {folders.loading && !folders.data ? (
              <div className="products-empty">Loading documents…</div>
            ) : folders.error ? (
              <div className="products-empty products-error">{folders.error}</div>
            ) : (folders.data ?? []).length === 0 ? (
              <div className="products-empty">No folders yet. Add one, then upload files into it.</div>
            ) : (
              (folders.data ?? []).map((folder) => (
                <FolderTree
                  key={folder.id}
                  folder={folder}
                  busy={docsBusy}
                  onUpload={upload}
                  onDownload={download}
                  onDeleteFolder={(f) => openConfirm({ kind: 'delete-folder', folder: f })}
                  onDeleteFile={(id, name) => openConfirm({ kind: 'delete-file', id, name })}
                />
              ))
            )}
          </section>
        </div>

        <div className="orders-detail-col">
          <section className="products-card orders-detail-card">
            <h2>Seats</h2>
            <div className="training-seat-meter">
              <span className="seat-scale-label">
                {filled} of {training.maxEnrollees} trainee seats taken
              </span>
              <GradScale fill={training.maxEnrollees ? filled / training.maxEnrollees : 0} tone={filled >= training.maxEnrollees ? 'good' : 'navy'} width={240} label={`${filled} of ${training.maxEnrollees} seats taken`} />
            </div>
            <dl className="orders-kv">
              <dt>Price</dt>
              <dd>{formatUsd(training.price)}</dd>
              <dt>Product credits</dt>
              <dd>{training.creditScore ? formatUsd(training.creditScore) : 'None'}</dd>
              <dt>Observers</dt>
              <dd>
                {training.observerCount ?? observers.length} of {training.maxObservers} · {formatUsd(training.observerPrice)}
              </dd>
              <dt>Applications</dt>
              <dd>{training._count?.applications ?? 0}</dd>
            </dl>
          </section>

          <section className="products-card orders-detail-card">
            <h2>Overview</h2>
            {cover && <img className="training-cover" src={cover} alt="" onError={hideBrokenImage} />}
            <dl className="orders-kv">
              <dt>Type</dt>
              <dd>{training.type}</dd>
              <dt>Level</dt>
              <dd>{training.level}</dd>
              <dt>Format</dt>
              <dd>{training.learningFormats?.join(', ') || '—'}</dd>
            </dl>
            {training.description && (
              <>
                <p className="training-copy-label">Description</p>
                <p className="training-copy">{training.description}</p>
              </>
            )}
            {training.areasCovered && (
              <>
                <p className="training-copy-label">Areas covered</p>
                <p className="training-copy">{training.areasCovered}</p>
              </>
            )}
            {training.productsUsed && (
              <>
                <p className="training-copy-label">Products used</p>
                <p className="training-copy">{training.productsUsed}</p>
              </>
            )}
          </section>

          <section className="products-card orders-detail-card">
            <h2>Speaker</h2>
            <div className="training-speaker">
              {speakerPhoto ? <img src={speakerPhoto} alt="" onError={hideBrokenImage} /> :<span className="training-speaker-blank" />}
              <strong>{training.speaker}</strong>
            </div>
            {training.speakerIntro && <p className="training-copy">{training.speakerIntro}</p>}
          </section>
        </div>
      </div>

      {confirm && (
        <ConfirmDialog
          title={confirmTitle(confirm)}
          confirmLabel={confirmLabel(confirm)}
          busyLabel="Working…"
          danger={confirm.kind !== 'complete' && !(confirm.kind === 'review' && confirm.approve)}
          busy={busy}
          error={actionError}
          onConfirm={runConfirm}
          onClose={() => setConfirm(null)}
        >
          {confirm.kind === 'cancel' && (
            <p className="dialog-copy">
              Registration closes and everyone who paid gets a full refund through Stripe. {trainees.length > 0 ? `That’s ${trainees.length} trainee${trainees.length === 1 ? '' : 's'}.` : ''} This can’t be undone.
            </p>
          )}
          {confirm.kind === 'delete' && <p className="dialog-copy">No one has registered, so nothing is refunded. The training disappears from the app.</p>}
          {confirm.kind === 'complete' && (
            <p className="dialog-copy">
              {confirm.enrollment.creditAmount > 0
                ? `This issues ${formatUsd(confirm.enrollment.creditAmount)} in product credits to their account.`
                : 'This training level has no product credits to issue.'}
            </p>
          )}
          {confirm.kind === 'no-show' && <p className="dialog-copy">Their seat counts as used and they don’t receive product credits. A no-show fee may apply.</p>}
          {confirm.kind === 'review' && (
            <>
              <p className="dialog-copy">
                {confirm.approve
                  ? confirm.request.type === 'CANCELLATION'
                    ? 'Their seat is released. Early cancellations get a full refund; late ones are charged the penalty unless you waive it.'
                    : 'They’re moved to the new training once any reschedule fee is paid.'
                  : 'They keep their current seat. Your note is sent with the email.'}
              </p>
              <div className="dialog-field">
                <label htmlFor="review-note">Note to {confirm.person.split(' ')[0]} (optional)</label>
                <textarea id="review-note" rows={3} value={adminNote} onChange={(e) => setAdminNote(e.target.value)} />
              </div>
              {confirm.approve && confirm.request.type === 'CANCELLATION' && (
                <label className="training-waive">
                  <input type="checkbox" checked={waive} onChange={(e) => setWaive(e.target.checked)} />
                  Waive the late-cancellation penalty (needs emergency details and a document)
                </label>
              )}
            </>
          )}
          {confirm.kind === 'delete-folder' && <p className="dialog-copy">Everything inside it is deleted too.</p>}
          {confirm.kind === 'delete-file' && <p className="dialog-copy">The file is removed for good.</p>}
        </ConfirmDialog>
      )}
    </>
  )
}

export default TrainingDetail
