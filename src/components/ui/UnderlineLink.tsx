import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Icon, { type IconName } from './Icon'
import styles from './UnderlineLink.module.css'

interface UnderlineLinkProps {
  to: string
  icon?: IconName
  children: ReactNode
}

export default function UnderlineLink({ to, icon, children }: UnderlineLinkProps) {
  return (
    <Link to={to} className={styles.link}>
      <span>{children}</span>
      {icon && <span className={styles.icon}><Icon name={icon} /></span>}
    </Link>
  )
}
