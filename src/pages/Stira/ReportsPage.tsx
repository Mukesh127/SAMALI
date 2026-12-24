import { useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import DataTable, { type Column } from '../../components/portal/DataTable'
import PageHeader from '../../components/portal/PageHeader'
import StatusBadge from '../../components/portal/StatusBadge'
import Icon from '../../components/ui/Icon'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDate } from '../../data/dashboard'
import { divisionStore } from '../../data/masters'
import { userStore } from '../../data/users'
import { CATEGORIES, stiraYear } from '../../data/stiraInventory'
import {
  RETURN_STATUS,
  STIRA_STATUS,
  catalogue,
  displayName,
  itemById,
  linesSummary,
  movementStore,
  requestStore,
  returnStore,
  stockLevels,
  units,
  type StiraItemRequest,
  type StiraReturnRequest,
} from '../../data/stira'
import styles from './Screens.module.css'

const REPORTS = [
  { key: 'requests', label: 'Requisitions', about: 'Every requisition with its approval and issue dates.' },
  { key: 'returns', label: 'Returns', about: 'Items returned to the store and what happened to each return.' },
  { key: 'ledger', label: 'Stock ledger', about: 'Opening stock, receipts, consumption and closing stock for each item, month by month.' },
  { key: 'low', label: 'Low stock', about: 'Items at or below their reorder level.' },
  { key: 'division', label: 'Division-wise', about: 'Requisitions and units issued to each division.' },
] as const
type ReportKey = (typeof REPORTS)[number]['key']

const n = (v: number) => v.toLocaleString('en-IN')

/** Download rows as a CSV file the browser saves */
function downloadCsv(name: string, header: string[], rows: (string | number)[][]) {
  const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
  const csv = [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `stira-${name}-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function ReportsPage() {
  usePageTitle('Reports')
  const [params, setParams] = useSearchParams()
  const key = (REPORTS.find((r) => r.key === params.get('report'))?.key ?? 'requests') as ReportKey
  const report = REPORTS.find((r) => r.key === key)!

  return (
    <div className={styles.page}>
      <PageHeader title="Reports" description="Look up STIRA records and export them as CSV for Excel." />
      <nav className={styles.reportTabs} aria-label="Reports">
        {REPORTS.map((r) => (
          <button key={r.key} type="button" aria-current={r.key === key ? 'page' : undefined} onClick={() => setParams({ report: r.key }, { replace: true })}>
            {r.label}
          </button>
        ))}
      </nav>
      <p className={styles.footNote} style={{ marginTop: -16 }}>{report.about}</p>
      {key === 'requests' && <RequestsReport />}
      {key === 'returns' && <ReturnsReport />}
      {key === 'ledger' && <LedgerReport />}
      {key === 'low' && <LowStockReport />}
      {key === 'division' && <DivisionReport />}
    </div>
  )
}

function Stats({ items }: { items: [string, number | string][] }) {
  return (
    <ul className={styles.stats} style={{ '--cols': items.length } as React.CSSProperties}>
      {items.map(([label, value]) => (
        <li key={label}><span className={styles.statValue}>{typeof value === 'number' ? n(value) : value}</span><span className={styles.statLabel}>{label}</span></li>
      ))}
    </ul>
  )
}

function ExportButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className={styles.btn} onClick={onClick}>
      <Icon name="download" size={16} />
      Export CSV
    </button>
  )
}

function Filters({ children }: { children: ReactNode }) {
  return <div className={styles.filters}>{children}</div>
}

const divisionOf = (username: string) => {
  const u = userStore.get().find((x) => x.username === username)
  return divisionStore.get().find((d) => d.id === u?.divisionId)
}

/* ---------- Requisitions ---------- */

function RequestsReport() {
  const all = requestStore.use()
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const rows = all.filter((r) => (!status || r.status === status) && (!from || r.submittedAt.slice(0, 10) >= from) && (!to || r.submittedAt.slice(0, 10) <= to))
  const count = (s: string) => rows.filter((r) => r.status === s).length
  const columns: Column<StiraItemRequest>[] = [
    { key: 'id', label: 'Request', render: (r) => <span className={styles.strong}>{r.id}</span>, sortValue: (r) => r.id },
    { key: 'by', label: 'Requested by', render: (r) => <>{displayName(r.requestedBy)}<span className={styles.sub}>{divisionOf(r.requestedBy)?.code}</span></>, sortValue: (r) => displayName(r.requestedBy) },
    { key: 'items', label: 'Items', render: (r) => linesSummary(r.lines), sortValue: (r) => r.lines.length },
    { key: 'units', label: 'Units', render: (r) => units(r.lines), sortValue: (r) => units(r.lines), align: 'num' },
    { key: 'sub', label: 'Submitted', render: (r) => formatDate(r.submittedAt), sortValue: (r) => r.submittedAt },
    { key: 'issued', label: 'Issued', render: (r) => (r.issuedAt ? formatDate(r.issuedAt) : '—'), sortValue: (r) => r.issuedAt ?? '' },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge tone={STIRA_STATUS[r.status].tone}>{r.status}</StatusBadge>, sortValue: (r) => r.status },
  ]
  return (
    <>
      <Stats items={[['Requisitions', rows.length], ['Pending', count('Pending')], ['Approved', count('Approved')], ['Issued', count('Issued')], ['Rejected or cancelled', count('Rejected') + count('Cancelled')]]} />
      <Filters>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Status</span>
          <select className={styles.input} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {Object.keys(STIRA_STATUS).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Submitted from</span>
          <input className={styles.input} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>To</span>
          <input className={styles.input} type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <ExportButton
          onClick={() =>
            downloadCsv('requisitions', ['Request', 'Requested by', 'Username', 'Division', 'Items', 'Units', 'Submitted', 'Approved', 'Issued', 'Status'], rows.map((r) => [
              r.id, displayName(r.requestedBy), r.requestedBy, divisionOf(r.requestedBy)?.displayName ?? '', linesSummary(r.lines, 99), units(r.lines),
              r.submittedAt.slice(0, 10), r.approvedAt?.slice(0, 10) ?? '', r.issuedAt?.slice(0, 10) ?? '', r.status,
            ]))
          }
        />
      </Filters>
      <DataTable
        caption="Requisitions"
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        searchText={(r) => `${r.id} ${displayName(r.requestedBy)} ${r.requestedBy} ${linesSummary(r.lines, 99)}`}
        searchLabel="Search request, person or item"
        initialSort={{ key: 'sub', dir: 'desc' }}
      />
    </>
  )
}

/* ---------- Returns ---------- */

function ReturnsReport() {
  const all = returnStore.use()
  const columns: Column<StiraReturnRequest>[] = [
    { key: 'id', label: 'Return', render: (r) => <span className={styles.strong}>{r.id}</span>, sortValue: (r) => r.id },
    { key: 'for', label: 'For requisition', render: (r) => r.forRequest, sortValue: (r) => r.forRequest },
    { key: 'by', label: 'Returned by', render: (r) => displayName(r.returnedBy), sortValue: (r) => displayName(r.returnedBy) },
    { key: 'items', label: 'Items', render: (r) => <>{linesSummary(r.lines)}<span className={styles.sub}>{r.lines.map((l) => l.reason).join('; ')}</span></>, sortValue: (r) => r.lines.length },
    { key: 'units', label: 'Units', render: (r) => units(r.lines), sortValue: (r) => units(r.lines), align: 'num' },
    { key: 'sub', label: 'Submitted', render: (r) => formatDate(r.submittedAt), sortValue: (r) => r.submittedAt },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge tone={RETURN_STATUS[r.status].tone}>{RETURN_STATUS[r.status].label}</StatusBadge>, sortValue: (r) => r.status },
  ]
  return (
    <>
      <Stats items={[['Returns', all.length], ['Pending', all.filter((r) => r.status === 'Pending').length], ['Accepted', all.filter((r) => r.status === 'Approved').length], ['Units back in stock', all.filter((r) => r.status === 'Approved').reduce((s, r) => s + units(r.lines), 0)]]} />
      <Filters>
        <ExportButton
          onClick={() =>
            downloadCsv('returns', ['Return', 'For requisition', 'Returned by', 'Items', 'Reasons', 'Units', 'Submitted', 'Status'], all.map((r) => [
              r.id, r.forRequest, displayName(r.returnedBy), linesSummary(r.lines, 99), r.lines.map((l) => l.reason).join('; '), units(r.lines), r.submittedAt.slice(0, 10), RETURN_STATUS[r.status].label,
            ]))
          }
        />
      </Filters>
      <DataTable caption="Returns" columns={columns} rows={all} rowKey={(r) => r.id} searchText={(r) => `${r.id} ${r.forRequest} ${displayName(r.returnedBy)} ${linesSummary(r.lines, 99)}`} searchLabel="Search return, person or item" initialSort={{ key: 'sub', dir: 'desc' }} />
    </>
  )
}

/* ---------- Stock ledger ---------- */

interface LedgerRow {
  key: string
  month: string
  monthKey: string
  name: string
  category: string
  opening: number
  received: number
  consumed: number
  closing: number
}

function LedgerReport() {
  const year = stiraYear('2026-27')
  const months = year.months.filter((m) => m.hasData)
  const [month, setMonth] = useState(months.at(-1)?.key ?? '')
  const [category, setCategory] = useState('')
  const all: LedgerRow[] = year.items.flatMap((item) =>
        year.months.flatMap((m, i) => {
          if (!m.hasData) return []
          const row = year.ledger.get(item.id)![i]
          return [{ key: `${item.id}-${m.key}`, month: `${m.short} ${m.year}`, monthKey: m.key, name: item.name, category: item.category, ...row }]
        }),
      )
  const rows = all.filter((r) => (!month || r.monthKey === month) && (!category || r.category === category))
  const sum = (k: 'received' | 'consumed' | 'closing') => rows.reduce((s, r) => s + r[k], 0)
  const columns: Column<LedgerRow>[] = [
    { key: 'name', label: 'Item', render: (r) => <><span className={styles.strong}>{r.name}</span><span className={styles.sub}>{r.category}</span></>, sortValue: (r) => r.name },
    { key: 'month', label: 'Month', render: (r) => r.month, sortValue: (r) => r.monthKey },
    { key: 'opening', label: 'Opening', render: (r) => n(r.opening), sortValue: (r) => r.opening, align: 'num' },
    { key: 'received', label: 'Received', render: (r) => (r.received ? <span style={{ color: 'var(--color-success)' }}>+{n(r.received)}</span> : '0'), sortValue: (r) => r.received, align: 'num' },
    { key: 'consumed', label: 'Consumed', render: (r) => (r.consumed ? `−${n(r.consumed)}` : '0'), sortValue: (r) => r.consumed, align: 'num' },
    { key: 'closing', label: 'Closing', render: (r) => <span className={styles.strong}>{n(r.closing)}</span>, sortValue: (r) => r.closing, align: 'num' },
  ]
  return (
    <>
      <Stats items={[['Ledger entries', rows.length], ['Units received', sum('received')], ['Units consumed', sum('consumed')], ['Closing balance', sum('closing')]]} />
      <Filters>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Month</span>
          <select className={styles.input} value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">All months</option>
            {months.map((m) => <option key={m.key} value={m.key}>{m.name} {m.year}</option>)}
          </select>
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Category</span>
          <select className={styles.input} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <ExportButton onClick={() => downloadCsv('stock-ledger', ['Item', 'Category', 'Month', 'Opening', 'Received', 'Consumed', 'Closing'], rows.map((r) => [r.name, r.category, r.month, r.opening, r.received, r.consumed, r.closing]))} />
      </Filters>
      <DataTable caption="Stock ledger" columns={columns} rows={rows} rowKey={(r) => r.key} searchText={(r) => r.name} searchLabel="Search items" initialSort={{ key: 'name', dir: 'asc' }} />
      <p className={styles.hint}>Monthly figures for FY 2026-27. Deliveries, issues and returns recorded in STIRA this month are listed on the Stock page.</p>
    </>
  )
}

/* ---------- Low stock ---------- */

function LowStockReport() {
  const levels = stockLevels(movementStore.use())
  const rows = catalogue()
    .map((item) => ({ item, inStock: levels.get(item.id) ?? 0 }))
    .filter((r) => r.inStock <= r.item.reorderLevel)
  type R = (typeof rows)[number]
  const columns: Column<R>[] = [
    { key: 'name', label: 'Item', render: (r) => <><span className={styles.strong}>{r.item.name}</span><span className={styles.sub}>{r.item.category}</span></>, sortValue: (r) => r.item.name },
    { key: 'stock', label: 'In stock', render: (r) => n(r.inStock), sortValue: (r) => r.inStock, align: 'num' },
    { key: 'reorder', label: 'Reorder at', render: (r) => n(r.item.reorderLevel), sortValue: (r) => r.item.reorderLevel, align: 'num' },
    { key: 'short', label: 'Short by', render: (r) => n(r.item.reorderLevel - r.inStock), sortValue: (r) => r.item.reorderLevel - r.inStock, align: 'num' },
    { key: 'order', label: 'On order', render: (r) => (r.item.onOrder ? n(r.item.onOrder) : '—'), sortValue: (r) => r.item.onOrder, align: 'num' },
    { key: 'state', label: 'Status', render: (r) => <StatusBadge tone={r.inStock <= r.item.safetyStock ? 'danger' : 'warning'}>{r.inStock <= r.item.safetyStock ? 'Critical' : 'Low'}</StatusBadge>, sortValue: (r) => r.inStock / r.item.reorderLevel },
  ]
  return (
    <>
      <Stats items={[['Items low', rows.length], ['Critical', rows.filter((r) => r.inStock <= r.item.safetyStock).length], ['Units short', rows.reduce((s, r) => s + r.item.reorderLevel - r.inStock, 0)]]} />
      <Filters>
        <ExportButton onClick={() => downloadCsv('low-stock', ['Item', 'Category', 'In stock', 'Reorder at', 'Short by', 'On order'], rows.map((r) => [r.item.name, r.item.category, r.inStock, r.item.reorderLevel, r.item.reorderLevel - r.inStock, r.item.onOrder]))} />
      </Filters>
      <DataTable caption="Low stock" columns={columns} rows={rows} rowKey={(r) => r.item.id} initialSort={{ key: 'state', dir: 'asc' }} emptyTitle="Everything is above its reorder level" />
    </>
  )
}

/* ---------- Division-wise ---------- */

function DivisionReport() {
  const all = requestStore.use()
  const divisions = divisionStore.use()
  const rows = divisions
    .map((d) => {
      const reqs = all.filter((r) => divisionOf(r.requestedBy)?.id === d.id)
      const issued = reqs.filter((r) => r.status === 'Issued')
      return {
        division: d,
        requests: reqs.length,
        issued: issued.length,
        units: issued.reduce((s, r) => s + r.lines.reduce((x, l) => x + (l.approvedQty ?? 0), 0), 0),
        top: topItem(issued),
      }
    })
    .filter((r) => r.requests > 0)
  type R = (typeof rows)[number]
  const columns: Column<R>[] = [
    { key: 'div', label: 'Division', render: (r) => <><span className={styles.strong}>{r.division.displayName}</span><span className={styles.sub}>{r.division.code}</span></>, sortValue: (r) => r.division.displayName },
    { key: 'req', label: 'Requisitions', render: (r) => n(r.requests), sortValue: (r) => r.requests, align: 'num' },
    { key: 'iss', label: 'Issued', render: (r) => n(r.issued), sortValue: (r) => r.issued, align: 'num' },
    { key: 'units', label: 'Units issued', render: (r) => <span className={styles.strong}>{n(r.units)}</span>, sortValue: (r) => r.units, align: 'num' },
    { key: 'top', label: 'Most issued item', render: (r) => r.top ?? '—', sortValue: (r) => r.top ?? '' },
  ]
  return (
    <>
      <Stats items={[['Divisions', rows.length], ['Requisitions', rows.reduce((s, r) => s + r.requests, 0)], ['Units issued', rows.reduce((s, r) => s + r.units, 0)]]} />
      <Filters>
        <ExportButton onClick={() => downloadCsv('division-wise', ['Division', 'Code', 'Requisitions', 'Issued', 'Units issued', 'Most issued item'], rows.map((r) => [r.division.displayName, r.division.code, r.requests, r.issued, r.units, r.top ?? '']))} />
      </Filters>
      <DataTable caption="Division-wise" columns={columns} rows={rows} rowKey={(r) => r.division.id} initialSort={{ key: 'units', dir: 'desc' }} />
    </>
  )
}

function topItem(reqs: StiraItemRequest[]) {
  const totals = new Map<number, number>()
  for (const r of reqs) for (const l of r.lines) totals.set(l.itemId, (totals.get(l.itemId) ?? 0) + (l.approvedQty ?? 0))
  const best = [...totals].sort((a, b) => b[1] - a[1])[0]
  return best ? itemById(best[0])?.name : undefined
}
