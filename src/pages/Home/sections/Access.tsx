import UnderlineLink from '../../../components/ui/UnderlineLink'
import { accessSteps } from '../../../data/home'
import styles from './Access.module.css'

export default function Access() {
  return (
    <section className={styles.section} aria-labelledby="access-title">
      <div className={`container ${styles.inner}`}>
        <div className={styles.head}>
          <h2 id="access-title" className="eyebrow">Getting access</h2>
          <UnderlineLink to="/register" icon="arrowUpRight">Register on SAMALI</UnderlineLink>
        </div>

        <ol className={styles.steps}>
          {accessSteps.map((step) => (
            <li key={step.title} className={styles.step}>
              <h3 className={styles.title}>{step.title}</h3>
              <p className={styles.body}>{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
