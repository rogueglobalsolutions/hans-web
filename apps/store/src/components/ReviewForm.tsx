'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { IconStar } from './icons'

const MAX_FILES = 6
const MAX_VIDEOS = 2
const MB = 1024 * 1024
const IMAGE_MAX = 10 * MB
const VIDEO_MAX = 50 * MB
const ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif,video/mp4,video/quicktime,video/webm,.mov,.m4v'
const RATING_WORDS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent']

interface Picked {
  file: File
  kind: 'IMAGE' | 'VIDEO'
  preview: string
}

function kindOf(file: File): 'IMAGE' | 'VIDEO' | null {
  const name = file.name.toLowerCase()
  if (file.type.startsWith('video/') || /\.(mp4|mov|m4v|webm)$/.test(name)) return 'VIDEO'
  if (file.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif)$/.test(name)) return 'IMAGE'
  return null
}

/** Optional review after delivery: stars, a few words, and up to 6 photos or videos (2 videos at most). */
export function ReviewForm({ productId, productName }: { productId: string; productName: string }) {
  const router = useRouter()
  const ids = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [body, setBody] = useState('')
  const [files, setFiles] = useState<Picked[]>([])
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [done, setDone] = useState(false)

  // Free the preview URLs when files go away or the form unmounts.
  const previews = useRef(new Set<string>())
  useEffect(() => {
    const all = previews.current
    return () => all.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  function addFiles(list: FileList | null) {
    if (!list) return
    setError(null)
    const next = [...files]
    for (const file of Array.from(list)) {
      const kind = kindOf(file)
      if (!kind) {
        setError(`${file.name} is not a photo or video we can take (JPEG, PNG, WebP, HEIC, MP4, MOV or WebM).`)
        continue
      }
      if (kind === 'IMAGE' && file.size > IMAGE_MAX) {
        setError(`${file.name} is over 10 MB. Each photo must be 10 MB or smaller.`)
        continue
      }
      if (kind === 'VIDEO' && file.size > VIDEO_MAX) {
        setError(`${file.name} is over 50 MB. Each video must be 50 MB or smaller.`)
        continue
      }
      if (next.length >= MAX_FILES) {
        setError(`Add up to ${MAX_FILES} photos or videos.`)
        break
      }
      if (kind === 'VIDEO' && next.filter((f) => f.kind === 'VIDEO').length >= MAX_VIDEOS) {
        setError(`Add up to ${MAX_VIDEOS} videos.`)
        continue
      }
      const preview = URL.createObjectURL(file)
      previews.current.add(preview)
      next.push({ file, kind, preview })
    }
    setFiles(next)
    if (fileInput.current) fileInput.current.value = ''
  }

  function removeFile(index: number) {
    const gone = files[index]
    if (gone) {
      URL.revokeObjectURL(gone.preview)
      previews.current.delete(gone.preview)
    }
    setFiles(files.filter((_, i) => i !== index))
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (progress !== null) return
    if (rating < 1) {
      setError('Choose a rating from 1 to 5 stars.')
      return
    }
    setError(null)
    const data = new FormData()
    data.set('rating', String(rating))
    data.set('body', body.trim())
    for (const f of files) data.append('media', f.file, f.file.name)

    // XHR rather than fetch so a video upload can show how far it has got.
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `/api/reviews/${encodeURIComponent(productId)}`)
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 100))
    }
    xhr.onload = () => {
      let res: { ok?: boolean; error?: string } | null = null
      try {
        res = JSON.parse(xhr.responseText)
      } catch {}
      setProgress(null)
      if (xhr.status === 401) {
        router.push('/session-expired')
        return
      }
      if (!res?.ok) {
        setError(res?.error ?? 'We could not save your review. Please try again.')
        return
      }
      setDone(true)
      router.refresh()
    }
    xhr.onerror = () => {
      setProgress(null)
      setError('The upload stopped. Check your connection and try again.')
    }
    setProgress(0)
    xhr.send(data)
  }

  if (done) {
    return (
      <div className="rounded-[var(--radius-card)] border border-card-border bg-good-tint p-5" role="status">
        <p className="text-[14px] font-semibold text-good">Thank you for your review.</p>
        <p className="mt-1 text-[13px] text-ink-2">Our team checks every review before it appears on the product page.</p>
      </div>
    )
  }

  const shown = hover || rating
  const busy = progress !== null
  return (
    <form onSubmit={submit} className="flex flex-col gap-5 rounded-[var(--radius-card)] border border-card-border bg-plate p-5" aria-labelledby={`${ids}-title`}>
      <div>
        <h3 id={`${ids}-title`} className="text-[15px] font-semibold tracking-[-0.01em]">
          Review {productName}
        </h3>
        <p className="mt-1 text-[12.5px] text-ink-3">Optional. Your review helps other medical professionals choose. It appears after our team checks it.</p>
      </div>

      <fieldset>
        <legend className="text-[12.5px] font-semibold text-ink">Your rating</legend>
        <div className="mt-2 flex items-center gap-3">
          <div role="radiogroup" aria-label="Rating" className="flex" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} star${n > 1 ? 's' : ''}, ${RATING_WORDS[n]}`}
                onClick={() => setRating(n)}
                onMouseEnter={() => setHover(n)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                    e.preventDefault()
                    setRating(Math.min(5, (rating || 0) + 1))
                  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                    e.preventDefault()
                    setRating(Math.max(1, (rating || 2) - 1))
                  }
                }}
                tabIndex={rating === n || (rating === 0 && n === 1) ? 0 : -1}
                className="rounded-md p-1 outline-none focus-visible:ring-2 focus-visible:ring-navy"
              >
                <IconStar width={28} height={28} className={`transition-colors duration-150 ${n <= shown ? 'text-crimson' : 'text-rule-strong'}`} />
              </button>
            ))}
          </div>
          <span className="min-w-20 text-[13px] font-medium text-ink-2" aria-live="polite">
            {RATING_WORDS[shown]}
          </span>
        </div>
      </fieldset>

      <div>
        <label htmlFor={`${ids}-body`} className="text-[12.5px] font-semibold text-ink">
          Your review <span className="font-normal text-ink-3">(optional)</span>
        </label>
        <textarea
          id={`${ids}-body`}
          value={body}
          onChange={(e) => setBody(e.target.value.slice(0, 2000))}
          rows={4}
          placeholder="How did it work for you and your patients?"
          className="mt-2 w-full rounded-[12px] border border-rule-strong bg-plate px-3.5 py-3 text-[13.5px] leading-relaxed text-ink outline-none transition-[border-color,box-shadow] focus:border-navy focus:shadow-[0_0_0_3px_var(--color-navy-tint)]"
        />
        <p className="mt-1 text-right text-[11.5px] tabular-nums text-ink-4">{body.length} / 2000</p>
      </div>

      <div>
        <p className="text-[12.5px] font-semibold text-ink">
          Photos or videos <span className="font-normal text-ink-3">(optional)</span>
        </p>
        <p className="mt-1 text-[12px] text-ink-3">Up to 6 files: photos up to 10 MB, up to 2 videos of 50 MB each. Do not show patients&apos; faces without their consent.</p>
        {files.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-3">
            {files.map((f, i) => (
              <li key={f.preview} className="flex w-24 flex-col gap-1.5">
                <div className="size-24 overflow-hidden rounded-[10px] border border-card-border bg-well">
                  {f.kind === 'IMAGE' ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={f.preview} alt={f.file.name} className="size-full object-cover" />
                  ) : (
                    <video src={f.preview} muted playsInline preload="metadata" aria-label={f.file.name} className="size-full object-cover" />
                  )}
                </div>
                <button type="button" onClick={() => removeFile(i)} disabled={busy} className="text-[12px] font-medium text-crimson-deep hover:underline disabled:opacity-50">
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        <input ref={fileInput} type="file" accept={ACCEPT} multiple hidden onChange={(e) => addFiles(e.target.files)} />
        {files.length < MAX_FILES && (
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={busy}
            className="btn mt-3 h-10 border border-rule-strong px-4 text-[13px] text-ink hover:bg-navy-wash disabled:opacity-50"
          >
            Add photos or videos
          </button>
        )}
      </div>

      {error && (
        <p className="text-[13px] font-medium text-crimson-deep" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={busy} className="btn btn-primary h-11 px-6 disabled:cursor-not-allowed disabled:opacity-60">
          {busy ? (
            <>
              <span className="spinner" aria-hidden="true" />
              {files.length && progress! < 100 ? `Uploading ${progress}%` : 'Saving…'}
            </>
          ) : (
            'Submit review'
          )}
        </button>
      </div>
    </form>
  )
}
