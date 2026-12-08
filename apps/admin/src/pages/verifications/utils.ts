// Verification types and helpers. Components live in the .tsx files next to this one.
import type { PillTone } from '../../components/Pill'

export type AccountStatus = 'ACTIVE' | 'PENDING_VERIFICATION' | 'REJECTED' | 'SUSPENDED'

/** A medical professional who has submitted verification documents. */
export interface VerificationListItem {
  id: string
  fullName: string
  email: string
  phoneNumber: string | null
  medicalLicenseNumber: string | null
  accountStatus: AccountStatus
  profilePicturePath?: string | null
  createdAt: string
}

export interface VerificationDetail {
  id: string
  fullName: string
  email: string
  phoneNumber: string | null
  medicalLicenseNumber: string | null
  idDocumentFrontPath: string | null
  idDocumentBackPath: string | null
  accountStatus: AccountStatus
  hasSubmittedVerification: boolean
  verificationNotes: string | null
  verifiedAt: string | null
  createdAt: string
  country: string | null
  city: string | null
  stateProvince: string | null
  zipCode: string | null
  address: string | null
  medDirectorFullName: string | null
  medDirectorTitle: string | null
  medDirectorTitleOther: string | null
  practiceName: string | null
  practiceAddressLine1: string | null
  practiceAddressLine2: string | null
  practiceCity: string | null
  practiceState: string | null
  practiceZipCode: string | null
  practicePhone: string | null
  isExistingCustomer: boolean | null
}

export const ACCOUNT_STATUS: Record<AccountStatus, { label: string; tone: PillTone }> = {
  PENDING_VERIFICATION: { label: 'Pending review', tone: 'waiting' },
  ACTIVE: { label: 'Approved', tone: 'done' },
  REJECTED: { label: 'Rejected', tone: 'stopped' },
  SUSPENDED: { label: 'Suspended', tone: 'stopped' },
}

export function formatDateTime(value: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}
