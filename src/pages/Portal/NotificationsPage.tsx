import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Dialog from '../../components/portal/Dialog'
import PillButton from '../../components/ui/PillButton'
import EmptyState from '../../components/portal/EmptyState'
import PageHeader from '../../components/portal/PageHeader'
import Icon from '../../components/ui/Icon'
import { usePortal } from '../../components/layout/PortalLayout'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDateTime } from '../../data/dashboard'
import styles from './NotificationsPage.module.css'

export default function NotificationsPage() {
  usePageTitle('Notifications')
  const { notifications, markRead, markAllRead, removeNotification, clearNotifications } = usePortal()
  const [confirmClear, setConfirmClear] = useState(false)
  const [params, setParams] = useSearchParams()
  const onlyUnread = params.get('show') === 'unread'
  const unread = notifications.filter((n) => !n.read).length
  const shown = onlyUnread ? notifications.filter((n) => !n.read) : notifications

  return (
    <div className={styles.page}>
      <PageHeader
        title="Notifications"
        description="Updates on your requests and bookings across SAMALI, newest first. Opening one marks it as read."
        aside={
          <div className={styles.headActions}>
            <button type="button" className={styles.markAll} onClick={markAllRead} disabled={unread === 0}>
              Mark all as read
            </button>
            <button type="button" className={styles.markAll} onClick={() => setConfirmClear(true)} disabled={notifications.length === 0}>
              Clear all
            </button>
          </div>
        }
      />

      <div className={styles.toolbar} role="group" aria-label="Show">
        {[
          { key: 'all', label: 'All', count: notifications.length },
          { key: 'unread', label: 'Unread', count: unread },
        ].map((tab) => {
          const active = (tab.key === 'unread') === onlyUnread
          return (
            <button
              key={tab.key}
              type="button"
              className={styles.tab}
              aria-pressed={active}
              onClick={() => setParams(tab.key === 'unread' ? { show: 'unread' } : {}, { replace: true })}
            >
              {tab.label}
              <span className={styles.tabCount}>{tab.count}</span>
            </button>
          )
        })}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          title="You’re all caught up"
          body={onlyUnread ? 'No unread notifications. Switch to All to see earlier ones.' : 'New updates will appear here.'}
        />
      ) : (
        <ul className={styles.list}>
          {shown.map((n) => (
            <li key={n.id} className={styles.row}>
              {/* The whole row opens the request it is about and marks it read */}
              <Link to={n.href} onClick={() => markRead(n.id)} className={`${styles.item} ${n.read ? '' : styles.unread}`}>
                <span className={styles.dot} aria-hidden="true" />
                <span className={styles.body}>
                  <span className={styles.meta}>
                    <span className={styles.app}>{n.app}</span>
                    <time dateTime={n.at}>{formatDateTime(n.at)}</time>
                  </span>
                  <span className={styles.text}>
                    {!n.read && <span className="visually-hidden">Unread: </span>}
                    {n.text}
                  </span>
                </span>
                <span className={styles.arrow} aria-hidden="true"><Icon name="arrowRight" /></span>
              </Link>
              <button
                type="button"
                className={styles.delete}
                onClick={() => removeNotification(n.id)}
                aria-label={`Delete notification: ${n.text}`}
                title="Delete"
              >
                <Icon name="trash" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {confirmClear && (
        <Dialog
          title="Delete all notifications?"
          description={`All ${notifications.length} notifications will be deleted for good. This can’t be undone.`}
          onClose={() => setConfirmClear(false)}
          actions={
            <>
              <button type="button" className={styles.markAll} onClick={() => setConfirmClear(false)}>Cancel</button>
              <PillButton
                onClick={() => {
                  clearNotifications()
                  setConfirmClear(false)
                }}
              >
                Delete all
              </PillButton>
            </>
          }
        />
      )}
    </div>
  )
}
