import { useState, type FormEvent } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog'
import { API_BASE_URL, authHeaders, formatDate, type AdminOrderNote } from './utils'

interface OrderNotesProps {
  token: string
  orderId: string
  /** The signed-in staff member; only their own notes can be deleted. */
  userId: string
  initialNotes: AdminOrderNote[]
  /** The customer's own note from checkout, if any. */
  customerNote: string | null
}

const MAX_LENGTH = 2000

/** Internal staff notes on an order. Customers never see these. */
function OrderNotes({ token, orderId, userId, initialNotes, customerNote }: OrderNotesProps) {
  const [notes, setNotes] = useState(initialNotes)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [confirmingNote, setConfirmingNote] = useState<AdminOrderNote | null>(null)
  const [deleteError, setDeleteError] = useState('')

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault()
    const body = draft.trim()
    if (!body) return
    setSaving(true)
    setError('')
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/commerce/orders/${orderId}/notes`, {
        method: 'POST',
        headers: authHeaders(token, true),
        body: JSON.stringify({ body }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to save note')
      setNotes((current) => [json.data as AdminOrderNote, ...current])
      setDraft('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save note')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (noteId: string) => {
    setDeletingId(noteId)
    setDeleteError('')
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/commerce/orders/${orderId}/notes/${noteId}`, {
        method: 'DELETE',
        headers: authHeaders(token),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to delete note')
      setNotes((current) => current.filter((note) => note.id !== noteId))
      setConfirmingNote(null)
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete note')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="products-card orders-detail-card">
      <h2>Notes</h2>

      {customerNote && (
        <div className="order-note order-note-customer">
          <p className="order-note-meta">
            <span className="order-note-author">Note from customer</span>
          </p>
          <p className="order-note-body">{customerNote}</p>
        </div>
      )}

      <form className="order-note-form" onSubmit={handleAdd}>
        <label htmlFor="order-note-input" className="sr-only">
          Add an internal note
        </label>
        <textarea
          id="order-note-input"
          rows={3}
          maxLength={MAX_LENGTH}
          placeholder="Add an internal note. Only staff can see it."
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <div className="order-note-form-foot">
          {error ? <span className="order-note-error">{error}</span> : <span />}
          <button type="submit" className="dash-filter-btn dash-filter-btn-primary" disabled={saving || !draft.trim()}>
            {saving ? 'Saving…' : 'Add note'}
          </button>
        </div>
      </form>

      {notes.length === 0 ? (
        <p className="orders-hint">No internal notes yet.</p>
      ) : (
        <ul className="order-note-list">
          {notes.map((note) => (
            <li key={note.id} className="order-note">
              <p className="order-note-meta">
                <span className="order-note-author">{note.authorName}</span>
                <span className="order-note-date">{formatDate(note.createdAt)}</span>
                {note.authorId === userId && (
                  <button
                    type="button"
                    className="order-note-delete"
                    onClick={() => {
                      setDeleteError('')
                      setConfirmingNote(note)
                    }}
                    disabled={deletingId === note.id}
                  >
                    {deletingId === note.id ? 'Deleting…' : 'Delete'}
                  </button>
                )}
              </p>
              <p className="order-note-body">{note.body}</p>
            </li>
          ))}
        </ul>
      )}

      {confirmingNote && (
        <ConfirmDialog
          title="Delete this note?"
          confirmLabel="Delete note"
          busyLabel="Deleting…"
          danger
          busy={deletingId === confirmingNote.id}
          error={deleteError}
          onConfirm={() => handleDelete(confirmingNote.id)}
          onClose={() => setConfirmingNote(null)}
        >
          <p className="dialog-copy order-note-quote">{confirmingNote.body}</p>
          <p className="dialog-hint">Other staff will no longer see it. This cannot be undone.</p>
        </ConfirmDialog>
      )}
    </div>
  )
}

export default OrderNotes
