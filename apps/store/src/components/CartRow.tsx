'use client'

import { useEffect, useRef, useState } from 'react'

/** How long the line takes to fold away before the removal is sent (see .cart-row in globals.css). */
const FOLD_MS = 260

/**
 * One cart line. Remove folds the line away first (height and fade, so the lines below slide up)
 * and only then submits, because the server answers faster than the fold and React would drop
 * the row mid-animation. If the line is still here a few seconds later (an error), it comes back.
 */
export function CartRow({ children }: { children: React.ReactNode }) {
  const [leaving, setLeaving] = useState(false)
  const sending = useRef(false)

  useEffect(() => {
    if (!leaving) return
    const undo = setTimeout(() => {
      sending.current = false
      setLeaving(false)
    }, 5000)
    return () => clearTimeout(undo)
  }, [leaving])

  return (
    <li
      data-leaving={leaving || undefined}
      aria-hidden={leaving || undefined}
      className="cart-row"
      onSubmit={(e) => {
        const form = e.target as HTMLFormElement
        if (form.dataset.remove === undefined || sending.current) return
        // Hold the removal until the fold has played, then send it for real.
        e.preventDefault()
        sending.current = true
        setLeaving(true)
        const submitter = (e.nativeEvent as SubmitEvent).submitter
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        setTimeout(() => form.requestSubmit(submitter instanceof HTMLElement ? submitter : undefined), reduce ? 120 : FOLD_MS)
      }}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </li>
  )
}
