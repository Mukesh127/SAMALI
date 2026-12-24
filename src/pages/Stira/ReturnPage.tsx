import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/portal/PageHeader'
import EmptyState from '../../components/portal/EmptyState'
import Icon from '../../components/ui/Icon'
import { usePortal } from '../../components/layout/PortalLayout'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDate } from '../../data/dashboard'
import { STIRA_LINKS, itemById, requestStore, returnStore, submitReturn, type ReturnLine } from '../../data/stira'
import Stepper from './Stepper'
import styles from './Screens.module.css'

interface Pick {
  qty: number
  reason: string
}

export default function ReturnPage() {
  usePageTitle('Return an item')
  const { user } = usePortal()
  const [params, setParams] = useSearchParams()
  const returns = returnStore.use()
  const issued = requestStore
    .use()
    .filter((r) => r.requestedBy === user.username && r.status === 'Issued')
    .reverse()
  const requestId = params.get('request') ?? issued[0]?.id ?? ''
  const request = issued.find((r) => r.id === requestId)
  const [picks, setPicks] = useState<Record<number, Pick>>({})
  const [errors, setErrors] = useState<Record<number, string>>({})
  const [sent, setSent] = useState<string | null>(null)

  // Units already sent back (or waiting to be) against this requisition
  const alreadyReturned = (itemId: number) =>
    returns
      .filter((r) => r.forRequest === requestId && r.status !== 'Rejected')
      .reduce((s, r) => s + (r.lines.find((l) => l.itemId === itemId)?.qty ?? 0), 0)

  const lines = (request?.lines ?? [])
    .map((l) => ({ ...l, returnable: (l.approvedQty ?? 0) - alreadyReturned(l.itemId) }))
    .filter((l) => (l.approvedQty ?? 0) > 0)
  const chosen = Object.keys(picks).length

  if (sent) {
    return (
      <div className={styles.page}>
        <PageHeader title="Return sent" />
        <div className={`${styles.notice} ${styles.success}`} role="status">
          <strong>{sent} is waiting for approval</strong>
          <p>Take the items to the store. They’re added back to stock once an Admin accepts the return.</p>
          <div className={styles.links}>
            <Link to={`${STIRA_LINKS.myRequests}?view=returns&id=${encodeURIComponent(sent)}`} className={styles.textLink}>Track this return</Link>
            <Link to={STIRA_LINKS.dashboard} className={styles.textLink}>Back to the STIRA dashboard</Link>
          </div>
        </div>
      </div>
    )
  }

  const toggle = (itemId: number, on: boolean) => {
    setPicks((p) => {
      const next = { ...p }
      if (on) next[itemId] = { qty: 1, reason: '' }
      else delete next[itemId]
      return next
    })
    setErrors((e) => ({ ...e, [itemId]: '' }))
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!request) return
    const found: Record<number, string> = {}
    for (const [id, p] of Object.entries(picks)) if (!p.reason.trim()) found[Number(id)] = 'Give a reason'
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      document.getElementById(`reason-${first}`)?.focus()
      return
    }
    const out: ReturnLine[] = Object.entries(picks).map(([id, p]) => ({ itemId: Number(id), qty: p.qty, reason: p.reason.trim() }))
    setSent(submitReturn(user.username, request.id, out).id)
  }

  return (
    <div className={styles.page}>
      <PageHeader title="Return an item" description="Send back items you were issued and no longer need, so others can use them." />

      {issued.length === 0 ? (
        <EmptyState title="Nothing to return" body="Items you’ve been issued this year appear here." />
      ) : (
        <form className={styles.card} onSubmit={onSubmit} noValidate>
          <label className={styles.field} style={{ maxWidth: 520 }}>
            <span className={styles.fieldLabel}>Issued requisition</span>
            <select
              className={styles.input}
              value={requestId}
              onChange={(e) => {
                setParams({ request: e.target.value }, { replace: true })
                setPicks({})
                setErrors({})
              }}
            >
              {issued.map((r) => (
                <option key={r.id} value={r.id}>{r.id} · issued {formatDate(r.issuedAt!)}</option>
              ))}
            </select>
          </label>

          <h2 className={styles.cardTitle}>
            Items on {requestId}
            <span className={styles.counter}>{chosen} selected</span>
          </h2>

          <div className={styles.detailBody} style={{ padding: 0 }}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th><span className="visually-hidden">Return</span></th>
                  <th>Item</th>
                  <th className={styles.num}>Issued</th>
                  <th className={styles.num}>Return</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((l) => {
                  const item = itemById(l.itemId)
                  const pick = picks[l.itemId]
                  const none = l.returnable <= 0
                  return (
                    <tr key={l.itemId}>
                      <td>
                        <input
                          type="checkbox"
                          className={styles.check}
                          checked={Boolean(pick)}
                          disabled={none}
                          onChange={(e) => toggle(l.itemId, e.target.checked)}
                          aria-label={`Return ${item?.name}`}
                        />
                      </td>
                      <td>
                        <strong>{item?.name}</strong>
                        <span className={styles.sub}>{none ? 'Already returned' : item?.category}</span>
                      </td>
                      <td className={styles.num}>{l.approvedQty}</td>
                      <td className={styles.num}>
                        {pick ? (
                          <Stepper value={pick.qty} max={l.returnable} label={`Units of ${item?.name} to return`} onChange={(qty) => setPicks((p) => ({ ...p, [l.itemId]: { ...pick, qty } }))} />
                        ) : '—'}
                      </td>
                      <td style={{ minWidth: 220 }}>
                        {pick && (
                          <>
                            <input
                              id={`reason-${l.itemId}`}
                              className={styles.input}
                              style={{ height: 40 }}
                              maxLength={120}
                              value={pick.reason}
                              placeholder="e.g. Not compatible"
                              aria-label={`Reason for returning ${item?.name}`}
                              aria-invalid={errors[l.itemId] ? true : undefined}
                              onChange={(e) => {
                                setPicks((p) => ({ ...p, [l.itemId]: { ...pick, reason: e.target.value } }))
                                setErrors((x) => ({ ...x, [l.itemId]: '' }))
                              }}
                            />
                            {errors[l.itemId] && <span className={styles.error}>{errors[l.itemId]}</span>}
                          </>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className={styles.formActions}>
            <button type="submit" className={`${styles.btn} ${styles.primary}`} disabled={chosen === 0}>
              <Icon name="upload" size={16} />
              {chosen === 0 ? 'Choose items to return' : `Submit return (${chosen})`}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
