import { useNavigate, useParams } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import Pill, { type PillTone } from '../../components/Pill'
import { getJson, formatMoney } from '../../lib/sales'
import { useRemote } from '../orders/drafts/useRemote'
import { PaymentState, StatusPill } from '../orders/shared'
import { formatDate, type OrderStatus } from '../orders/utils'
import { IconArrowLeft } from '../products/shared'
import { ATTENDANCE, formatSchedule, type Enrollment, type Training } from '../trainings/utils'
import { ACCOUNT_STATUS, formatDateTime, type VerificationDetail } from '../verifications/utils'
import '../products/Products.css'
import '../orders/Orders.css'
import './CustomerDetail.css'

/** `/admin/commerce/customers/:id`. */
interface CustomerSummary {
  customer: {
    id: string
    name: string
    email: string
    phone: string | null
    role: 'normal_user' | 'medical_professional' | 'sales_rep' | 'admin'
    accountStatus: 'active' | 'suspended'
    createdAt: string
    profilePicturePath: string | null
  }
  totalOrders: number
  totalSpent: number
  orderHistory: {
    id: string
    orderNumber: string
    itemCount: number
    totalAmount: number
    status: OrderStatus
    paymentStatus: string
    cancellationRequested: boolean
    createdAt: string
  }[]
}

interface TrainingRow {
  training: Training
  enrollment: Enrollment
}

const ROLE_LABEL: Record<CustomerSummary['customer']['role'], string> = {
  medical_professional: 'Medical professional',
  normal_user: 'Customer',
  sales_rep: 'Sales rep',
  admin: 'Admin',
}

const TRAINING_PAYMENT: Record<string, { label: string; tone: PillTone }> = {
  COMPLETED: { label: 'Paid', tone: 'done' },
  PENDING: { label: 'Unpaid', tone: 'waiting' },
  PARTIALLY_REFUNDED: { label: 'Partly refunded', tone: 'neutral' },
  REFUNDED: { label: 'Refunded', tone: 'neutral' },
  FAILED: { label: 'Failed', tone: 'stopped' },
}

/** There is no per-customer training endpoint, so read each training's enrollees and keep this person's. */
async function loadTrainings(token: string, userId: string): Promise<TrainingRow[]> {
  const trainings = await getJson<Training[]>('/api/trainings', token)
  const lists = await Promise.all(
    trainings.map((training) =>
      getJson<Enrollment[]>(`/api/admin/trainings/${training.id}/enrollees`, token)
        .then((enrollees) => enrollees.filter((e) => e.user?.id === userId || e.userId === userId))
        .then((mine) => mine.map((enrollment) => ({ training, enrollment })))
        .catch(() => [] as TrainingRow[]),
    ),
  )
  return lists
    .flat()
    .sort((a, b) => new Date(b.training.scheduledAt ?? 0).getTime() - new Date(a.training.scheduledAt ?? 0).getTime())
}

function Field({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{value || '—'}</dd>
    </>
  )
}

function CustomerDetail({ token }: { token: string }) {
  const { customerId = '' } = useParams<{ customerId: string }>()
  const navigate = useNavigate()
  const summary = useRemote(`customer:${token}:${customerId}`, () =>
    getJson<CustomerSummary>(`/api/admin/commerce/customers/${customerId}`, token),
  )
  const trainings = useRemote(`customer-trainings:${token}:${customerId}`, () => loadTrainings(token, customerId))
  const data = summary.data
  const isMed = data?.customer.role === 'medical_professional'
  const verification = useRemote(isMed ? `customer-verification:${token}:${customerId}` : null, () =>
    getJson<VerificationDetail>(`/api/admin/verifications/${customerId}`, token),
  )

  const back = (
    <button type="button" className="product-detail-back" onClick={() => navigate(-1)}>
      <IconArrowLeft />
      Back
    </button>
  )

  if (!data) {
    return (
      <div className="dash-content-header">
        <div className="product-detail-heading">
          {back}
          {summary.error ? (
            <div className="products-empty products-error">{summary.error}</div>
          ) : (
            <div className="products-empty">Loading&hellip;</div>
          )}
        </div>
      </div>
    )
  }

  const c = data.customer
  const rows = trainings.data ?? []
  const trainingSpend = rows
    .filter((r) => r.enrollment.paymentStatus === 'COMPLETED')
    .reduce((sum, r) => sum + (r.enrollment.paidAmount ?? 0), 0)
  const v = verification.data
  const status = v
    ? ACCOUNT_STATUS[v.accountStatus]
    : c.accountStatus === 'suspended'
      ? { label: 'Suspended', tone: 'stopped' as PillTone }
      : { label: 'Active', tone: 'done' as PillTone }

  const tiles = [
    { label: 'Orders', value: data.totalOrders.toLocaleString('en-US'), note: 'All orders, paid or not' },
    { label: 'Spent on products', value: formatMoney(data.totalSpent), note: 'Paid orders' },
    {
      label: 'Trainings',
      value: trainings.data ? rows.length.toLocaleString('en-US') : '—',
      note: 'Enrolled or observing',
    },
    { label: 'Spent on trainings', value: trainings.data ? formatMoney(trainingSpend) : '—', note: 'Paid registrations' },
  ]

  return (
    <>
      <div className="dash-content-header">
        <div className="product-detail-heading">
          {back}
          <div className="orders-detail-title customer-title">
            <Avatar name={c.name} photoPath={c.profilePicturePath} token={token} size={44} />
            <h1>{c.name}</h1>
            <Pill tone={status.tone}>{status.label}</Pill>
          </div>
          <p className="orders-detail-meta">
            {ROLE_LABEL[c.role]} · Signed up {formatDateTime(c.createdAt)}
          </p>
        </div>
      </div>

      <div className="customer-tiles">
        {tiles.map((tile) => (
          <section key={tile.label} className="dash-card dash-stat">
            <p className="dash-stat-label">{tile.label}</p>
            <p className="dash-stat-value">{tile.value}</p>
            <p className="dash-stat-foot">{tile.note}</p>
          </section>
        ))}
      </div>

      <div className="orders-detail-grid">
        <div className="orders-detail-col">
          <section className="products-card orders-detail-card">
            <h2>Orders</h2>
            {data.orderHistory.length === 0 ? (
              <p className="orders-hint">No orders yet.</p>
            ) : (
              <div className="products-table-wrap">
                <table className="products-table customer-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Date</th>
                      <th className="num">Total</th>
                      <th>Payment</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.orderHistory.map((order) => (
                      <tr
                        key={order.id}
                        className="products-row-clickable"
                        onClick={() => navigate('/orders', { state: { orderId: order.id } })}
                      >
                        <td className="customer-strong">{order.orderNumber}</td>
                        <td>{formatDate(order.createdAt)}</td>
                        <td className="num">{formatMoney(order.totalAmount)}</td>
                        <td>
                          <PaymentState status={order.paymentStatus} />
                        </td>
                        <td>
                          <StatusPill status={order.status} cancellationRequested={order.cancellationRequested} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="products-card orders-detail-card">
            <h2>Trainings</h2>
            {trainings.loading && !trainings.data ? (
              <p className="orders-hint">Loading trainings&hellip;</p>
            ) : trainings.error ? (
              <p className="orders-hint products-error">{trainings.error}</p>
            ) : rows.length === 0 ? (
              <p className="orders-hint">Not enrolled in any training.</p>
            ) : (
              <div className="products-table-wrap">
                <table className="products-table customer-table">
                  <thead>
                    <tr>
                      <th>Training</th>
                      <th>Schedule</th>
                      <th>Seat</th>
                      <th>Payment</th>
                      <th>Attendance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(({ training, enrollment }) => {
                      const payment = TRAINING_PAYMENT[enrollment.paymentStatus] ?? { label: enrollment.paymentStatus, tone: 'neutral' as PillTone }
                      const attendance =
                        enrollment.status === 'CANCELLED'
                          ? { label: 'Cancelled', tone: 'stopped' as PillTone }
                          : ATTENDANCE[enrollment.attendanceStatus]
                      return (
                        <tr key={enrollment.id} className="products-row-clickable" onClick={() => navigate(`/trainings/${training.id}`)}>
                          <td className="customer-strong" title={training.title}>
                            {training.title}
                          </td>
                          <td>{formatSchedule(training)}</td>
                          <td>{enrollment.type === 'OBSERVER' ? 'Observer' : 'Enrollee'}</td>
                          <td>
                            <Pill tone={payment.tone}>{payment.label}</Pill>
                          </td>
                          <td>
                            <Pill tone={attendance.tone}>{attendance.label}</Pill>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div className="orders-detail-col">
          <section className="products-card orders-detail-card">
            <h2>Contact</h2>
            <dl className="orders-kv">
              <Field label="Email" value={c.email} />
              <Field label="Phone" value={c.phone} />
              {v && <Field label="Address" value={[v.address, v.city, v.stateProvince, v.zipCode].filter(Boolean).join(', ')} />}
              {v && <Field label="Country" value={v.country} />}
            </dl>
          </section>

          {isMed && (
            <section className="products-card orders-detail-card">
              <h2>Verification</h2>
              {!v ? (
                <p className="orders-hint">{verification.error ? verification.error : 'Loading…'}</p>
              ) : (
                <>
                  <dl className="orders-kv">
                    <dt>Status</dt>
                    <dd>
                      <Pill tone={ACCOUNT_STATUS[v.accountStatus].tone}>
                        {v.accountStatus === 'PENDING_VERIFICATION' && !v.hasSubmittedVerification
                          ? 'No documents yet'
                          : ACCOUNT_STATUS[v.accountStatus].label}
                      </Pill>
                    </dd>
                    <Field label="License" value={v.medicalLicenseNumber} />
                    <Field label="Practice" value={v.practiceName} />
                    <Field label="Reviewed" value={v.verifiedAt ? formatDateTime(v.verifiedAt) : null} />
                  </dl>
                  <button
                    type="button"
                    className="dash-filter-btn customer-verification-link"
                    onClick={() => navigate(`/customers/verifications/${c.id}`)}
                  >
                    Open verification
                  </button>
                </>
              )}
            </section>
          )}
        </div>
      </div>
    </>
  )
}

export default CustomerDetail
