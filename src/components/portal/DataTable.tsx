import { useState, type ReactNode } from 'react'
import Icon from '../ui/Icon'
import EmptyState from './EmptyState'
import styles from './DataTable.module.css'

export interface Column<T> {
  key: string
  label: string
  render: (row: T) => ReactNode
  /** Makes the column sortable */
  sortValue?: (row: T) => string | number
  className?: string
  /** end: right-aligned and full width on phones, e.g. an Edit button. num: a right-aligned figure */
  align?: 'end' | 'num'
}

interface DataTableProps<T> {
  caption: string
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string | number
  /** Text matched by the search box; no box when omitted */
  searchText?: (row: T) => string
  searchLabel?: string
  /** Extra controls beside the search, e.g. All / Active / Inactive */
  toolbar?: ReactNode
  initialSort?: { key: string; dir: 'asc' | 'desc' }
  pageSizes?: number[]
  emptyTitle?: string
}

const collator = new Intl.Collator('en-IN', { numeric: true, sensitivity: 'base' })

export default function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  searchText,
  searchLabel = 'Search',
  toolbar,
  initialSort,
  pageSizes = [10, 25, 50],
  emptyTitle = 'Nothing found',
}: DataTableProps<T>) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState(initialSort)
  const [pageSize, setPageSize] = useState(pageSizes[0])
  const [page, setPage] = useState(1)

  const q = query.trim().toLowerCase()
  const matched = q && searchText ? rows.filter((r) => searchText(r).toLowerCase().includes(q)) : rows
  const sortColumn = columns.find((c) => c.key === sort?.key)
  const sorted = sortColumn?.sortValue
    ? [...matched].sort((a, b) => {
        const va = sortColumn.sortValue!(a)
        const vb = sortColumn.sortValue!(b)
        const diff = typeof va === 'number' && typeof vb === 'number' ? va - vb : collator.compare(String(va), String(vb))
        return sort!.dir === 'asc' ? diff : -diff
      })
    : matched

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize))
  const current = Math.min(page, pageCount)
  const start = (current - 1) * pageSize
  const shown = sorted.slice(start, start + pageSize)

  const toggleSort = (key: string) => {
    setSort((s) => (s?.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }))
    setPage(1)
  }

  return (
    <div className={styles.wrap}>
      {(searchText || toolbar) && (
        <div className={styles.toolbar}>
          {searchText && (
            <label className={styles.search}>
              <span className="visually-hidden">{searchLabel}</span>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="7" cy="7" r="4.75" stroke="currentColor" strokeWidth="1.5" />
                <path d="M10.5 10.5L13.5 13.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <input
                type="search"
                value={query}
                placeholder={searchLabel}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPage(1)
                }}
              />
            </label>
          )}
          {toolbar}
        </div>
      )}

      {shown.length === 0 ? (
        <EmptyState title={emptyTitle} body={q ? `Nothing matches “${query.trim()}”.` : undefined} />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className="visually-hidden">
              {caption}. Showing {start + 1} to {start + shown.length} of {sorted.length}.
            </caption>
            <thead>
              <tr>
                {columns.map((c) => {
                  const dir = sort?.key === c.key ? sort.dir : undefined
                  return (
                    <th
                      key={c.key}
                      scope="col"
                      className={c.align ? styles[c.align] : undefined}
                      aria-sort={dir ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}
                    >
                      {c.sortValue ? (
                        <button type="button" className={styles.sort} onClick={() => toggleSort(c.key)}>
                          {c.label}
                          <span className={`${styles.sortIcon} ${dir ? styles[dir] : ''}`} aria-hidden="true">
                            <Icon name="chevronRight" size={12} />
                          </span>
                        </button>
                      ) : (
                        c.label
                      )}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={rowKey(row)}>
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      data-label={c.label}
                      className={[c.className, c.align && styles[c.align]].filter(Boolean).join(' ') || undefined}
                    >
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {sorted.length > 0 && (
        <nav className={styles.pager} aria-label={`${caption} pages`}>
          <p className={styles.showing}>
            Showing <strong>{start + 1}–{start + shown.length}</strong> of <strong>{sorted.length}</strong>
          </p>
          <label className={styles.perPage}>
            Rows per page
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value))
                setPage(1)
              }}
            >
              {pageSizes.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <div className={styles.pageControls}>
            <button type="button" aria-label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)}>
              <Icon name="chevronLeft" size={16} />
            </button>
            <span aria-current="page">Page {current} of {pageCount}</span>
            <button type="button" aria-label="Next page" disabled={current === pageCount} onClick={() => setPage(current + 1)}>
              <Icon name="chevronRight" size={16} />
            </button>
          </div>
        </nav>
      )}
    </div>
  )
}
