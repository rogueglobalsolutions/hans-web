'use client'

import type { AddressFields } from '@/lib/addresses'

export const addressField =
  'h-11 w-full rounded-[10px] border border-rule-strong bg-plate px-3.5 text-[14px] text-ink outline-none placeholder:text-ink-4 focus:border-navy focus:shadow-[0_0_0_3px_var(--color-navy-tint)]'
const caption = 'mb-1 block text-[11.5px] font-medium text-ink-2'

/** The address inputs shared by checkout and the address book. Controlled. */
export function AddressFieldset({
  value,
  onChange,
  idPrefix,
}: {
  value: AddressFields
  onChange: (next: AddressFields) => void
  idPrefix: string
}) {
  const set = (name: keyof AddressFields) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...value, [name]: e.target.value })
  const row = (name: keyof AddressFields, text: string, autoComplete: string, opts: { wide?: boolean; required?: boolean } = {}) => (
    <label htmlFor={`${idPrefix}-${name}`} className={opts.wide ? 'sm:col-span-2' : undefined}>
      <span className={caption}>{text}</span>
      <input
        id={`${idPrefix}-${name}`}
        required={opts.required ?? true}
        className={addressField}
        autoComplete={autoComplete}
        value={value[name]}
        onChange={set(name)}
      />
    </label>
  )
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {row('address1', 'Address', 'address-line1', { wide: true })}
      {row('address2', 'Suite, unit (optional)', 'address-line2', { wide: true, required: false })}
      {row('city', 'City', 'address-level2')}
      {row('state', 'State', 'address-level1')}
      {row('zipCode', 'ZIP code', 'postal-code')}
      {row('country', 'Country', 'country')}
    </div>
  )
}

/** The address as a few short lines. */
export function AddressLines({ a, className = '' }: { a: AddressFields | { address1: string; address2: string | null; city: string; state: string; zipCode: string; country: string }; className?: string }) {
  return (
    <span className={`block text-[12.5px] leading-relaxed text-ink-2 ${className}`}>
      {a.address1}
      {a.address2 ? `, ${a.address2}` : ''}
      <br />
      {a.city}, {a.state} {a.zipCode} · {a.country}
    </span>
  )
}
