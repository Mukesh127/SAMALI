import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Dialog from '../../components/portal/Dialog'
import PageHeader from '../../components/portal/PageHeader'
import StatusBadge from '../../components/portal/StatusBadge'
import Icon from '../../components/ui/Icon'
import { usePortal } from '../../components/layout/PortalLayout'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDate, formatDateTime } from '../../data/dashboard'
import {
  STIRA_STATUS,
  approveRequisition,
  daysSince,
  displayName,
  itemById,
  lastRequested,
  rejectRequisition,
  requestStore,
  stockLevels,
  movementStore,
  units,
  APPROVAL_TARGET_DAYS,
  type StiraItemRequest,
} from '../../data/stira'
import Queue, { DetailHead } from './Queue'
import Stepper from './Stepper'
import styles from './Screens.module.css'

type Tab = 'Pending' | 'Decided'
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`

export default function ApprovalsPage() {
  usePageTitle('Item approvals')
  const { user } = usePortal()
  const [params, setParams] = useSearchParams()
  const all = requestStore.use()
  const id = params.get('id') ?? undefined
  const selected = all.find((r) => r.id === id)
  const [tab, setTab] = useState<Tab>(() => (selected && selected.status !== 'Pending' ? 'Decided' : 'Pending'))
  const pending = all.filter((r) => r.status === 'Pending')
  // Decided recently, newest first
  const decided = all.filter((r) => r.approvedAt && r.status !== 'Pending').sort((a, b) => b.approvedAt!.localeCompare(a.approvedAt!)).slice(0, 40)
  const shown = tab === 'Pending' ? pending : decided
  const [now] = useState(() => Date.now())
  const select = (next?: string) => setParams(next ? { id: next } : {}, { replace: true })

  return (
    <div className={styles.page}>
      <PageHeader title="Item approvals" description="Review requisitions, adjust quantities to what’s in stock, and approve. Oldest first." />
      <Queue<Tab>
        label="Requisitions"
        tabs={[
          { value: 'Pending', label: 'Pending', count: pending.length },
          { value: 'Decided', label: 'Decided', count: decided.length },
        ]}
        tab={tab}
        onTab={(t) => { setTab(t); select() }}
        entries={shown.map((r) => {
          const days = daysSince(r.submittedAt, now)
          return {
            id: r.id,
            name: displayName(r.requestedBy),
            sub: `${r.id} · ${tab === 'Pending' ? `${days} ${days === 1 ? 'day' : 'days'} waiting` : STIRA_STATUS[r.status].label}`,
            badge: plural(r.lines.length, 'item'),
            search: `${displayName(r.requestedBy)} ${r.requestedBy} ${r.id} ${r.lines.map((l) => itemById(l.itemId)?.name).join(' ')}`,
          }
        })}
        selectedId={selected && shown.includes(selected) ? selected.id : undefined}
        onSelect={select}
        emptyTitle={tab === 'Pending' ? 'Nothing waiting for approval' : 'Nothing decided yet'}
        detail={selected && <ApprovalDetail key={selected.id + selected.status} req={selected} by={user.username} onDone={() => select(pending.find((r) => r.id !== selected.id)?.id)} />}
      />
    </div>
  )
}

function ApprovalDetail({ req, by, onDone }: { req: StiraItemRequest; by: string; onDone: () => void }) {
  const stock = stockLevels(movementStore.use())
  const pending = req.status === 'Pending'
  const [qty, setQty] = useState<Record<number, number>>(() =>
    Object.fromEntries(req.lines.map((l) => [l.itemId, l.approvedQty ?? Math.min(l.qty, stock.get(l.itemId) ?? 0)])),
  )
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [now] = useState(() => Date.now())
  const waited = daysSince(req.submittedAt, now)
  const approvedUnits = Object.values(qty).reduce((s, v) => s + v, 0)

  return (
    <>
      <DetailHead
        name={displayName(req.requestedBy)}
        status={<StatusBadge tone={STIRA_STATUS[req.status].tone}>{STIRA_STATUS[req.status].label}</StatusBadge>}
        facts={[
          req.id,
          req.requestedBy,
          `Submitted ${formatDateTime(req.submittedAt)}`,
          pending && (waited > APPROVAL_TARGET_DAYS ? `Waiting ${waited} days — longer than usual` : `Waiting ${waited} days`),
          !pending && req.approvedBy && `Decided by ${displayName(req.approvedBy)}`,
        ]}
        remarks={req.remarks}
      />
      {req.reason && <p className={styles.reason}>Not approved: {req.reason}</p>}
      <div className={styles.detailBody}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Item</th>
              <th className={styles.num}>Requested</th>
              <th className={styles.num}>In stock</th>
              <th>Last requested</th>
              <th className={styles.num}>Approve</th>
            </tr>
          </thead>
          <tbody>
            {req.lines.map((l) => {
              const item = itemById(l.itemId)
              const inStock = stock.get(l.itemId) ?? 0
              const last = lastRequested(req, l.itemId)
              return (
                <tr key={l.itemId}>
                  <td><strong>{item?.name}</strong><span className={styles.sub}>{item?.category}</span></td>
                  <td className={styles.num}>{l.qty}</td>
                  <td className={styles.num}>
                    <span className={inStock < l.qty ? styles.dangerText : undefined}>{inStock}</span>
                  </td>
                  <td>{last ? <>{formatDate(last.at)}<span className={styles.sub}>{last.qty} {item?.unit}</span></> : <span className={styles.sub}>First time</span>}</td>
                  <td className={styles.num}>
                    {pending ? (
                      <Stepper
                        value={qty[l.itemId]}
                        min={0}
                        max={Math.min(l.qty, inStock)}
                        label={`Units of ${item?.name} to approve`}
                        onChange={(v) => setQty((q) => ({ ...q, [l.itemId]: v }))}
                      />
                    ) : req.status === 'Rejected' ? '—' : (l.approvedQty ?? 0)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className={styles.detailFoot}>
        <p className={styles.footNote}>
          {pending
            ? `${approvedUnits} of ${units(req.lines)} units will be approved${approvedUnits < units(req.lines) ? ' — less than asked, limited by stock or your change' : ''}`
            : `${plural(units(req.lines), 'unit')} requested`}
        </p>
        {pending && (
          <div className={styles.footActions}>
            <button type="button" className={`${styles.btn} ${styles.dangerBtn}`} onClick={() => setRejecting(true)}>Reject</button>
            <button
              type="button"
              className={`${styles.btn} ${styles.primary}`}
              disabled={approvedUnits === 0}
              onClick={() => {
                approveRequisition(req.id, qty, by)
                onDone()
              }}
            >
              <Icon name="check" size={16} />
              Approve
            </button>
          </div>
        )}
      </div>

      {rejecting && (
        <Dialog
          title={`Reject ${req.id}?`}
          description={`${displayName(req.requestedBy)} will see your reason and can raise a new requisition.`}
          onClose={() => setRejecting(false)}
          actions={
            <>
              <button type="button" className={styles.btn} onClick={() => setRejecting(false)}>Cancel</button>
              <button
                type="button"
                className={`${styles.btn} ${styles.primary}`}
                onClick={() => {
                  if (!reason.trim()) return setReasonError('Give a reason')
                  rejectRequisition(req.id, reason.trim(), by)
                  setRejecting(false)
                  onDone()
                }}
              >
                Reject requisition
              </button>
            </>
          }
        >
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Reason</span>
            <input
              className={styles.input}
              value={reason}
              maxLength={200}
              aria-invalid={reasonError ? true : undefined}
              onChange={(e) => { setReason(e.target.value); setReasonError('') }}
            />
            {reasonError && <span className={styles.error}>{reasonError}</span>}
          </label>
        </Dialog>
      )}
    </>
  )
}
