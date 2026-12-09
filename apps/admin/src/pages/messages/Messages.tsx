import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import Avatar from '../../components/Avatar'
import MediaViewer, { type ViewerItem } from '../../components/MediaViewer'
import PrivateMedia from '../../components/PrivateMedia'
import { CHAT_MAX_LENGTH, uploadChatImage, useChat, type ChatConnection, type ChatMessage } from '../../lib/chat'
import type { AuthUser } from '../auth/Login'
import '../products/Products.css'
import '../customers/Contest.css'
import './Messages.css'

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const IMAGE_MAX_BYTES = 10 * 1024 * 1024
/** Messages from one person this close together read as one block. */
const GROUP_GAP_MS = 5 * 60 * 1000
/** How near the bottom counts as "reading the latest", in pixels. */
const NEAR_BOTTOM = 80

const CONNECTION_LABEL: Record<ChatConnection, string> = {
  live: 'Live',
  connecting: 'Connecting…',
  offline: 'Offline',
}

function dayLabel(value: string) {
  const date = new Date(value)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return 'Today'
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    ...(date.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}),
  })
}

function timeLabel(value: string) {
  return new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

interface Row {
  message: ChatMessage
  mine: boolean
  /** First message of a block: shows the avatar and name. */
  startsGroup: boolean
  /** Shown above the message when the day changes. */
  day: string | null
}

function IconImage() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="14" height="12" rx="1.5" />
      <circle cx="7.5" cy="8.5" r="1.3" />
      <path d="m17 13-3.5-3.5L6 16" />
    </svg>
  )
}

function IconSend() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 10 16.5 4l-4.5 13-2.5-5.5L3.5 10Z" />
      <path d="m9.5 11.5 3-3" />
    </svg>
  )
}

function Messages({ token, user }: { token: string; user: AuthUser }) {
  const { messages, connection, error, send } = useChat(token)
  const [draft, setDraft] = useState('')
  const [uploading, setUploading] = useState(false)
  const [localError, setLocalError] = useState('')
  const [viewerIndex, setViewerIndex] = useState<number | null>(null)
  const [unseen, setUnseen] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const nearBottom = useRef(true)
  const seenCount = useRef(0)

  const rows = useMemo<Row[]>(() => {
    return messages.map((message, i) => {
      const prev = messages[i - 1]
      const day = !prev || dayLabel(prev.createdAt) !== dayLabel(message.createdAt) ? dayLabel(message.createdAt) : null
      const startsGroup =
        !prev ||
        !!day ||
        prev.userId !== message.userId ||
        new Date(message.createdAt).getTime() - new Date(prev.createdAt).getTime() > GROUP_GAP_MS
      return { message, mine: message.userId === user.id, startsGroup, day }
    })
  }, [messages, user.id])

  const images = useMemo<ViewerItem[]>(
    () =>
      messages
        .filter((m) => m.imageUrl)
        .map((m) => ({ id: m.id, filePath: m.imageUrl!, caption: `${m.fullName} · ${dayLabel(m.createdAt)} ${timeLabel(m.createdAt)}` })),
    [messages],
  )

  // Follow new messages while the reader is at the bottom; otherwise count them on a jump button.
  // A message this admin sent always scrolls into view.
  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    const added = messages.slice(seenCount.current)
    const firstLoad = seenCount.current === 0
    seenCount.current = messages.length
    if (firstLoad || nearBottom.current || added.some((m) => m.userId === user.id)) {
      list.scrollTop = list.scrollHeight
    } else if (added.length > 0) {
      setUnseen((n) => n + added.length)
    }
  }, [messages, user.id])

  // A history reload after a reconnect replaces the list: start the count over.
  useEffect(() => {
    if (connection !== 'live') seenCount.current = 0
  }, [connection])

  const onScroll = () => {
    const list = listRef.current
    if (!list) return
    nearBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < NEAR_BOTTOM
    if (nearBottom.current && unseen) setUnseen(0)
  }

  const jumpToLatest = () => {
    const list = listRef.current
    if (list) list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' })
    setUnseen(0)
  }

  const text = draft.trim()
  const live = connection === 'live'
  const tooLong = text.length > CHAT_MAX_LENGTH

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    if (!text || tooLong || !live) return
    if (send(text)) {
      setDraft('')
      setLocalError('')
    } else {
      setLocalError('Not connected. The message was not sent.')
    }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
  }

  const onPickImage = async (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = ''
    if (!file) return
    if (!IMAGE_TYPES.includes(file.type)) {
      setLocalError('Choose a JPEG, PNG or WebP image.')
      return
    }
    if (file.size > IMAGE_MAX_BYTES) {
      setLocalError('The image is larger than 10 MB.')
      return
    }
    setUploading(true)
    setLocalError('')
    try {
      const imageUrl = await uploadChatImage(file, token)
      if (!send(undefined, imageUrl)) setLocalError('Not connected. The image was not sent.')
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'The image could not be sent.')
    } finally {
      setUploading(false)
    }
  }

  const shownError = localError || error

  return (
    <>
      <div className="dash-content-header">
        <h1>Messages</h1>
        <span className={`chat-connection chat-connection-${connection}`} role="status">
          <span className="chat-connection-dot" aria-hidden="true" />
          {CONNECTION_LABEL[connection]}
        </span>
      </div>

      <p className="orders-hint chat-intro">
        The Hans app&rsquo;s group chat. Everyone signed in to the app can read and reply to what you send here.
      </p>

      <section className="products-card chat-card" aria-label="Group chat">
        <div className="chat-list" ref={listRef} onScroll={onScroll} aria-live="polite" aria-relevant="additions">
          {messages.length === 0 ? (
            <div className="empty-state empty-state-inline chat-empty">
              <p className="empty-state-title">{live ? 'No messages yet' : 'Loading the chat…'}</p>
              {live && <p className="empty-state-text">Messages from the app and from here show up in this list.</p>}
            </div>
          ) : (
            <>
              {messages.length >= 50 && <p className="chat-history-note">Showing the latest 50 messages.</p>}
              {rows.map(({ message, mine, startsGroup, day }) => {
                const imageIndex = message.imageUrl ? images.findIndex((item) => item.id === message.id) : -1
                return (
                  <div key={message.id} className="chat-row-wrap">
                    {day && (
                      <p className="chat-day">
                        <span>{day}</span>
                      </p>
                    )}
                    <div className={`chat-row${mine ? ' chat-row-mine' : ''}${startsGroup ? ' chat-row-start' : ''}`}>
                      {!mine && (
                        <span className="chat-avatar">
                          {startsGroup && (
                            <Avatar name={message.fullName || 'User'} photoPath={message.profilePicturePath} token={token} />
                          )}
                        </span>
                      )}
                      <div className="chat-body">
                        {startsGroup && (
                          <p className="chat-meta">
                            {!mine && <strong>{message.fullName || 'User'}</strong>}
                            <time dateTime={message.createdAt}>{timeLabel(message.createdAt)}</time>
                          </p>
                        )}
                        {message.imageUrl && (
                          <button
                            type="button"
                            className="chat-image"
                            aria-label={`Open image from ${message.fullName || 'User'}`}
                            onClick={() => imageIndex >= 0 && setViewerIndex(imageIndex)}
                          >
                            <PrivateMedia
                              path={message.imageUrl}
                              token={token}
                              fallback={<span className="chat-image-missing">Image unavailable</span>}
                            />
                          </button>
                        )}
                        {message.message && (
                          <p className="chat-bubble" title={startsGroup ? undefined : timeLabel(message.createdAt)}>
                            {message.message}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </>
          )}
        </div>

        {unseen > 0 && (
          <button type="button" className="chat-jump" onClick={jumpToLatest}>
            {unseen} new {unseen === 1 ? 'message' : 'messages'} ↓
          </button>
        )}

        <form className="chat-composer" onSubmit={submit}>
          {shownError && (
            <p className="chat-error" role="alert">
              {shownError}
            </p>
          )}
          <div className="chat-composer-row">
            <input
              ref={fileRef}
              type="file"
              accept={IMAGE_TYPES.join(',')}
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => void onPickImage(e.target.files?.[0])}
            />
            <button
              type="button"
              className="dash-filter-btn chat-attach"
              aria-label="Send an image"
              title="Send an image"
              onClick={() => fileRef.current?.click()}
              disabled={!live || uploading}
            >
              <IconImage />
            </button>
            <textarea
              className="chat-input"
              rows={1}
              placeholder={live ? 'Write a message' : 'Waiting for the connection…'}
              aria-label="Message"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKeyDown}
              disabled={!live}
            />
            <button
              type="submit"
              className="dash-filter-btn dash-filter-btn-primary"
              disabled={!live || !text || tooLong || uploading}
            >
              <IconSend />
              {uploading ? 'Sending image…' : 'Send'}
            </button>
          </div>
          <p className={`chat-composer-hint${tooLong ? ' chat-composer-hint-over' : ''}`}>
            {text.length > CHAT_MAX_LENGTH - 100
              ? `${text.length.toLocaleString('en-US')} / ${CHAT_MAX_LENGTH.toLocaleString('en-US')} characters`
              : 'Enter to send · Shift+Enter for a new line'}
          </p>
        </form>
      </section>

      {viewerIndex != null && (
        <MediaViewer
          items={images}
          index={viewerIndex}
          token={token}
          onClose={() => setViewerIndex(null)}
          onNavigate={setViewerIndex}
        />
      )}
    </>
  )
}

export default Messages
