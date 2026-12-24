import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Dialog from '../../components/portal/Dialog'
import PageHeader from '../../components/portal/PageHeader'
import Icon from '../../components/ui/Icon'
import { usePortal } from '../../components/layout/PortalLayout'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDate } from '../../data/dashboard'
import { decideReturn, displayName, itemById, returnStore, units, type ReturnStatus, type StiraReturnRequest } from '../../data/stira'
import Queue from './Queue'
import { ReturnDetail } from './TrackPage'
import styles from './Screens.module.css'

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`

export default function ReturnApprovalsPage() {
  usePageTitle('Return approvals')
  const { user } = usePortal()
  const [params, setParams] = useSearchParams()
  const all = returnStore.use()
  const id = params.get('id') ?? undefined
  const selected = all.find((r) => r.id === id)
  const [tab, setTab] = useState<ReturnStatus>(() => selected?.status ?? 'Pending')
  const shown = all.filter((r) => r.status === tab).sort((a, b) => (tab === 'Pending' ? a.submittedAt.localeCompare(b.submittedAt) : b.submittedAt.localeCompare(a.submittedAt)))
  const select = (next?: string) => setParams(next ? { id: next } : {}, { replace: true })

  return (
    <div className={styles.page}>
      <PageHeader title="Return approvals" description="Check returned items at the store, then accept them back into stock or reject the return." />
      <Queue<ReturnStatus>
        label="Returns"
        tabs={(['Pending', 'Approved', 'Rejected'] as ReturnStatus[]).map((t) => ({ value: t, label: t === 'Approved' ? 'Accepted' : t, count: all.filter((r) => r.status === t).length }))}
        tab={tab}
        onTab={(t) => { setTab(t); select() }}
        entries={shown.map((r) => ({
          id: r.id,
          name: displayName(r.returnedBy),
          sub: `${r.id} · ${formatDate(r.submittedAt)}`,
          badge: plural(r.lines.length, 'item'),
          search: `${displayName(r.returnedBy)} ${r.id} ${r.forRequest} ${r.lines.map((l) => itemById(l.itemId)?.name).join(' ')}`,
        }))}
        selectedId={selected?.status === tab ? selected.id : undefined}
        onSelect={select}
        emptyTitle={tab === 'Pending' ? 'No returns waiting' : 'None yet'}
        detail={selected && <Decide key={selected.id + selected.status} ret={selected} by={user.username} onDone={() => select(all.find((r) => r.status === 'Pending' && r.id !== selected.id)?.id)} />}
      />
    </div>
  )
}

function Decide({ ret, by, onDone }: { ret: StiraReturnRequest; by: string; onDone: () => void }) {
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  return (
    <>
      <ReturnDetail ret={ret} admin />
      <div className={styles.detailFoot}>
        <p className={styles.footNote}>{plural(ret.lines.length, 'item')} · {plural(units(ret.lines), 'unit')}</p>
        {ret.status === 'Pending' && (
          <div className={styles.footActions}>
            <button type="button" className={`${styles.btn} ${styles.dangerBtn}`} onClick={() => setRejecting(true)}>Reject</button>
            <button type="button" className={`${styles.btn} ${styles.primary}`} onClick={() => { decideReturn(ret.id, true, by); onDone() }}>
              <Icon name="check" size={16} />
              Accept return
            </button>
          </div>
        )}
      </div>
      {rejecting && (
        <Dialog
          title={`Reject ${ret.id}?`}
          description="The items stay with the person who returned them. They’ll see your reason."
          onClose={() => setRejecting(false)}
          actions={
            <>
              <button type="button" className={styles.btn} onClick={() => setRejecting(false)}>Cancel</button>
              <button
                type="button"
                className={`${styles.btn} ${styles.primary}`}
                onClick={() => {
                  if (!reason.trim()) return setError('Give a reason')
                  decideReturn(ret.id, false, by, reason.trim())
                  setRejecting(false)
                  onDone()
                }}
              >
                Reject return
              </button>
            </>
          }
        >
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Reason</span>
            <input className={styles.input} value={reason} maxLength={200} aria-invalid={error ? true : undefined} onChange={(e) => { setReason(e.target.value); setError('') }} />
            {error && <span className={styles.error}>{error}</span>}
          </label>
        </Dialog>
      )}
    </>
  )
}
