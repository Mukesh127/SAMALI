import type { ReactNode } from 'react'
import styles from './Card.module.css'

interface CardProps {
  title: string
  /** Small mono label above the title, e.g. the application name */
  label?: string
  /** Shown at the right of the title row, e.g. a status badge */
  aside?: ReactNode
  className?: string
  children: ReactNode
}

export default function Card({ title, label, aside, className, children }: CardProps) {
  return (
    <section className={`${styles.card} ${className ?? ''}`}>
      <header className={styles.head}>
        <div>
          {label && <p className="eyebrow">{label}</p>}
          <h3 className={styles.title}>{title}</h3>
        </div>
        {aside}
      </header>
      {children}
    </section>
  )
}
