import { useEffect, type ReactNode } from 'react'
import { IconClose } from '../pages/products/shared'

interface ConfirmDialogProps {
  title: string
  children: ReactNode
  confirmLabel: string
  busyLabel?: string
  busy?: boolean
  error?: string
  /** Danger actions (reject, cancel, delete) get a crimson confirm button. */
  danger?: boolean
  onConfirm: () => void
  onClose: () => void
}

/** A modal that asks before a consequential action. Escape or the backdrop closes it. */
function ConfirmDialog({ title, children, confirmLabel, busyLabel, busy, error, danger, onConfirm, onClose }: ConfirmDialogProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  return (
    <div className="dialog-overlay" onClick={busy ? undefined : onClose}>
      <div
        className="dialog-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dialog-header">
          <h2 id="confirm-dialog-title">{title}</h2>
          <button type="button" className="dialog-close" aria-label="Close" onClick={onClose} disabled={busy}>
            <IconClose />
          </button>
        </div>
        <div className="dialog-body">
          {children}
          {error && <p className="dialog-error">{error}</p>}
        </div>
        <div className="dialog-footer">
          <button type="button" className="dash-filter-btn" onClick={onClose} disabled={busy}>
            Go back
          </button>
          <button
            type="button"
            className={`dash-filter-btn ${danger ? 'dash-filter-btn-danger' : 'dash-filter-btn-primary'}`}
            onClick={onConfirm}
            disabled={busy}
            autoFocus
          >
            {busy ? (busyLabel ?? 'Working…') : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmDialog
