import { Link } from 'react-router-dom'
import { applications } from '../../../data/home'
import Icon from '../../../components/ui/Icon'
import styles from './Applications.module.css'

export default function Applications() {
  return (
    <section className={`container ${styles.section}`} aria-labelledby="apps-title">
      <div className={styles.head}>
        <h2 id="apps-title" className="eyebrow">SAMALI Applications</h2>
      </div>

      <ol className={styles.list}>
        {applications.map((app) => (
          <li key={app.slug} className={styles.row}>
            <div className={styles.photo}>
              <img src={app.image} alt="" loading="lazy" width={400} height={260} />
            </div>

            <div className={styles.text}>
              <h3 className={styles.name}>{app.name}</h3>
              <p className={styles.fullName}>{app.fullName}</p>
            </div>

            {/* The link's ::after stretches over the whole row, so the row is one click target */}
            <Link to={app.href} className={styles.open} aria-label={`Open ${app.name}`}>
              <span aria-hidden="true">Open</span>
              <span className={styles.circle}>
                <Icon name="arrowUpRight" size={20} />
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}
