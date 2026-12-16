'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'

const MIN = 1
const MAX = 4
const STEP = 1.5

type Point = { x: number; y: number }

/**
 * Full-screen photo viewer. Zoom with the buttons, the mouse wheel, a double click, + and - keys or
 * two fingers; drag (or swipe one finger) to move around a zoomed photo. Arrows and Esc work too.
 */
export function ImageLightbox({
  images,
  name,
  open,
  start,
  onClose,
  unoptimized = false,
}: {
  images: string[]
  name: string
  open: boolean
  start: number
  onClose: (index: number) => void
  /** For private photos (review media): the image optimizer cannot send the customer's session. */
  unoptimized?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(start)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const pointers = useRef(new Map<number, Point>())
  const gesture = useRef<{ dist: number; zoom: number; last: Point } | null>(null)
  const count = images.length

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (open && !d.open) {
      setIndex(start)
      reset()
      d.showModal()
    }
    if (!open && d.open) d.close()
  }, [open, start])

  function reset() {
    setZoom(1)
    setOffset({ x: 0, y: 0 })
  }

  /** Keeps the zoomed photo covering the stage instead of sliding off it. */
  const clamp = useCallback((p: Point, z: number): Point => {
    const box = stage.current?.getBoundingClientRect()
    if (!box || z <= 1) return { x: 0, y: 0 }
    const mx = ((z - 1) * box.width) / 2
    const my = ((z - 1) * box.height) / 2
    return { x: Math.max(-mx, Math.min(mx, p.x)), y: Math.max(-my, Math.min(my, p.y)) }
  }, [])

  /** Zooms to `next`, keeping the point under `at` (screen coordinates) still. Centre when omitted. */
  const zoomTo = useCallback(
    (next: number, at?: Point) => {
      const z = Math.max(MIN, Math.min(MAX, next))
      const box = stage.current?.getBoundingClientRect()
      setZoom((prev) => {
        setOffset((o) => {
          if (!box || !at) return clamp({ x: (o.x * z) / prev, y: (o.y * z) / prev }, z)
          const px = at.x - (box.left + box.width / 2)
          const py = at.y - (box.top + box.height / 2)
          return clamp({ x: px - ((px - o.x) * z) / prev, y: py - ((py - o.y) * z) / prev }, z)
        })
        return z
      })
    },
    [clamp],
  )

  const go = useCallback(
    (delta: number) => {
      if (count < 2) return
      setIndex((i) => (i + delta + count) % count)
      reset()
    },
    [count],
  )

  // The wheel listener must be non-passive to stop the page behind from scrolling.
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      zoomTo(zoom * (e.deltaY < 0 ? 1.2 : 1 / 1.2), { x: e.clientX, y: e.clientY })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [zoom, zoomTo])

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowRight') go(1)
    else if (e.key === 'ArrowLeft') go(-1)
    else if (e.key === '+' || e.key === '=') zoomTo(zoom * STEP)
    else if (e.key === '-' || e.key === '_') zoomTo(zoom / STEP)
    else if (e.key === '0') reset()
    else return
    e.preventDefault()
  }

  function onPointerDown(e: React.PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const pts = [...pointers.current.values()]
    gesture.current = {
      dist: pts.length === 2 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0,
      zoom,
      last: { x: e.clientX, y: e.clientY },
    }
    setDragging(true)
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!pointers.current.has(e.pointerId) || !gesture.current) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const pts = [...pointers.current.values()]
    if (pts.length === 2 && gesture.current.dist > 0) {
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
      zoomTo(gesture.current.zoom * (dist / gesture.current.dist), { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 })
      return
    }
    const { last } = gesture.current
    const dx = e.clientX - last.x
    const dy = e.clientY - last.y
    gesture.current.last = { x: e.clientX, y: e.clientY }
    if (zoom > 1) setOffset((o) => clamp({ x: o.x + dx, y: o.y + dy }, zoom))
  }

  function onPointerUp(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId)
    if (pointers.current.size === 0) {
      setDragging(false)
      gesture.current = null
    } else {
      const [p] = [...pointers.current.values()]
      gesture.current = { dist: 0, zoom, last: p }
    }
  }

  const current = images[index]
  const zoomed = zoom > 1

  return (
    <dialog
      ref={dialog}
      onClose={() => onClose(index)}
      onKeyDown={onKeyDown}
      aria-label={`${name} photos`}
      className="pro-dialog m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 text-white backdrop:bg-navy-deep/90 backdrop:backdrop-blur-[3px]"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <p className="min-w-0 truncate text-[13px] font-medium text-white/85">
            {name}
            {count > 1 && <span className="ml-2 tabular-nums text-white/60">{index + 1} / {count}</span>}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={() => zoomTo(zoom / STEP)} disabled={zoom <= MIN} className="btn btn-sm border border-white/30 text-white hover:bg-white/10 disabled:opacity-40">
              Zoom out
            </button>
            <span className="w-12 text-center text-[12px] tabular-nums text-white/70" aria-live="polite">
              {Math.round(zoom * 100)}%
            </span>
            <button type="button" onClick={() => zoomTo(zoom * STEP)} disabled={zoom >= MAX} className="btn btn-sm border border-white/30 text-white hover:bg-white/10 disabled:opacity-40">
              Zoom in
            </button>
            <button type="button" onClick={() => dialog.current?.close()} className="btn btn-sm btn-light ml-2">
              Close
            </button>
          </div>
        </div>

        <div className="relative min-h-0 flex-1">
          <div
            ref={stage}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onDoubleClick={(e) => (zoomed ? reset() : zoomTo(2.5, { x: e.clientX, y: e.clientY }))}
            className={`absolute inset-0 touch-none select-none overflow-hidden ${zoomed ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'}`}
          >
            {current && (
              <div
                className="absolute inset-0"
                style={{
                  transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                  transition: dragging ? 'none' : 'transform 220ms var(--ease-out-expo)',
                }}
              >
                <Image key={current} src={current} alt={name} fill sizes="100vw" quality={90} unoptimized={unoptimized} draggable={false} className="object-contain p-4 sm:p-10" />
              </div>
            )}
          </div>

          {count > 1 && (
            <>
              <button type="button" onClick={() => go(-1)} className="btn btn-sm btn-light absolute left-3 top-1/2 -translate-y-1/2 sm:left-6">
                Previous
              </button>
              <button type="button" onClick={() => go(1)} className="btn btn-sm btn-light absolute right-3 top-1/2 -translate-y-1/2 sm:right-6">
                Next
              </button>
            </>
          )}
        </div>

        <p className="px-4 pb-4 pt-2 text-center text-[11.5px] text-white/60">
          Scroll or double-click to zoom. Drag to move around. Esc to close.
        </p>
      </div>
    </dialog>
  )
}
