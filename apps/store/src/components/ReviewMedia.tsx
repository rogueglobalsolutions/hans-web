'use client'

import { useState } from 'react'
import { ImageLightbox } from './ImageLightbox'

export interface ReviewMediaItem {
  id: string
  kind: 'IMAGE' | 'VIDEO'
  src: string
}

/** A review's photos (open full screen) and videos (play in place). */
export function ReviewMedia({ items, name }: { items: ReviewMediaItem[]; name: string }) {
  const photos = items.filter((m) => m.kind === 'IMAGE')
  const videos = items.filter((m) => m.kind === 'VIDEO')
  const [viewing, setViewing] = useState<number | null>(null)

  if (!items.length) return null
  return (
    <div className="mt-3 flex flex-col gap-3">
      {photos.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Photos from this review">
          {photos.map((m, i) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => setViewing(i)}
                aria-label={`Open photo ${i + 1} from ${name}'s review`}
                className="block size-20 cursor-zoom-in overflow-hidden rounded-[10px] border border-card-border bg-well transition-[border-color] duration-200 hover:border-rule-strong focus-visible:outline-2 focus-visible:outline-navy sm:size-24"
              >
                {/* Plain img: review media are private and the image optimizer cannot send the session. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.src} alt="" loading="lazy" className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {videos.length > 0 && (
        <ul className="grid max-w-[560px] gap-2 sm:grid-cols-2">
          {videos.map((m, i) => (
            <li key={m.id}>
              <video
                src={m.src}
                controls
                playsInline
                preload="metadata"
                aria-label={`Video ${i + 1} from ${name}'s review`}
                className="aspect-video w-full rounded-[10px] border border-card-border bg-ink"
              />
            </li>
          ))}
        </ul>
      )}
      {photos.length > 0 && (
        <ImageLightbox
          images={photos.map((m) => m.src)}
          name={`Photo from ${name}'s review`}
          open={viewing !== null}
          start={viewing ?? 0}
          onClose={() => setViewing(null)}
          unoptimized
        />
      )}
    </div>
  )
}
