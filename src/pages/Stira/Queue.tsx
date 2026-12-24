import { useState, type ReactNode } from 'react'
import EmptyState from '../../components/portal/EmptyState'
import Segmented from '../../components/portal/Segmented'
import Icon from '../../components/ui/Icon'
import { initials } from '../../data/dashboard'
import styles from './Screens.module.css'

export interface QueueEntry {
  id: string
  name: string
  /** e.g. the request number and date */
  sub: string
  badge: string
  search: string
}

interface QueueProps<T extends string> {
  label: string
  tabs?: { value: T; label: string; count: number }[]
  tab?: T
  onTab?: (tab: T) => void
  entries: QueueEntry[]
  selectedId?: string
  onSelect: (id: string | undefined) => void
  detail: ReactNode
  emptyTitle: string
}

// A list of requests beside the one being looked at. On phones the list and the detail take turns.
export default function Queue<T extends string>({ label, tabs, tab, onTab, entries, selectedId, onSelect, detail, emptyTitle }: QueueProps<T>) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const shown = q ? entries.filter((e) => e.search.toLowerCase().includes(q)) : entries
  const selected = entries.some((e) => e.id === selectedId)

  return (
    <div className={styles.queue} data-detail={selected || undefined}>
      <section className={styles.list} aria-label={label}>
        <div className={styles.listTools}>
          {tabs && tab && onTab && <Segmented<T> label={`${label}: show`} value={tab} onChange={onTab} options={tabs} />}
          <label className={styles.search}>
            <Icon name="search" size={16} />
            <span className="visually-hidden">Search {label.toLowerCase()}</span>
            <input type="search" placeholder="Search by name, number or item" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
        </div>
        {shown.length === 0 ? (
          <EmptyState title={q ? `Nothing matches “${query.trim()}”` : emptyTitle} />
        ) : (
          <ul className={styles.entries}>
            {shown.map((e) => (
              <li key={e.id}>
                <button type="button" className={styles.entry} aria-current={e.id === selectedId || undefined} onClick={() => onSelect(e.id)}>
                  <span className={styles.initials} aria-hidden="true">{initials(e.name)}</span>
                  <span className={styles.entryText}>
                    <span className={styles.entryName}>{e.name}</span>
                    <span className={styles.entrySub}>{e.sub}</span>
                  </span>
                  <span className={styles.entryBadge}>{e.badge}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className={styles.listFoot}>{shown.length} of {entries.length}</p>
      </section>

      <section className={styles.detail} aria-label="Selected request">
        {selected ? (
          <>
            <button type="button" className={styles.backToList} onClick={() => onSelect(undefined)}>
              <Icon name="chevronLeft" size={14} />
              Back to the list
            </button>
            {detail}
          </>
        ) : (
          <EmptyState title="Choose a request" body="Pick one from the list to see its items." />
        )}
      </section>
    </div>
  )
}

/** The header of a selected request: who, status and key facts */
export function DetailHead({ name, status, facts, remarks }: { name: string; status: ReactNode; facts: (string | false | undefined)[]; remarks?: string }) {
  return (
    <header className={styles.detailHead}>
      <div className={styles.detailWho}>
        <span className={styles.initials} aria-hidden="true">{initials(name)}</span>
        <div>
          <p className={styles.detailName}>{name} {status}</p>
          <p className={styles.detailFacts}>{facts.filter(Boolean).join(' · ')}</p>
        </div>
      </div>
      {remarks && (
        <p className={styles.remarks}><span>Remarks</span>{remarks}</p>
      )}
    </header>
  )
}
