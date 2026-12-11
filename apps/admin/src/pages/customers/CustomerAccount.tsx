import { useState } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog'
import { formatMoney } from '../../lib/sales'
import { formatDateTime } from '../verifications/utils'
import { isE164, isEmail, normalizePhone, sendJson } from '../settings/utils'

/** `/admin/commerce/customers/:id/account`: what an admin can change on a customer. */
export interface CustomerAccount {
  id: string
  fullName: string
  email: string
  phoneNumber: string
  role: 'USER' | 'MED'
  accountStatus: 'ACTIVE' | 'PENDING_VERIFICATION' | 'REJECTED' | 'SUSPENDED'
  address: string | null
  city: string | null
  stateProvince: string | null
  zipCode: string | null
  country: string | null
  practiceName: string | null
  medicalLicenseNumber: string | null
  credits: {
    balance: number
    nextExpirationAt: string | null
    transactions: { id: string; type: string; amount: number; description: string; createdAt: string }[]
  }
}

const API = '/api/admin/commerce/customers'

const ROLE_NAME: Record<CustomerAccount['role'], string> = {
  USER: 'Customer',
  MED: 'Medical professional',
}

const EMPTY = {
  fullName: '',
  email: '',
  phoneNumber: '',
  role: 'USER' as CustomerAccount['role'],
  address: '',
  city: '',
  stateProvince: '',
  zipCode: '',
  country: '',
  practiceName: '',
  medicalLicenseNumber: '',
}
type FormState = typeof EMPTY
type TextKey = Exclude<keyof FormState, 'role'>

function formFrom(account: CustomerAccount): FormState {
  return {
    fullName: account.fullName,
    email: account.email,
    phoneNumber: account.phoneNumber,
    role: account.role,
    address: account.address ?? '',
    city: account.city ?? '',
    stateProvince: account.stateProvince ?? '',
    zipCode: account.zipCode ?? '',
    country: account.country ?? '',
    practiceName: account.practiceName ?? '',
    medicalLicenseNumber: account.medicalLicenseNumber ?? '',
  }
}

/** Checks the identity fields; returns an error message or the cleaned values. */
function checkIdentity(form: FormState, original?: CustomerAccount) {
  const fullName = form.fullName.trim()
  const email = form.email.trim().toLowerCase()
  const phoneNumber = normalizePhone(form.phoneNumber)
  if (!fullName) return { error: 'Enter their full name.' }
  if (!isEmail(email)) return { error: 'Enter a valid email address.' }
  // Older accounts may hold a phone in another format; only a changed number is checked.
  if (phoneNumber !== original?.phoneNumber && !isE164(phoneNumber)) {
    return { error: 'Enter the phone number with its country code, e.g. +1 555 123 4567.' }
  }
  return { fullName, email, phoneNumber }
}

function Field({
  id,
  label,
  value,
  onChange,
  type = 'text',
  hint,
  placeholder,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
  hint?: string
  placeholder?: string
}) {
  return (
    <div className="dialog-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        autoComplete="off"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && <p className="dialog-hint">{hint}</p>}
    </div>
  )
}

/** The fields shared by the add and edit dialogs. */
function CustomerFields({ form, setForm, prefix }: { form: FormState; setForm: (f: FormState) => void; prefix: string }) {
  const bind = (key: TextKey) => ({
    id: `${prefix}-${key}`,
    value: form[key],
    onChange: (value: string) => setForm({ ...form, [key]: value }),
  })
  return (
    <>
      <Field label="Full name" {...bind('fullName')} />
      <div className="dialog-field-row">
        <Field label="Email" type="email" {...bind('email')} />
        <Field label="Phone" type="tel" placeholder="+1 555 123 4567" {...bind('phoneNumber')} />
      </div>
      <Field label="Street address" {...bind('address')} />
      <div className="dialog-field-row">
        <Field label="City" {...bind('city')} />
        <Field label="State" {...bind('stateProvince')} />
      </div>
      <div className="dialog-field-row">
        <Field label="ZIP code" {...bind('zipCode')} />
        <Field label="Country" {...bind('country')} />
      </div>
      {form.role === 'MED' && (
        <div className="dialog-field-row">
          <Field label="Practice name" {...bind('practiceName')} />
          <Field label="License number" {...bind('medicalLicenseNumber')} />
        </div>
      )}
    </>
  )
}

function bodyFrom(form: FormState, identity: { fullName: string; email: string; phoneNumber: string }) {
  return {
    ...identity,
    address: form.address,
    city: form.city,
    stateProvince: form.stateProvince,
    zipCode: form.zipCode,
    country: form.country,
    ...(form.role === 'MED' ? { practiceName: form.practiceName, medicalLicenseNumber: form.medicalLicenseNumber } : {}),
  }
}

/** "Add customer" on the Customers list. */
export function AddCustomerDialog({
  token,
  onClose,
  onCreated,
}: {
  token: string
  onClose: () => void
  onCreated: (id: string) => void
}) {
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function create() {
    const identity = checkIdentity(form)
    if ('error' in identity) return setError(identity.error ?? '')
    setBusy(true)
    setError('')
    try {
      const account = await sendJson<CustomerAccount>('POST', API, token, { ...bodyFrom(form, identity), role: form.role })
      onCreated(account.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the customer')
      setBusy(false)
    }
  }

  return (
    <ConfirmDialog
      title="Add a customer"
      confirmLabel="Create customer"
      busyLabel="Creating…"
      busy={busy}
      error={error}
      onConfirm={create}
      onClose={onClose}
    >
      <div className="dialog-field">
        <label htmlFor="new-customer-role">Account type</label>
        <select
          id="new-customer-role"
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value as FormState['role'] })}
        >
          <option value="USER">{ROLE_NAME.USER}</option>
          <option value="MED">{ROLE_NAME.MED}</option>
        </select>
        {form.role === 'MED' && (
          <p className="dialog-hint">The account starts in Verifications for you to approve.</p>
        )}
      </div>
      <CustomerFields form={form} setForm={setForm} prefix="new-customer" />
      <p className="dialog-hint">
        No password is set. They sign in by choosing “Forgot password” with this email in the app or the web store.
      </p>
    </ConfirmDialog>
  )
}

type Dialog = 'edit' | 'role' | 'suspend' | 'reactivate' | null

/** Edit, change role, and suspend or reactivate, for the customer detail header. */
export function CustomerActions({
  token,
  account,
  onChange,
}: {
  token: string
  account: CustomerAccount
  onChange: (account: CustomerAccount) => void
}) {
  const [dialog, setDialog] = useState<Dialog>(null)
  const [form, setForm] = useState(() => formFrom(account))
  const [role, setRole] = useState(account.role)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const suspended = account.accountStatus === 'SUSPENDED'

  function open(next: Exclude<Dialog, null>) {
    setForm(formFrom(account))
    setRole(account.role)
    setError('')
    setDialog(next)
  }

  async function run(request: () => Promise<CustomerAccount>) {
    setBusy(true)
    setError('')
    try {
      onChange(await request())
      setDialog(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed')
    } finally {
      setBusy(false)
    }
  }

  function save() {
    const identity = checkIdentity(form, account)
    if ('error' in identity) return setError(identity.error ?? '')
    run(() => sendJson('PATCH', `${API}/${account.id}`, token, bodyFrom(form, identity)))
  }

  const close = () => setDialog(null)

  return (
    <div className="customer-header-actions">
      <button type="button" className="dash-filter-btn" onClick={() => open('edit')}>
        Edit details
      </button>
      <button type="button" className="dash-filter-btn" onClick={() => open('role')}>
        Change account type
      </button>
      {suspended ? (
        <button type="button" className="dash-filter-btn" onClick={() => open('reactivate')}>
          Reactivate
        </button>
      ) : (
        <button type="button" className="dash-filter-btn dash-filter-btn-danger" onClick={() => open('suspend')}>
          Suspend
        </button>
      )}

      {dialog === 'edit' && (
        <ConfirmDialog
          title="Edit customer"
          confirmLabel="Save changes"
          busyLabel="Saving…"
          busy={busy}
          error={error}
          onConfirm={save}
          onClose={close}
        >
          <CustomerFields form={form} setForm={setForm} prefix="edit-customer" />
          <p className="dialog-hint">A new email becomes the one they sign in with.</p>
        </ConfirmDialog>
      )}

      {dialog === 'role' && (
        <ConfirmDialog
          title="Change account type"
          confirmLabel="Change type"
          busyLabel="Changing…"
          busy={busy}
          error={error}
          onConfirm={() =>
            role === account.role
              ? close()
              : run(() => sendJson('PATCH', `${API}/${account.id}/role`, token, { role }))
          }
          onClose={close}
        >
          <div className="dialog-field">
            <label htmlFor="customer-role">Account type</label>
            <select id="customer-role" value={role} onChange={(e) => setRole(e.target.value as CustomerAccount['role'])}>
              <option value="USER">{ROLE_NAME.USER}</option>
              <option value="MED">{ROLE_NAME.MED}</option>
            </select>
          </div>
          {role !== account.role && (
            <p className="dialog-hint">
              {role === 'MED'
                ? 'They go to Verifications for review, unless you approved them before.'
                : 'They lose medical professional access straight away. Their orders and credits stay.'}
            </p>
          )}
          <p className="dialog-hint">Sales reps and admins are managed in Settings.</p>
        </ConfirmDialog>
      )}

      {dialog === 'suspend' && (
        <ConfirmDialog
          title={`Suspend ${account.fullName}?`}
          confirmLabel="Suspend account"
          busyLabel="Suspending…"
          danger
          busy={busy}
          error={error}
          onConfirm={() => run(() => sendJson('POST', `${API}/${account.id}/suspend`, token))}
          onClose={close}
        >
          <p>
            They are signed out of the app and the web store at once and cannot sign in until you reactivate them.
            Their orders, trainings and credits stay as they are.
          </p>
        </ConfirmDialog>
      )}

      {dialog === 'reactivate' && (
        <ConfirmDialog
          title={`Reactivate ${account.fullName}?`}
          confirmLabel="Reactivate"
          busyLabel="Reactivating…"
          busy={busy}
          error={error}
          onConfirm={() => run(() => sendJson('POST', `${API}/${account.id}/reactivate`, token))}
          onClose={close}
        >
          <p>They can sign in again, with the same status they had before the suspension.</p>
        </ConfirmDialog>
      )}
    </div>
  )
}

const CREDIT_TYPE: Record<string, { label: string; sign: 1 | -1 }> = {
  EARNED: { label: 'Training credit', sign: 1 },
  RESTORED: { label: 'Returned from a refund', sign: 1 },
  SPENT: { label: 'Used on an order', sign: -1 },
  EXPIRED: { label: 'Expired', sign: -1 },
  ADMIN_ADDED: { label: 'Added by admin', sign: 1 },
  ADMIN_REMOVED: { label: 'Removed by admin', sign: -1 },
}

const HISTORY_ROWS = 8

/** Store credit balance, recent history, and a manual add/remove. */
export function CreditsCard({
  token,
  account,
  onChange,
}: {
  token: string
  account: CustomerAccount
  onChange: (account: CustomerAccount) => void
}) {
  const [open, setOpen] = useState(false)
  const [direction, setDirection] = useState<'add' | 'remove'>('add')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [tomorrow, setTomorrow] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { balance, nextExpirationAt, transactions } = account.credits

  function start() {
    setDirection('add')
    setAmount('')
    setReason('')
    setExpiresAt('')
    setError('')
    // The earliest expiry is tomorrow, as a local calendar date.
    const next = new Date()
    next.setDate(next.getDate() + 1)
    setTomorrow(
      `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`,
    )
    setOpen(true)
  }

  async function submit() {
    const value = Number(amount)
    if (!Number.isInteger(value) || value <= 0) return setError('Enter a whole-dollar amount, like 25.')
    if (direction === 'remove' && value > balance) {
      return setError(`They have ${formatMoney(balance)} of credit; you can remove up to that.`)
    }
    if (!reason.trim()) return setError('Give a reason. It is saved in their credit history.')
    setBusy(true)
    setError('')
    try {
      const next = await sendJson<CustomerAccount>('POST', `${API}/${account.id}/credits`, token, {
        amount: direction === 'add' ? value : -value,
        reason: reason.trim(),
        ...(direction === 'add' && expiresAt ? { expiresAt } : {}),
      })
      onChange(next)
      setOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not adjust credits')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="products-card orders-detail-card">
      <div className="customer-card-head">
        <h2>Store credit</h2>
        <button type="button" className="dash-filter-btn" onClick={start}>
          Adjust credit
        </button>
      </div>
      <p className="customer-credit-balance">{formatMoney(balance)}</p>
      <p className="orders-hint">
        {nextExpirationAt ? `Some expires ${formatDateTime(nextExpirationAt)}` : balance > 0 ? 'No expiry date' : 'No credit right now'}
      </p>

      {transactions.length > 0 && (
        <ul className="customer-credit-history">
          {transactions.slice(0, HISTORY_ROWS).map((t) => {
            const type = CREDIT_TYPE[t.type] ?? { label: t.type, sign: 1 }
            return (
              <li key={t.id}>
                <span className="customer-credit-what">
                  <span className="customer-strong">{type.label}</span>
                  <span className="orders-hint">
                    {t.description} · {formatDateTime(t.createdAt)}
                  </span>
                </span>
                <span className={type.sign > 0 ? 'customer-credit-in' : 'customer-credit-out'}>
                  {type.sign > 0 ? '+' : '−'}
                  {formatMoney(t.amount)}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      {open && (
        <ConfirmDialog
          title="Adjust store credit"
          confirmLabel={direction === 'add' ? 'Add credit' : 'Remove credit'}
          busyLabel="Saving…"
          danger={direction === 'remove'}
          busy={busy}
          error={error}
          onConfirm={submit}
          onClose={() => setOpen(false)}
        >
          <div className="dialog-field">
            <label htmlFor="credit-direction">Change</label>
            <select
              id="credit-direction"
              value={direction}
              onChange={(e) => setDirection(e.target.value as 'add' | 'remove')}
            >
              <option value="add">Add credit</option>
              <option value="remove" disabled={balance <= 0}>
                Remove credit
              </option>
            </select>
          </div>
          <div className="dialog-field-row">
            <Field
              id="credit-amount"
              label="Amount (USD)"
              type="number"
              value={amount}
              onChange={setAmount}
              hint={`Balance now: ${formatMoney(balance)}`}
            />
            {direction === 'add' && (
              <div className="dialog-field">
                <label htmlFor="credit-expires">Expires (optional)</label>
                <input id="credit-expires" type="date" min={tomorrow} value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
                <p className="dialog-hint">Usable through the end of that day.</p>
              </div>
            )}
          </div>
          <Field
            id="credit-reason"
            label="Reason"
            value={reason}
            onChange={setReason}
            hint="Saved with the change in their credit history."
          />
          <p className="dialog-hint">Credit pays for credit-eligible products only, never shipping.</p>
        </ConfirmDialog>
      )}
    </section>
  )
}
