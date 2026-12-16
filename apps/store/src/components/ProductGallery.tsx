'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { playMorph, takeMorphOrigin } from '@/lib/morph'
import { ImageLightbox } from './ImageLightbox'

const photoClass = 'object-contain p-4 transition-[scale] duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.04]'

/**
 * Main photo with thumbnails. Arriving from a product card, the frame flies in from that card.
 * Each photo fades in once it has loaded; switching photos crossfades, keeping the old photo
 * underneath until the new one is ready, so the frame never flashes empty.
 */
export function ProductGallery({ id, name, images }: { id: string; name: string; images: string[] }) {
  const [index, setIndex] = useState(0)
  const current = images[index]
  // The photo fully shown underneath; `current` fades in over it when they differ.
  const [base, setBase] = useState(current)
  const [loaded, setLoaded] = useState<ReadonlySet<string>>(() => new Set())
  const frame = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const origin = takeMorphOrigin(id)
    if (origin && frame.current) playMorph(frame.current, origin)
  }, [id])

  const [viewing, setViewing] = useState(false)

  const markLoaded = (src: string) => setLoaded((s) => (s.has(src) ? s : new Set(s).add(src)))
  const layers = base && current !== base ? [base, current] : current ? [current] : []

  return (
    <div className="flex max-w-[560px] flex-col gap-3">
      <div
        ref={frame}
        data-fly-source
        role={current ? 'button' : undefined}
        tabIndex={current ? 0 : undefined}
        aria-label={current ? `Open photo of ${name} full screen` : undefined}
        onClick={() => current && setViewing(true)}
        onKeyDown={(e) => {
          if (current && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            setViewing(true)
          }
        }}
        className={`group relative aspect-[4/3] overflow-hidden rounded-[var(--radius-panel)] border border-card-border bg-plate outline-none focus-visible:ring-2 focus-visible:ring-navy ${current ? 'cursor-zoom-in' : ''}`}
      >
        {layers.length ? (
          layers.map((src, i) => {
            const front = i === layers.length - 1
            return (
              <Image
                key={src}
                src={src}
                alt={front ? name : ''}
                fill
                priority={src === images[0]}
                sizes="(min-width: 1024px) 600px, 100vw"
                onLoad={() => markLoaded(src)}
                onAnimationEnd={() => {
                  if (front && src !== base) setBase(src)
                }}
                className={`${photoClass} ${loaded.has(src) ? 'gallery-fade' : 'opacity-0'}`}
              />
            )
          })
        ) : (
          <div className="flex h-full items-center justify-center text-[13px] text-ink-4">No photo yet</div>
        )}
      </div>

      {images.length > 1 && (
        <ul className="flex flex-wrap gap-2" aria-label="Product photos">
          {images.slice(0, 6).map((src, i) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index}
                className={`relative block size-16 overflow-hidden rounded-[10px] border bg-well transition-[border-color,box-shadow] duration-200 ${
                  i === index ? 'border-navy shadow-[0_0_0_2px_var(--color-navy-tint)]' : 'border-card-border hover:border-rule-strong'
                }`}
              >
                <Image src={src} alt="" fill sizes="64px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {images.length > 0 && (
        <ImageLightbox
          images={images}
          name={name}
          open={viewing}
          start={index}
          onClose={(i) => {
            setViewing(false)
            setIndex(i)
          }}
        />
      )}
    </div>
  )
}
