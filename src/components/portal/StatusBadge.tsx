import type { ReactNode } from 'react'
import type { StatusTone } from '../../data/dashboard'
import styles from './StatusBadge.module.css'

export default function StatusBadge({ tone = 'neutral', children }: { tone?: StatusTone; children: ReactNode }) {
  return <span className={`${styles.badge} ${styles[tone]}`}>{children}</span>
}
