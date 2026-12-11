'use client'

import { useEffect, useRef, useState } from 'react'

const money = (n: number, currency: string) => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(n)

/**
 * A money amount that counts from its previous value to the new one when it changes (cart
 * subtotal after a quantity change or a removal). Shows the final value at once on first render
 * and with reduced motion.
 */
export function CountUp({ value, currency = 'USD', className }: { value: number; currency?: string; className?: string }) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)

  useEffect(() => {
    const start = from.current
    from.current = value
    if (start === value) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(value)
      return
    }
    const began = performance.now()
    const duration = 520
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - began) / duration)
      const eased = 1 - Math.pow(2, -10 * t) // ease-out expo
      setShown(t >= 1 ? value : start + (value - start) * eased)
      if (t < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [value])

  return (
    <span className={className}>
      <span aria-hidden="true">{money(shown, currency)}</span>
      <span className="sr-only">{money(value, currency)}</span>
    </span>
  )
}
