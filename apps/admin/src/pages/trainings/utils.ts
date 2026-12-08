// Training types, labels and helpers. Components live in the .tsx files next to this one.
import type { PillTone } from '../../components/Pill'
import { API_BASE_URL, authHeaders } from '../products/utils'

// The API sends and accepts these display labels, not the enum values.
export const TRAINING_TYPES = ['Hands on Training', 'Online Training'] as const
export const TRAINING_BRANDS = ['MINT Lift® PDO Threads', 'MINT™ Microcannula', 'klárdie', 'TargetCool', 'EZ-Tcon'] as const
export const LEARNING_FORMATS = ['Demo', 'Didactic', 'Discussion'] as const

/** Levels set the price and product credits; admins don't type them in. Mirrors TRAINING_LEVEL_PRICING. */
export const TRAINING_LEVELS: { label: string; price: number; credits: number; hint: string }[] = [
  { label: 'Mint Lift Group Training', price: 3000, credits: 1500, hint: 'with $1,500 product credits' },
  { label: 'Supplemental', price: 1500, credits: 0, hint: 'Mint Lift Group Training without product credits' },
  { label: 'Advanced', price: 6000, credits: 3000, hint: 'with $3,000 product credits' },
  { label: 'Package Bundle 1', price: 5000, credits: 2500, hint: 'with $2,500 product credits' },
  { label: 'Package Bundle 2', price: 8000, credits: 4500, hint: 'with $4,500 product credits' },
  { label: 'Special Offer', price: 500, credits: 0, hint: 'no product credits' },
]

export type TrainingStatus = 'ACTIVE' | 'CANCELLED' | 'COMPLETED'

export interface Training {
  id: string
  type: string
  brand: string
  level: string
  learningFormats: string[]
  title: string
  speaker: string
  speakerIntro?: string
  speakerImagePath: string | null
  productsUsed?: string | null
  areasCovered?: string
  description?: string
  backgroundImagePath: string | null
  location: string | null
  scheduledAt: string | null
  endsAt: string | null
  price: number
  creditScore: number
  maxEnrollees: number
  maxObservers: number
  observerPrice: number
  status: TrainingStatus
  createdAt: string
  enrolleeCount?: number
  observerCount?: number
  heldSeatCount?: number
  availableSlots?: number
  _count?: { enrollments: number; applications: number }
}

export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'PARTIALLY_REFUNDED' | 'REFUNDED' | 'FAILED'
export type AttendanceStatus = 'PENDING' | 'COMPLETED' | 'NO_SHOW'
export type EnrollmentStatus = 'ACTIVE' | 'CANCELLED' | 'RESCHEDULED'
export type RequestStatus = 'PENDING' | 'PAYMENT_REQUIRED' | 'APPROVED' | 'DECLINED' | 'CANCELLED'

export interface ChangeRequest {
  id: string
  type: 'CANCELLATION' | 'RESCHEDULE'
  status: RequestStatus
  reason: string
  emergencyDetails: string | null
  supportingDocumentPath: string | null
  feeAmount: number
  refundAmount: number | null
  penaltyAmount: number | null
  adminNote: string | null
  createdAt: string
  reviewedAt: string | null
  requestedTraining: { id: string; title: string; scheduledAt: string | null; endsAt: string | null } | null
}

export interface Enrollment {
  id: string
  userId: string
  type: 'ENROLLEE' | 'OBSERVER'
  paymentStatus: PaymentStatus
  paidAmount: number | null
  paidAt: string | null
  attendanceStatus: AttendanceStatus
  status: EnrollmentStatus
  creditAmount: number
  creditIssuedAt: string | null
  completedAt: string | null
  noShowFeeAmount: number | null
  noShowFeeStatus: PaymentStatus | null
  enrolledAt: string
  user: { id: string; fullName: string; email: string; phoneNumber: string | null }
  salesRep: { id: string; fullName: string } | null
  changeRequests: ChangeRequest[]
}

export interface TrainingDocument {
  id: string
  fileName: string
  filePath: string
  fileSize: number
  mimeType: string
  createdAt: string
}

export interface TrainingFolder {
  id: string
  name: string
  parentId: string | null
  files: TrainingDocument[]
  children?: TrainingFolder[]
  createdAt: string
}

export const ATTENDANCE: Record<AttendanceStatus, { label: string; tone: PillTone }> = {
  PENDING: { label: 'Not marked', tone: 'neutral' },
  COMPLETED: { label: 'Completed', tone: 'done' },
  NO_SHOW: { label: 'No-show', tone: 'stopped' },
}

export const REQUEST_STATUS: Record<RequestStatus, { label: string; tone: PillTone }> = {
  PENDING: { label: 'Waiting for review', tone: 'waiting' },
  PAYMENT_REQUIRED: { label: 'Fee unpaid', tone: 'waiting' },
  APPROVED: { label: 'Approved', tone: 'done' },
  DECLINED: { label: 'Declined', tone: 'stopped' },
  CANCELLED: { label: 'Withdrawn', tone: 'neutral' },
}

/** The training's last session; single-day trainings end when they start. */
export function finalSession(training: Pick<Training, 'scheduledAt' | 'endsAt'>) {
  const value = training.endsAt ?? training.scheduledAt
  return value ? new Date(value) : null
}

export function isPast(training: Pick<Training, 'scheduledAt' | 'endsAt'>) {
  const end = finalSession(training)
  return !!end && end.getTime() <= Date.now()
}

export function formatSchedule(training: Pick<Training, 'scheduledAt' | 'endsAt'>) {
  if (!training.scheduledAt) return 'Date not set'
  const start = new Date(training.scheduledAt)
  const day = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  const time = (d: Date) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  const end = training.endsAt ? new Date(training.endsAt) : null
  if (!end || end.getTime() === start.getTime()) return `${day(start)} · ${time(start)}`
  if (end.toDateString() === start.toDateString()) return `${day(start)} · ${time(start)}–${time(end)}`
  return `${day(start)} – ${day(end)}`
}

export function formatUsd(value: number | null | undefined) {
  if (value == null) return '—'
  return value.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: value % 1 ? 2 : 0 })
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** Calls the API and returns `data`, turning `{ success: false }` and validation `errors` into one message. */
export async function trainingRequest<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  const isForm = init.body instanceof FormData
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { ...authHeaders(token, !!init.body && !isForm), ...(init.headers ?? {}) },
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || !json.success) {
    const detail = Array.isArray(json.errors) && json.errors.length ? `: ${json.errors.join('; ')}` : ''
    throw new Error(`${json.message || 'Request failed'}${detail}`)
  }
  // Some actions (cancel, delete) reply with only a message.
  return (json.data ?? { message: json.message }) as T
}
