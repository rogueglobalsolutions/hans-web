'use client'

import { useState } from 'react'

// The parcel's trip on the order page, the way a courier app shows it: where it is now, four
// stations from order to door, then every carrier scan, newest first. Times are shown in the
// visitor's own time zone, which is why this renders on the client.

export type Milestone =
  | 'label_created'
  | 'picked_up'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'exception'
  | 'returned'

export interface TrackingEvent {
  at: string
  milestone: Milestone
  description: string
  location: string | null
}

export interface Tracking {
  carrier: string
  trackingNumber: string
  trackingUrl: string | null
  estimatedDelivery: string | null
  shippedAt: string | null
  deliveredAt: string | null
  events: TrackingEvent[]
}

const STATIONS = ['Ordered', 'Shipped', 'Out for delivery', 'Delivered'] as const
const FIRST_SHOWN = 5

const dayTime = (iso: string) =>
  new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
const longDay = (iso: string, utc = false) =>
  new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', ...(utc ? { timeZone: 'UTC' } : {}) }).format(
    new Date(iso),
  )

/** How far along the four stations the parcel is: 0 ordered … 3 delivered. */
function reached(status: string, tracking: Tracking | null) {
  const milestones = new Set(tracking?.events.map((e) => e.milestone))
  if (status === 'Completed' || milestones.has('delivered')) return 3
  if (milestones.has('out_for_delivery')) return 2
  if (status === 'Shipped' || milestones.has('picked_up') || milestones.has('in_transit')) return 1
  return 0
}

function headline(status: string, tracking: Tracking | null, step: number) {
  const latest = tracking?.events[0]
  if (latest?.milestone === 'exception' || latest?.milestone === 'returned') {
    return { title: 'Delivery problem', sub: `${latest.description}. Our team can see this too.`, alert: true }
  }
  if (step === 3) {
    const when = tracking?.deliveredAt ?? (latest?.milestone === 'delivered' ? latest.at : null)
    return { title: 'Delivered', sub: when ? `${longDay(when)}${latest?.location ? ` · ${latest.location}` : ''}` : 'Your parcel was delivered.' }
  }
  if (step === 2) return { title: 'Out for delivery', sub: 'Your parcel is on the UPS truck and should arrive today.' }
  if (step === 1) {
    return {
      title: 'On the way',
      sub: tracking?.estimatedDelivery
        ? `Expected ${longDay(tracking.estimatedDelivery, true)}`
        : 'UPS has your parcel. Updates appear here as it moves.',
    }
  }
  return {
    title: 'Preparing your order',
    sub: tracking ? 'The label is ready. Updates appear here once UPS scans the parcel.' : 'We are packing your order. Tracking appears here once it ships.',
  }
}

export default function OrderTracking({ status, tracking }: { status: string; tracking: Tracking | null }) {
  const [showAll, setShowAll] = useState(false)
  const step = reached(status, tracking)
  const head = headline(status, tracking, step)
  const events = tracking?.events ?? []
  const shown = showAll ? events : events.slice(0, FIRST_SHOWN)

  return (
    <section aria-labelledby="delivery-title" className="mt-6 rounded-[var(--radius-card)] border border-card-border bg-plate shadow-[var(--shadow-card)]">
      <div className="p-5 sm:p-6">
        <h2 id="delivery-title" className={`text-[22px] font-semibold tracking-[-0.025em] ${head.alert ? 'text-crimson-deep' : 'text-ink'}`}>
          {head.title}
        </h2>
        <p className="mt-0.5 text-[13px] text-ink-2">{head.sub}</p>

        <ol className="mt-6 grid grid-cols-4" aria-label="Delivery progress">
          {STATIONS.map((label, i) => {
            const done = i <= step
            const current = i === step
            return (
              <li key={label} className="relative flex flex-col items-center text-center" aria-current={current ? 'step' : undefined}>
                {i > 0 && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-[11px] right-1/2 left-[-50%] h-[2px] ${i <= step ? 'bg-navy' : 'bg-rule'}`}
                  />
                )}
                <span
                  aria-hidden="true"
                  className={`relative z-10 grid size-6 place-items-center rounded-full ${
                    done ? 'bg-navy text-on-navy' : 'border-[1.5px] border-rule-strong bg-plate'
                  } ${current ? 'ring-4 ring-navy-tint' : ''}`}
                >
                  {done && (
                    <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m3.5 8.5 3 3 6-7" />
                    </svg>
                  )}
                </span>
                <span className={`mt-2 text-[11.5px] leading-tight sm:text-[12px] ${current ? 'font-semibold text-navy' : done ? 'text-ink-2' : 'text-ink-4'}`}>
                  {label}
                </span>
              </li>
            )
          })}
        </ol>

        {tracking && (
          <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-[10px] bg-well px-3.5 py-2.5 text-[12.5px] text-ink-2">
            <span className="font-semibold text-ink">{tracking.carrier}</span>
            <span className="tabular-nums tracking-[0.01em]">{tracking.trackingNumber}</span>
            {tracking.trackingUrl && (
              <a
                href={tracking.trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto font-semibold text-navy underline underline-offset-[3px] hover:text-navy-deep"
              >
                Open on ups.com
              </a>
            )}
          </p>
        )}
      </div>

      {events.length > 0 && (
        <div className="border-t border-rule px-5 pt-5 pb-4 sm:px-6">
          <h3 className="text-[13px] font-semibold">Tracking history</h3>
          <ol className="mt-4">
            {shown.map((event, i) => {
              const latest = i === 0
              const alert = event.milestone === 'exception' || event.milestone === 'returned'
              const last = i === shown.length - 1
              return (
                <li key={`${event.at}-${event.description}`} className="relative grid grid-cols-[20px_1fr] gap-x-3 pb-5 last:pb-1">
                  {!last && <span aria-hidden="true" className="absolute top-[14px] bottom-[-2px] left-[9.25px] w-[1.5px] bg-rule" />}
                  <span aria-hidden="true" className="relative z-10 mt-[3px] grid size-5 place-items-center">
                    <span
                      className={`rounded-full ${
                        latest
                          ? `size-3 ring-4 ${alert ? 'bg-crimson ring-crimson-tint' : 'bg-navy ring-navy-tint'}`
                          : `size-2 ${alert ? 'bg-crimson' : 'bg-rule-strong'}`
                      }`}
                    />
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-[13.5px] leading-snug ${
                        alert ? 'font-semibold text-crimson-deep' : latest ? 'font-semibold text-ink' : 'text-ink-2'
                      }`}
                    >
                      {event.description}
                    </p>
                    <p className="mt-0.5 text-[12px] text-ink-3">
                      <time dateTime={event.at} className="tabular-nums">
                        {dayTime(event.at)}
                      </time>
                      {event.location ? ` · ${event.location}` : ''}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
          {events.length > FIRST_SHOWN && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              aria-expanded={showAll}
              className="mt-1 mb-1 ml-8 text-[12.5px] font-semibold text-navy underline underline-offset-[3px] hover:text-navy-deep"
            >
              {showAll ? 'Show fewer updates' : `Show all ${events.length} updates`}
            </button>
          )}
        </div>
      )}
    </section>
  )
}
