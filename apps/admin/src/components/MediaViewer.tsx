import { useEffect } from 'react'
import PrivateMedia from './PrivateMedia'

export interface ViewerItem {
  id: string
  filePath: string
  video?: boolean
  /** Shown under the photo, e.g. "Before · Center Face". */
  caption?: string
}

interface MediaViewerProps {
  items: ViewerItem[]
  index: number
  token: string
  onClose: () => void
  onNavigate: (index: number) => void
}

function IconClose() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M5 5l10 10M15 5 5 15" />
    </svg>
  )
}

function IconChevronLeft() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 4 6 10l6 6" />
    </svg>
  )
}

function IconChevronRight() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 4l6 6-6 6" />
    </svg>
  )
}

/** Full-screen viewer for private photos and videos, with arrow-key navigation. */
function MediaViewer({ items, index, token, onClose, onNavigate }: MediaViewerProps) {
  const item = items[index]
  const hasPrev = index > 0
  const hasNext = index < items.length - 1

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft' && index > 0) onNavigate(index - 1)
      if (e.key === 'ArrowRight' && index < items.length - 1) onNavigate(index + 1)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, onNavigate, index, items.length])

  if (!item) return null

  return (
    <div className="contest-modal-overlay" onClick={onClose}>
      <div className="contest-modal-content" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="contest-modal-close" aria-label="Close" onClick={onClose}>
          <IconClose />
        </button>

        {hasPrev && (
          <button
            type="button"
            className="contest-modal-nav contest-modal-nav-prev"
            aria-label="Previous"
            onClick={() => onNavigate(index - 1)}
          >
            <IconChevronLeft />
          </button>
        )}

        <PrivateMedia key={item.id} path={item.filePath} token={token} video={item.video} playable />

        {hasNext && (
          <button
            type="button"
            className="contest-modal-nav contest-modal-nav-next"
            aria-label="Next"
            onClick={() => onNavigate(index + 1)}
          >
            <IconChevronRight />
          </button>
        )}

        <p className="contest-modal-counter">
          {item.caption ? `${item.caption} · ` : ''}
          {index + 1} / {items.length}
        </p>
      </div>
    </div>
  )
}

export default MediaViewer
