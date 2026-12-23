import { useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import PillButton from '../../components/ui/PillButton'
import TextField from '../../components/ui/TextField'
import { usePageTitle } from '../../hooks/usePageTitle'
import { applications } from '../../data/home'
import { DEMO_PASSWORD, appsFor, userStore } from '../../data/users'
import { AuthError, isMockAuth, sessionUsername, signInWithSamaliId, startParichayLogin } from '../../services/auth'
import heroPhoto from '../../assets/images/hero-north-block.jpg'
import { PARICHAY_UNAVAILABLE } from './ParichayRedirect'
import { SESSION_TIMED_OUT } from '../../services/auth'
import styles from './LoginPage.module.css'

// Shown only while the SAMALI API isn't connected, so testers know which accounts exist
const DEMO_ACCOUNTS = [
  { username: 'user1234', role: 'User' },
  { username: 'admin123', role: 'Admin' },
  { username: 'super123', role: 'Super Admin' },
]

const PARICHAY_UNAVAILABLE_MESSAGE =
  'Parichay sign-in isn’t configured for this environment yet. Use your SAMALI ID for now.'

interface FieldErrors {
  samaliId?: string
  password?: string
}

function validate(samaliId: string, password: string): FieldErrors {
  const errors: FieldErrors = {}
  if (!samaliId.trim()) errors.samaliId = 'Enter your SAMALI ID'
  if (!password) errors.password = 'Enter your password'
  return errors
}

export default function LoginPage() {
  usePageTitle('Sign in')
  const navigate = useNavigate()
  // Set when arriving from a product link, e.g. /login?app=stira; only known slugs are honoured
  const [searchParams] = useSearchParams()
  const appSlug = searchParams.get('app')
  const targetApp = applications.find((a) => a.slug === appSlug)
  const formRef = useRef<HTMLFormElement>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const notice = useLocation().state?.notice
  const [formError, setFormError] = useState<string | null>(
    notice === PARICHAY_UNAVAILABLE
      ? PARICHAY_UNAVAILABLE_MESSAGE
      : notice === SESSION_TIMED_OUT
        ? 'You were signed out after 30 minutes without activity. Sign in again to continue.'
        : null,
  )
  const [submitting, setSubmitting] = useState(false)

  const onParichay = () => {
    if (!startParichayLogin()) {
      setFormError(PARICHAY_UNAVAILABLE_MESSAGE)
    }
  }

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const samaliId = String(data.get('samaliId') ?? '')
    const password = String(data.get('password') ?? '')

    const errors = validate(samaliId, password)
    setFieldErrors(errors)
    setFormError(null)
    const firstInvalid = Object.keys(errors)[0]
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }

    setSubmitting(true)
    try {
      await signInWithSamaliId({ samaliId: samaliId.trim(), password })
      // Go straight to the product they came for, if their pay level gives them access to it
      const user = userStore.get().find((u) => u.username === sessionUsername())
      const allowed = targetApp && user && (appsFor(user) as string[]).includes(targetApp.name)
      navigate(allowed ? targetApp.href : '/dashboard')
    } catch (err) {
      setFormError(err instanceof AuthError ? err.message : 'Something went wrong. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <section className={`container ${styles.page}`}>
      <div className={`force-dark ${styles.visual}`} aria-hidden="true">
        <img src={heroPhoto} alt="" className={styles.photo} />
        <div className={styles.visualOverlay} />
        <p className={styles.visualTitle}>
          One login.
          <br />
          Every office service.
        </p>
      </div>

      <div className={styles.panel}>
        <div className={styles.panelInner}>
          <h1 className={styles.title}>Sign in to {targetApp ? targetApp.name : 'SAMALI'}</h1>
          <p className={styles.subtitle}>
            {targetApp
              ? `${targetApp.name} opens with your SAMALI account.`
              : 'One account for your dashboard and every application assigned to you.'}
          </p>

          {formError && (
            <div className={styles.alert} role="alert">
              {formError}
            </div>
          )}

          <PillButton size="lg" block icon="arrowRight" onClick={onParichay}>
            Continue with Parichay
          </PillButton>

          <div className={styles.divider} role="separator">
            <span>or</span>
          </div>

          <form ref={formRef} className={styles.form} onSubmit={onSubmit} noValidate>
            <TextField
              label="SAMALI ID"
              name="samaliId"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              error={fieldErrors.samaliId}
              onChange={() => fieldErrors.samaliId && setFieldErrors((f) => ({ ...f, samaliId: undefined }))}
            />
            <TextField
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              error={fieldErrors.password}
              onChange={() => fieldErrors.password && setFieldErrors((f) => ({ ...f, password: undefined }))}
              labelAside={
                <Link to="/forgot-password" className={styles.inlineLink}>Forgot?</Link>
              }
            />

            <button type="submit" className={styles.submit} disabled={submitting} aria-busy={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          {isMockAuth && (
            <div className={styles.demo}>
              <p className={styles.demoTitle}>
                Demo accounts · password <code>{DEMO_PASSWORD}</code>
              </p>
              <ul className={styles.demoList}>
                {DEMO_ACCOUNTS.map((a) => (
                  <li key={a.username}>
                    <button
                      type="button"
                      onClick={() => {
                        const form = formRef.current
                        if (!form) return
                        const set = (name: string, value: string) => {
                          const input = form.querySelector<HTMLInputElement>(`[name="${name}"]`)
                          if (input) input.value = value
                        }
                        set('samaliId', a.username)
                        set('password', DEMO_PASSWORD)
                        setFieldErrors({})
                        form.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus()
                      }}
                    >
                      <span className={styles.demoUser}>{a.username}</span>
                      <span>{a.role}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className={styles.footer}>
            New here? <Link to="/register" className={styles.inlineLink}>Register</Link>
            <span aria-hidden="true">·</span>
            <Link to="/registration-status" className={styles.inlineLink}>Check status</Link>
          </p>
        </div>
      </div>
    </section>
  )
}
