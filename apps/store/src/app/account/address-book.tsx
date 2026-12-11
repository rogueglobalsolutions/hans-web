'use client'

import { useState, useTransition } from 'react'
import { deleteAddress, saveAddress } from '@/app/actions/addresses'
import { AddressFieldset, AddressLines, addressField } from '@/components/AddressFieldset'
import { emptyAddress, isComplete, MAX_SAVED_ADDRESSES, toFields, type AddressFields, type SavedAddress } from '@/lib/addresses'

type Editing = { id: string | null; label: string; fields: AddressFields } | null

/**
 * The sign-up address (always the default at checkout) plus any extra delivery addresses the
 * customer saved. Extra addresses can be added, changed and removed here.
 */
export function AddressBook({ registered, saved }: { registered: AddressFields | null; saved: SavedAddress[] }) {
  const [editing, setEditing] = useState<Editing>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!editing) return
    if (!isComplete(editing.fields)) {
      setError('Fill in the address, city, state, ZIP code and country.')
      return
    }
    setError(null)
    start(async () => {
      const res = await saveAddress({ ...editing.fields, label: editing.label }, editing.id ?? undefined)
      if (res.ok) setEditing(null)
      else setError(res.error)
    })
  }

  function remove(id: string) {
    setError(null)
    start(async () => {
      const res = await deleteAddress(id)
      if (res.ok) setRemoving(null)
      else setError(res.error)
    })
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-[10px] border border-navy bg-navy-wash p-4">
        <p className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-ink">
          Registered address
          <span className="chip h-6 bg-navy px-2.5 text-[11px] text-white">Default</span>
        </p>
        {isComplete(registered) ? (
          <AddressLines a={registered} className="mt-1" />
        ) : (
          <p className="mt-1 text-[12.5px] text-ink-3">No address from your sign-up. Add one below to use at checkout.</p>
        )}
        <p className="mt-2 text-[11.5px] text-ink-3">The address you registered with. Checkout always starts with it.</p>
      </div>

      {saved.map((a) =>
        editing?.id === a.id ? null : (
          <div key={a.id} className="rounded-[10px] border border-rule p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-ink">{a.label || a.address1}</p>
                <AddressLines a={a} className="mt-1" />
              </div>
              {removing === a.id ? (
                <div className="flex items-center gap-2">
                  <span className="text-[12px] text-ink-2">Remove this address?</span>
                  <button type="button" disabled={pending} onClick={() => remove(a.id)} className="btn btn-sm border border-crimson bg-plate text-crimson-deep hover:bg-crimson-tint disabled:opacity-60">
                    {pending ? 'Removing…' : 'Remove'}
                  </button>
                  <button type="button" disabled={pending} onClick={() => setRemoving(null)} className="btn btn-sm border border-rule-strong bg-plate text-ink-2">
                    Keep
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null)
                      setRemoving(null)
                      setEditing({ id: a.id, label: a.label ?? '', fields: toFields(a) })
                    }}
                    className="btn btn-sm border border-rule-strong bg-plate text-ink-2 hover:border-navy hover:text-navy"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null)
                      setEditing(null)
                      setRemoving(a.id)
                    }}
                    className="btn btn-sm border border-rule-strong bg-plate text-ink-2 hover:border-crimson hover:text-crimson-deep"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>
        ),
      )}

      {editing ? (
        <form onSubmit={submit} noValidate className="rise flex flex-col gap-3 rounded-[10px] border border-navy p-4">
          <p className="text-[13px] font-semibold text-ink">{editing.id ? 'Edit address' : 'New address'}</p>
          <label htmlFor="book-label">
            <span className="mb-1 block text-[11.5px] font-medium text-ink-2">Name for this address (optional)</span>
            <input
              id="book-label"
              maxLength={60}
              placeholder="e.g. Second clinic"
              className={addressField}
              value={editing.label}
              onChange={(e) => setEditing({ ...editing, label: e.target.value })}
            />
          </label>
          <AddressFieldset idPrefix="book" value={editing.fields} onChange={(fields) => setEditing({ ...editing, fields })} />
          {error && (
            <p role="alert" className="rounded-[10px] bg-crimson-tint px-3.5 py-2.5 text-[12px] text-crimson-deep">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <button type="submit" disabled={pending} className="btn btn-primary disabled:opacity-60">
              {pending ? 'Saving…' : 'Save address'}
            </button>
            <button type="button" disabled={pending} onClick={() => setEditing(null)} className="btn border border-rule-strong bg-plate text-ink-2">
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          {error && (
            <p role="alert" className="rounded-[10px] bg-crimson-tint px-3.5 py-2.5 text-[12px] text-crimson-deep">
              {error}
            </p>
          )}
          {saved.length < MAX_SAVED_ADDRESSES ? (
            <button
              type="button"
              onClick={() => {
                setError(null)
                setRemoving(null)
                setEditing({ id: null, label: '', fields: emptyAddress })
              }}
              className="btn w-fit border border-navy bg-plate text-navy hover:bg-navy-wash"
            >
              Add an address
            </button>
          ) : (
            <p className="text-[12px] text-ink-3">You have saved {MAX_SAVED_ADDRESSES} addresses, the most allowed. Remove one to add another.</p>
          )}
        </>
      )}
    </div>
  )
}
