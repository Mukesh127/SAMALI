import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PageHeader from '../../components/portal/PageHeader'
import Icon from '../../components/ui/Icon'
import { usePortal } from '../../components/layout/PortalLayout'
import { usePageTitle } from '../../hooks/usePageTitle'
import { CATEGORIES, type Category } from '../../data/stiraInventory'
import {
  MAX_LINES,
  REMARKS_MAX,
  STIRA_LINKS,
  STIRA_STATUS,
  catalogue,
  isOpen,
  itemById,
  linesSummary,
  requestStore,
  submitRequisition,
  type RequestLine,
} from '../../data/stira'
import styles from './Screens.module.css'

export default function RequisitionPage() {
  usePageTitle('Raise a requisition')
  const { user } = usePortal()
  const navigate = useNavigate()
  const open = requestStore.use().find((r) => r.requestedBy === user.username && isOpen(r))
  const items = useMemo(() => catalogue(), [])
  const [category, setCategory] = useState<Category | ''>('')
  const [itemId, setItemId] = useState('')
  const [qty, setQty] = useState('1')
  const [lines, setLines] = useState<RequestLine[]>([])
  const [remarks, setRemarks] = useState('')
  const [errors, setErrors] = useState<{ pick?: string; lines?: string; remarks?: string }>({})
  const [sent, setSent] = useState<string | null>(null)
  const itemRef = useRef<HTMLSelectElement>(null)
  const remarksRef = useRef<HTMLTextAreaElement>(null)

  const options = items.filter((i) => (!category || i.category === category) && !lines.some((l) => l.itemId === i.id))
  const full = lines.length >= MAX_LINES

  if (sent) {
    return (
      <div className={styles.page}>
        <PageHeader title="Requisition sent" />
        <div className={`${styles.notice} ${styles.success}`} role="status">
          <strong>{sent} is waiting for approval</strong>
          <p>An Admin will review it, usually within two working days. You’ll get a notification when it’s approved and again when it’s issued.</p>
          <div className={styles.links}>
            <Link to={`${STIRA_LINKS.myRequests}?id=${encodeURIComponent(sent)}`} className={styles.textLink}>Track this requisition</Link>
            <Link to={STIRA_LINKS.dashboard} className={styles.textLink}>Back to the STIRA dashboard</Link>
          </div>
        </div>
      </div>
    )
  }

  if (open) {
    return (
      <div className={styles.page}>
        <PageHeader title="Raise a requisition" />
        <div className={styles.notice}>
          <strong>You already have an open requisition</strong>
          <p>
            {open.id} ({linesSummary(open.lines)}) is {STIRA_STATUS[open.status].label.toLowerCase()}. Only one requisition can be open at a time,
            so you can raise the next once it’s issued{open.status === 'Pending' ? ' — or cancel it while it’s still waiting for approval' : ''}.
          </p>
          <div className={styles.links}>
            <Link to={`${STIRA_LINKS.myRequests}?id=${encodeURIComponent(open.id)}`} className={styles.textLink}>View {open.id}</Link>
          </div>
        </div>
      </div>
    )
  }

  const addLine = () => {
    const n = Number(qty)
    if (!itemId) {
      setErrors((e) => ({ ...e, pick: 'Choose an item' }))
      itemRef.current?.focus()
      return
    }
    if (!Number.isInteger(n) || n < 1 || n > 99) {
      setErrors((e) => ({ ...e, pick: 'Enter a quantity from 1 to 99' }))
      return
    }
    setLines((l) => [...l, { itemId: Number(itemId), qty: n }])
    setItemId('')
    setQty('1')
    setErrors((e) => ({ ...e, pick: undefined, lines: undefined }))
    itemRef.current?.focus()
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const found: typeof errors = {}
    if (lines.length === 0) found.lines = 'Add at least one item'
    if (!remarks.trim()) found.remarks = 'Say what the items are for'
    setErrors(found)
    if (found.lines) return itemRef.current?.focus()
    if (found.remarks) return remarksRef.current?.focus()
    try {
      setSent(submitRequisition(user.username, lines, remarks.trim()).id)
    } catch {
      setErrors({ lines: 'You already have an open requisition.' })
    }
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title="Raise a requisition"
        description={`Add up to ${MAX_LINES} items. An Admin approves the requisition, then the store issues it.`}
      />

      <form className={styles.page} onSubmit={onSubmit} noValidate>
        <section className={styles.card} aria-labelledby="pick-heading">
          <h2 id="pick-heading" className={styles.cardTitle}>Add items</h2>
          <div className={styles.pickRow}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Category</span>
              <select className={styles.input} value={category} onChange={(e) => { setCategory(e.target.value as Category | ''); setItemId('') }} disabled={full}>
                <option value="">All categories</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Item</span>
              <select
                ref={itemRef}
                className={styles.input}
                value={itemId}
                onChange={(e) => { setItemId(e.target.value); setErrors((x) => ({ ...x, pick: undefined })) }}
                aria-invalid={errors.pick === 'Choose an item' || undefined}
                disabled={full}
              >
                <option value="">Choose an item</option>
                {options.map((i) => <option key={i.id} value={i.id}>{i.name}{category ? '' : ` · ${i.category}`}</option>)}
              </select>
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Quantity</span>
              <input
                className={styles.input}
                type="number"
                inputMode="numeric"
                min={1}
                max={99}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addLine() } }}
                disabled={full}
              />
            </label>
            <button type="button" className={`${styles.btn} ${styles.primary}`} onClick={addLine} disabled={full}>
              <Icon name="plus" size={16} />
              Add item
            </button>
          </div>
          {errors.pick && <p className={styles.error} role="alert">{errors.pick}</p>}
          {full && <p className={styles.hint}>That’s the most one requisition can hold. Remove an item to add another.</p>}
        </section>

        <section className={styles.card} aria-labelledby="added-heading">
          <h2 id="added-heading" className={styles.cardTitle}>
            Added items
            <span className={styles.counter}>{lines.length} of {MAX_LINES}</span>
          </h2>
          {lines.length === 0 ? (
            <p className={errors.lines ? styles.error : styles.hint} role={errors.lines ? 'alert' : undefined}>
              {errors.lines ?? 'Items you add appear here.'}
            </p>
          ) : (
            <div className={styles.detailBody} style={{ padding: 0 }}>
              <table className={styles.table}>
                <thead>
                  <tr><th>Item</th><th>Category</th><th className={styles.num}>Quantity</th><th className={styles.num}><span className="visually-hidden">Remove</span></th></tr>
                </thead>
                <tbody>
                  {lines.map((l) => {
                    const item = itemById(l.itemId)
                    return (
                      <tr key={l.itemId}>
                        <td><strong>{item?.name}</strong></td>
                        <td>{item?.category}</td>
                        <td className={styles.num}>{l.qty} {item?.unit}</td>
                        <td className={styles.num}>
                          <button type="button" className={styles.iconBtn} onClick={() => setLines((all) => all.filter((x) => x.itemId !== l.itemId))} aria-label={`Remove ${item?.name}`}>
                            <Icon name="trash" size={14} />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          <label className={styles.field}>
            <span className={styles.fieldLabel}>Remarks</span>
            <textarea
              ref={remarksRef}
              className={styles.input}
              style={{ height: 110, padding: 14, resize: 'vertical' }}
              maxLength={REMARKS_MAX}
              value={remarks}
              onChange={(e) => { setRemarks(e.target.value); setErrors((x) => ({ ...x, remarks: undefined })) }}
              placeholder="What are the items for?"
              aria-invalid={errors.remarks ? true : undefined}
            />
            <span className={errors.remarks ? styles.error : styles.hint}>
              {errors.remarks ?? `${remarks.length} of ${REMARKS_MAX} characters`}
            </span>
          </label>

          <div className={styles.formActions}>
            <button type="button" className={styles.btn} onClick={() => navigate(STIRA_LINKS.dashboard)}>Cancel</button>
            <button type="submit" className={`${styles.btn} ${styles.primary}`}>
              Submit requisition
              <Icon name="arrowRight" size={16} />
            </button>
          </div>
        </section>
      </form>
    </div>
  )
}
