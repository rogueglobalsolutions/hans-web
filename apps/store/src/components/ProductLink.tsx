'use client'

import Link from 'next/link'
import { recordMorphOrigin } from '@/lib/morph'

/**
 * The card's link. On a plain click it records where the card's photo sits, so the product page
 * can fly that photo into place.
 */
export function ProductLink({ id, className, children }: { id: string; className?: string; children: React.ReactNode }) {
  return (
    <Link
      href={`/products/${id}`}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
        recordMorphOrigin(id, e.currentTarget.closest('article')?.querySelector('[data-morph-photo]') ?? null)
      }}
    >
      {children}
    </Link>
  )
}
