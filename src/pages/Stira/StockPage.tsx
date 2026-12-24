import { useMemo, useState } from 'react'
import DataTable, { type Column } from '../../components/portal/DataTable'
import Dialog from '../../components/portal/Dialog'
import PageHeader from '../../components/portal/PageHeader'
import SectionHead from '../../components/portal/SectionHead'
import Segmented from '../../components/portal/Segmented'
import StatusBadge from '../../components/portal/StatusBadge'
import Icon from '../../components/ui/Icon'
import { usePortal } from '../../components/layout/PortalLayout'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDateTime } from '../../data/dashboard'
import { catalogue, displayName, itemById, movementStore, recordDelivery, stockLevels, type StockMovement } from '../../data/stira'
import type { StockItem } from '../../data/stiraInventory'
import styles from './Screens.module.css'

type Filter = 'all' | 'low' | 'critical'
interface Row {
  item: StockItem
  inStock: number
  state: 'ok' | 'low' | 'critical'
}
const n = (v: number) => v.toLocaleString('en-IN')

export default function StockPage() {
  usePageTitle('Stock')
  const { user } = usePortal()
  const movements = movementStore.use()
  const levels = useMemo(() => stockLevels(movements), [movements])
  const rows: Row[] = catalogue().map((item) => {
    const inStock = levels.get(item.id) ?? 0
    return { item, inStock, state: inStock <= item.safetyStock ? 'critical' : inStock <= item.reorderLevel ? 'low' : 'ok' }
  })
  const [filter, setFilter] = useState<Filter>('all')
  const [delivering, setDelivering] = useState<number | 'new' | null>(null)
  const low = rows.filter((r) => r.state !== 'ok').length
  const critical = rows.filter((r) => r.state === 'critical').length
  const shown = filter === 'all' ? rows : rows.filter((r) => (filter === 'critical' ? r.state === 'critical' : r.state !== 'ok'))

  const columns: Column<Row>[] = [
    { key: 'item', label: 'Item', render: (r) => <><span className={styles.strong}>{r.item.name}</span><span className={styles.sub}>{r.item.category}</span></>, sortValue: (r) => r.item.name },
    { key: 'stock', label: 'In stock', render: (r) => `${n(r.inStock)} ${r.item.unit}`, sortValue: (r) => r.inStock, align: 'num' },
    { key: 'reorder', label: 'Reorder at', render: (r) => n(r.item.reorderLevel), sortValue: (r) => r.item.reorderLevel, align: 'num' },
    { key: 'order', label: 'On order', render: (r) => (r.item.onOrder ? n(r.item.onOrder) : '—'), sortValue: (r) => r.item.onOrder, align: 'num' },
    {
      key: 'state',
      label: 'Status',
      render: (r) => <StatusBadge tone={r.state === 'critical' ? 'danger' : r.state === 'low' ? 'warning' : 'success'}>{r.state === 'critical' ? 'Critical' : r.state === 'low' ? 'Low' : 'In stock'}</StatusBadge>,
      sortValue: (r) => (r.state === 'critical' ? 0 : r.state === 'low' ? 1 : 2),
    },
    { key: 'act', label: 'Actions', render: (r) => <button type="button" className={styles.btn} style={{ height: 36, padding: '0 14px' }} onClick={() => setDelivering(r.item.id)}><Icon name="plus" size={14} />Delivery</button>, align: 'end' },
  ]

  const moveColumns: Column<StockMovement>[] = [
    { key: 'at', label: 'When', render: (m) => formatDateTime(m.at), sortValue: (m) => m.at },
    { key: 'item', label: 'Item', render: (m) => <span className={styles.strong}>{itemById(m.itemId)?.name}</span>, sortValue: (m) => itemById(m.itemId)?.name ?? '' },
    { key: 'kind', label: 'Movement', render: (m) => <StatusBadge tone={m.qty > 0 ? 'success' : 'neutral'}>{m.kind}</StatusBadge>, sortValue: (m) => m.kind },
    { key: 'qty', label: 'Units', render: (m) => (m.qty > 0 ? `+${n(m.qty)}` : n(m.qty)), sortValue: (m) => m.qty, align: 'num' },
    { key: 'ref', label: 'Reference', render: (m) => m.ref, sortValue: (m) => m.ref },
    { key: 'by', label: 'By', render: (m) => displayName(m.by), sortValue: (m) => m.by },
  ]

  return (
    <div className={styles.page}>
      <PageHeader
        title="Stock"
        description="What’s in the store now. Record deliveries as they arrive; issues and returns update stock on their own."
        aside={
          <button type="button" className={`${styles.btn} ${styles.primary}`} onClick={() => setDelivering('new')}>
            <Icon name="plus" size={16} />
            Record a delivery
          </button>
        }
      />

      <ul className={styles.stats}>
        <li><span className={styles.statValue}>{n(rows.length)}</span><span className={styles.statLabel}>Items in the catalogue</span></li>
        <li><span className={styles.statValue}>{n(rows.reduce((s, r) => s + r.inStock, 0))}</span><span className={styles.statLabel}>Units in the store</span></li>
        <li><span className={`${styles.statValue} ${low ? styles.warnText : ''}`}>{low}</span><span className={styles.statLabel}>At or below reorder level</span></li>
        <li><span className={`${styles.statValue} ${critical ? styles.dangerText : ''}`}>{critical}</span><span className={styles.statLabel}>Critical, almost finished</span></li>
      </ul>

      <DataTable
        caption="Stock by item"
        columns={columns}
        rows={shown}
        rowKey={(r) => r.item.id}
        searchText={(r) => `${r.item.name} ${r.item.category}`}
        searchLabel="Search items or categories"
        toolbar={
          <Segmented<Filter>
            label="Show"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All', count: rows.length },
              { value: 'low', label: 'Low', count: low },
              { value: 'critical', label: 'Critical', count: critical },
            ]}
          />
        }
        initialSort={{ key: 'state', dir: 'asc' }}
        pageSizes={[10, 25, 50]}
      />

      <section aria-labelledby="moves-heading">
        <SectionHead id="moves-heading" title="Recorded here" />
        <DataTable
          caption="Deliveries, issues and returns recorded in STIRA"
          columns={moveColumns}
          rows={movements}
          rowKey={(m) => m.id}
          initialSort={{ key: 'at', dir: 'desc' }}
          emptyTitle="No deliveries, issues or returns recorded yet"
          pageSizes={[10, 25]}
        />
      </section>

      {delivering !== null && (
        <DeliveryDialog
          initialItem={delivering === 'new' ? undefined : delivering}
          onClose={() => setDelivering(null)}
          onSave={(itemId, qty, ref) => {
            recordDelivery(itemId, qty, ref, user.username)
            setDelivering(null)
          }}
        />
      )}
    </div>
  )
}

function DeliveryDialog({ initialItem, onClose, onSave }: { initialItem?: number; onClose: () => void; onSave: (itemId: number, qty: number, ref: string) => void }) {
  const [itemId, setItemId] = useState(initialItem ? String(initialItem) : '')
  const [qty, setQty] = useState('')
  const [ref, setRef] = useState('')
  const [errors, setErrors] = useState<{ item?: string; qty?: string; ref?: string }>({})
  const save = () => {
    const q = Number(qty)
    const found: typeof errors = {}
    if (!itemId) found.item = 'Choose an item'
    if (!Number.isInteger(q) || q < 1 || q > 100000) found.qty = 'Enter a whole number of units'
    if (!ref.trim()) found.ref = 'Enter the supply order or invoice number'
    setErrors(found)
    if (Object.keys(found).length === 0) onSave(Number(itemId), q, ref.trim())
  }
  return (
    <Dialog
      title="Record a delivery"
      description="Units are added to stock straight away."
      size="md"
      onClose={onClose}
      actions={
        <>
          <button type="button" className={styles.btn} onClick={onClose}>Cancel</button>
          <button type="button" className={`${styles.btn} ${styles.primary}`} onClick={save}>Add to stock</button>
        </>
      }
    >
      <div className={styles.page} style={{ gap: 16 }}>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Item</span>
          <select className={styles.input} value={itemId} aria-invalid={errors.item ? true : undefined} onChange={(e) => setItemId(e.target.value)}>
            <option value="">Choose an item</option>
            {catalogue().map((i) => <option key={i.id} value={i.id}>{i.name} · {i.category}</option>)}
          </select>
          {errors.item && <span className={styles.error}>{errors.item}</span>}
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Units received</span>
          <input className={styles.input} type="number" inputMode="numeric" min={1} value={qty} aria-invalid={errors.qty ? true : undefined} onChange={(e) => setQty(e.target.value)} />
          {errors.qty && <span className={styles.error}>{errors.qty}</span>}
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Supply order or invoice number</span>
          <input className={styles.input} value={ref} maxLength={40} aria-invalid={errors.ref ? true : undefined} onChange={(e) => setRef(e.target.value)} />
          {errors.ref && <span className={styles.error}>{errors.ref}</span>}
        </label>
      </div>
    </Dialog>
  )
}
