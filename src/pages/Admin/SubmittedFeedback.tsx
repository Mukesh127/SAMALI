import { useState } from 'react'
import Card from '../../components/portal/Card'
import EmptyState from '../../components/portal/EmptyState'
import Segmented from '../../components/portal/Segmented'
import StatusBadge from '../../components/portal/StatusBadge'
import { formatDateTime, type StatusTone } from '../../data/dashboard'
import { feedbackStore, markFeedbackReviewed, type FeedbackType } from '../../data/feedback'
import styles from './Admin.module.css'

const TONE: Record<FeedbackType, StatusTone> = {
  Problem: 'danger',
  Suggestion: 'warning',
  Appreciation: 'success',
}

type Filter = 'New' | 'All'

/** FR-SAM-08: feedback users have sent from the portal */
export default function SubmittedFeedback({ limit = 5 }: { limit?: number }) {
  const all = feedbackStore.use()
  const [filter, setFilter] = useState<Filter>('New')
  const [showAll, setShowAll] = useState(false)
  const fresh = all.filter((f) => f.state === 'New').length
  const rows = filter === 'New' ? all.filter((f) => f.state === 'New') : all
  const shown = showAll ? rows : rows.slice(0, limit)

  return (
    <Card
      title="Submitted feedback"
      aside={<span className={styles.countBadge}>{fresh} new</span>}
    >
      <div className={styles.feedbackBar}>
        <Segmented<Filter>
          label="Show feedback"
          value={filter}
          onChange={(v) => {
            setFilter(v)
            setShowAll(false)
          }}
          options={[
            { value: 'New', label: 'New', count: fresh },
            { value: 'All', label: 'All', count: all.length },
          ]}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No new feedback" body="Feedback you’ve reviewed is under All." />
      ) : (
        <ul className={styles.feedbackList}>
          {shown.map((f) => (
            <li key={f.id} className={styles.feedback}>
              <div className={styles.feedbackHead}>
                <StatusBadge tone={TONE[f.type]}>{f.type}</StatusBadge>
                <span className={styles.mono}>{f.app}</span>
                <span className={styles.muted}>{f.id}</span>
              </div>
              <p className={styles.feedbackSubject}>{f.subject}</p>
              <p className={styles.feedbackMessage}>{f.message}</p>
              <div className={styles.feedbackFoot}>
                <span className={styles.personMeta}>
                  {f.name} · {formatDateTime(f.submittedAt)}
                </span>
                {f.state === 'New' ? (
                  <button type="button" className={styles.ghost} onClick={() => markFeedbackReviewed(f.id)}>
                    Mark as reviewed
                  </button>
                ) : (
                  <span className={styles.muted}>Reviewed</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {rows.length > limit && (
        <button type="button" className={`${styles.ghost} ${styles.feedbackMore}`} onClick={() => setShowAll((v) => !v)}>
          {showAll ? 'Show less' : `Show all ${rows.length}`}
        </button>
      )}
    </Card>
  )
}
