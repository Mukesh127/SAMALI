import type { ReactNode } from 'react'
import styles from './PageHeader.module.css'

interface PageHeaderProps {
  title: ReactNode
  /** One line under the title */
  description?: ReactNode
  /** Shown at the right, e.g. a count or a page-level button */
  aside?: ReactNode
}

// Shared by every portal tab so headings look the same everywhere
export default function PageHeader({ title, description, aside }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <div>
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {aside}
    </header>
  )
}
