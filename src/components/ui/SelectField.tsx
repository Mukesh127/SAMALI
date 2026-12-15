import { useId, type ReactNode, type SelectHTMLAttributes } from 'react'
import styles from './TextField.module.css'

interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label: string
  error?: string
  children: ReactNode
}

export default function SelectField({ label, error, children, ...selectProps }: SelectFieldProps) {
  const id = useId()
  return (
    <div className={`${styles.field} ${error ? styles.invalid : ''}`}>
      <div className={styles.labelRow}>
        <label htmlFor={id} className={styles.label}>{label}</label>
      </div>
      <div className={styles.control}>
        <select
          id={id}
          className={`${styles.input} ${styles.select}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          {...selectProps}
        >
          {children}
        </select>
      </div>
      {error && <p id={`${id}-error`} className={styles.error}>{error}</p>}
    </div>
  )
}
