import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import styles from './UnderlineLink.module.css'

interface UnderlineLinkProps {
  to: string
  icon?: string
  children: ReactNode
}

export default function UnderlineLink({ to, icon, children }: UnderlineLinkProps) {
  return (
    <Link to={to} className={styles.link}>
      <span>{children}</span>
      {icon && <img src={icon} alt="" width={14} height={14} className={styles.icon} />}
    </Link>
  )
}
