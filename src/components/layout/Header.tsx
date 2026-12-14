import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import PillButton from '../ui/PillButton'
import Icon from '../ui/Icon'
import Brand from './Brand'
import MegaMenu from './MegaMenu'
import styles from './Header.module.css'

const MENU_ID = 'mega-menu'

export default function Header({ overlay }: { overlay: boolean }) {
  const { pathname } = useLocation()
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

  const classes = [styles.header, overlay && styles.overlay, menuOpen && styles.menuOpen]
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
            {!pathname.startsWith('/login') && <PillButton to="/login">Login</PillButton>}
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
