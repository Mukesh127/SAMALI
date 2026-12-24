import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Dialog from '../../components/portal/Dialog'
import PageHeader from '../../components/portal/PageHeader'
import Segmented from '../../components/portal/Segmented'
import StatusBadge from '../../components/portal/StatusBadge'
import Icon from '../../components/ui/Icon'
import { usePortal } from '../../components/layout/PortalLayout'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDate, formatDateTime } from '../../data/dashboard'
import {
  RETURN_STATUS,
  STIRA_LINKS,
  STIRA_STATUS,
  cancelRequisition,
  displayName,
  itemById,
  requestStore,
  returnStore,
  units,
  type StiraItemRequest,
  type StiraReturnRequest,
} from '../../data/stira'
import Queue, { DetailHead } from './Queue'
import styles from './Screens.module.css'

type View = 'requests' | 'returns'
type RequestTab = 'Pending' | 'Approved' | 'Issued' | 'Closed'
type ReturnTab = 'Pending' | 'Approved' | 'Rejected'

const requestTab = (r: StiraItemRequest): RequestTab => (r.status === 'Rejected' || r.status === 'Cancelled' ? 'Closed' : r.status)
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`

export default function TrackPage() {
  usePageTitle('Track my requests')
  const { user } = usePortal()
  const [params, setParams] = useSearchParams()
  const view: View = params.get('view') === 'returns' ? 'returns' : 'requests'
  const id = params.get('id') ?? undefined
  const select = (next: string | undefined, v: View = view) => {
    const p: Record<string, string> = {}
    if (v === 'returns') p.view = 'returns'
    if (next) p.id = next
    setParams(p, { replace: true })
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title="Track my requests"
        description="Follow your requisitions and returns, and the items on each."
        aside={
          <Segmented<View>
            label="Show"
            value={view}
            onChange={(v) => select(undefined, v)}
            options={[
              { value: 'requests', label: 'Requisitions' },
              { value: 'returns', label: 'Returns' },
            ]}
          />
        }
      />
      {view === 'requests' ? <Requests username={user.username} id={id} onSelect={select} /> : <Returns username={user.username} id={id} onSelect={select} />}
    </div>
  )
}

function Requests({ username, id, onSelect }: { username: string; id?: string; onSelect: (id: string | undefined) => void }) {
  const mine = requestStore.use().filter((r) => r.requestedBy === username).reverse()
  const selected = mine.find((r) => r.id === id)
  const [tab, setTab] = useState<RequestTab>(() => (selected ? requestTab(selected) : mine.some((r) => r.status === 'Pending') ? 'Pending' : 'Approved'))
  const shown = mine.filter((r) => requestTab(r) === tab)
  const count = (t: RequestTab) => mine.filter((r) => requestTab(r) === t).length

  return (
    <Queue<RequestTab>
      label="My requisitions"
      tabs={(['Pending', 'Approved', 'Issued', 'Closed'] as RequestTab[]).map((t) => ({ value: t, label: t, count: count(t) }))}
      tab={tab}
      onTab={(t) => { setTab(t); onSelect(undefined) }}
      entries={shown.map((r) => ({
        id: r.id,
        name: r.id,
        sub: `${formatDate(r.submittedAt)} · ${STIRA_STATUS[r.status].label}`,
        badge: plural(r.lines.length, 'item'),
        search: `${r.id} ${r.lines.map((l) => itemById(l.itemId)?.name).join(' ')}`,
      }))}
      selectedId={selected && requestTab(selected) === tab ? selected.id : undefined}
      onSelect={onSelect}
      emptyTitle={`No ${tab.toLowerCase()} requisitions`}
      detail={selected && <RequestDetail req={selected} />}
    />
  )
}

function RequestDetail({ req }: { req: StiraItemRequest }) {
  const [cancelling, setCancelling] = useState(false)
  const [reason, setReason] = useState('')
  const approvedUnits = req.lines.reduce((s, l) => s + (l.approvedQty ?? 0), 0)
  const decided = req.status !== 'Pending' && req.status !== 'Cancelled'

  return (
    <>
      <DetailHead
        name={displayName(req.requestedBy)}
        status={<StatusBadge tone={STIRA_STATUS[req.status].tone}>{STIRA_STATUS[req.status].label}</StatusBadge>}
        facts={[req.id, `Submitted ${formatDateTime(req.submittedAt)}`, plural(req.lines.length, 'item'), req.issuedAt && `Issued ${formatDate(req.issuedAt)} to ${req.handedTo}`]}
        remarks={req.remarks}
      />
      {req.reason && <p className={styles.reason}>{req.status === 'Cancelled' ? 'Cancelled' : 'Not approved'}: {req.reason}</p>}
      <div className={styles.detailBody}>
        <table className={styles.table}>
          <thead>
            <tr><th>Item</th><th className={styles.num}>Requested</th><th className={styles.num}>Approved</th></tr>
          </thead>
          <tbody>
            {req.lines.map((l) => {
              const item = itemById(l.itemId)
              return (
                <tr key={l.itemId}>
                  <td><strong>{item?.name}</strong><span className={styles.sub}>{item?.category}</span></td>
                  <td className={styles.num}>{l.qty}</td>
                  <td className={styles.num}>{decided && req.status !== 'Rejected' ? (l.approvedQty ?? 0) : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className={styles.detailFoot}>
        <p className={styles.footNote}>
          {plural(units(req.lines), 'unit')} requested
          {decided && req.status !== 'Rejected' ? ` · ${approvedUnits} approved` : ''}
        </p>
        <div className={styles.footActions}>
          {req.status === 'Pending' && (
            <button type="button" className={`${styles.btn} ${styles.dangerBtn}`} onClick={() => setCancelling(true)}>Cancel requisition</button>
          )}
          {req.status === 'Issued' && (
            <Link to={`${STIRA_LINKS.returnItem}?request=${encodeURIComponent(req.id)}`} className={styles.btn}>Return items</Link>
          )}
          <button type="button" className={styles.btn} onClick={() => window.print()}>
            <Icon name="print" size={16} />
            Print
          </button>
        </div>
      </div>

      {cancelling && (
        <Dialog
          title={`Cancel ${req.id}?`}
          description="It’s still waiting for approval, so you can cancel it. You can then raise a new requisition."
          onClose={() => setCancelling(false)}
          actions={
            <>
              <button type="button" className={styles.btn} onClick={() => setCancelling(false)}>Keep it</button>
              <button
                type="button"
                className={`${styles.btn} ${styles.primary}`}
                onClick={() => {
                  cancelRequisition(req.id, reason.trim() || 'Cancelled by the requester')
                  setCancelling(false)
                }}
              >
                Cancel requisition
              </button>
            </>
          }
        >
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Reason (optional)</span>
            <input className={styles.input} value={reason} maxLength={120} onChange={(e) => setReason(e.target.value)} />
          </label>
        </Dialog>
      )}
    </>
  )
}

function Returns({ username, id, onSelect }: { username: string; id?: string; onSelect: (id: string | undefined) => void }) {
  const mine = returnStore.use().filter((r) => r.returnedBy === username).reverse()
  const selected = mine.find((r) => r.id === id)
  const [tab, setTab] = useState<ReturnTab>(() => selected?.status ?? 'Pending')
  const shown = mine.filter((r) => r.status === tab)

  return (
    <Queue<ReturnTab>
      label="My returns"
      tabs={(['Pending', 'Approved', 'Rejected'] as ReturnTab[]).map((t) => ({ value: t, label: t === 'Approved' ? 'Accepted' : t, count: mine.filter((r) => r.status === t).length }))}
      tab={tab}
      onTab={(t) => { setTab(t); onSelect(undefined) }}
      entries={shown.map((r) => ({
        id: r.id,
        name: r.id,
        sub: `${formatDate(r.submittedAt)} · for ${r.forRequest}`,
        badge: plural(r.lines.length, 'item'),
        search: `${r.id} ${r.forRequest} ${r.lines.map((l) => itemById(l.itemId)?.name).join(' ')}`,
      }))}
      selectedId={selected?.status === tab ? selected.id : undefined}
      onSelect={onSelect}
      emptyTitle={`No ${tab === 'Approved' ? 'accepted' : tab.toLowerCase()} returns`}
      detail={selected && <ReturnDetail ret={selected} />}
    />
  )
}

export function ReturnDetail({ ret, admin }: { ret: StiraReturnRequest; admin?: boolean }) {
  return (
    <>
      <DetailHead
        name={displayName(ret.returnedBy)}
        status={<StatusBadge tone={RETURN_STATUS[ret.status].tone}>{RETURN_STATUS[ret.status].label}</StatusBadge>}
        facts={[ret.id, `For ${ret.forRequest}`, `Submitted ${formatDateTime(ret.submittedAt)}`, ret.decidedAt && `Decided ${formatDate(ret.decidedAt)}`]}
      />
      {ret.reason && <p className={styles.reason}>Not accepted: {ret.reason}</p>}
      <div className={styles.detailBody}>
        <table className={styles.table}>
          <thead>
            <tr><th>Item</th><th>Reason</th><th className={styles.num}>Returning</th></tr>
          </thead>
          <tbody>
            {ret.lines.map((l) => {
              const item = itemById(l.itemId)
              return (
                <tr key={l.itemId}>
                  <td><strong>{item?.name}</strong><span className={styles.sub}>{item?.category}</span></td>
                  <td>{l.reason}</td>
                  <td className={styles.num}>{l.qty}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {!admin && (
        <div className={styles.detailFoot}>
          <p className={styles.footNote}>
            {ret.status === 'Pending' ? 'Hand the items to the store. They’re added back to stock once accepted.' : `${plural(units(ret.lines), 'unit')} returned`}
          </p>
        </div>
      )}
    </>
  )
}
