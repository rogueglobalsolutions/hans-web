import GradScale from '../../../components/GradScale'
import { DRAFT_STATUS_LABEL, type DraftStatus } from './shared'

const STATIONS = ['Draft', 'Link sent', 'Paid']

function stationOf(status: DraftStatus) {
  if (status === 'paid') return 2
  if (status === 'link_sent' || status === 'link_expired') return 1
  return 0
}

// Same semantic colours as order status: navy moving, amber waiting on the customer, green done, crimson stopped.
const PILL: Record<DraftStatus, { tone: string; icon: string }> = {
  open: { tone: 'processing', icon: 'M5 3h6l3 3v11H5ZM8 9h4M8 12h4' },
  link_sent: { tone: 'pending', icon: 'M10 5.5V10l3 2M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z' },
  link_expired: { tone: 'alert', icon: 'M10 3.5 17.5 16.5h-15L10 3.5ZM10 8.5v3.5M10 14.2v.1' },
  paid: { tone: 'delivered', icon: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM7 10.2l2 2 4-4.4' },
  cancelled: { tone: 'cancelled', icon: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM7.5 7.5l5 5M12.5 7.5l-5 5' },
}

/** A draft's status as a pill; the editor adds its progress: draft → link sent → paid. */
function DraftStatusScale({
  status,
  index = 0,
  width = 96,
  showStations = false,
}: {
  status: DraftStatus
  index?: number
  width?: number
  showStations?: boolean
}) {
  const station = stationOf(status)
  const cancelled = status === 'cancelled'
  const alert = status === 'link_expired'
  const pill = PILL[status]

  return (
    <span className={`status-scale draft-status-${status}`}>
      <span className={`status-pill status-pill-${pill.tone}`}>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={pill.icon} />
        </svg>
        {DRAFT_STATUS_LABEL[status]}
      </span>
      {showStations && (
        <>
          <GradScale
            fill={cancelled ? 0 : station / (STATIONS.length - 1)}
            tone={alert ? 'crimson' : 'navy'}
            struck={cancelled}
            width={width}
            index={index}
            label={`${DRAFT_STATUS_LABEL[status]}: step ${station + 1} of ${STATIONS.length}`}
          />
          <span className="status-scale-stations" style={{ width }} aria-hidden="true">
            {STATIONS.map((label, i) => (
              <span key={label} className={!cancelled && i <= station ? 'reached' : ''}>
                {label}
              </span>
            ))}
          </span>
        </>
      )}
    </span>
  )
}

export default DraftStatusScale
