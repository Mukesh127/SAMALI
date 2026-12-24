import { useState } from 'react'
import { Link } from 'react-router-dom'
import Card from '../../components/portal/Card'
import EmptyState from '../../components/portal/EmptyState'
import PageHeader from '../../components/portal/PageHeader'
import RequestList from '../../components/portal/RequestList'
import SectionHead from '../../components/portal/SectionHead'
import { usePortal } from '../../components/layout/PortalLayout'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatTime } from '../../data/dashboard'
import { ACCESS_RULES, designationStore, divisionStore, officeStore } from '../../data/masters'
import { feedbackStore } from '../../data/feedback'
import {
  APPROVAL_TARGET_DAYS,
  STIRA_LINKS,
  itemRequestRow,
  pendingItemApprovals,
  pendingReturnApprovals,
  requestStore,
  returnRequestRow,
  returnStore,
} from '../../data/stira'
import { attemptStore, isLocked, registrationStore, userStore } from '../../data/users'
import RegistrationRequests from './RegistrationRequests'
import SubmittedFeedback from './SubmittedFeedback'
import styles from './Admin.module.css'

const PREVIEW = 5

interface Stat {
  value: number | string
  label: string
  hint: string
  href?: string
  warn?: boolean
}

function Stats({ items, label, layout }: { items: Stat[]; label: string; layout?: 'three' | 'snapshot' }) {
  return (
    <section aria-label={label}>
      <ul className={`${styles.stats} ${layout ? `${styles.statsGap} ${styles[layout]}` : ''}`}>
        {items.map((s) => {
          const body = (
            <>
              <span className={styles.statValue}>{s.value}</span>
              <span className={styles.statLabel}>{s.label}</span>
              <span className={styles.statHint}>{s.hint}</span>
            </>
          )
          const className = `${styles.stat} ${s.warn ? styles.statWarn : ''}`
          return (
            <li key={s.label}>
              {s.href ? (
                s.href.startsWith('#') ? <a href={s.href} className={className}>{body}</a> : <Link to={s.href} className={className}>{body}</Link>
              ) : (
                <div className={className}>{body}</div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** Admin: STIRA requests waiting for action, oldest first */
function StiraApprovals() {
  const [now] = useState(() => Date.now())
  const items = pendingItemApprovals(requestStore.use()).map((r) => itemRequestRow(r, now, { admin: true }))
  const returns = pendingReturnApprovals(returnStore.use()).map((r) => returnRequestRow(r, now, { admin: true }))
  const overdue = [...items, ...returns].filter((r) => r.waiting.overdue).length
  const oldest = Math.max(0, ...[...items, ...returns].map((r) => r.waiting.days))

  return (
    <>
      <Stats
        label="Approvals at a glance"
        items={[
          { value: items.length, label: 'Item requests', hint: 'Waiting for approval', href: '#items-heading' },
          { value: returns.length, label: 'Return requests', hint: 'Waiting for approval', href: '#returns-heading' },
          { value: overdue, label: 'Waiting too long', hint: `Over ${APPROVAL_TARGET_DAYS} days`, warn: overdue > 0 },
          { value: `${oldest}d`, label: 'Oldest request', hint: 'Days waiting', warn: oldest > APPROVAL_TARGET_DAYS },
        ]}
      />

      <section aria-labelledby="stira-approvals">
        <SectionHead id="stira-approvals" title="STIRA · Pending approvals" />
        <div className={styles.grid}>
          <Card
            label="STIRA"
            title="Pending item requests"
            aside={
              <span className={styles.cardLinks}>
                <span className={styles.countBadge}>{items.length} pending</span>
                <Link to={STIRA_LINKS.itemApprovals} className={styles.textLink}>View all</Link>
              </span>
            }
          >
            <h3 id="items-heading" className="visually-hidden">Pending item requests</h3>
            <RequestList rows={items.slice(0, PREVIEW)} emptyTitle="No item requests waiting" />
            {items.length > PREVIEW && <p className={styles.more}>Showing the {PREVIEW} oldest of {items.length}.</p>}
          </Card>
          <Card
            label="STIRA"
            title="Pending return requests"
            aside={
              <span className={styles.cardLinks}>
                <span className={styles.countBadge}>{returns.length} pending</span>
                <Link to={STIRA_LINKS.returnApprovals} className={styles.textLink}>View all</Link>
              </span>
            }
          >
            <h3 id="returns-heading" className="visually-hidden">Pending return requests</h3>
            <RequestList rows={returns.slice(0, PREVIEW)} emptyTitle="No return requests waiting" />
            {returns.length > PREVIEW && <p className={styles.more}>Showing the {PREVIEW} oldest of {returns.length}.</p>}
          </Card>
        </div>
      </section>

      <section aria-labelledby="feedback-heading">
        <SectionHead id="feedback-heading" title="Feedback from users" />
        <SubmittedFeedback />
      </section>
    </>
  )
}

/** Super Admin: registrations, locked accounts and access rules */
function SuperAdminOverview() {
  const users = userStore.use()
  const registrations = registrationStore.use()
  const attempts = attemptStore.use()
  const [now] = useState(() => Date.now())
  const pending = registrations.filter((r) => r.state === 'Pending').length
  const locked = Object.entries(attempts).filter(([, a]) => isLocked(a, now))
  const active = users.filter((u) => u.status === 'Active').length
  const designations = designationStore.use()
  const divisions = divisionStore.use()
  const offices = officeStore.use()
  const newFeedback = feedbackStore.use().filter((f) => f.state === 'New').length
  const inUse = (rows: { active: boolean }[]) => rows.filter((r) => r.active).length

  return (
    <>
      <Stats
        label="Needs attention"
        layout="three"
        items={[
          { value: pending, label: 'New user requests', hint: 'Waiting for approval', href: '#registrations-heading', warn: pending > 0 },
          { value: locked.length, label: 'Locked accounts', hint: 'Too many failed sign-ins', href: '/dashboard/admin/account-lock', warn: locked.length > 0 },
          { value: newFeedback, label: 'New feedback', hint: 'Not yet reviewed', href: '#feedback-heading', warn: newFeedback > 0 },
        ]}
      />

      <section aria-labelledby="snapshot-heading">
        <SectionHead id="snapshot-heading" title="Workspace snapshot" />
        <Stats
          label="Workspace snapshot"
          layout="snapshot"
          items={[
            { value: active, label: 'Active users', hint: `of ${users.length} total`, href: '/dashboard/admin/users' },
            { value: users.length - active, label: 'Inactive users', hint: 'Retired or transferred', href: '/dashboard/admin/users' },
            { value: inUse(designations), label: 'Designations', hint: `${designations.length - inUse(designations)} inactive`, href: '/dashboard/admin/designations' },
            { value: inUse(divisions), label: 'Divisions', hint: `${divisions.length - inUse(divisions)} inactive`, href: '/dashboard/admin/divisions' },
            { value: inUse(offices), label: 'Office locations', hint: `${offices.length - inUse(offices)} inactive`, href: '/dashboard/admin/offices' },
          ]}
        />
      </section>

      <section aria-labelledby="registrations-heading">
        <SectionHead
          id="registrations-heading"
          title="New user requests"
          action={<Link to="/dashboard/admin/users">Manage users</Link>}
        />
        <RegistrationRequests limit={3} />
      </section>

      <div className={styles.grid}>
        <Card
          title="Locked accounts"
          aside={<Link to="/dashboard/admin/account-lock" className={styles.textLink}>Account lock</Link>}
        >
          {locked.length === 0 ? (
            <EmptyState title="No locked accounts" />
          ) : (
            <dl className={styles.facts}>
              {locked.map(([username, a]) => (
                <div key={username}>
                  <dt>{username}</dt>
                  <dd>Locked until {formatTime(a.lockedUntil!)}</dd>
                </div>
              ))}
            </dl>
          )}
        </Card>
        <Card title="Application access by pay level">
          <dl className={styles.facts}>
            {ACCESS_RULES.map((r) => (
              <div key={r.who}><dt>{r.who}</dt><dd>{r.apps}</dd></div>
            ))}
          </dl>
          <p className={styles.note}>Change a person’s access in Manage users when they need more or less than their pay level allows.</p>
        </Card>
      </div>

      <section aria-labelledby="feedback-heading">
        <SectionHead id="feedback-heading" title="Feedback from users" />
        <SubmittedFeedback />
      </section>
    </>
  )
}

export default function AdminHomePage() {
  const { user } = usePortal()
  usePageTitle(user.isSuperAdmin ? 'Admin overview' : 'Admin dashboard')
  return (
    <div className={styles.page}>
      <PageHeader
        title={user.isSuperAdmin ? 'Admin overview' : 'Admin dashboard'}
        description={
          user.isSuperAdmin
            ? 'Registrations, locked accounts, workspace data and feedback across SAMALI.'
            : 'STIRA requests waiting for your approval, oldest first, and feedback from users.'
        }
      />
      {user.isSuperAdmin ? <SuperAdminOverview /> : <StiraApprovals />}
    </div>
  )
}
