import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/portal/PageHeader'
import StatusBadge from '../../components/portal/StatusBadge'
import Icon from '../../components/ui/Icon'
import { usePortal } from '../../components/layout/PortalLayout'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDate, formatDateTime } from '../../data/dashboard'
import {
  ISSUE_TARGET_DAYS,
  STIRA_STATUS,
  daysSince,
  displayName,
  issueRequisition,
  itemById,
  movementStore,
  requestStore,
  stockLevels,
  type StiraItemRequest,
} from '../../data/stira'
import Queue, { DetailHead } from './Queue'
import styles from './Screens.module.css'

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`

export default function IssuePage() {
  usePageTitle('Issue items')
  const { user } = usePortal()
  const [params, setParams] = useSearchParams()
  const all = requestStore.use()
  const toIssue = all.filter((r) => r.status === 'Approved').sort((a, b) => a.approvedAt!.localeCompare(b.approvedAt!))
  const id = params.get('id') ?? undefined
  const selected = toIssue.find((r) => r.id === id)
  const [now] = useState(() => Date.now())
  const select = (next?: string) => setParams(next ? { id: next } : {}, { replace: true })

  return (
    <div className={styles.page}>
      <PageHeader title="Issue items" description="Hand over approved items and record who received them. Stock goes down when you issue." />
      <Queue
        label="Approved requisitions"
        entries={toIssue.map((r) => {
          const days = daysSince(r.approvedAt!, now)
          return {
            id: r.id,
            name: displayName(r.requestedBy),
            sub: `${r.id} · approved ${days === 0 ? 'today' : `${days} ${days === 1 ? 'day' : 'days'} ago`}${days > ISSUE_TARGET_DAYS ? ' · overdue' : ''}`,
            badge: plural(r.lines.filter((l) => (l.approvedQty ?? 0) > 0).length, 'item'),
            search: `${displayName(r.requestedBy)} ${r.id} ${r.lines.map((l) => itemById(l.itemId)?.name).join(' ')}`,
          }
        })}
        selectedId={selected?.id}
        onSelect={select}
        emptyTitle="Nothing waiting to be issued"
        detail={selected && <IssueDetail key={selected.id} req={selected} by={user.username} onDone={() => select(toIssue.find((r) => r.id !== selected.id)?.id)} />}
      />
    </div>
  )
}

function IssueDetail({ req, by, onDone }: { req: StiraItemRequest; by: string; onDone: () => void }) {
  const stock = stockLevels(movementStore.use())
  const [handedTo, setHandedTo] = useState(() => displayName(req.requestedBy))
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const lines = req.lines.filter((l) => (l.approvedQty ?? 0) > 0)
  const short = lines.filter((l) => (stock.get(l.itemId) ?? 0) < (l.approvedQty ?? 0))

  return (
    <>
      <DetailHead
        name={displayName(req.requestedBy)}
        status={<StatusBadge tone={STIRA_STATUS[req.status].tone}>{STIRA_STATUS[req.status].label}</StatusBadge>}
        facts={[req.id, req.requestedBy, `Approved ${formatDateTime(req.approvedAt!)}`, req.approvedBy && `by ${displayName(req.approvedBy)}`]}
        remarks={req.remarks}
      />
      <div className={styles.detailBody}>
        <table className={styles.table}>
          <thead>
            <tr><th>Item</th><th>Category</th><th className={styles.num}>Approved</th><th className={styles.num}>In stock</th></tr>
          </thead>
          <tbody>
            {lines.map((l) => {
              const item = itemById(l.itemId)
              const inStock = stock.get(l.itemId) ?? 0
              return (
                <tr key={l.itemId}>
                  <td><strong>{item?.name}</strong></td>
                  <td>{item?.category}</td>
                  <td className={styles.num}>{l.approvedQty} {item?.unit}</td>
                  <td className={styles.num}><span className={inStock < (l.approvedQty ?? 0) ? styles.dangerText : undefined}>{inStock}</span></td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {short.length > 0 && (
          <p className={styles.reason} style={{ margin: '16px 0 0' }}>
            Not enough stock for {short.map((l) => itemById(l.itemId)?.name).join(', ')}. Record the delivery in Stock first.
          </p>
        )}
      </div>
      <form
        className={styles.detailFoot}
        onSubmit={(e) => {
          e.preventDefault()
          if (!handedTo.trim()) return setError('Enter who received the items')
          issueRequisition(req.id, handedTo.trim(), note.trim(), by)
          onDone()
        }}
        noValidate
      >
        <label className={styles.field} style={{ flex: '1 1 220px' }}>
          <span className={styles.fieldLabel}>Handed over to</span>
          <input className={styles.input} style={{ height: 44 }} value={handedTo} maxLength={80} aria-invalid={error ? true : undefined} onChange={(e) => { setHandedTo(e.target.value); setError('') }} />
          {error && <span className={styles.error}>{error}</span>}
        </label>
        <label className={styles.field} style={{ flex: '1 1 220px' }}>
          <span className={styles.fieldLabel}>Note (optional)</span>
          <input className={styles.input} style={{ height: 44 }} value={note} maxLength={120} onChange={(e) => setNote(e.target.value)} />
        </label>
        <div className={styles.footActions} style={{ alignSelf: 'flex-end' }}>
          <button type="submit" className={`${styles.btn} ${styles.primary}`} disabled={short.length > 0}>
            <Icon name="check" size={16} />
            Issue items
          </button>
        </div>
        <p className={styles.hint} style={{ flexBasis: '100%' }}>Requested {formatDate(req.submittedAt)}. The requester is notified when you issue.</p>
      </form>
    </>
  )
}
