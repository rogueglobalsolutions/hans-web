import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import hansLogo from '../../assets/hans-logo.png'
import photo from '../../assets/mint-line.webp'
import './Login.css'
import { API_BASE_URL } from '../products/utils'

export interface AuthUser {
  id: string
  fullName: string
  email: string
  role: string
  /** E.164, e.g. +15551234567. Sessions saved before this field was read may not have it. */
  phoneNumber?: string | null
}

interface LoginProps {
  onLoginSuccess: (token: string, user: AuthUser) => void
}

/** Animation delay for the staggered entrance, as on the store's sign-in page. */
const step = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties

const TOOLS = [
  { icon: <IconBox />, label: 'Orders', detail: 'Payments, shipping and tracking' },
  { icon: <IconUsers />, label: 'Customers', detail: 'Accounts, verification and credits' },
  { icon: <IconTag />, label: 'Products', detail: 'Prices, stock and collections' },
]

/**
 * Same design as the web store's sign-in page (apps/store AuthShell + login form): the form on the
 * left, a campaign photo panel on the right that opens like a curtain, breathes, and drifts with
 * the pointer. Styles are in Login.css and keep the store's light colours in both admin themes.
 */
function Login({ onLoginSuccess }: LoginProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [shown, setShown] = useState(false)
  // Each failed attempt re-keys the message so the shake plays again.
  const [attempt, setAttempt] = useState(0)
  // Admin accounts confirm a code sent to their email after the password.
  const [challenge, setChallenge] = useState<{ id: string; emailHint: string } | null>(null)
  const [code, setCode] = useState('')
  const [notice, setNotice] = useState('')

  const post = async (path: string, body: object) => {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    return { ok: res.ok, json: await res.json().catch(() => null) }
  }

  /** Password step; also "Send a new code", which signs in again with the same details. */
  const requestLogin = async (resend = false) => {
    setError('')
    setNotice('')
    setLoading(true)
    setAttempt((n) => n + 1)

    try {
      const { ok, json } = await post('/api/web/auth/login', { email, password })
      if (!ok || !json?.success) {
        setError(json?.message || 'Login failed. Please try again.')
        return
      }
      if (json.data.otpRequired) {
        setChallenge({ id: json.data.challengeId, emailHint: json.data.emailHint })
        setCode('')
        if (resend) setNotice('We sent a new code. Earlier codes no longer work.')
        return
      }
      onLoginSuccess(json.data.token, json.data.user)
    } catch {
      setError('Could not reach the server. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void requestLogin()
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!challenge) return
    setError('')
    setNotice('')
    setLoading(true)
    setAttempt((n) => n + 1)

    try {
      const { ok, json } = await post('/api/web/auth/login/verify', { challengeId: challenge.id, code })
      if (!ok || !json?.success) {
        setError(json?.message || 'The code could not be checked. Please try again.')
        return
      }
      onLoginSuccess(json.data.token, json.data.user)
    } catch {
      setError('Could not reach the server. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const backToPassword = () => {
    setChallenge(null)
    setCode('')
    setError('')
    setNotice('')
  }

  return (
    <main id="login">
      <section className="login-main">
        <img src={hansLogo} alt="Hans Biomed" className="login-logo rise" style={step(0)} />

        {challenge ? (
          <div className="login-wrap" key="code">
            <h1 className="login-title auth-title" style={step(0)}>
              Check your email
            </h1>
            <p className="login-lede rise" style={step(80)}>
              We sent a 6-digit sign-in code to <strong>{challenge.emailHint}</strong>. It expires in 10 minutes.
            </p>

            <form className="login-form" onSubmit={handleVerify}>
              <div className="login-group rise" style={step(160)}>
                <label htmlFor="code">Sign-in code</label>
                <div className="login-field">
                  <IconLock />
                  <input
                    id="code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/[^\d ]/g, '').slice(0, 7))}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="6-digit code"
                    className="login-code-input"
                    autoFocus
                    required
                  />
                </div>
              </div>

              {error && (
                <p key={attempt} className="login-error shake" role="alert">
                  {error}
                </p>
              )}
              {notice && !error && (
                <p className="login-notice" role="status">
                  {notice}
                </p>
              )}

              <div className="rise login-submit-wrap" style={step(240)}>
                <button type="submit" className="login-submit" disabled={loading || code.replace(/\s/g, '').length !== 6}>
                  {loading ? (
                    <>
                      <span className="login-spinner" aria-hidden="true" />
                      Checking…
                    </>
                  ) : (
                    'Verify and sign in'
                  )}
                </button>
              </div>

              <div className="login-code-actions rise" style={step(300)}>
                <button type="button" className="login-link-button" onClick={() => void requestLogin(true)} disabled={loading}>
                  Send a new code
                </button>
                <button type="button" className="login-link-button" onClick={backToPassword} disabled={loading}>
                  Use a different account
                </button>
              </div>
            </form>
          </div>
        ) : (
        <div className="login-wrap">
          <h1 className="login-title auth-title" style={step(80)}>
            Sign in
          </h1>
          <p className="login-lede rise" style={step(180)}>
            Use your Hans Biomed admin account.
          </p>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-group rise" style={step(260)}>
              <label htmlFor="email">Email</label>
              <div className="login-field">
                <IconMail />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  placeholder="Enter your email"
                  required
                />
              </div>
            </div>

            <div className="login-group rise" style={step(340)}>
              <div className="login-group-head">
                <label htmlFor="password">Password</label>
                <a href="#" className="login-link">
                  Forgot password?
                </a>
              </div>
              <div className="login-field">
                <IconLock />
                <input
                  id="password"
                  type={shown ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="Enter password"
                  className="has-toggle"
                  required
                />
                <button
                  type="button"
                  className="login-eye"
                  onClick={() => setShown((s) => !s)}
                  aria-label={shown ? 'Hide password' : 'Show password'}
                  aria-pressed={shown}
                >
                  <span key={String(shown)} className="pop">
                    {shown ? <EyeOff /> : <Eye />}
                  </span>
                </button>
              </div>
            </div>

            {error && (
              <p key={attempt} className="login-error shake" role="alert">
                {error}
              </p>
            )}

            <div className="rise login-submit-wrap" style={step(420)}>
              <button type="submit" className="login-submit" disabled={loading}>
                {loading ? (
                  <>
                    <span className="login-spinner" aria-hidden="true" />
                    Signing in…
                  </>
                ) : (
                  'Sign in'
                )}
              </button>
            </div>
          </form>
        </div>
        )}
      </section>

      <div className="login-aside">
        <PhotoPanel>
          <div className="auth-layer login-photo-layer">
            <div className="auth-breathe login-photo-frame">
              <img src={photo} alt="" className="bg-settle" />
            </div>
          </div>
          <div className="login-photo-shade" />
          <div aria-hidden="true" className="auth-orb login-orb" />

          <div className="login-panel-copy">
            <p className="login-eyebrow rise" style={step(560)}>
              Hans Biomed admin
            </p>
            <h2 className="login-panel-title auth-title" style={step(620)}>
              Run the store from one place.
            </h2>
            <div className="rise login-card-wrap" style={step(780)}>
              <div className="auth-float auth-card login-card">
                {TOOLS.map((tool, i) => (
                  <div key={tool.label} className="login-card-row rise" style={step(820 + i * 90)}>
                    <span className="login-card-icon">{tool.icon}</span>
                    <span>
                      <span className="login-card-label">{tool.label}</span>
                      <span className="login-card-detail">{tool.detail}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </PhotoPanel>
      </div>
    </main>
  )
}

/** The photo panel: sets --px/--py (-1..1) from the mouse so the photo and card drift apart. */
function PhotoPanel({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const frame = useRef(0)

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    const y = ((e.clientY - rect.top) / rect.height) * 2 - 1
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty('--px', x.toFixed(3))
      el.style.setProperty('--py', y.toFixed(3))
    })
  }

  const leave = () => {
    cancelAnimationFrame(frame.current)
    ref.current?.style.setProperty('--px', '0')
    ref.current?.style.setProperty('--py', '0')
  }

  return (
    <div ref={ref} className="auth-curtain login-photo" onPointerMove={move} onPointerLeave={leave}>
      {children}
    </div>
  )
}

function Icon({ children, size = 20 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

function IconMail() {
  return (
    <span className="login-field-icon">
      <Icon size={18}>
        <rect x="3.5" y="5.5" width="17" height="13" rx="2.2" />
        <path d="m4.5 7 7.5 5.5L19.5 7" />
      </Icon>
    </span>
  )
}

function IconLock() {
  return (
    <span className="login-field-icon">
      <Icon size={18}>
        <rect x="5" y="10.5" width="14" height="9.5" rx="2.2" />
        <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
      </Icon>
    </span>
  )
}

function IconTag() {
  return (
    <Icon>
      <path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.4 1.4 0 0 1 0 2l-6.2 6.2a1.4 1.4 0 0 1-2 0l-8.8-7.8Z" />
      <circle cx="8" cy="8" r="1.3" />
    </Icon>
  )
}

function IconBox() {
  return (
    <Icon>
      <path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4v-9Z" />
      <path d="m3.5 7.5 8.5 4 8.5-4M12 11.5v9" />
    </Icon>
  )
}

function IconUsers() {
  return (
    <Icon>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3 19.5c.7-3.1 3-5 6-5s5.3 1.9 6 5" />
      <path d="M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17.5 14.8c1.7.6 3 2.2 3.5 4.7" />
    </Icon>
  )
}

function Eye() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function EyeOff() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18" />
    </svg>
  )
}

export default Login
