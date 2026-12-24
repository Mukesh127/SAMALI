import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import Icon, { type IconName } from '../ui/Icon'
import Brand from './Brand'
import UtilityBar from './UtilityBar'
import NotificationMenu from './NotificationMenu'
import emblem from '../../assets/icons/emblem.svg'
import { initials, type PortalNotification } from '../../data/dashboard'
import { notificationStoreFor, useCurrentUser, type CurrentUser } from '../../data/session'
import type { Role } from '../../data/users'
import { SESSION_TIMED_OUT, SESSION_TIMEOUT_MS, hasSession, sessionExpired, signOut, touchSession } from '../../services/auth'
import styles from './PortalLayout.module.css'

interface NavItem {
  to: string
  label: string
  icon: IconName
}

const ACCOUNT_NAV: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: 'grid' },
  { to: '/dashboard/profile', label: 'Update profile', icon: 'user' },
  { to: '/dashboard/activity', label: 'Activity log', icon: 'history' },
  { to: '/dashboard/feedback', label: 'Feedback', icon: 'message' },
  { to: '/dashboard/notifications', label: 'Notifications', icon: 'bell' },
]

const ADMIN_HOME = '/dashboard/admin'

const ADMIN_NAV: NavItem[] = [{ to: ADMIN_HOME, label: 'Admin dashboard', icon: 'shield' }]

const SUPER_ADMIN_NAV: NavItem[] = [
  { to: ADMIN_HOME, label: 'Admin overview', icon: 'shield' },
  { to: '/dashboard/admin/users', label: 'Manage users', icon: 'users' },
  { to: '/dashboard/admin/account-lock', label: 'Account lock', icon: 'lock' },
]

const MASTER_NAV: NavItem[] = [
  { to: '/dashboard/admin/designations', label: 'Designations', icon: 'layers' },
  { to: '/dashboard/admin/offices', label: 'Office locations', icon: 'layers' },
  { to: '/dashboard/admin/divisions', label: 'Divisions', icon: 'layers' },
]

/* STIRA runs inside the same shell, with its own menu */
const STIRA_HOME = '/apps/stira'
const STIRA_ADMIN = '/apps/stira/admin'

const STIRA_NAV: NavItem[] = [
  { to: STIRA_HOME, label: 'My dashboard', icon: 'grid' },
  { to: '/apps/stira/requisition', label: 'Raise a requisition', icon: 'plus' },
  { to: '/apps/stira/return', label: 'Return an item', icon: 'upload' },
  { to: '/apps/stira/requests', label: 'Track my requests', icon: 'history' },
]

const STIRA_ADMIN_NAV: NavItem[] = [
  { to: STIRA_ADMIN, label: 'Admin dashboard', icon: 'shield' },
  { to: '/apps/stira/approvals', label: 'Item approvals', icon: 'check' },
  { to: '/apps/stira/return-approvals', label: 'Return approvals', icon: 'check' },
  { to: '/apps/stira/issue', label: 'Issue items', icon: 'upload' },
  { to: '/apps/stira/stock', label: 'Stock', icon: 'layers' },
  { to: '/apps/stira/reports', label: 'Reports', icon: 'file' },
]

const COLLAPSE_KEY = 'samali:sidebarCollapsed'

interface PortalContext {
  user: CurrentUser
  notifications: PortalNotification[]
  markRead: (id: string) => void
  markAllRead: () => void
  removeNotification: (id: string) => void
  clearNotifications: () => void
}

// eslint-disable-next-line react-refresh/only-export-components
export const usePortal = () => useOutletContext<PortalContext>()

export default function PortalLayout() {
  const user = useCurrentUser()
  // An expired session is treated as signed out; the next sign-in replaces it
  if (user && sessionExpired()) return <Navigate to="/login" replace state={{ notice: SESSION_TIMED_OUT }} />
  if (!user || !hasSession()) return <Navigate to="/login" replace />
  return <Portal user={user} />
}

/** Route element keeping an application's pages to people with access to it */
export function RequireApp({ app }: { app: CurrentUser['apps'][number] }) {
  const context = usePortal()
  return context.user.apps.includes(app) ? <Outlet context={context} /> : <Navigate to="/dashboard" replace />
}

/** Keeps a page to the given roles; others land on their dashboard */
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = usePortal()
  return roles.includes(user.role) ? children : <Navigate to="/dashboard" replace />
}

function NavGroup({ items, label, collapsed, unread }: { items: NavItem[]; label: string; collapsed: boolean; unread?: number }) {
  return (
    <ul className={styles.navList} aria-label={label}>
      {items.map(({ to, label, icon }) => (
        <li key={to}>
          <NavLink to={to} end className={styles.navLink} title={collapsed ? label : undefined}>
            <Icon name={icon} size={18} />
            <span className={styles.label}>{label}</span>
            {to.endsWith('notifications') && unread !== undefined && unread > 0 && (
              <span className={styles.count} aria-label={`${unread} unread`}>{unread}</span>
            )}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

function Portal({ user }: { user: CurrentUser }) {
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
  const notificationStore = notificationStoreFor(user.username)
  const notifications = notificationStore.use()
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

  // BR-05: sign out after 30 minutes without activity
  useEffect(() => {
    let lastTouch = 0
    const onActivity = () => {
      // Write at most every 15 seconds
      if (Date.now() - lastTouch > 15_000) {
        lastTouch = Date.now()
        touchSession()
      }
    }
    const checkExpiry = () => {
      if (!sessionExpired()) return
      signOut()
      navigate('/login', { replace: true, state: { notice: SESSION_TIMED_OUT } })
    }
    // Returning to a tab left idle signs out straight away
    const onVisible = () => document.visibilityState === 'visible' && checkExpiry()
    const events = ['pointerdown', 'keydown', 'scroll'] as const
    events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }))
    document.addEventListener('visibilitychange', onVisible)
    const timer = window.setInterval(checkExpiry, Math.min(30_000, SESSION_TIMEOUT_MS))
    return () => {
      events.forEach((e) => window.removeEventListener(e, onActivity))
      document.removeEventListener('visibilitychange', onVisible)
      window.clearInterval(timer)
    }
  }, [navigate])

  const inStira = pathname === STIRA_HOME || pathname.startsWith(`${STIRA_HOME}/`)
  // MILAN, ARISE and AEBAS aren't built yet: the crumb names the app
  const otherApp = inStira ? undefined : /^\/apps\/([a-z]+)/.exec(pathname)?.[1]?.toUpperCase()
  const isStaff = user.isAdmin || user.isSuperAdmin
  const adminNav = inStira ? (isStaff ? STIRA_ADMIN_NAV : []) : user.isSuperAdmin ? SUPER_ADMIN_NAV : user.isAdmin ? ADMIN_NAV : []
  const masterNav = user.isSuperAdmin && !inStira ? MASTER_NAV : []
  const mainNav = inStira ? STIRA_NAV : ACCOUNT_NAV
  const allNav = [...mainNav, ...adminNav, ...masterNav]
  // The longest matching route names the page, e.g. /dashboard/admin/users → Manage users
  const current = allNav
    .filter((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0]
  const adminHome = inStira ? STIRA_ADMIN : ADMIN_HOME
  const userHome = inStira ? STIRA_HOME : '/dashboard'
  const adminView = inStira ? adminNav.some((n) => pathname.startsWith(n.to)) : pathname.startsWith(ADMIN_HOME)
  // In STIRA the Admin approves and the Super Admin reviews
  const roleLabel = inStira ? (user.isSuperAdmin ? 'Reviewer' : 'Admin') : user.isSuperAdmin ? 'Super Admin' : 'Admin'

  const setNotifications = notificationStore.set
  const context: PortalContext = {
    user,
    notifications,
    markRead: (id) => setNotifications((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n))),
    markAllRead: () => setNotifications((list) => list.map((n) => ({ ...n, read: true }))),
    removeNotification: (id) => setNotifications((list) => list.filter((n) => n.id !== id)),
    clearNotifications: () => setNotifications([]),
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

          {inStira ? (
            <nav aria-labelledby="app-label">
              <ul className={styles.navList}>
                <li>
                  <Link to="/dashboard" className={`${styles.navLink} ${styles.back}`} title={collapsed ? 'Back to SAMALI' : undefined}>
                    <Icon name="chevronLeft" size={18} />
                    <span className={styles.label}>Back to SAMALI</span>
                  </Link>
                </li>
              </ul>
              <p id="app-label" className={`eyebrow ${styles.groupLabel} ${styles.subLabel}`}>STIRA</p>
              <NavGroup items={STIRA_NAV} label="STIRA" collapsed={collapsed} />
            </nav>
          ) : (
            <nav aria-label="Account">
              <NavGroup items={ACCOUNT_NAV} label="Account" collapsed={collapsed} unread={unread} />
            </nav>
          )}

          {adminNav.length > 0 && (
            <nav aria-labelledby="admin-label" className={styles.group}>
              <p id="admin-label" className={`eyebrow ${styles.groupLabel}`}>{inStira ? `STIRA ${roleLabel.toLowerCase()}` : roleLabel}</p>
              <NavGroup items={adminNav} label={roleLabel} collapsed={collapsed} />
              {masterNav.length > 0 && (
                <>
                  <p className={`eyebrow ${styles.groupLabel} ${styles.subLabel}`}>Master data</p>
                  <NavGroup items={masterNav} label="Master data" collapsed={collapsed} />
                </>
              )}
            </nav>
          )}

          {!inStira && user.applications.length > 0 && (
            <nav aria-labelledby="services-label" className={styles.group}>
              <p id="services-label" className={`eyebrow ${styles.groupLabel}`}>Services</p>
              <ul className={styles.navList}>
                {user.applications.map((app) => (
                  <li key={app.slug}>
                    <Link to={app.href} className={styles.navLink} title={app.fullName}>
                      <span className={styles.mark} aria-hidden="true">{app.name[0]}</span>
                      <span className={styles.label}>{app.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}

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
              {inStira && (
                <>
                  <span>STIRA</span>
                  <span aria-hidden="true">/</span>
                </>
              )}
              <span className={styles.crumbCurrent}>{current?.label ?? otherApp ?? 'Dashboard'}</span>
            </p>

            {isStaff && (
              <nav className={styles.viewSwitch} aria-label="Dashboard view">
                <Link to={userHome} aria-current={!adminView ? 'page' : undefined}>
                  <Icon name="user" size={14} />
                  User
                </Link>
                <Link to={adminHome} aria-current={adminView ? 'page' : undefined}>
                  <Icon name="shield" size={14} />
                  {roleLabel}
                </Link>
              </nav>
            )}

            <div className={styles.topActions}>
              <NotificationMenu {...context} />
              <Link to="/dashboard/profile" className={styles.user}>
                <span className={styles.avatar} aria-hidden="true">
                  {user.photo ? <img src={user.photo} alt="" /> : initials(user.fullName)}
                </span>
                <span className={styles.userText}>
                  <span className={styles.userName}>{user.fullName}</span>
                  <span className={styles.userRole}>{user.role}</span>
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
