import { useState } from 'react'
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
import { formatDate, formatDateTime, type StatusTone } from '../../data/dashboard'
import {
  STIRA_LINKS,
  STIRA_STATUS,
  isOpen,
  itemById,
  linesSummary,
  myReturnRequests,
  requestStore,
  returnRequestRow,
  returnStore,
  waitingFor,
  type StiraItemRequest,
  type StiraStatus,
} from '../../data/stira'
import styles from './Stira.module.css'

const PAST_TONE: Partial<Record<StiraStatus, StatusTone>> = { Issued: 'success', Rejected: 'danger', Cancelled: 'neutral' }
const FY_START = '2026-04-01'

export default function StiraDashboard() {
  usePageTitle('STIRA')
  const { user } = usePortal()
  const [now] = useState(() => Date.now())
  const mine = requestStore.use().filter((r) => r.requestedBy === user.username && r.submittedAt >= FY_START)
  const active = mine.find(isOpen)
  const returns = myReturnRequests(user.username, returnStore.use()).map((r) => returnRequestRow(r, now))
  const past = mine.filter((r) => !isOpen(r)).reverse()
  const issuedCount = past.filter((p) => p.status === 'Issued').length
  // Units received this year, per item, most first
  const totals = new Map<number, number>()
  for (const r of past) if (r.status === 'Issued') for (const l of r.lines) totals.set(l.itemId, (totals.get(l.itemId) ?? 0) + (l.approvedQty ?? 0))
  const issuedItems = [...totals]
    .filter(([, u]) => u > 0)
    .map(([id, u]) => ({ name: itemById(id)?.name ?? 'Item', unit: itemById(id)?.unit ?? 'pc', units: u }))
    .sort((a, b) => b.units - a.units)
    .slice(0, 6)
  const maxUnits = Math.max(1, ...issuedItems.map((i) => i.units))

  const stats = [
    { value: mine.length, label: 'Requisitions this year', hint: 'FY 2026-27' },
    { value: issuedCount, label: 'Issued', hint: 'Collected from the store' },
    { value: active ? 1 : 0, label: 'Active requisition', hint: active ? STIRA_STATUS[active.status].label : 'None open', warn: Boolean(active) },
    { value: returns.length, label: 'Returns pending', hint: 'Waiting for approval', warn: returns.length > 0 },
  ]

  return (
    <div className={styles.page}>
      <PageHeader
        title="STIRA"
        description="Request stationery, return what you don’t need, and track it all here."
        aside={
          active ? (
            <p className={styles.headerNote}>
              <Icon name="lock" size={16} />
              One requisition at a time. You can raise the next once {active.id} is issued.
            </p>
          ) : (
            <Link to={STIRA_LINKS.apply} className={styles.primary}>
              <Icon name="plus" size={16} />
              Raise a requisition
            </Link>
          )
        }
      />

      <section aria-label="My STIRA at a glance">
        <ul className={`${styles.stats} ${styles.stats4}`}>
          {stats.map((s) => (
            <li key={s.label}>
              <div className={`${styles.stat} ${s.warn ? styles.warn : ''}`}>
                <span className={styles.statValue}>{s.value}</span>
                <span className={styles.statLabel}>{s.label}</span>
                <span className={styles.statHint}>{s.hint}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="active-heading">
        <SectionHead id="active-heading" title="My requisition" action={<Link to={STIRA_LINKS.myRequests}>Track my requests</Link>} />
        <div className={styles.split}>
          {active ? <ActiveRequisition req={active} now={now} /> : (
            <Card title="No active requisition">
              <EmptyState title="Nothing open right now" body="Raise a requisition when you need stationery. You can have one open at a time." />
            </Card>
          )}
          <Card title="Return requests" aside={<Link to={STIRA_LINKS.returnItem} className={styles.textLink}>Return an item</Link>}>
            <RequestList rows={returns} emptyTitle="No returns waiting" emptyBody="Return items you no longer need so others can use them." />
          </Card>
        </div>
      </section>

      <div className={styles.split}>
        <section aria-labelledby="history-heading">
          <SectionHead id="history-heading" title="Earlier requisitions" />
          {past.length === 0 && <EmptyState title="No earlier requisitions this year" />}
          <ul className={styles.history} hidden={past.length === 0}>
            {past.slice(0, 6).map((p) => (
              <li key={p.id}>
                <Link to={`${STIRA_LINKS.myRequests}?id=${encodeURIComponent(p.id)}`} className={styles.historyRow}>
                <div className={styles.historyTop}>
                  <span className={styles.id}>{p.id}</span>
                  <StatusBadge tone={PAST_TONE[p.status]}>{p.status}</StatusBadge>
                </div>
                <p className={styles.historyItems}>{linesSummary(p.lines, 3)}</p>
                <p className={styles.historyMeta}>
                  Submitted {formatDate(p.submittedAt)}
                  {p.issuedAt && ` · issued ${formatDate(p.issuedAt)}`}
                </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="items-heading">
          <SectionHead id="items-heading" title="What I’ve received this year" />
          {issuedItems.length === 0 && <EmptyState title="Nothing received yet this year" />}
          <ul className={styles.received2} hidden={issuedItems.length === 0}>
            {issuedItems.map((i) => (
              <li key={i.name}>
                <span className={styles.receivedName}>{i.name}</span>
                <span className={styles.receivedUnits}>{i.units} {i.units === 1 ? i.unit : i.unit.endsWith('x') ? `${i.unit}es` : `${i.unit}s`}</span>
                <span className={styles.meter} aria-hidden="true"><span style={{ width: `${(i.units / maxUnits) * 100}%` }} /></span>
              </li>
            ))}
          </ul>
          <p className={styles.chartNote}>Items you no longer need can be returned to the store from Return an item.</p>
        </section>
      </div>
    </div>
  )
}

function ActiveRequisition({ req, now }: { req: StiraItemRequest; now: number }) {
  const steps = [
    { label: 'Submitted', at: req.submittedAt },
    { label: 'Approved', at: req.approvedAt },
    { label: 'Issued', at: undefined as string | undefined },
  ]
  const reached = req.status === 'Issued' ? 3 : req.status === 'Approved' ? 2 : 1
  const wait = waitingFor(req, now)
  const editable = req.status === 'Pending'

  return (
    <Card title={linesSummary(req.lines)} label={req.id} aside={<StatusBadge tone={STIRA_STATUS[req.status].tone}>{STIRA_STATUS[req.status].label}</StatusBadge>}>
      <ol className={styles.steps} aria-label="Progress">
        {steps.map((s, i) => {
          const done = i < reached
          const currentStep = i === reached
          return (
            <li key={s.label} className={styles.step} data-state={done ? 'done' : currentStep ? 'current' : undefined}>
              <span className={styles.stepDot} aria-hidden="true">{done ? <Icon name="check" size={12} /> : i + 1}</span>
              <span className={styles.stepLabel}>{s.label}</span>
              <span className={styles.stepTime}>{s.at ? formatDateTime(s.at) : currentStep ? 'Next' : ''}</span>
              <span className="visually-hidden">{done ? 'done' : currentStep ? 'next step' : 'to come'}</span>
            </li>
          )
        })}
      </ol>
      <p className={styles.waiting} data-overdue={wait.overdue || undefined}>
        Waiting {wait.days} {wait.days === 1 ? 'day' : 'days'} {wait.label}
        {wait.overdue && ' — longer than usual. Contact the store if you need it urgently.'}
      </p>
      <p className={styles.chartNote}>
        {editable
          ? 'You can cancel this requisition until it’s approved. '
          : 'It’s approved, so it can no longer be changed or cancelled. '}
        <Link to={`${STIRA_LINKS.myRequests}?id=${encodeURIComponent(req.id)}`} className={styles.textLink}>View details</Link>
      </p>
    </Card>
  )
}
