import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import Icon, { type IconName } from '../ui/Icon'
import Brand from './Brand'
import UtilityBar from './UtilityBar'
import NotificationMenu from './NotificationMenu'
import emblem from '../../assets/icons/emblem.svg'
import { applications } from '../../data/home'
import { currentUser, initials, sampleNotifications, type PortalNotification } from '../../data/dashboard'
import { hasSession, signOut } from '../../services/auth'
import styles from './PortalLayout.module.css'

const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: '/dashboard', label: 'Dashboard', icon: 'grid' },
  { to: '/dashboard/profile', label: 'Profile', icon: 'user' },
  { to: '/dashboard/activity', label: 'Activity log', icon: 'history' },
  { to: '/dashboard/feedback', label: 'Feedback', icon: 'message' },
  { to: '/dashboard/notifications', label: 'Notifications', icon: 'bell' },
]

const COLLAPSE_KEY = 'samali:sidebarCollapsed'

interface PortalContext {
  notifications: PortalNotification[]
  markRead: (id: string) => void
  markAllRead: () => void
}

// eslint-disable-next-line react-refresh/only-export-components
export const usePortal = () => useOutletContext<PortalContext>()

export default function PortalLayout() {
  if (!hasSession()) return <Navigate to="/login" replace />
  return <Portal />
}

function Portal() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem(COLLAPSE_KEY) === '1' } catch { return false }
  })
  // Remember which route the drawer was opened on, so navigating anywhere closes it
  const [drawerOn, setDrawerOn] = useState<string | null>(null)
  const drawerOpen = drawerOn === pathname
  const menuRef = useRef<HTMLButtonElement>(null)
  const sidebarRef = useRef<HTMLElement>(null)
  const [notifications, setNotifications] = useState(sampleNotifications)
  const unread = notifications.filter((n) => !n.read).length

  const toggleCollapsed = () => {
    const next = !collapsed
    setCollapsed(next)
    try { localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0') } catch { /* ignore */ }
  }

  useEffect(() => {
    if (!drawerOpen) return
    document.body.style.overflow = 'hidden'
    sidebarRef.current?.querySelector('a')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOn(null)
        menuRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKey)
    }
  }, [drawerOpen])

  const onSignOut = () => {
    signOut()
    navigate('/')
  }

  const current = [...NAV].reverse().find((item) => pathname.startsWith(item.to))
  const context: PortalContext = {
    notifications,
    markRead: (id) => setNotifications((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n))),
    markAllRead: () => setNotifications((list) => list.map((n) => ({ ...n, read: true }))),
  }

  const shellClasses = [styles.shell, collapsed && styles.collapsed, drawerOpen && styles.drawerOpen]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={shellClasses}>
        <aside ref={sidebarRef} id="portal-nav" className={styles.sidebar} aria-label="Portal">
          <div className={styles.sidebarHead}>
            <Link to="/" aria-label="SAMALI home" className={styles.brand}>
              {collapsed ? <img src={emblem} alt="" className={styles.emblem} /> : <Brand withEmblem />}
            </Link>
            <button
              type="button"
              className={styles.collapse}
              onClick={toggleCollapsed}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              aria-controls="portal-nav"
            >
              <Icon name={collapsed ? 'chevronsRight' : 'chevronsLeft'} size={16} />
            </button>
          </div>

          <nav aria-label="Account">
            <ul className={styles.navList}>
              {NAV.map(({ to, label, icon }) => (
                <li key={to}>
                  <NavLink to={to} end className={styles.navLink} title={collapsed ? label : undefined}>
                    <Icon name={icon} size={18} />
                    <span className={styles.label}>{label}</span>
                    {to.endsWith('notifications') && unread > 0 && (
                      <span className={styles.count} aria-label={`${unread} unread`}>{unread}</span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-labelledby="services-label" className={styles.services}>
            <p id="services-label" className={`eyebrow ${styles.groupLabel}`}>Services</p>
            <ul className={styles.navList}>
              {applications.map((app) => (
                <li key={app.slug}>
                  <Link to={app.href} className={styles.navLink} title={app.fullName}>
                    <span className={styles.mark} aria-hidden="true">{app.name[0]}</span>
                    <span className={styles.label}>{app.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <button type="button" className={`${styles.navLink} ${styles.signOut}`} onClick={onSignOut} title={collapsed ? 'Sign out' : undefined}>
            <Icon name="logout" size={18} />
            <span className={styles.label}>Sign out</span>
          </button>
        </aside>

        {drawerOpen && <div className={styles.scrim} onClick={() => setDrawerOn(null)} aria-hidden="true" />}

        <div className={styles.body}>
          <UtilityBar />
          <header className={styles.topbar}>
            <button
              ref={menuRef}
              type="button"
              className={styles.menu}
              onClick={() => setDrawerOn(drawerOpen ? null : pathname)}
              aria-label={drawerOpen ? 'Close navigation' : 'Open navigation'}
              aria-expanded={drawerOpen}
              aria-controls="portal-nav"
            >
              <Icon name={drawerOpen ? 'close' : 'menu'} size={18} />
            </button>

            <p className={styles.crumbs}>
              <span>SAMALI</span>
              <span aria-hidden="true">/</span>
              <span className={styles.crumbCurrent}>{current?.label ?? 'Dashboard'}</span>
            </p>

            <div className={styles.topActions}>
              <NotificationMenu {...context} />
              <Link to="/dashboard/profile" className={styles.user}>
                <span className={styles.avatar} aria-hidden="true">{initials(currentUser.fullName)}</span>
                <span className={styles.userText}>
                  <span className={styles.userName}>{currentUser.fullName}</span>
                  <span className={styles.userRole}>{currentUser.role}</span>
                </span>
              </Link>
            </div>
          </header>

          <main id="main-content" tabIndex={-1} className={styles.main}>
            {/* Keyed by route so each tab switch replays the entrance animation */}
            <div key={pathname} className={styles.page}>
              <Outlet context={context} />
            </div>
          </main>

          <footer className={styles.footer}>
            <p>© 2026 Ministry of Statistics &amp; Programme Implementation. Designed &amp; developed by NIC.</p>
            <ul className={styles.footerLinks}>
              <li><Link to="/privacy">Privacy</Link></li>
              <li><Link to="/website-policies">Disclaimer</Link></li>
              <li><Link to="/help">Help</Link></li>
            </ul>
          </footer>
        </div>
    </div>
  )
}
