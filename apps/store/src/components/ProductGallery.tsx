'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Morph } from './Morph'

/** Main photo with thumbnails. Switching photos crossfades; hovering the main photo eases it in. */
export function ProductGallery({ id, name, images }: { id: string; name: string; images: string[] }) {
  const [index, setIndex] = useState(0)
  const current = images[index]

  return (
    <div className="flex max-w-[560px] flex-col gap-3">
      <Morph id={id}>
        <div
          data-fly-source
          className="group relative aspect-[4/3] overflow-hidden rounded-[var(--radius-panel)] border border-card-border bg-plate"
        >
          {current ? (
            <Image
              key={current}
              src={current}
              alt={name}
              fill
              priority
              sizes="(min-width: 1024px) 600px, 100vw"
              className="gallery-photo object-contain p-4 transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[13px] text-ink-4">No photo yet</div>
          )}
        </div>
      </Morph>

      {images.length > 1 && (
        <ul className="flex flex-wrap gap-2" aria-label="Product photos">
          {images.slice(0, 6).map((src, i) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index}
                className={`relative block size-16 overflow-hidden rounded-[10px] border bg-well transition-[border-color,box-shadow] ${
                  i === index ? 'border-navy shadow-[0_0_0_2px_var(--color-navy-tint)]' : 'border-card-border hover:border-rule-strong'
                }`}
              >
                <Image src={src} alt="" fill sizes="64px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
