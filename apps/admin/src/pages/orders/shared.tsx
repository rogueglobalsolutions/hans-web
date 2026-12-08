import GradScale from '../../components/GradScale'
import '../../components/Pill.css'
import { STATUS_LABEL, titleCase, type OrderStatus, type PaymentStatus } from './utils'

export { Pagination, IconSearch, IconArrowLeft } from '../products/shared'

const LIFECYCLE: OrderStatus[] = ['pending', 'processing', 'shipped', 'delivered']

/** Order lifecycle read off a graduated scale: one major mark per station. */
export function StatusScale({
  status,
  cancellationRequested = false,
  index = 0,
  width = 96,
  showStations = false,
}: {
  status: OrderStatus
  cancellationRequested?: boolean
  index?: number
  width?: number
  showStations?: boolean
}) {
  const station = LIFECYCLE.indexOf(status)
  const cancelled = status === 'cancelled'
  const label = cancellationRequested ? 'Cancellation requested' : (STATUS_LABEL[status] ?? status)
  const tone = cancellationRequested ? 'crimson' : 'navy'

  return (
    <span className={`status-scale status-scale-${cancellationRequested ? 'alert' : status}`}>
      {(!showStations || cancelled || cancellationRequested) && <span className="status-scale-label">{label}</span>}
      <GradScale
        fill={cancelled ? 0 : Math.max(station, 0) / (LIFECYCLE.length - 1)}
        majors={LIFECYCLE.length - 1}
        minorsPerMajor={3}
        tone={tone}
        struck={cancelled}
        width={width}
        index={index}
        label={cancelled ? 'Cancelled' : `Step ${station + 1} of ${LIFECYCLE.length}: ${label}`}
      />
      {showStations && (
        <span className="status-scale-stations" style={{ width }} aria-hidden="true">
          {LIFECYCLE.map((step, i) => (
            <span key={step} className={!cancelled && i <= station ? 'reached' : ''}>
              {STATUS_LABEL[step].replace(' payment', '')}
            </span>
          ))}
        </span>
      )}
    </span>
  )
}

const STATUS_ICON: Record<OrderStatus | 'alert', string> = {
  pending: 'M10 5.5V10l3 2M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
  processing: 'M3.5 6.5 10 3l6.5 3.5v7L10 17l-6.5-3.5v-7ZM3.5 6.5 10 10l6.5-3.5M10 10v7',
  shipped: 'M2.5 5.5h9v8h-9zM11.5 8.5h3l3 3v2h-6M5.5 15.5a1.5 1.5 0 1 0 0-.01M14.5 15.5a1.5 1.5 0 1 0 0-.01',
  delivered: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM7 10.2l2 2 4-4.4',
  cancelled: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM7.5 7.5l5 5M12.5 7.5l-5 5',
  alert: 'M10 3.5 17.5 16.5h-15L10 3.5ZM10 8.5v3.5M10 14.2v.1',
}

/** Order status as a tinted pill with an icon: green done, amber waiting, navy moving, crimson stopped. */
export function StatusPill({ status, cancellationRequested = false }: { status: OrderStatus; cancellationRequested?: boolean }) {
  const key = cancellationRequested ? 'alert' : status
  const label = cancellationRequested ? 'Cancellation requested' : (STATUS_LABEL[status] ?? status)
  return (
    <span className={`status-pill status-pill-${key}`}>
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={STATUS_ICON[key]} />
      </svg>
      {label}
    </span>
  )
}

const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  pending: 'Unpaid',
  paid: 'Paid',
  partially_refunded: 'Partially refunded',
  refunded: 'Refunded',
  failed: 'Failed',
}

/** Payment state as a coloured dot and its label. */
export function PaymentState({ status }: { status: PaymentStatus | string }) {
  const label = PAYMENT_LABEL[status as PaymentStatus] ?? titleCase(status)
  return <span className={`payment-state payment-state-${status}`}>{label}</span>
}

/** The four lifecycle stations as a stepper; cancelled orders show where they stopped. */
export function OrderProgress({ status, cancellationRequested = false }: { status: OrderStatus; cancellationRequested?: boolean }) {
  const station = LIFECYCLE.indexOf(status)
  const cancelled = status === 'cancelled'
  return (
    <ol className={`order-progress${cancelled ? ' order-progress-cancelled' : ''}`} aria-label="Order progress">
      {LIFECYCLE.map((step, i) => {
        const done = !cancelled && i < station
        const current = !cancelled && i === station
        return (
          <li
            key={step}
            className={`order-progress-step${done ? ' done' : ''}${current ? ' current' : ''}${current && cancellationRequested ? ' alert' : ''}`}
            aria-current={current ? 'step' : undefined}
          >
            <span className="order-progress-mark" aria-hidden="true">
              {done || (current && step === 'delivered') ? (
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5.5 10.5 8.5 13.5 14.5 7" />
                </svg>
              ) : (
                i + 1
              )}
            </span>
            <span className="order-progress-label">{STATUS_LABEL[step]}</span>
          </li>
        )
      })}
    </ol>
  )
}
