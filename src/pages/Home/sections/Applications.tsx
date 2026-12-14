import { Link } from 'react-router-dom'
import { applications } from '../../../data/home'
import arrowUpRight from '../../../assets/icons/arrow-up-right.svg'
import styles from './Applications.module.css'

const pad = (n: number) => String(n).padStart(2, '0')

export default function Applications() {
  return (
    <section className={`container ${styles.section}`} aria-labelledby="apps-title">
      <div className={styles.head}>
        <h2 id="apps-title" className="eyebrow">Applications</h2>
        <span className={styles.count}>{pad(applications.length)}</span>
      </div>

      <ol className={styles.list}>
        {applications.map((app, i) => (
          <li key={app.slug} className={styles.row}>
            <div className={styles.photo}>
              <img src={app.image} alt="" loading="lazy" width={400} height={260} />
            </div>

            <div className={styles.text}>
              <span className={styles.index}>{pad(i + 1)}</span>
              <h3 className={styles.name}>{app.name}</h3>
              <p className={styles.fullName}>{app.fullName}</p>
              <p className={styles.tagline}>{app.tagline}</p>
            </div>

            {/* The link's ::after stretches over the whole row, so the row is one click target */}
            <Link to={app.href} className={styles.open} aria-label={`Open ${app.name}`}>
              <span aria-hidden="true">Open</span>
              <span className={styles.circle}>
                <img src={arrowUpRight} alt="" width={20} height={20} />
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}
