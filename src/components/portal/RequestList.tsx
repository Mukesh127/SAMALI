import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'
import StatusBadge from './StatusBadge'
import EmptyState from './EmptyState'
import type { StatusTone } from '../../data/dashboard'
import styles from './RequestList.module.css'

export interface RequestRow {
  id: string
  title: string
  status: { label: string; tone: StatusTone }
  /** Small lines under the title, e.g. who raised it and when */
  meta: string[]
  waiting: { days: number; label: string; overdue: boolean }
  href: string
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export default function RequestList({ rows, emptyTitle, emptyBody }: { rows: RequestRow[]; emptyTitle: string; emptyBody?: string }) {
  if (rows.length === 0) return <EmptyState title={emptyTitle} body={emptyBody} />
  return (
    <ul className={styles.list}>
      {rows.map((r) => (
        <li key={r.id}>
          <Link to={r.href} className={styles.row}>
            <span className={styles.top}>
              <span className={styles.id}>{r.id}</span>
              <StatusBadge tone={r.status.tone}>{r.status.label}</StatusBadge>
            </span>
            <span className={styles.title}>{r.title}</span>
            <span className={styles.meta}>
              {r.meta.map((m) => <span key={m}>{m}</span>)}
            </span>
            <span className={`${styles.waiting} ${r.waiting.overdue ? styles.overdue : ''}`}>
              Waiting {plural(r.waiting.days, 'day')} {r.waiting.label}
              {r.waiting.overdue && <span className="visually-hidden"> (longer than usual)</span>}
            </span>
            <span className={styles.arrow} aria-hidden="true"><Icon name="arrowRight" /></span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
