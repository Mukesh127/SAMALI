import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import Card from '../../components/portal/Card'
import EmptyState from '../../components/portal/EmptyState'
import PageHeader from '../../components/portal/PageHeader'
import RequestList from '../../components/portal/RequestList'
import SectionHead from '../../components/portal/SectionHead'
import StatusBadge from '../../components/portal/StatusBadge'
import Icon from '../../components/ui/Icon'
import { usePortal } from '../../components/layout/PortalLayout'
import { usePageTitle } from '../../hooks/usePageTitle'
import { activityLog, formatDateTime, otherRequests } from '../../data/dashboard'
import {
  STIRA_LINKS,
  itemRequestRow,
  myItemRequests,
  myReturnRequests,
  requestStore,
  returnRequestRow,
  returnStore,
} from '../../data/stira'
import { maskEmail } from '../../data/users'
import styles from './DashboardPage.module.css'

const DAY = 86_400_000
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

interface Tile {
  count: number
  label: string
  hint: string
  href: string
  warn?: boolean
}

function RequestMeta({ id, at }: { id: string; at: string }) {
  return (
    <p className={styles.requestMeta}>
      <span className={styles.requestId}>{id}</span>
      <span>{formatDateTime(at)}</span>
    </p>
  )
}

function CardAction({ to, children }: { to: string; children: string }) {
  return (
    <Link to={to} className={styles.cardAction}>
      {children}
      <Icon name="arrowRight" />
    </Link>
  )
}

export default function DashboardPage() {
  usePageTitle('Dashboard')
  const { user, notifications, markRead } = usePortal()
  const [now] = useState(() => Date.now())
  const firstName = user.fullName.split(' ')[0]
  const can = (app: string) => (user.apps as string[]).includes(app)

  const itemRows = myItemRequests(user.username, requestStore.use()).map((r) => itemRequestRow(r, now))
  const returnRows = myReturnRequests(user.username, returnStore.use()).map((r) => returnRequestRow(r, now))
  const services = otherRequests.filter((r) => can(r.app))
  const unread = notifications.filter((n) => !n.read).length

  // Activity is newest first, so the first successful login is the latest sign-in
  const lastSignIn = activityLog.find((a) => a.activity === 'Login' && a.status === 'Success')
  const failedSignIns = activityLog.filter(
    (a) => a.activity === 'Login' && a.status === 'Failed' && now - Date.parse(a.at) < 30 * DAY,
  )

  const itemsOverdue = itemRows.some((r) => r.waiting.overdue)
  const returnsOverdue = returnRows.some((r) => r.waiting.overdue)
  const appTiles: Tile[] = can('STIRA')
    ? [
        {
          count: itemRows.length,
          label: 'Active requisition',
          hint: itemsOverdue ? 'Waiting longer than usual' : 'STIRA',
          href: '#stira-heading',
          warn: itemsOverdue,
        },
        {
          count: returnRows.length,
          label: 'Pending returns',
          hint: returnsOverdue ? 'Waiting longer than usual' : 'STIRA',
          href: '#stira-heading',
          warn: returnsOverdue,
        },
      ]
    : can('MILAN')
      ? [{
          count: services.filter((r) => r.app === 'MILAN' && r.status.tone === 'warning').length,
          label: 'Meetings pending',
          hint: 'MILAN',
          href: '#other-heading',
        }]
      : []
  const tiles: Tile[] = [
    ...appTiles,
    { count: unread, label: 'Unread notifications', hint: 'All services', href: '/dashboard/notifications' },
    { count: failedSignIns.length, label: 'Failed sign-ins', hint: 'Last 30 days', href: '/dashboard/activity?status=Failed&period=30d', warn: failedSignIns.length > 0 },
  ]

  return (
    <div className={styles.page}>
      <PageHeader
        title={`Welcome, ${firstName}`}
        description={
          <>
            {user.designation?.fullName ?? 'Designation not set'} · {user.division?.short ?? 'Division not set'}
            <span aria-hidden="true"> · </span>
            <span className={styles.mono}>{maskEmail(user.email)}</span>
          </>
        }
        aside={
          user.applications.length > 0 && (
            <nav aria-label="Your applications" className={styles.apps}>
              {user.applications.map((app) => (
                <Link key={app.slug} to={app.href} className={styles.appChip} title={app.fullName}>
                  <span className={styles.appMark} aria-hidden="true">{app.name[0]}</span>
                  {app.name}
                </Link>
              ))}
            </nav>
          )
        }
      />

      <section aria-labelledby="attention-heading">
        <h2 id="attention-heading" className="visually-hidden">Needs your attention</h2>
        <ul className={styles.attention} style={{ '--tiles': tiles.length } as CSSProperties}>
          {tiles.map((item) => {
            const content = (
              <>
                <span className={styles.attentionCount}>{item.count}</span>
                <span className={styles.attentionLabel}>{item.label}</span>
                <span className={styles.attentionHint}>{item.hint}</span>
              </>
            )
            const className = `${styles.attentionItem} ${item.count === 0 ? styles.quiet : ''} ${item.warn ? styles.warn : ''}`
            return (
              <li key={item.label}>
                {item.href.startsWith('#') ? (
                  <a href={item.href} className={className}>{content}</a>
                ) : (
                  <Link to={item.href} className={className}>{content}</Link>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="actions-heading">
        <SectionHead id="actions-heading" title="Quick actions" />
        {user.applications.length === 0 ? (
          <EmptyState title="No applications yet" body="Ask the Super Admin to give you access to the applications you need." />
        ) : (
          <ul className={styles.actions}>
            {user.applications.map((app) => (
              <li key={app.slug}>
                <Link to={app.menuLinks[0].to} className={styles.action}>
                  <span className={styles.actionApp}>{app.name}</span>
                  <span className={styles.actionLabel}>{app.menuLinks[0].label}</span>
                  <span className={styles.actionArrow} aria-hidden="true"><Icon name="arrowUpRight" /></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {can('STIRA') && (
        <section aria-labelledby="stira-heading" className={styles.anchor}>
          <SectionHead id="stira-heading" title="STIRA · Pending activities" />
          <div className={styles.grid}>
            <Card
              label="STIRA"
              title="My requisition"
              aside={<Link to={STIRA_LINKS.myRequests} className={styles.viewAll}>View all</Link>}
            >
              <RequestList
                rows={itemRows}
                emptyTitle="No active requisition"
                emptyBody="Requests you raise in STIRA will appear here until they are issued."
              />
              <p className={styles.ruleNote}>You can have one active requisition at a time. It can be changed or cancelled until it’s approved.</p>
            </Card>
            <Card
              label="STIRA"
              title="Return requests"
              aside={<Link to={STIRA_LINKS.myReturns} className={styles.viewAll}>View all</Link>}
            >
              <RequestList
                rows={returnRows}
                emptyTitle="No pending returns"
                emptyBody="Items you return through STIRA will appear here until they are accepted."
              />
            </Card>
          </div>
        </section>
      )}

      {services.length > 0 && (
        <section aria-labelledby="other-heading" className={styles.anchor}>
          <SectionHead id="other-heading" title="Other services" />
          <div className={styles.grid}>
            {services.map((r) => (
              <Card
                key={r.id}
                label={r.app}
                title={r.kind}
                aside={<StatusBadge tone={r.status.tone}>{r.status.label}</StatusBadge>}
              >
                <div>
                  <RequestMeta id={r.id} at={r.at} />
                  <p className={styles.requestTitle}>{r.title}</p>
                </div>
                <CardAction to={r.href}>{r.actionLabel}</CardAction>
              </Card>
            ))}
          </div>
        </section>
      )}

      <div className={styles.grid}>
        <section aria-labelledby="notifications-heading">
          <SectionHead
            id="notifications-heading"
            title="Recent notifications"
            action={<Link to="/dashboard/notifications">View all</Link>}
          />
          {notifications.length === 0 ? (
            <EmptyState title="You’re all caught up" body="New updates will appear here." />
          ) : (
            <ul className={styles.list}>
              {notifications.slice(0, 3).map((n) => (
                <li key={n.id}>
                  <Link to={n.href} onClick={() => markRead(n.id)} className={styles.notice}>
                    <span className={n.read ? styles.readDot : styles.unreadDot} aria-hidden="true" />
                    <span>
                      <span className={styles.noticeText}>
                        {!n.read && <span className="visually-hidden">Unread: </span>}
                        {n.text}
                      </span>
                      <span className={styles.noticeMeta}>{n.app} · {formatDateTime(n.at)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="security-heading" className={styles.anchor}>
          <SectionHead
            id="security-heading"
            title="Sign-in & security"
            action={<Link to="/dashboard/activity">Activity log</Link>}
          />
          <dl className={styles.security}>
            {lastSignIn && (
              <div>
                <dt>Last sign-in</dt>
                <dd>
                  {formatDateTime(lastSignIn.at)}
                  <span className={styles.mono}> · {lastSignIn.ip}</span>
                </dd>
              </div>
            )}
            <div>
              <dt>Failed attempts · 30 days</dt>
              <dd>{failedSignIns.length === 0 ? 'None' : plural(failedSignIns.length, 'attempt')}</dd>
            </div>
          </dl>
          {failedSignIns.length > 0 && (
            <div className={styles.alert} role="note">
              <p className={styles.alertTitle}>
                Failed sign-in on {formatDateTime(failedSignIns[0].at)}
                <span className={styles.mono}> · {failedSignIns[0].ip}</span>
              </p>
              <p className={styles.alertBody}>If this wasn’t you, contact the SAMALI helpdesk to secure your account.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
