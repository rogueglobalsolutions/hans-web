'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { requestCancellation } from '@/app/actions/orders'

/**
 * "Request cancellation" on an order that has not shipped. Same rules as the app: a reason is
 * required, and the shop's admin approves (refund + credits back) or declines it.
 */
export default function CancelOrderRequest({ orderId }: { orderId: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!reason.trim()) {
      setError('Tell us why you want to cancel.')
      return
    }
    setError(null)
    start(async () => {
      const res = await requestCancellation(orderId, reason)
      if (res.ok) {
        setOpen(false)
        setReason('')
        router.refresh()
      } else {
        setError(res.error)
      }
    })
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn border border-rule-strong bg-plate text-ink-2 hover:border-crimson hover:text-crimson-deep"
      >
        Request cancellation
      </button>
    )
  }

  return (
    <form onSubmit={submit} noValidate className="rise mt-2 flex w-full flex-col gap-3 rounded-[10px] border border-crimson/40 bg-plate p-4">
      <p className="text-[13.5px] font-semibold text-ink">Request cancellation</p>
      <p className="text-[12.5px] text-ink-2">
        This sends a request to our team. If it is approved, your card payment is refunded and any eligible, unexpired
        product credits are restored. Orders that have already shipped cannot be cancelled.
      </p>
      <label htmlFor="cancel-reason">
        <span className="mb-1 block text-[11.5px] font-medium text-ink-2">Reason (required)</span>
        <textarea
          id="cancel-reason"
          rows={3}
          maxLength={500}
          value={reason}
          disabled={pending}
          onChange={(e) => setReason(e.target.value)}
          className="w-full rounded-[10px] border border-rule-strong bg-plate px-3.5 py-2.5 text-[13px] text-ink outline-none focus:border-navy"
        />
      </label>
      {error && (
        <p role="alert" className="rounded-[10px] bg-crimson-tint px-3.5 py-2.5 text-[12px] text-crimson-deep">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending || !reason.trim()} className="btn bg-crimson text-white hover:bg-crimson-deep disabled:opacity-60">
          {pending ? 'Sending…' : 'Send request'}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            setOpen(false)
            setError(null)
          }}
          className="btn border border-rule-strong bg-plate text-ink-2"
        >
          Keep my order
        </button>
      </div>
    </form>
  )
}
