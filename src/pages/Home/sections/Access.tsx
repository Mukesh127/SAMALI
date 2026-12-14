import UnderlineLink from '../../../components/ui/UnderlineLink'
import { accessSteps } from '../../../data/home'
import arrowUpRightSm from '../../../assets/icons/arrow-up-right-sm.svg'
import styles from './Access.module.css'

const pad = (n: number) => String(n).padStart(2, '0')

export default function Access() {
  return (
    <section className={styles.section} aria-labelledby="access-title">
      <div className={`container ${styles.inner}`}>
        <div className={styles.head}>
          <h2 id="access-title" className="eyebrow">Getting access</h2>
          <UnderlineLink to="/register" icon={arrowUpRightSm}>Register on SAMALI</UnderlineLink>
        </div>

        <ol className={styles.steps}>
          {accessSteps.map((step, i) => (
            <li key={step.title} className={styles.step}>
              <span className={styles.index}>{pad(i + 1)}</span>
              <h3 className={styles.title}>{step.title}</h3>
              <p className={styles.body}>{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
