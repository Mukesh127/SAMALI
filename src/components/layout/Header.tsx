import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import PillButton from '../ui/PillButton'
import Icon from '../ui/Icon'
import Brand from './Brand'
import MegaMenu from './MegaMenu'
import { applications } from '../../data/home'
import { hasSession } from '../../services/auth'
import styles from './Header.module.css'

const MENU_ID = 'mega-menu'

export default function Header({ overlay }: { overlay: boolean }) {
  const { pathname, search } = useLocation()
  // On /login, which product the sign-in is for; 'samali' when it's the portal itself
  const loginApp = pathname === '/login' ? (new URLSearchParams(search).get('app') ?? 'samali') : null
  const signedIn = hasSession()
  // Remember which route the menu was opened on, so navigating anywhere closes it
  const [openedOn, setOpenedOn] = useState<string | null>(null)
  const menuOpen = openedOn === pathname
  const setMenuOpen = (open: boolean) => setOpenedOn(open ? pathname : null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return

    document.body.style.overflow = 'hidden'
    const panel = panelRef.current?.querySelector<HTMLElement>('#' + MENU_ID)
    panel?.querySelector('a')?.focus({ preventScroll: true })
    if (panel) panel.scrollTop = 0

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenedOn(null)
        toggleRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  // Over the hero photo the header keeps the dark palette; once the menu opens it follows the theme
  const classes = [styles.header, overlay && styles.overlay, menuOpen && styles.menuOpen, overlay && !menuOpen && 'force-dark']
    .filter(Boolean)
    .join(' ')

  return (
    <>
      <header className={classes}>
        <div className={`container ${styles.inner}`}>
          <Link to="/" aria-label="SAMALI home">
            <Brand withEmblem />
          </Link>

          <div className={styles.actions}>
            <nav aria-label="Products" className={styles.products}>
              <ul>
                {/* SAMALI itself: sign in for the dashboard */}
                <li>
                  <Link
                    to={signedIn ? '/dashboard' : '/login'}
                    title="SAMALI dashboard"
                    aria-current={loginApp === 'samali' ? 'page' : undefined}
                    className={`${styles.product} ${loginApp === 'samali' ? styles.productActive : ''}`}
                  >
                    SAMALI
                  </Link>
                </li>
                {applications.map((app) => (
                  <li key={app.slug}>
                    {/* Every product needs a SAMALI sign-in first; login sends the user on to the app */}
                    <Link
                      to={signedIn ? app.href : `/login?app=${app.slug}`}
                      title={app.fullName}
                      aria-current={loginApp === app.slug ? 'page' : undefined}
                      className={`${styles.product} ${loginApp === app.slug ? styles.productActive : ''}`}
                    >
                      {app.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            {signedIn ? (
              <PillButton to="/dashboard">Dashboard</PillButton>
            ) : (
              !pathname.startsWith('/login') && <PillButton to="/login">Login to SAMALI</PillButton>
            )}
            <button
              ref={toggleRef}
              type="button"
              className={styles.menu}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls={MENU_ID}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <Icon name={menuOpen ? 'close' : 'menu'} size={18} />
            </button>
          </div>
        </div>

        <div ref={panelRef}>
          <MegaMenu id={MENU_ID} open={menuOpen} onNavigate={() => setMenuOpen(false)} />
        </div>
      </header>

      <div
        className={`${styles.scrim} ${menuOpen ? styles.scrimVisible : ''}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />
    </>
  )
}
