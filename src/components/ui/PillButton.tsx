import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import styles from './PillButton.module.css'

interface CommonProps {
  size?: 'md' | 'lg'
  icon?: string
  block?: boolean
  children: ReactNode
}

type LinkProps = CommonProps & { to: string }
type ButtonProps = CommonProps & { to?: undefined } & ButtonHTMLAttributes<HTMLButtonElement>

export default function PillButton(props: LinkProps | ButtonProps) {
  const { size = 'md', icon, block, children } = props
  const className = [styles.pill, styles[size], block && styles.block].filter(Boolean).join(' ')
  const content = (
    <>
      <span>{children}</span>
      {icon && <img src={icon} alt="" width={16} height={16} className={styles.icon} />}
    </>
  )

  if (props.to !== undefined) {
    return <Link to={props.to} className={className}>{content}</Link>
  }

  const { size: _s, icon: _i, block: _b, children: _c, to: _t, type = 'button', ...rest } = props
  return <button type={type} className={className} {...rest}>{content}</button>
}
