/**
 * Shop card photo → product page photo. The product page always streams a skeleton first, so a
 * React view transition never pairs the two photos. Instead the card records where its photo sat
 * when clicked, and the product gallery, once it mounts, flies its photo in from that spot (FLIP).
 */
const KEY = 'hans-morph'
const MAX_AGE_MS = 5000

interface Origin {
  id: string
  x: number
  y: number
  w: number
  h: number
  t: number
}

export function recordMorphOrigin(id: string, el: Element | null) {
  if (!el) return
  const r = el.getBoundingClientRect()
  const origin: Origin = { id, x: r.left, y: r.top, w: r.width, h: r.height, t: Date.now() }
  try {
    sessionStorage.setItem(KEY, JSON.stringify(origin))
  } catch {
    // Private mode or storage full: the page simply opens without the flight.
  }
}

/** Takes the recorded origin for this product, once. */
export function takeMorphOrigin(id: string): Origin | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    sessionStorage.removeItem(KEY)
    const origin = JSON.parse(raw) as Origin
    if (origin.id !== id || Date.now() - origin.t > MAX_AGE_MS) return null
    return origin
  } catch {
    return null
  }
}

/** Flies `el` from the recorded card rectangle into its own place. Returns false when nothing ran. */
export function playMorph(el: HTMLElement, origin: Origin): boolean {
  const to = el.getBoundingClientRect()
  if (!to.width || !to.height) return false
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduce) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'linear' })
    return true
  }
  const dx = origin.x - to.left
  const dy = origin.y - to.top
  const sx = origin.w / to.width
  const sy = origin.h / to.height
  el.animate(
    [
      { transformOrigin: 'top left', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, borderRadius: '14px', opacity: 0.85 },
      { transformOrigin: 'top left', transform: 'none', borderRadius: '22px', opacity: 1 },
    ],
    { duration: 520, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
  )
  return true
}
