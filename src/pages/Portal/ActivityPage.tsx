import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import StatusBadge from '../../components/portal/StatusBadge'
import EmptyState from '../../components/portal/EmptyState'
import PageHeader from '../../components/portal/PageHeader'
import SelectField from '../../components/ui/SelectField'
import TextField from '../../components/ui/TextField'
import Icon from '../../components/ui/Icon'
import { usePageTitle } from '../../hooks/usePageTitle'
import { activityLog, dateKey, formatDateTime } from '../../data/dashboard'
import styles from './ActivityPage.module.css'

const APPS = ['SAMALI', 'STIRA', 'MILAN', 'MIDAS', 'AEBAS']
const STATUSES = ['Success', 'Failed']
const PERIODS = [
  { value: '', label: 'Any time' },
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: 'custom', label: 'Custom range' },
]
const PAGE_SIZES = [10, 25, 50]
const COLUMNS = ['Activity', 'Application', 'Status', 'Date', 'IP address']
const DAY = 86_400_000

export default function ActivityPage() {
  usePageTitle('Activity log')
  // Filters live in the address, so refresh, back and shared links keep them
  const [params, setParams] = useSearchParams()
  const app = params.get('app') ?? ''
  const status = params.get('status') ?? ''
  const period = params.get('period') ?? ''
  const from = params.get('from') ?? ''
  const to = params.get('to') ?? ''
  const pageSize = PAGE_SIZES.includes(Number(params.get('size'))) ? Number(params.get('size')) : PAGE_SIZES[0]
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [today] = useState(() => Date.now())

  const update = (changes: Record<string, string | number>, keepPage = false) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value === '' || (key === 'size' && value === PAGE_SIZES[0])) next.delete(key)
      else next.set(key, String(value))
    }
    // Any filter change starts again from the first page
    if (!keepPage) next.delete('page')
    setParams(next, { replace: true })
  }

  const periodStart =
    period === 'today' ? dateKey(new Date(today).toISOString())
    : period === '7d' ? dateKey(new Date(today - 6 * DAY).toISOString())
    : period === '30d' ? dateKey(new Date(today - 29 * DAY).toISOString())
    : period === 'custom' ? from
    : ''
  const periodEnd = period === 'custom' ? to : ''

  const filtered = activityLog.filter((a) => {
    const day = dateKey(a.at)
    return (
      (!app || a.app === app) &&
      (!status || a.status === status) &&
      (!periodStart || day >= periodStart) &&
      (!periodEnd || day <= periodEnd)
    )
  })
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const current = Math.min(page, pageCount)
  const start = (current - 1) * pageSize
  const rows = filtered.slice(start, start + pageSize)
  const hasFilters = Boolean(app || status || period)

  return (
    <div className={styles.page}>
      <PageHeader
        title="Activity log"
        description="Sign-ins and requests made with your SAMALI account."
        aside={
          <p className={styles.total} aria-live="polite">
            {filtered.length} {filtered.length === 1 ? 'activity' : 'activities'}
          </p>
        }
      />

      <form className={styles.filters} role="search" aria-label="Filter activity" onSubmit={(e) => e.preventDefault()}>
        <SelectField label="Application" value={app} onChange={(e) => update({ app: e.target.value })}>
          <option value="">All applications</option>
          {APPS.map((name) => <option key={name}>{name}</option>)}
        </SelectField>
        <SelectField label="Status" value={status} onChange={(e) => update({ status: e.target.value })}>
          <option value="">Any status</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </SelectField>
        <SelectField
          label="Period"
          value={period}
          onChange={(e) => update(e.target.value === 'custom' ? { period: 'custom' } : { period: e.target.value, from: '', to: '' })}
        >
          {PERIODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </SelectField>
        <button
          type="button"
          className={styles.clear}
          disabled={!hasFilters}
          onClick={() => setParams(pageSize === PAGE_SIZES[0] ? {} : { size: String(pageSize) }, { replace: true })}
        >
          Clear filters
        </button>
        {period === 'custom' && (
          <div className={styles.range}>
            <TextField label="From" type="date" value={from} max={to || undefined} onChange={(e) => update({ from: e.target.value })} />
            <TextField label="To" type="date" value={to} min={from || undefined} onChange={(e) => update({ to: e.target.value })} />
          </div>
        )}
      </form>

      {rows.length === 0 ? (
        <EmptyState title="No activity found" body="Try another application, status or a wider period." />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className="visually-hidden">
              Your activity, newest first. Showing {start + 1} to {start + rows.length} of {filtered.length}.
            </caption>
            <thead>
              <tr>
                {COLUMNS.map((c) => <th key={c} scope="col">{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td className={styles.activity}>
                    <span className={styles.activityName}>{a.activity}</span>
                    <span className={styles.description}>{a.description}</span>
                  </td>
                  <td className={styles.app}>{a.app}</td>
                  <td className={styles.status}>
                    <StatusBadge tone={a.status === 'Success' ? 'success' : 'danger'}>{a.status}</StatusBadge>
                  </td>
                  <td className={styles.date}>
                    <time dateTime={a.at}>{formatDateTime(a.at)}</time>
                  </td>
                  <td className={styles.ip}>{a.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > 0 && (
        <nav className={styles.pager} aria-label="Activity pages">
          <p className={styles.showing}>
            Showing <strong>{start + 1}–{start + rows.length}</strong> of <strong>{filtered.length}</strong>
          </p>
          <label className={styles.perPage}>
            Rows per page
            <select value={pageSize} onChange={(e) => update({ size: Number(e.target.value) })}>
              {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <div className={styles.pageControls}>
            <button type="button" aria-label="Previous page" disabled={current === 1} onClick={() => update({ page: current - 1 }, true)}>
              <Icon name="chevronLeft" size={16} />
            </button>
            <span aria-current="page">Page {current} of {pageCount}</span>
            <button type="button" aria-label="Next page" disabled={current === pageCount} onClick={() => update({ page: current + 1 }, true)}>
              <Icon name="chevronRight" size={16} />
            </button>
          </div>
        </nav>
      )}
    </div>
  )
}
