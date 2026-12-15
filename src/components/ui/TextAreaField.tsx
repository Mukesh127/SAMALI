import { useId, type TextareaHTMLAttributes } from 'react'
import styles from './TextField.module.css'

interface TextAreaFieldProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  label: string
  error?: string
  /** Shown at the right of the label row, e.g. a character count */
  labelAside?: string
}

export default function TextAreaField({ label, error, labelAside, ...areaProps }: TextAreaFieldProps) {
  const id = useId()
  return (
    <div className={`${styles.field} ${error ? styles.invalid : ''}`}>
      <div className={styles.labelRow}>
        <label htmlFor={id} className={styles.label}>{label}</label>
        {labelAside && <span className={styles.aside}>{labelAside}</span>}
      </div>
      <textarea
        id={id}
        className={`${styles.input} ${styles.textarea}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...areaProps}
      />
      {error && <p id={`${id}-error`} className={styles.error}>{error}</p>}
    </div>
  )
}
