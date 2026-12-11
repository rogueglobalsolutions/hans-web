'use client'

import { useRef, type ReactNode } from 'react'

/**
 * Feeds the pointer position into --px/--py (-1..1) so the photo and the glass card can drift
 * against each other. Fine pointers only, and nothing at all under reduced motion.
 */
export function AuthParallax({
  children,
  className,
  style,
}: {
  children: ReactNode
  className?: string
  style?: React.CSSProperties
}) {
  const ref = useRef<HTMLDivElement>(null)
  const frame = useRef(0)

  function move(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const el = ref.current
    if (!el) return
    const box = el.getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width) * 2 - 1
    const y = ((e.clientY - box.top) / box.height) * 2 - 1
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty('--px', x.toFixed(3))
      el.style.setProperty('--py', y.toFixed(3))
    })
  }

  function leave() {
    cancelAnimationFrame(frame.current)
    ref.current?.style.setProperty('--px', '0')
    ref.current?.style.setProperty('--py', '0')
  }

  return (
    <div ref={ref} onPointerMove={move} onPointerLeave={leave} className={className} style={style}>
      {children}
    </div>
  )
}
