import { useMemo, useState, type PointerEvent, type ReactElement } from 'react'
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
import Discounts from '../discounts/Discounts'
import Verifications from '../verifications/Verifications'
import VerificationDetail from '../verifications/VerificationDetail'
import Trainings from '../trainings/Trainings'
import TrainingDetail from '../trainings/TrainingDetail'
import TrainingForm from '../trainings/TrainingForm'
import { useRemote } from '../orders/drafts/useRemote'
import { API_BASE_URL, authHeaders } from '../products/utils'
import hansLogo from '../../assets/hans-logo.png'
import ThemeToggle from '../../components/ThemeToggle'
import './Dashboard.css'

interface DashboardProps {
  user: AuthUser
  token: string
  onLogout: () => void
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

function IconArrowUp() {
  return (
    <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" />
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
          { label: 'Shipping Labels', path: '/orders/shipping-labels', soon: true },
          { label: 'Abandoned Checkouts', path: '/orders/abandoned-checkouts', soon: true },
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
          { label: 'Verifications', path: '/customers/verifications', badge: 'verifications' },
          { label: 'Segments', path: '/customers/segments' },
        ],
      },
      { label: 'Trainings', path: '/trainings', icon: <IconTrainings /> },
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
      { label: 'Content', path: '/content', icon: <IconContent />, soon: true },
    ],
  },
  {
    heading: 'Store',
    items: [
      { label: 'Markets', path: '/markets', icon: <IconMarkets />, soon: true },
      { label: 'Finance', path: '/finance', icon: <IconFinance />, soon: true },
      { label: 'Analytics', path: '/analytics', icon: <IconAnalytics />, soon: true },
      { label: 'Online Store', path: '/online-store', icon: <IconStore />, soon: true },
    ],
  },
]

const NAV_FOOTER: NavItem[] = [
  { label: 'Apps', path: '/apps', icon: <IconApps />, soon: true },
  { label: 'Settings', path: '/settings', icon: <IconSettings />, soon: true },
]

const NAV_ITEMS: NavItem[] = [...NAV_GROUPS.flatMap((group) => group.items), ...NAV_FOOTER]

// Sales reps only prepare draft orders for medical professionals.
const SALES_REP_NAV: NavItem[] = [{ label: 'Draft orders', path: '/orders/drafts', icon: <IconOrders /> }]
const SALES_REP_GROUPS: NavGroup[] = [{ heading: 'Main menu', items: SALES_REP_NAV }]

// Sample figures only: the Home dashboard is not wired to live analytics yet.
const SESSIONS_CURRENT = [30, 45, 40, 55, 90, 130, 95, 70, 55, 50, 65, 100, 150, 115, 80, 70, 65, 95, 190, 140, 155, 210, 130, 105]
const SESSIONS_PREVIOUS = [50, 55, 60, 58, 65, 70, 80, 75, 70, 68, 72, 78, 85, 90, 95, 88, 80, 85, 100, 110, 105, 95, 90, 85]
const CHART_START = new Date(2025, 8, 6)
const CHART_DAYS = 30

function pointDate(index: number) {
  const date = new Date(CHART_START)
  date.setDate(date.getDate() + Math.round((index * CHART_DAYS) / (SESSIONS_CURRENT.length - 1)))
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

const CHART_MAX = 250
const CHART_GRID = [0, 50, 100, 150, 200, 250]

function chartY(value: number, height: number) {
  return height - (value / CHART_MAX) * height
}

function buildPath(values: number[], width: number, height: number) {
  const step = width / (values.length - 1)
  return values.map((v, i) => `${i === 0 ? 'M' : 'L'}${(i * step).toFixed(1)},${chartY(v, height).toFixed(1)}`).join(' ')
}

function SessionsChart() {
  const width = 720
  const height = 220
  const points = SESSIONS_CURRENT.length
  const [hover, setHover] = useState<number | null>(null)

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const ratio = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1)
    setHover(Math.round(ratio * (points - 1)))
  }

  const hoverX = hover == null ? 0 : (hover / (points - 1)) * 100
  const hoverY = hover == null ? 0 : (chartY(SESSIONS_CURRENT[hover], height) / height) * 100

  return (
    <section className="dash-card dash-chart-card">
      <div className="dash-card-head">
        <div>
          <h2>Sessions over time</h2>
          <p className="dash-card-sub">Daily store sessions, compared with the previous period</p>
        </div>
        <div className="dash-chart-legend">
          <span className="dash-legend-item">
            <span className="dash-legend-swatch current" />
            Sep 6&ndash;Oct 6, 2025
          </span>
          <span className="dash-legend-item">
            <span className="dash-legend-swatch previous" />
            Aug 6&ndash;Sep 5, 2025
          </span>
        </div>
      </div>

      <div className="dash-chart">
        <div className="dash-chart-yaxis" aria-hidden="true">
          {[...CHART_GRID].reverse().map((v) => (
            <span key={v}>{v}</span>
          ))}
        </div>
        <div
          className="dash-chart-plot"
          onPointerMove={handleMove}
          onPointerLeave={() => setHover(null)}
          role="img"
          aria-label="Sample sessions chart: sessions rose from 30 to a peak of 210 over the period"
        >
          <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="dash-chart-svg" aria-hidden="true">
            <defs>
              <linearGradient id="dash-area" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" style={{ stopColor: 'var(--series-1)' }} stopOpacity="0.24" />
                <stop offset="100%" style={{ stopColor: 'var(--series-1)' }} stopOpacity="0" />
              </linearGradient>
            </defs>
            {CHART_GRID.map((v) => (
              <line key={v} x1="0" y1={chartY(v, height)} x2={width} y2={chartY(v, height)} className="dash-chart-grid" />
            ))}
            <path d={buildPath(SESSIONS_PREVIOUS, width, height)} className="dash-chart-line-previous" fill="none" />
            <path
              d={`${buildPath(SESSIONS_CURRENT, width, height)} L${width},${height} L0,${height} Z`}
              fill="url(#dash-area)"
            />
            <path d={buildPath(SESSIONS_CURRENT, width, height)} className="dash-chart-line-current" fill="none" />
          </svg>

          {hover != null && (
            <>
              <span className="dash-chart-guide" style={{ left: `${hoverX}%` }} />
              <span className="dash-chart-dot" style={{ left: `${hoverX}%`, top: `${hoverY}%` }} />
              <span
                className={`dash-chart-tip${hoverX > 80 ? ' flip' : ''}`}
                style={{ left: `${hoverX}%`, top: `${hoverY}%` }}
              >
                <span className="dash-chart-tip-date">{pointDate(hover)}</span>
                <span className="dash-chart-tip-value">{SESSIONS_CURRENT[hover]} sessions</span>
                <span className="dash-chart-tip-prev">Previous: {SESSIONS_PREVIOUS[hover]}</span>
              </span>
            </>
          )}
        </div>
      </div>
      <div className="dash-chart-axis" aria-hidden="true">
        {[0, 6, 12, 18, 23].map((i) => (
          <span key={i}>{pointDate(i)}</span>
        ))}
      </div>
    </section>
  )
}

const WIDE_CONTENT_PATHS = new Set([
  '/orders',
  '/orders/drafts',
  '/products',
  '/products/collections',
  '/products/inventory',
  '/customers',
  '/customers/segments',
  '/customers/segments/contest',
  '/discounts',
  '/customers/verifications',
  '/trainings',
])

function isWideContentPath(pathname: string) {
  if (WIDE_CONTENT_PATHS.has(pathname)) return true
  if (pathname.startsWith('/customers/segments/contest/')) return false
  return pathname.startsWith('/customers/segments/')
}

function findActiveItem(pathname: string, items: NavItem[] = NAV_ITEMS) {
  return items.find((item) =>
    item.path === '/' ? pathname === '/' : pathname === item.path || pathname.startsWith(`${item.path}/`),
  )
}

const HOME_STATS = [
  { label: 'Sessions', value: '851', delta: '36%', note: 'vs. 626 last period' },
  { label: 'Total sales', value: 'AED 5,910', delta: '12%', note: 'vs. AED 5,277' },
  { label: 'Orders', value: '3', delta: '50%', note: 'vs. 2 last period' },
  { label: 'Conversion rate', value: '0.35%', delta: '9%', note: 'vs. 0.32%' },
]

function HomeContent() {
  return (
    <>
      <div className="dash-content-header">
        <h1>Home</h1>
        <div className="dash-filters">
          <span className="dash-sample-tag" title="These figures are placeholders, not live store data">
            Sample data
          </span>
          <span className="dash-live">
            <span className="dash-live-dot" />
            0 live visitors
          </span>
          <span className="dash-period">Last 30 days · All channels</span>
        </div>
      </div>

      <div className="dash-stats-row">
        {HOME_STATS.map((stat) => (
          <section key={stat.label} className="dash-card dash-stat">
            <p className="dash-stat-label">{stat.label}</p>
            <p className="dash-stat-value">{stat.value}</p>
            <p className="dash-stat-foot">
              {stat.delta && (
                <span className="dash-stat-delta up">
                  <IconArrowUp />
                  {stat.delta}
                </span>
              )}
              <span>{stat.note}</span>
            </p>
          </section>
        ))}
      </div>

      <div className="dash-home-grid">
        <SessionsChart />

        <section className="dash-card dash-guides">
          <div className="dash-card-head">
            <h2>Guides</h2>
            <p className="dash-card-sub">Guided tasks are coming soon</p>
          </div>
          <div className="dash-tasks">
            <div className="dash-task">
              <h3>Improve your conversion rate</h3>
              <p>Increase the percentage of visitors who purchase something from your store.</p>
              <div className="dash-task-progress">
                <span className="dash-progress" role="progressbar" aria-valuemin={0} aria-valuemax={4} aria-valuenow={1} aria-label="Guide progress">
                  <span style={{ width: '25%' }} />
                </span>
                <span>1 of 4 tasks complete</span>
              </div>
              <button type="button" className="dash-filter-btn" disabled title="Guides are not available yet">
                Resume guide
              </button>
            </div>
            <div className="dash-task">
              <h3>Get your first 10 sales</h3>
              <p>Consider the opportunities below to get more visitors to your website and start making sales.</p>
              <button type="button" className="dash-filter-btn" disabled title="Guides are not available yet">
                View tasks
              </button>
            </div>
          </div>
        </section>
      </div>
    </>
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

function Dashboard({ user, token, onLogout }: DashboardProps) {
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
          {!isSalesRep &&
            NAV_FOOTER.map((item) => (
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
              <Route path="*" element={<Navigate to="/orders/drafts" replace />} />
            </Routes>
          ) : (
          <Routes>
            <Route path="/" element={<HomeContent />} />
            <Route path="/orders/drafts" element={<Drafts token={token} canSeeAll />} />
            <Route path="/orders/drafts/:draftId" element={<DraftEditor token={token} canSeeOrders />} />
            <Route path="/orders" element={<Orders token={token} userId={user.id} />} />
            <Route path="/products" element={<Products token={token} />} />
            <Route path="/products/collections" element={<Collections token={token} />} />
            <Route path="/products/inventory" element={<Inventory token={token} />} />
            <Route path="/customers" element={<Customers token={token} />} />
            <Route path="/customers/segments" element={<Segments token={token} />} />
            <Route path="/customers/segments/contest" element={<Segments token={token} />} />
            <Route path="/customers/segments/contest/:entryId" element={<ContestDetail token={token} />} />
            <Route path="/customers/segments/:trainingId" element={<TrainingParticipants token={token} />} />
            <Route path="/discounts" element={<Discounts token={token} />} />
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
