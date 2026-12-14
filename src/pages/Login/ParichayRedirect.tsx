import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePageTitle } from '../../hooks/usePageTitle'
import { startParichayLogin } from '../../services/auth'
import styles from './LoginPage.module.css'

export const PARICHAY_UNAVAILABLE = 'parichay-unavailable'

// Target of every "Login with Parichay" link: hands off to Parichay, or falls back to the login page.
export default function ParichayRedirect() {
  usePageTitle('Redirecting to Parichay')
  const navigate = useNavigate()

  useEffect(() => {
    if (!startParichayLogin()) navigate('/login', { replace: true, state: { notice: PARICHAY_UNAVAILABLE } })
  }, [navigate])

  return (
    <section className={`container ${styles.redirect}`} aria-live="polite">
      <p className="eyebrow">Parichay</p>
      <p className={styles.title}>Redirecting you to Parichay…</p>
    </section>
  )
}
