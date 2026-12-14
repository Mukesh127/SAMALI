import { Link } from 'react-router-dom'
import Brand from './Brand'
import styles from './Footer.module.css'

// GIGW-mandated footer pages; routes are added as the pages are built.
const FOOTER_LINKS = [
  { label: 'Website policies', to: '/website-policies' },
  { label: 'Privacy', to: '/privacy' },
  { label: 'Terms', to: '/terms' },
  { label: 'Copyright', to: '/copyright' },
  { label: 'Hyperlinking', to: '/hyperlinking' },
  { label: 'Accessibility', to: '/accessibility' },
  { label: 'Sitemap', to: '/sitemap' },
  { label: 'Help', to: '/help' },
  { label: 'Contact', to: '/contact' },
]

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.top}>
          <Brand />
          <nav aria-label="Footer">
            <ul className={styles.links}>
              {FOOTER_LINKS.map(({ label, to }) => (
                <li key={to}>
                  <Link to={to} className={styles.link}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className={styles.bottom}>
          <p className={styles.copyright}>
            © 2026 Ministry of Statistics &amp; Programme Implementation, Government of India. Designed &amp; developed by NIC.
          </p>
          <p className={styles.meta}>Photos: Unsplash · Updated 14.12.2026</p>
        </div>
      </div>
    </footer>
  )
}
