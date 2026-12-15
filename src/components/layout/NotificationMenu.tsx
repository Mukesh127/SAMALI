import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Icon from '../ui/Icon'
import { formatDateTime, type PortalNotification } from '../../data/dashboard'
import styles from './NotificationMenu.module.css'

const PANEL_ID = 'notification-menu'

interface NotificationMenuProps {
  notifications: PortalNotification[]
  markRead: (id: string) => void
  markAllRead: () => void
}

export default function NotificationMenu({ notifications, markRead, markAllRead }: NotificationMenuProps) {
  const { pathname } = useLocation()
  // Remember which route the menu was opened on, so navigating anywhere closes it
  const [openedOn, setOpenedOn] = useState<string | null>(null)
  const open = openedOn === pathname
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const unread = notifications.filter((n) => !n.read).length

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpenedOn(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenedOn(null)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className={styles.root}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.bell}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
        aria-controls={PANEL_ID}
        onClick={() => setOpenedOn(open ? null : pathname)}
      >
        <Icon name="bell" size={18} />
        {unread > 0 && <span className={styles.dot} aria-hidden="true" />}
      </button>

      {open && (
        <div id={PANEL_ID} className={styles.panel} role="region" aria-label="Notifications">
          <div className={styles.head}>
            <p className={styles.title}>
              Notifications
              {unread > 0 && <span className={styles.count}>{unread} new</span>}
            </p>
            <button type="button" className={styles.textButton} onClick={markAllRead} disabled={unread === 0}>
              Mark all as read
            </button>
          </div>

          {notifications.length === 0 ? (
            <p className={styles.empty}>You’re all caught up.</p>
          ) : (
            <ul className={styles.list}>
              {notifications.slice(0, 5).map((n) => (
                <li key={n.id}>
                  <Link
                    to={n.href}
                    className={`${styles.item} ${n.read ? '' : styles.unread}`}
                    onClick={() => markRead(n.id)}
                  >
                    <span className={styles.itemDot} aria-hidden="true" />
                    <span className={styles.itemBody}>
                      <span className={styles.itemText}>
                        {!n.read && <span className="visually-hidden">Unread: </span>}
                        {n.text}
                      </span>
                      <span className={styles.itemMeta}>{n.app} · {formatDateTime(n.at)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <Link to="/dashboard/notifications" className={styles.all}>
            View all notifications
            <Icon name="arrowRight" />
          </Link>
        </div>
      )}
    </div>
  )
}
