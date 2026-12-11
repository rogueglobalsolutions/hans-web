/** A delivery address as checkout uses it. */
export interface AddressFields {
  address1: string
  address2: string
  city: string
  state: string
  zipCode: string
  country: string
}

/** An extra address the customer saved (the sign-up address is not one of these). */
export interface SavedAddress {
  id: string
  label: string | null
  address1: string
  address2: string | null
  city: string
  state: string
  zipCode: string
  country: string
}

export const emptyAddress: AddressFields = { address1: '', address2: '', city: '', state: '', zipCode: '', country: '' }

export function toFields(a: SavedAddress): AddressFields {
  return { address1: a.address1, address2: a.address2 ?? '', city: a.city, state: a.state, zipCode: a.zipCode, country: a.country }
}

export function isComplete(a: AddressFields | null | undefined): a is AddressFields {
  return !!(a && a.address1.trim() && a.city.trim() && a.state.trim() && a.zipCode.trim() && a.country.trim())
}

/** "City, ST 12345" for one-line summaries. */
export function cityLine(a: Pick<AddressFields, 'city' | 'state' | 'zipCode'>): string {
  return `${a.city}, ${a.state} ${a.zipCode}`.trim()
}

/** Most addresses one customer can save; the backend enforces the same limit. */
export const MAX_SAVED_ADDRESSES = 10
