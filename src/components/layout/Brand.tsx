import emblem from '../../assets/icons/emblem.svg'
import styles from './Brand.module.css'

export default function Brand({ withEmblem = false }: { withEmblem?: boolean }) {
  return (
    <span className={styles.brand}>
      {withEmblem && (
        <>
          <span className={styles.emblem}>
            <img src={emblem} alt="State Emblem of India" width={20.5714} height={35.3257} />
          </span>
          <span className={styles.divider} aria-hidden="true" />
        </>
      )}
      <span className={styles.wordmark}>SAMALI</span>
    </span>
  )
}
