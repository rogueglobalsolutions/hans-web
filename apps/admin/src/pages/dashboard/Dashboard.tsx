import { useMemo, useState, type ReactElement } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import type { AuthUser } from '../auth/Login'
import Orders from '../orders/Orders'
import Drafts from '../orders/drafts/Drafts'
import DraftEditor from '../orders/drafts/DraftEditor'
import Products from '../products/Products'
import Collections from '../products/Collections'
import Inventory from '../products/Inventory'
import Customers from '../customers/Customers'
import Segments from '../customers/Segments'
import TrainingParticipants from '../customers/TrainingParticipants'
import ContestDetail from '../customers/ContestDetail'
import GalleryDetail from '../customers/GalleryDetail'
import Discounts from '../discounts/Discounts'
import Banners from '../content/Banners'
import StoreHome from '../content/StoreHome'
import Verifications from '../verifications/Verifications'
import VerificationDetail from '../verifications/VerificationDetail'
import Trainings from '../trainings/Trainings'
import TrainingDetail from '../trainings/TrainingDetail'
import TrainingForm from '../trainings/TrainingForm'
import RegisteredUsers from '../customers/RegisteredUsers'
import Finance from '../finance/Finance'
import Home from './Home'
import CustomerDetail from '../customers/CustomerDetail'
import Analytics from '../analytics/Analytics'
import Appointments from '../appointments/Appointments'
import AppointmentDetail from '../appointments/AppointmentDetail'
import Notifications from '../notifications/Notifications'
import Settings from '../settings/Settings'
import AbandonedCheckouts from '../orders/AbandonedCheckouts'
import ShippingLabels from '../orders/ShippingLabels'
import Messages from '../messages/Messages'
import { useRemote } from '../orders/drafts/useRemote'
import { API_BASE_URL, authHeaders } from '../products/utils'
import hansLogo from '../../assets/hans-logo.png'
import ThemeToggle from '../../components/ThemeToggle'
import './Dashboard.css'

interface DashboardProps {
  user: AuthUser
  token: string
  onLogout: () => void
  onUserUpdate: (change: Partial<AuthUser>) => void
}

interface NavChild {
  label: string
  path: string
  /** Not built yet: shown grayed out and not clickable. */
  soon?: boolean
  /** Shows a live count next to the label. */
  badge?: 'verifications'
}

interface NavItem {
  label: string
  path: string
  icon: ReactElement
  /** Shows the live count of orders that need attention. */
  showAttention?: boolean
  /** Shows the live count of appointment requests waiting for review. */
  badge?: 'appointments'
  soon?: boolean
  children?: NavChild[]
}

function IconHome() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10 10 4l7 6M5 9v7h10V9" />
    </svg>
  )
}

function IconOrders() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7 10 3l6 4M4 7v10h12V7M4 7l6 4 6-4" />
    </svg>
  )
}

function IconProducts() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10 10 3h7v7l-7 7-7-7Z" />
      <circle cx="13.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

function IconCustomers() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="10" cy="7" r="3" />
      <path d="M4 17c0-3.87 2.69-6 6-6s6 2.13 6 6" />
    </svg>
  )
}

function IconMarketing() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 8h3l7-4v12l-7-4H2Z" />
      <path d="M15.5 7.5a3 3 0 0 1 0 5" />
    </svg>
  )
}

function IconDiscounts() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="6" cy="6" r="1.5" />
      <circle cx="14" cy="14" r="1.5" />
      <path d="M15 5 5 15" />
    </svg>
  )
}

function IconContent() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 3h6l3 3v11H5Z" />
      <path d="M8 9h4M8 12h4M8 15h2" />
    </svg>
  )
}

function IconMarkets() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="10" cy="10" r="7" />
      <path d="M3 10h14M10 3c2.5 2 2.5 12 0 14M10 3c-2.5 2-2.5 12 0 14" />
    </svg>
  )
}

function IconFinance() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8 10 3l7 5M2 8h16M5 8v7M8.3 8v7M11.7 8v7M15 8v7M2 16h16" />
    </svg>
  )
}

function IconAnalytics() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 11v6M9.5 7v10M14.5 3v14" />
    </svg>
  )
}

function IconStore() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8 4 4h12l1 4M4 8v9h12V8M8 17v-5h4v5" />
    </svg>
  )
}

function IconApps() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="5" height="5" rx="1" />
      <rect x="12" y="3" width="5" height="5" rx="1" />
      <rect x="3" y="12" width="5" height="5" rx="1" />
      <rect x="12" y="12" width="5" height="5" rx="1" />
    </svg>
  )
}

function IconSettings() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <circle cx="10" cy="10" r="2.6" />
      <path d="M17 10h-2M5 10H3M13.5 3.9l-1 1.7M7.5 14.4l-1 1.7M16.1 13.5l-1.7-1M5.6 7.5l-1.7-1M13.5 16.1l-1-1.7M7.5 5.6l-1-1.7M16.1 6.5l-1.7 1M5.6 12.5l-1.7 1" />
    </svg>
  )
}

function IconTrainings() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 7.5 10 4l8 3.5-8 3.5-8-3.5Z" />
      <path d="M5.5 9v4c0 1.2 2 2.5 4.5 2.5s4.5-1.3 4.5-2.5V9M18 7.5V12" />
    </svg>
  )
}

function IconCalendar() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4.5" width="14" height="12.5" rx="1.5" />
      <path d="M3 8.5h14M7 3v3M13 3v3" />
    </svg>
  )
}

function IconChat() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4.5h12a1 1 0 0 1 1 1v7.5a1 1 0 0 1-1 1H9l-4 3v-3H4a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1Z" />
      <path d="M7 8.5h6M7 11h4" />
    </svg>
  )
}

function IconChevron() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8l4 4 4-4" />
    </svg>
  )
}

function IconBell() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 3a4 4 0 0 0-4 4v2.5L4.5 13h11L14 9.5V7a4 4 0 0 0-4-4Z" />
      <path d="M8.3 16a1.7 1.7 0 0 0 3.4 0" />
    </svg>
  )
}

function IconLogout() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 4H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3M12 13.5 15.5 10 12 6.5M15.5 10H8" />
    </svg>
  )
}

interface NavGroup {
  heading: string
  items: NavItem[]
}

const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'Main menu',
    items: [
      { label: 'Home', path: '/', icon: <IconHome /> },
      {
        label: 'Orders',
        path: '/orders',
        icon: <IconOrders />,
        showAttention: true,
        children: [
          { label: 'Drafts', path: '/orders/drafts' },
          { label: 'Shipping Labels', path: '/orders/shipping-labels' },
          { label: 'Abandoned Checkouts', path: '/orders/abandoned-checkouts' },
        ],
      },
      {
        label: 'Products',
        path: '/products',
        icon: <IconProducts />,
        children: [
          { label: 'Collections', path: '/products/collections' },
          { label: 'Inventory', path: '/products/inventory' },
          { label: 'Gift cards', path: '/products/gift-cards', soon: true },
        ],
      },
      {
        label: 'Customers',
        path: '/customers',
        icon: <IconCustomers />,
        children: [
          { label: 'Registered users', path: '/customers/registered' },
          { label: 'Verifications', path: '/customers/verifications', badge: 'verifications' },
          { label: 'Segments', path: '/customers/segments' },
        ],
      },
      { label: 'Trainings', path: '/trainings', icon: <IconTrainings /> },
      { label: 'Appointments', path: '/appointments', icon: <IconCalendar />, badge: 'appointments' },
      { label: 'Messages', path: '/messages', icon: <IconChat /> },
    ],
  },
  {
    heading: 'Marketing',
    items: [
      {
        label: 'Marketing',
        path: '/marketing',
        icon: <IconMarketing />,
        soon: true,
        children: [{ label: 'Automations', path: '/marketing/automations', soon: true }],
      },
      { label: 'Discounts', path: '/discounts', icon: <IconDiscounts /> },
      { label: 'Push notifications', path: '/notifications', icon: <IconBell /> },
      { label: 'Banners', path: '/banners', icon: <IconContent /> },
    ],
  },
  {
    heading: 'Store',
    items: [
      { label: 'Markets', path: '/markets', icon: <IconMarkets />, soon: true },
      { label: 'Finance', path: '/finance', icon: <IconFinance /> },
      { label: 'Analytics', path: '/analytics', icon: <IconAnalytics /> },
      { label: 'Online Store', path: '/online-store', icon: <IconStore /> },
    ],
  },
]

const NAV_FOOTER: NavItem[] = [
  { label: 'Apps', path: '/apps', icon: <IconApps />, soon: true },
  { label: 'Settings', path: '/settings', icon: <IconSettings /> },
]

// Sales reps get their own profile and password, nothing else in the footer.
const SALES_REP_FOOTER: NavItem[] = NAV_FOOTER.filter((item) => item.path === '/settings')

const NAV_ITEMS: NavItem[] = [...NAV_GROUPS.flatMap((group) => group.items), ...NAV_FOOTER]

// Sales reps only prepare draft orders for medical professionals.
const SALES_REP_NAV: NavItem[] = [{ label: 'Draft orders', path: '/orders/drafts', icon: <IconOrders /> }]
const SALES_REP_GROUPS: NavGroup[] = [{ heading: 'Main menu', items: SALES_REP_NAV }]

const WIDE_CONTENT_PATHS = new Set([
  '/orders',
  '/orders/drafts',
  '/orders/abandoned-checkouts',
  '/orders/shipping-labels',
  '/products',
  '/products/collections',
  '/products/inventory',
  '/customers',
  '/customers/segments',
  '/customers/segments/contest',
  '/customers/segments/gallery',
  '/discounts',
  '/customers/verifications',
  '/customers/registered',
  '/trainings',
  '/appointments',
])

function isWideContentPath(pathname: string) {
  if (WIDE_CONTENT_PATHS.has(pathname)) return true
  if (pathname.startsWith('/customers/segments/contest/')) return false
  if (pathname.startsWith('/customers/segments/gallery/')) return false
  return pathname.startsWith('/customers/segments/')
}

function findActiveItem(pathname: string, items: NavItem[] = NAV_ITEMS) {
  return items.find((item) =>
    item.path === '/' ? pathname === '/' : pathname === item.path || pathname.startsWith(`${item.path}/`),
  )
}

function PlaceholderContent() {
  const location = useLocation()
  const activeItem = findActiveItem(location.pathname)
  const activeChild = activeItem?.children?.find((child) => child.path === location.pathname)
  const title = activeChild?.label ?? activeItem?.label ?? 'Not found'

  return (
    <>
      <div className="dash-content-header">
        <h1>{title}</h1>
      </div>
      <div className="empty-state">
        <span className="empty-state-icon" aria-hidden="true">
          {activeItem?.icon ?? <IconHome />}
        </span>
        <p className="empty-state-title">{title} is coming soon</p>
        <p className="empty-state-text">
          This part of the Hans Biomed admin is not built yet. Everything else in the menu works today.
        </p>
      </div>
    </>
  )
}

function Dashboard({ user, token, onLogout, onUserUpdate }: DashboardProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const isSalesRep = user.role === 'SALES_REP'
  const navItems = isSalesRep ? SALES_REP_NAV : NAV_ITEMS
  const navGroups = isSalesRep ? SALES_REP_GROUPS : NAV_GROUPS

  const activeItem = useMemo(() => findActiveItem(location.pathname, navItems), [location.pathname, navItems])
  const activeChild = useMemo(
    () =>
      activeItem?.children?.find(
        (child) => location.pathname === child.path || location.pathname.startsWith(`${child.path}/`),
      ),
    [activeItem, location.pathname],
  )
  const isWideContent = isWideContentPath(location.pathname)

  // Orders that need someone to act: open cancellation requests. Refreshes on every navigation.
  const attention = useRemote(isSalesRep ? null : `attention:${token}:${location.pathname}`, async () => {
    const res = await fetch(`${API_BASE_URL}/api/admin/commerce/orders?limit=1&status=cancellation_requested`, {
      headers: authHeaders(token),
    })
    const json = await res.json()
    return res.ok && json.success ? Number(json.data.total ?? 0) : 0
  })
  const attentionCount = attention.data ?? 0

  // People waiting for ID review, shown next to Customers > Verifications.
  const pendingReviews = useRemote(isSalesRep ? null : `pending-verifications:${token}:${location.pathname}`, async () => {
    const res = await fetch(`${API_BASE_URL}/api/admin/verifications/pending`, { headers: authHeaders(token) })
    const json = await res.json()
    return res.ok && json.success && Array.isArray(json.data) ? json.data.length : 0
  })
  const pendingCount = pendingReviews.data ?? 0

  // Appointment requests waiting for review, shown next to Appointments.
  const pendingAppointments = useRemote(isSalesRep ? null : `pending-appointments:${token}:${location.pathname}`, async () => {
    const res = await fetch(`${API_BASE_URL}/api/admin/appointments`, { headers: authHeaders(token) })
    const json = await res.json()
    return res.ok && json.success && Array.isArray(json.data)
      ? json.data.filter((a: { status: string }) => a.status === 'PENDING').length
      : 0
  })
  const appointmentCount = pendingAppointments.data ?? 0

  const [openMenus, setOpenMenus] = useState<Set<string>>(() => {
    const current = findActiveItem(location.pathname, navItems)
    return current?.children ? new Set([current.label]) : new Set()
  })

  const initials = user.fullName
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const handleNavClick = (item: NavItem) => {
    navigate(item.path)
    if (item.children) {
      setOpenMenus((open) => {
        const next = new Set(open)
        if (next.has(item.label)) {
          next.delete(item.label)
        } else {
          next.add(item.label)
        }
        return next
      })
    }
  }

  return (
    <div id="dashboard">
      <aside className="dash-sidebar">
        <div className="dash-sidebar-logo">
          <img src={hansLogo} alt="Hans Biomed" />
        </div>

        <nav className="dash-nav" aria-label="Admin">
          {navGroups.map((group) => (
          <div key={group.heading} className="dash-nav-section">
          <p className="dash-sidebar-heading">{group.heading}</p>
          {group.items.map((item) => (
            <div key={item.label} className="dash-nav-group">
              <button
                type="button"
                className={`dash-nav-item ${activeItem?.label === item.label && !activeChild ? 'active' : ''}`}
                onClick={() => handleNavClick(item)}
                disabled={item.soon}
                title={item.soon ? `${item.label} is coming soon` : undefined}
              >
                <span className="dash-nav-icon">{item.icon}</span>
                <span className="dash-nav-label">{item.label}</span>
                {item.soon && <span className="dash-nav-soon">Soon</span>}
                {item.badge === 'appointments' && appointmentCount > 0 && (
                  <span className="dash-nav-badge" aria-label={`${appointmentCount} waiting for review`} title="Waiting for review">
                    {appointmentCount}
                  </span>
                )}
                {item.showAttention && attentionCount > 0 && (
                  <span className="dash-nav-badge" aria-label={`${attentionCount} need attention`} title="Cancellation requests">
                    {attentionCount}
                  </span>
                )}
                {item.children && !item.soon && (
                  <span className={`dash-nav-chevron ${openMenus.has(item.label) ? 'open' : ''}`}>
                    <IconChevron />
                  </span>
                )}
              </button>

              {item.children && openMenus.has(item.label) && (
                <div className="dash-subnav">
                  {item.children.map((child) => (
                    <button
                      key={child.path}
                      type="button"
                      className={`dash-subnav-item ${location.pathname === child.path || location.pathname.startsWith(`${child.path}/`) ? 'active' : ''}`}
                      onClick={() => navigate(child.path)}
                      disabled={child.soon}
                      title={child.soon ? `${child.label} is coming soon` : undefined}
                    >
                      {child.label}
                      {child.soon && <span className="dash-nav-soon">Soon</span>}
                      {child.badge === 'verifications' && pendingCount > 0 && (
                        <span className="dash-nav-badge" aria-label={`${pendingCount} waiting for review`} title="Waiting for review">
                          {pendingCount}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
          </div>
          ))}
        </nav>

        <div className="dash-sidebar-footer">
          {(isSalesRep ? SALES_REP_FOOTER : NAV_FOOTER).map((item) => (
              <button
                key={item.path}
                type="button"
                className={`dash-nav-item ${location.pathname === item.path ? 'active' : ''}`}
                onClick={() => navigate(item.path)}
                disabled={item.soon}
                title={item.soon ? `${item.label} is coming soon` : undefined}
              >
                <span className="dash-nav-icon">{item.icon}</span>
                <span className="dash-nav-label">{item.label}</span>
                {item.soon && <span className="dash-nav-soon">Soon</span>}
              </button>
            ))}

          <div className="dash-user-card">
            <span className="dash-avatar" aria-hidden="true">
              {initials}
            </span>
            <span className="dash-user-meta">
              <span className="dash-user-name">{user.fullName}</span>
              <span className="dash-user-email">{isSalesRep ? 'Sales representative' : user.email}</span>
            </span>
            <button type="button" className="dash-icon-btn dash-logout-btn" aria-label="Log out" title="Log out" onClick={onLogout}>
              <IconLogout />
            </button>
          </div>
        </div>
      </aside>

      <div className="dash-main">
        <header className="dash-topbar">
          <p className="dash-topbar-greeting">
            Hi, <strong>{user.fullName.split(' ')[0]}</strong>
          </p>
          <div className="dash-topbar-actions">
            <ThemeToggle />
            <button type="button" className="dash-icon-btn" aria-label="Notifications">
              <IconBell />
            </button>
          </div>
        </header>

        <main className={`dash-content${isWideContent ? ' dash-content-wide' : ''}`}>
          {isSalesRep ? (
            <Routes>
              <Route path="/orders/drafts" element={<Drafts token={token} canSeeAll={false} />} />
              <Route path="/orders/drafts/:draftId" element={<DraftEditor token={token} canSeeOrders={false} />} />
              <Route path="/settings" element={<Settings user={user} token={token} onUserUpdate={onUserUpdate} />} />
              <Route path="*" element={<Navigate to="/orders/drafts" replace />} />
            </Routes>
          ) : (
          <Routes>
            <Route path="/" element={<Home token={token} />} />
            <Route path="/finance" element={<Finance token={token} />} />
            <Route path="/customers/registered" element={<RegisteredUsers token={token} />} />
            <Route path="/customers/:customerId" element={<CustomerDetail token={token} />} />
            <Route path="/analytics" element={<Analytics token={token} />} />
            <Route path="/appointments" element={<Appointments token={token} />} />
            <Route path="/appointments/:appointmentId" element={<AppointmentDetail token={token} />} />
            <Route path="/notifications" element={<Notifications token={token} />} />
            <Route path="/settings" element={<Settings user={user} token={token} onUserUpdate={onUserUpdate} />} />
            <Route path="/orders/drafts" element={<Drafts token={token} canSeeAll />} />
            <Route path="/orders/drafts/:draftId" element={<DraftEditor token={token} canSeeOrders />} />
            <Route path="/orders/abandoned-checkouts" element={<AbandonedCheckouts token={token} />} />
            <Route path="/orders/shipping-labels" element={<ShippingLabels token={token} />} />
            <Route path="/messages" element={<Messages token={token} user={user} />} />
            <Route path="/orders" element={<Orders token={token} userId={user.id} />} />
            <Route path="/products" element={<Products token={token} />} />
            <Route path="/products/collections" element={<Collections token={token} />} />
            <Route path="/products/inventory" element={<Inventory token={token} />} />
            <Route path="/customers" element={<Customers token={token} />} />
            <Route path="/customers/segments" element={<Segments token={token} />} />
            <Route path="/customers/segments/contest" element={<Segments token={token} />} />
            <Route path="/customers/segments/contest/:entryId" element={<ContestDetail token={token} />} />
            <Route path="/customers/segments/gallery" element={<Segments token={token} />} />
            <Route path="/customers/segments/gallery/:entryId" element={<GalleryDetail token={token} />} />
            <Route path="/customers/segments/:trainingId" element={<TrainingParticipants token={token} />} />
            <Route path="/discounts" element={<Discounts token={token} />} />
            <Route path="/banners" element={<Banners token={token} />} />
            <Route path="/online-store" element={<StoreHome token={token} />} />
            <Route path="/customers/verifications" element={<Verifications token={token} />} />
            <Route path="/customers/verifications/:userId" element={<VerificationDetail token={token} />} />
            <Route path="/trainings" element={<Trainings token={token} />} />
            <Route path="/trainings/new" element={<TrainingForm token={token} />} />
            <Route path="/trainings/:trainingId" element={<TrainingDetail token={token} />} />
            <Route path="/trainings/:trainingId/edit" element={<TrainingForm token={token} />} />
            <Route path="*" element={<PlaceholderContent />} />
          </Routes>
          )}
        </main>
      </div>
    </div>
  )
}

export default Dashboard
