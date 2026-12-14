import { useLocation } from 'react-router-dom'
import UnderlineLink from '../../components/ui/UnderlineLink'
import styles from './NotFoundPage.module.css'

// Catch-all for routes that aren't built yet (login, dashboards, policy pages).
export default function NotFoundPage() {
  const { pathname } = useLocation()

  return (
    <section className={`container ${styles.page}`}>
      <p className="eyebrow">{pathname}</p>
      <h1 className={styles.title}>This page is on its way.</h1>
      <UnderlineLink to="/">Back to home</UnderlineLink>
    </section>
  )
}
