import { useState } from 'react'
import { Link } from 'react-router-dom'
import Card from '../../components/portal/Card'
import EmptyState from '../../components/portal/EmptyState'
import PageHeader from '../../components/portal/PageHeader'
import SectionHead from '../../components/portal/SectionHead'
import StatusBadge from '../../components/portal/StatusBadge'
import Icon from '../../components/ui/Icon'
import { usePortal } from '../../components/layout/PortalLayout'
import { usePageTitle } from '../../hooks/usePageTitle'
import { applications } from '../../data/home'
import {
  activityLog,
  currentUser,
  formatDateTime,
  otherRequests,
  stiraLatestRequest,
  type RequestStep,
} from '../../data/dashboard'
import styles from './DashboardPage.module.css'

const DAY = 86_400_000
const daysBetween = (from: string, to: string | number) =>
  Math.max(0, Math.floor(((typeof to === 'number' ? to : Date.parse(to)) - Date.parse(from)) / DAY))
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

// The first task of each application, e.g. "Raise a requisition" for STIRA
const quickActions = applications.map((app) => ({ app: app.name, ...app.menuLinks[0] }))

function Stepper({ steps }: { steps: RequestStep[] }) {
  const currentIndex = steps.findIndex((s) => !s.at)
  return (
    <ol className={styles.stepper}>
      {steps.map((step, i) => {
        const state = step.at ? 'done' : i === currentIndex ? 'current' : 'todo'
        return (
          <li key={step.label} className={styles[state]}>
            <span className={styles.stepDot} aria-hidden="true">
              {state === 'done' && <Icon name="check" size={10} />}
            </span>
            <span className={styles.stepLabel}>
              {step.label}
              <span className="visually-hidden">{state === 'done' ? ', done' : state === 'current' ? ', in progress' : ''}</span>
            </span>
            {step.at && <span className={styles.stepAt}>{formatDateTime(step.at)}</span>}
          </li>
        )
      })}
    </ol>
  )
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
  const { notifications, markRead } = usePortal()
  const [now] = useState(() => Date.now())
  const firstName = currentUser.fullName.split(' ')[0]

  const req = stiraLatestRequest
  const approvedAt = req.steps[1].at
  const approvalDays = approvedAt ? daysBetween(req.submittedAt, approvedAt) : 0
  const waitingDays = approvedAt ? daysBetween(approvedAt, now) : 0
  const overdue = waitingDays > req.disbursalTargetDays

  const unread = notifications.filter((n) => !n.read).length
  const pendingMeetings = otherRequests.filter((r) => r.app === 'MILAN' && r.status.tone === 'warning').length
  const awaitingDisbursal = approvedAt && !req.steps[2].at ? 1 : 0

  // Activity is newest first, so the first successful login is the latest sign-in
  const lastSignIn = activityLog.find((a) => a.activity === 'Login' && a.status === 'Success')
  const failedSignIns = activityLog.filter(
    (a) => a.activity === 'Login' && a.status === 'Failed' && now - Date.parse(a.at) < 30 * DAY,
  )

  const attention = [
    {
      count: awaitingDisbursal,
      label: 'Awaiting disbursal',
      hint: overdue ? `Waiting ${plural(waitingDays, 'day')}` : 'STIRA',
      href: '#stira-heading',
      warn: overdue,
    },
    { count: pendingMeetings, label: 'Meetings pending', hint: 'MILAN', href: '#other-heading' },
    { count: unread, label: 'Unread notifications', hint: 'All services', href: '/dashboard/notifications' },
    { count: failedSignIns.length, label: 'Failed sign-ins', hint: 'Last 30 days', href: '/dashboard/activity?status=Failed&period=30d', warn: failedSignIns.length > 0 },
  ]

  return (
    <div className={styles.page}>
      <PageHeader
        title={`Welcome, ${firstName}`}
        description={
          <>
            {currentUser.designation} · {currentUser.division}
            <span aria-hidden="true"> · </span>
            <span className={styles.mono}>{currentUser.email}</span>
          </>
        }
      />

      <section aria-labelledby="attention-heading">
        <h2 id="attention-heading" className="visually-hidden">Needs your attention</h2>
        <ul className={styles.attention}>
          {attention.map((item) => {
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
        <ul className={styles.actions}>
          {quickActions.map((action) => (
            <li key={action.to}>
              <Link to={action.to} className={styles.action}>
                <span className={styles.actionApp}>{action.app}</span>
                <span className={styles.actionLabel}>{action.label}</span>
                <span className={styles.actionArrow} aria-hidden="true"><Icon name="arrowUpRight" /></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="stira-heading" className={styles.anchor}>
        <SectionHead id="stira-heading" title="STIRA requests" />
        <div className={styles.grid}>
          <Card
            label="STIRA"
            title="My latest item request"
            aside={<StatusBadge tone={req.status.tone}>{req.status.label}</StatusBadge>}
          >
            <div>
              <RequestMeta id={req.id} at={req.submittedAt} />
              <p className={styles.requestTitle}>{req.item}</p>
            </div>
            <Stepper steps={req.steps} />
            {approvedAt && (
              <ul className={styles.chips}>
                <li>{approvalDays === 0 ? 'Approved same day' : `Approved in ${plural(approvalDays, 'day')}`}</li>
                <li className={overdue ? styles.chipWarn : undefined}>
                  Waiting {plural(waitingDays, 'day')} for disbursal
                  {overdue && ` · usually ${req.disbursalTargetDays}`}
                </li>
              </ul>
            )}
            <CardAction to={req.href}>Track request</CardAction>
          </Card>

          <Card label="STIRA" title="Return-eligible items">
            <EmptyState
              title="Nothing to return yet"
              body="Items issued to you that can be returned will appear here."
            />
          </Card>
        </div>
      </section>

      <section aria-labelledby="other-heading" className={styles.anchor}>
        <SectionHead id="other-heading" title="Other services" />
        <div className={styles.grid}>
          {otherRequests.map((r) => (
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
