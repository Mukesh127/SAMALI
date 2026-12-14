import { useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import PillButton from '../../components/ui/PillButton'
import TextField from '../../components/ui/TextField'
import Icon from '../../components/ui/Icon'
import { usePageTitle } from '../../hooks/usePageTitle'
import { applications } from '../../data/home'
import {
  AuthError,
  isMockAuth,
  isParichayConfigured,
  signInWithSamaliId,
  startParichayLogin,
} from '../../services/auth'
import heroPhoto from '../../assets/images/hero-north-block.jpg'
import { PARICHAY_UNAVAILABLE } from './ParichayRedirect'
import styles from './LoginPage.module.css'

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
  const arrivedWithoutParichay = useLocation().state?.notice === PARICHAY_UNAVAILABLE
  const [formError, setFormError] = useState<string | null>(
    arrivedWithoutParichay ? PARICHAY_UNAVAILABLE_MESSAGE : null,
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
      navigate(targetApp?.href ?? '/dashboard')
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
        <div className={styles.visualCopy}>
          <p className="eyebrow">Ministry of Statistics &amp; Programme Implementation</p>
          <p className={styles.visualTitle}>
            One login.
            <br />
            Every office service.
          </p>
          <ul className={styles.apps}>
            {applications.map((app) => (
              <li key={app.slug}>{app.name}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className={styles.panel}>
        <div className={styles.panelInner}>
          <p className="eyebrow">Sign in</p>
          <h1 className={styles.title}>Welcome back.</h1>
          <p className={styles.lede}>
            {targetApp
              ? `Sign in to continue to ${targetApp.name} — ${targetApp.fullName}.`
              : 'Use Parichay or your SAMALI ID to reach every application you have access to.'}
          </p>

          {formError && (
            <div className={styles.alert} role="alert">
              {formError}
            </div>
          )}

          <PillButton size="lg" block icon="arrowRight" onClick={onParichay}>
            Continue with Parichay
          </PillButton>
          <p className={styles.parichayNote}>
            Recommended for Government of India employees with a Parichay account.
            {!isParichayConfigured && <span className={styles.devNote}> (Not configured in this environment.)</span>}
          </p>

          <div className={styles.divider} role="separator">
            <span>or use your SAMALI ID</span>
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
                <Link to="/forgot-password" className={styles.inlineLink}>Forgot password?</Link>
              }
            />

            <button type="submit" className={styles.submit} disabled={submitting} aria-busy={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
            {isMockAuth && (
              <p className={styles.devNote}>Development mode: sign-in is mocked and any credentials work.</p>
            )}
          </form>

          <div className={styles.footer}>
            <p>
              New to SAMALI?{' '}
              <Link to="/register" className={styles.inlineLink}>Register</Link>
            </p>
            <Link to="/registration-status" className={styles.statusLink}>
              Check registration status
              <Icon name="arrowUpRight" />
            </Link>
          </div>

          <p className={styles.note}>
            Access to each application is granted by the Super Admin, as per your designation.
          </p>
        </div>
      </div>
    </section>
  )
}
