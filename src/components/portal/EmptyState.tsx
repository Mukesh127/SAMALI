import styles from './EmptyState.module.css'

export default function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <div className={styles.empty}>
      <p className={styles.title}>{title}</p>
      {body && <p className={styles.body}>{body}</p>}
    </div>
  )
}
