// Appointment types and helpers. Components live in the .tsx files next to this one.
import type { PillTone } from '../../components/Pill'

export type AppointmentStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED'

/** `/admin/appointments`: every request, oldest first. */
export interface Appointment {
  id: string
  requesterName: string
  requesterEmail: string
  /** "YYYY-MM-DD" in the requester's time zone. */
  date: string
  /** "10:00 AM". */
  time: string
  timeZone: string
  notes: string | null
  status: AppointmentStatus
  canComplete: boolean
  rejectionReason: string | null
  salesRepName: string | null
  createdAt: string
}

export const APPOINTMENT_STATUS: Record<AppointmentStatus, { label: string; tone: PillTone }> = {
  PENDING: { label: 'Waiting for review', tone: 'waiting' },
  APPROVED: { label: 'Approved', tone: 'moving' },
  COMPLETED: { label: 'Completed', tone: 'done' },
  REJECTED: { label: 'Rejected', tone: 'stopped' },
}

/** "Wed, Dec 9, 2026 · 10:00 AM" plus the zone's short name when it differs from the viewer's. */
export function formatSlot(appointment: Pick<Appointment, 'date' | 'time' | 'timeZone'>) {
  const [year, month, day] = appointment.date.split('-').map(Number)
  const date = year ? new Date(year, (month ?? 1) - 1, day ?? 1) : null
  const dayText = date
    ? date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
    : appointment.date
  return `${dayText} · ${appointment.time}`
}

/** Readable zone, e.g. "America/Los_Angeles" → "Los Angeles time". */
export function zoneLabel(timeZone: string) {
  const city = timeZone.split('/').pop()?.replace(/_/g, ' ')
  return city ? `${city} time` : timeZone
}

/** Sort key for the requested slot (date + time), good enough to order requests. */
export function slotKey(appointment: Pick<Appointment, 'date' | 'time'>) {
  const match = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(appointment.time)
  const minutes = match ? ((Number(match[1]) % 12) + (match[3] === 'PM' ? 12 : 0)) * 60 + Number(match[2]) : 0
  return `${appointment.date} ${String(minutes).padStart(4, '0')}`
}
