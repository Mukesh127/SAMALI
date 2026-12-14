import styles from './Intro.module.css'

export default function Intro() {
  return (
    <section className={`container ${styles.intro}`} aria-label="About SAMALI">
      <p className={styles.statement}>
        <strong>SAMALI</strong> is the Suite of Software Applications for Ministry’s Administration,
        Liaisoning and Interaction — <strong>one place to request, book, track and record.</strong>
      </p>
    </section>
  )
}
