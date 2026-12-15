import type { ReactNode } from 'react'
import styles from './SectionHead.module.css'

export default function SectionHead({ title, action, id }: { title: string; action?: ReactNode; id?: string }) {
  return (
    <div className={styles.head}>
      <h2 id={id} className="eyebrow">{title}</h2>
      {action}
    </div>
  )
}
