'use client'

import Link from 'next/link'
import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode } from 'react'
import { register, type AccountType, type RegisterState } from '@/app/actions/auth'
import { loadCities, loadStates, type Place } from '@/app/actions/verification'
import { IconLock, IconMail, IconUser } from '@/components/icons'
import { authField, authIcon, delay } from '@/lib/auth-ui'
import type { Country } from '@/lib/locations'

const MED_TITLES = ['MD', 'DO', 'NP', 'PA', 'RN', 'APRN', 'DNP', 'Other']

/** Fields without a leading icon. */
const plain = authField.replace('pl-11', 'pl-4')
const select = `${plain} select-chevron pr-10`

export function RegisterForm({ countries }: { countries: Country[] }) {
  const [state, action, pending] = useActionState<RegisterState, FormData>(register, {})
  const [role, setRole] = useState<AccountType>('USER')
  const [attempt, setAttempt] = useState(0)
  const isMed = role === 'MED'
  const err = (name: string) => state.fields?.[name]

  return (
    <form
      noValidate
      // Submitting through a transition keeps every typed value when the server sends errors back.
      onSubmit={(e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        setAttempt((n) => n + 1)
        startTransition(() => action(data))
      }}
      className="flex flex-col gap-7"
    >
      <input type="hidden" name="role" value={role} />
      <RoleToggle role={role} onChange={setRole} />

      <Section title="Your details" d={300}>
        <Field label="Full name" error={err('fullName')} icon={<IconUser width={18} height={18} className={authIcon} />}>
          <input name="fullName" autoComplete="name" required placeholder="Enter your full name" className={authField} />
        </Field>
        <Field label="Email" error={err('email')} icon={<IconMail width={18} height={18} className={authIcon} />}>
          <input name="email" type="email" autoComplete="email" required placeholder="Enter your email" className={authField} />
        </Field>
        <PhoneField label="Phone number" name="phoneNumber" countries={countries} error={err('phoneNumber')} />
        <Location
          countries={countries}
          names={{ country: 'country', state: 'stateProvince', city: 'city' }}
          errors={{ country: err('country'), state: err('stateProvince'), city: err('city') }}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Zip code" error={err('zipCode')}>
            <input name="zipCode" autoComplete="postal-code" required placeholder="Zip code" className={plain} />
          </Field>
          <Field label="Address" error={err('address')}>
            <input name="address" autoComplete="street-address" required placeholder="Street address" className={plain} />
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <PasswordField name="password" label="Password" error={err('password')} placeholder="At least 8 characters" />
          <PasswordField name="confirmPassword" label="Confirm password" error={err('confirmPassword')} placeholder="Type it again" />
        </div>
      </Section>

      {isMed && (
        <>
          <Section title="Medical director" d={0}>
            <Field label="Medical director full name" error={err('medDirectorFullName')}>
              <input name="medDirectorFullName" required placeholder="Full name" className={plain} />
            </Field>
            <TitleField error={err('medDirectorTitle')} otherError={err('medDirectorTitleOther')} />
          </Section>

          <Section title="Practice" d={60}>
            <Field label="Practice name" error={err('practiceName')}>
              <input name="practiceName" autoComplete="organization" required placeholder="Practice name" className={plain} />
            </Field>
            <Field label="Address line 1" error={err('practiceAddressLine1')}>
              <input name="practiceAddressLine1" autoComplete="address-line1" required placeholder="Street address" className={plain} />
            </Field>
            <Field label="Address line 2" error={err('practiceAddressLine2')}>
              <input name="practiceAddressLine2" autoComplete="address-line2" required placeholder="Suite, unit, floor" className={plain} />
            </Field>
            <Location
              countries={countries}
              names={{ country: 'practiceCountry', state: 'practiceState', city: 'practiceCity' }}
              errors={{ country: err('practiceCountry'), state: err('practiceState'), city: err('practiceCity') }}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Zip code" error={err('practiceZipCode')}>
                <input name="practiceZipCode" required placeholder="Zip code" className={plain} />
              </Field>
              <PhoneField label="Practice phone" name="practicePhone" countries={countries} error={err('practicePhone')} />
            </div>
            <ExistingCustomer error={err('isExistingCustomer')} />
          </Section>

          <div className="rise flex flex-col gap-3" style={delay(120)}>
            <Check name="subscribedToUpdates">Send me updates and special promotions</Check>
            <Check name="agreedToTerms" error={err('agreedToTerms')}>
              I agree to the{' '}
              <Link href="/terms" target="_blank" className="font-semibold text-navy underline decoration-navy/30 underline-offset-4 hover:decoration-navy">
                Terms of Service
              </Link>
            </Check>
          </div>
        </>
      )}

      {state.error && (
        <p key={attempt} role="alert" className="shake rounded-[12px] bg-crimson-tint px-4 py-3 text-[12.5px] text-crimson-deep">
          {state.error}
        </p>
      )}

      <div className="rise flex flex-col gap-3" style={delay(isMed ? 160 : 420)}>
        <button type="submit" disabled={pending} className="btn btn-primary btn-sheen h-[52px] w-full text-[14px] disabled:opacity-70">
          {pending ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Creating your account…
            </>
          ) : (
            <>
              {isMed ? 'Continue to verification' : 'Create account'}
            </>
          )}
        </button>
        {isMed && (
          <p className="text-center text-[12.5px] text-ink-3">
            Next, you add your license number and a photo of your ID. Our team reviews them before you can order.
          </p>
        )}
      </div>
    </form>
  )
}

/* ─── Pieces ─── */

function RoleToggle({ role, onChange }: { role: AccountType; onChange: (r: AccountType) => void }) {
  const options: { value: AccountType; label: string }[] = [
    { value: 'USER', label: 'General user' },
    { value: 'MED', label: 'Medical professional' },
  ]
  return (
    <div style={delay(240)} className="rise">
      <div role="radiogroup" aria-label="Account type" className="relative grid grid-cols-2 rounded-full bg-[#eef1f6] p-1">
        {/* The navy pill slides under the chosen option. */}
        <span
          aria-hidden
          className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-navy shadow-[0_4px_14px_rgb(20_40_90/0.25)] transition-transform duration-300 ease-[var(--ease-out-expo)]"
          style={{ transform: role === 'MED' ? 'translateX(100%)' : 'none' }}
        />
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={role === o.value}
            onClick={() => onChange(o.value)}
            className={`relative z-10 h-11 rounded-full text-[13.5px] font-semibold transition-colors duration-200 ${
              role === o.value ? 'text-white' : 'text-ink-3 hover:text-navy'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function Section({ title, d, children }: { title: string; d: number; children: ReactNode }) {
  return (
    <fieldset style={delay(d)} className="rise flex min-w-0 flex-col gap-5">
      <legend className="mb-5 flex w-full items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-3">
        {title}
        <span aria-hidden className="h-px flex-1 bg-rule" />
      </legend>
      {children}
    </fieldset>
  )
}

function Field({
  label,
  error,
  icon,
  children,
}: {
  label: string
  error?: string
  icon?: ReactNode
  children: ReactNode
}) {
  return (
    <label className="flex min-w-0 flex-col gap-2">
      <span className="text-[12.5px] font-semibold text-ink-2">{label}</span>
      <span className={`auth-field relative block ${error ? '[&_input]:border-crimson [&_select]:border-crimson' : ''}`}>
        {icon}
        {children}
      </span>
      {error && <span className="tick text-[12px] text-crimson-deep">{error}</span>}
    </label>
  )
}

function PasswordField({ name, label, error, placeholder }: { name: string; label: string; error?: string; placeholder: string }) {
  const [shown, setShown] = useState(false)
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={`reg-${name}`} className="text-[12.5px] font-semibold text-ink-2">
        {label}
      </label>
      <div className={`auth-field relative ${error ? '[&_input]:border-crimson' : ''}`}>
        <IconLock width={18} height={18} className={authIcon} />
        <input
          id={`reg-${name}`}
          name={name}
          type={shown ? 'text' : 'password'}
          autoComplete="new-password"
          minLength={8}
          required
          placeholder={placeholder}
          className={`${authField} pr-12`}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? 'Hide password' : 'Show password'}
          aria-pressed={shown}
          className="absolute inset-y-2 right-2 flex w-9 items-center justify-center rounded-[10px] text-ink-3 transition-colors hover:bg-navy-wash hover:text-navy"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
            {shown ? <path d="M3 3l18 18" /> : <circle cx="12" cy="12" r="3" />}
          </svg>
        </button>
      </div>
      {error && <span className="tick text-[12px] text-crimson-deep">{error}</span>}
    </div>
  )
}

/** Country calling code plus the number; the action joins them into +<code><digits>. */
function PhoneField({ label, name, countries, error }: { label: string; name: string; countries: Country[]; error?: string }) {
  const withCodes = countries.filter((c) => c.phoneCode)
  const [country, setCountry] = useState(withCodes.some((c) => c.code === 'US') ? 'US' : (withCodes[0]?.code ?? ''))
  const dial = withCodes.find((c) => c.code === country)?.phoneCode ?? '1'
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={`reg-${name}`} className="text-[12.5px] font-semibold text-ink-2">
        {label}
      </label>
      <div className={`flex gap-2 ${error ? '[&_input]:border-crimson' : ''}`}>
        <input type="hidden" name={`${name.replace(/Number$/, '')}Dial`} value={dial} />
        <div className="w-[124px] shrink-0">
          {withCodes.length > 0 ? (
            <CountryCodePicker label={label} countries={withCodes} value={country} onChange={setCountry} />
          ) : (
            <span className={`${plain} flex items-center`}>+1</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <input id={`reg-${name}`} name={name} type="tel" autoComplete="tel-national" required placeholder="Phone number" className={plain} />
        </div>
      </div>
      {error && <span className="tick text-[12px] text-crimson-deep">{error}</span>}
    </div>
  )
}

/** A country's flag, from the local SVG set in public/flags (flag emoji do not render on Windows). */
function Flag({ code, className = '' }: { code: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny local SVGs; next/image adds nothing here
    <img
      src={`/flags/${code}.svg`}
      alt=""
      width={20}
      height={14}
      loading="lazy"
      onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
      className={`h-[14px] w-5 shrink-0 rounded-[2px] object-cover shadow-[0_0_0_1px_rgb(14_26_51/0.12)] ${className}`}
    />
  )
}

/**
 * Calling-code picker: shows the flag and code; opens a searchable list of every country. Works
 * by keyboard (arrows, Enter, Escape) and closes when the pointer goes down outside it.
 */
function CountryCodePicker({
  label,
  countries,
  value,
  onChange,
}: {
  label: string
  countries: Country[]
  value: string
  onChange: (code: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const current = countries.find((c) => c.code === value)

  const q = query.trim().toLowerCase().replace(/^\+/, '')
  const shown = q
    ? countries.filter((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q || c.phoneCode?.startsWith(q))
    : countries

  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])

  function show() {
    setQuery('')
    setActive(Math.max(0, countries.findIndex((c) => c.code === value)))
    setOpen(true)
  }

  function pick(code: string) {
    onChange(code)
    setOpen(false)
  }

  function move(step: number) {
    setActive((i) => {
      const next = Math.min(shown.length - 1, Math.max(0, i + step))
      list.current?.children[next]?.scrollIntoView({ block: 'nearest' })
      return next
    })
  }

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label={`${label} country code: ${current?.name ?? ''} +${current?.phoneCode ?? ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : show())}
        className={`${plain} select-chevron flex items-center gap-2 pr-9 text-left`}
      >
        {current && <Flag code={current.code} />}
        <span className="tabular-nums">+{current?.phoneCode}</span>
      </button>

      {open && (
        <div className="suggest-panel absolute left-0 top-full z-30 mt-2 w-[min(320px,calc(100vw-48px))] overflow-hidden rounded-[16px] border border-card-border bg-plate shadow-[var(--shadow-lift)]">
          <div className="border-b border-rule p-2">
            <input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setActive(0)
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') (e.preventDefault(), move(1))
                else if (e.key === 'ArrowUp') (e.preventDefault(), move(-1))
                else if (e.key === 'Enter') {
                  e.preventDefault()
                  if (shown[active]) pick(shown[active].code)
                } else if (e.key === 'Escape') {
                  e.preventDefault()
                  setOpen(false)
                }
              }}
              placeholder="Search country or code"
              aria-label="Search country or calling code"
              className="h-10 w-full rounded-[10px] bg-[#f3f5f9] px-3 text-[13.5px] text-ink outline-none placeholder:text-ink-4 focus:bg-[#eef1f6]"
            />
          </div>
          <ul ref={list} role="listbox" aria-label={`${label} country code`} className="max-h-72 overflow-y-auto overscroll-contain p-1.5">
            {shown.map((c, i) => (
              <li
                key={c.code}
                role="option"
                aria-selected={c.code === value}
                onPointerMove={() => setActive(i)}
                onClick={() => pick(c.code)}
                className={`flex cursor-pointer items-center gap-3 rounded-[10px] px-2.5 py-2 text-[13.5px] ${
                  i === active ? 'bg-navy-wash text-navy' : 'text-ink-2'
                } ${c.code === value ? 'font-semibold' : ''}`}
              >
                <Flag code={c.code} />
                <span className="min-w-0 flex-1 truncate">{c.name}</span>
                <span className="tabular-nums text-ink-3">+{c.phoneCode}</span>
              </li>
            ))}
            {!shown.length && <li className="px-3 py-6 text-center text-[13px] text-ink-3">No country matches “{query}”.</li>}
          </ul>
        </div>
      )}
    </div>
  )
}

/**
 * Country, then state and city. The lists load from the backend as the visitor narrows down;
 * where a country has no list, the field becomes plain text, as in the app.
 */
function Location({
  countries,
  names,
  errors,
}: {
  countries: Country[]
  names: { country: string; state: string; city: string }
  errors: { country?: string; state?: string; city?: string }
}) {
  const [countryCode, setCountryCode] = useState('')
  const [stateCode, setStateCode] = useState('')
  // Each list remembers which choice it was loaded for, so a slow answer for an old choice is ignored.
  const [stateList, setStateList] = useState<{ for: string; list: Place[] } | null>(null)
  const [cityList, setCityList] = useState<{ for: string; list: Place[] } | null>(null)

  function chooseCountry(code: string) {
    setCountryCode(code)
    setStateCode('')
    loadStates(code).then((list) => setStateList({ for: code, list }))
  }

  function chooseState(code: string) {
    setStateCode(code)
    const key = `${countryCode}/${code}`
    if (code) loadCities(countryCode, code).then((list) => setCityList({ for: key, list }))
  }

  const states = !countryCode ? [] : stateList?.for === countryCode ? stateList.list : null
  const cities = !stateCode ? [] : cityList?.for === `${countryCode}/${stateCode}` ? cityList.list : null

  const countryName = countries.find((c) => c.code === countryCode)?.name ?? ''
  const stateName = states?.find((s) => s.code === stateCode)?.name ?? ''

  return (
    <>
      <Field label="Country" error={errors.country}>
        {countries.length ? (
          <>
            <input type="hidden" name={names.country} value={countryName} />
            <select value={countryCode} onChange={(e) => chooseCountry(e.target.value)} required className={select}>
              <option value="" disabled>
                Choose a country
              </option>
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </>
        ) : (
          <input name={names.country} required placeholder="Country" className={plain} />
        )}
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="State / province" error={errors.state}>
          {states && states.length > 0 ? (
            <>
              <input type="hidden" name={names.state} value={stateName} />
              <select key={countryCode} value={stateCode} onChange={(e) => chooseState(e.target.value)} required className={`${select} tick`}>
                <option value="">Choose a state</option>
                {states.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <input
              key={`${countryCode}-text`}
              name={names.state}
              required
              disabled={!!countryCode && states === null}
              placeholder={countryCode && states === null ? 'Loading…' : 'State / province'}
              className={plain}
            />
          )}
        </Field>
        <Field label="City" error={errors.city}>
          {cities && cities.length > 0 ? (
            <select key={stateCode} name={names.city} defaultValue="" required className={`${select} tick`}>
              <option value="">Choose a city</option>
              {cities.map((c) => (
                <option key={c.code} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          ) : (
            <input
              key={`${stateCode}-text`}
              name={names.city}
              required
              disabled={!!stateCode && cities === null}
              placeholder={stateCode && cities === null ? 'Loading…' : 'City'}
              className={plain}
            />
          )}
        </Field>
      </div>
    </>
  )
}

function TitleField({ error, otherError }: { error?: string; otherError?: string }) {
  const [title, setTitle] = useState('')
  return (
    <>
      <Field label="Medical director title" error={error}>
        <select name="medDirectorTitle" value={title} onChange={(e) => setTitle(e.target.value)} required className={select}>
          <option value="" disabled>
            Choose a title
          </option>
          {MED_TITLES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </Field>
      {title === 'Other' && (
        <div className="rise">
          <Field label="Title" error={otherError}>
            <input name="medDirectorTitleOther" required autoFocus placeholder="Enter the title" className={plain} />
          </Field>
        </div>
      )}
    </>
  )
}

function ExistingCustomer({ error }: { error?: string }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-[12.5px] font-semibold text-ink-2">Are you an existing Hans Biomed customer?</legend>
      <div className="grid grid-cols-2 gap-3">
        {[
          ['yes', 'Yes'],
          ['no', 'No'],
        ].map(([value, label]) => (
          <label
            key={value}
            className={`flex h-12 cursor-pointer items-center justify-center rounded-[14px] border text-[13.5px] font-semibold transition-colors duration-200 has-[:checked]:border-navy has-[:checked]:bg-navy has-[:checked]:text-white has-[:focus-visible]:shadow-[0_0_0_4px_var(--color-navy-tint)] ${
              error ? 'border-crimson text-ink-2' : 'border-rule-strong text-ink-2 hover:border-ink-4'
            }`}
          >
            <input type="radio" name="isExistingCustomer" value={value} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
      {error && <span className="tick text-[12px] text-crimson-deep">{error}</span>}
    </fieldset>
  )
}

function Check({ name, error, children }: { name: string; error?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex cursor-pointer items-start gap-3 text-[13.5px] text-ink-2">
        <input
          type="checkbox"
          name={name}
          className={`mt-0.5 size-[18px] shrink-0 cursor-pointer rounded-[5px] accent-[var(--color-navy)] ${error ? 'outline outline-1 outline-crimson' : ''}`}
        />
        <span>{children}</span>
      </label>
      {error && <span className="tick pl-[30px] text-[12px] text-crimson-deep">{error}</span>}
    </div>
  )
}
