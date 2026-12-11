import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Suspense } from 'react'
import { logout } from '@/app/actions/auth'
import { IconArrowRight } from '@/components/icons'
import { backendFetch } from '@/lib/api'
import { requireUser } from '@/lib/auth'
import { campaign } from '@/lib/campaign'
import { formatMoney } from '@/lib/catalog'
import { getMyOrders, orderDate, statusTone, type OrderSummary } from '@/lib/orders'
import type { AddressFields, SavedAddress } from '@/lib/addresses'
import { AddressBook } from './address-book'
import { PasswordForm, ProfileForm } from './forms'

export const metadata: Metadata = { title: 'My account' }

export default function AccountPage() {
  return (
    <main className="shell max-w-5xl flex-1 py-10">
      <Suspense fallback={<AccountSkeleton />}>
        <Account />
      </Suspense>
    </main>
  )
}

interface CheckoutProfile {
  customerName: string
  customerPhone: string | null
  creditBalance: number
  shippingAddress: AddressFields
  savedAddresses?: SavedAddress[]
}

async function Account() {
  const user = await requireUser()
  const isMed = user.role === 'MED'
  const [orders, profile] = await Promise.all([
    getMyOrders().catch(() => null),
    isMed ? backendFetch<CheckoutProfile>('/orders/checkout-profile').catch(() => null) : Promise.resolve(null),
  ])

  return (
    <>
      <header className="relative isolate flex min-h-[150px] flex-col justify-end gap-2 overflow-hidden rounded-[var(--radius-panel)] bg-[#add1e2] p-7 sm:p-9">
        <Image src={campaign.mintLine} alt="" fill priority placeholder="blur" sizes="(min-width: 1024px) 1024px, 100vw" className="-z-10 object-cover object-[50%_55%]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#add1e2] via-[#add1e2]/80 to-transparent" />
        <p className="text-[12px] font-semibold text-navy-deep/70">My account</p>
        <h1 className="text-[clamp(22px,2.6vw,30px)] font-semibold tracking-[-0.03em] text-navy-deep">Hi, {user.fullName.split(' ')[0]}</h1>
        <p className="text-[12.5px] text-navy-deep/80">
          {isMed ? 'Verified medical account · you can order online' : 'Standard account · verify your licence in the Hans Biomed app to order'}
        </p>
      </header>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-6">
          <Panel
            title="Recent orders"
            action={orders && orders.length > 0 ? <Link href="/orders" className="section-link">View all {orders.length}</Link> : null}
          >
            <RecentOrders orders={orders} />
          </Panel>

          {isMed && (
            <Panel title="Shipping addresses" id="addresses">
              {profile ? (
                <AddressBook registered={profile.shippingAddress} saved={profile.savedAddresses ?? []} />
              ) : (
                <p className="text-[12.5px] text-ink-3">We could not load your addresses just now.</p>
              )}
            </Panel>
          )}

          <Panel title="Your details">
            <ProfileForm fullName={user.fullName} email={user.email} phoneNumber={user.phoneNumber ?? profile?.customerPhone ?? ''} />
          </Panel>

          <Panel title="Password">
            <PasswordForm />
          </Panel>
        </div>

        <aside className="flex flex-col gap-6 lg:sticky lg:top-40">
          {isMed && profile && (
            <Panel title="Credits">
              <p className="text-[28px] font-semibold tabular-nums leading-none tracking-[-0.03em]">{formatMoney(profile.creditBalance)}</p>
              <p className="mt-2 text-[12px] text-ink-3">You can apply your credits at checkout.</p>
            </Panel>
          )}

          <form action={logout}>
            <button type="submit" className="btn w-full border border-rule-strong bg-plate text-ink-2 hover:border-crimson hover:text-crimson-deep">
              Sign out
            </button>
          </form>
        </aside>
      </div>
    </>
  )
}

function Panel({ title, action, id, children }: { title: string; action?: React.ReactNode; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-40 rounded-[var(--radius-card)] border border-card-border bg-plate p-5 shadow-[var(--shadow-card)] sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-[15.5px] font-semibold tracking-[-0.02em]">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function RecentOrders({ orders }: { orders: OrderSummary[] | null }) {
  if (!orders) return <p className="text-[12.5px] text-ink-3">We could not load your orders just now.</p>
  if (!orders.length) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12.5px] text-ink-3">You have not placed an order yet.</p>
        <Link href="/shop" className="btn btn-primary btn-sm">
          Browse products
        </Link>
      </div>
    )
  }
  return (
    <ul className="-mx-2 flex flex-col">
      {orders.slice(0, 3).map((order) => (
        <li key={order.id}>
          <Link href={`/orders/${order.id}`} className="group flex items-center gap-3 rounded-[10px] px-2 py-3 hover:bg-navy-wash">
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-semibold text-ink">Order {order.orderNumber}</span>
                <span className={`chip ${statusTone(order.status)}`}>{order.status}</span>
              </span>
              <span className="mt-0.5 block truncate text-[11.5px] text-ink-3">
                {orderDate(order.date)} · {order.productName}
                {order.itemCount > 1 && ` · ${order.itemCount} items`}
              </span>
            </span>
            <span className="shrink-0 text-[13px] font-semibold tabular-nums">{formatMoney(order.totalAmountCents / 100, order.currency)}</span>
            <IconArrowRight width={16} height={16} className="shrink-0 text-ink-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-navy" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

function AccountSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your account" className="flex flex-col gap-6">
      <div className="h-[150px] skeleton rounded-[var(--radius-panel)]" />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="h-72 skeleton rounded-[var(--radius-card)]" />
        <div className="h-48 skeleton rounded-[var(--radius-card)]" />
      </div>
    </div>
  )
}
