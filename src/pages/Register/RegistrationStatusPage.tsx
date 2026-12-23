import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import StatusBadge from '../../components/portal/StatusBadge'
import PillButton from '../../components/ui/PillButton'
import TextField from '../../components/ui/TextField'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDateTime } from '../../data/dashboard'
import { registrationStore, userStore } from '../../data/users'
import styles from './RegisterPage.module.css'

export default function RegistrationStatusPage() {
  usePageTitle('Registration status')
  const [params, setParams] = useSearchParams()
  const username = (params.get('username') ?? '').trim().toLowerCase()
  const [value, setValue] = useState(username)
  const registrations = registrationStore.use()
  const users = userStore.use()

  // The latest registration for this username decides the answer
  const reg = registrations.filter((r) => r.username === username).sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt))[0]
  const hasAccount = users.some((u) => u.username === username)

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    setParams(value.trim() ? { username: value.trim().toLowerCase() } : {}, { replace: true })
  }

  return (
    <section className={`container ${styles.page}`}>
      <div className={styles.intro}>
        <h1 className={styles.title}>Registration status</h1>
        <p className={styles.lede}>Enter the username you registered with.</p>
      </div>

      <div className={styles.panel}>
        <form className={styles.form} onSubmit={onSubmit} noValidate>
          <div className={styles.wide}>
            <TextField
              label="Username"
              name="username"
              autoCapitalize="none"
              spellCheck={false}
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </div>
          <div className={styles.wide}>
            <PillButton type="submit" icon="arrowRight">Check status</PillButton>
          </div>
        </form>

        {username && (
          <div className={styles.success} role="status" style={{ marginTop: 32 }}>
            {reg?.state === 'Pending' && (
              <>
                <StatusBadge tone="warning">Waiting for approval</StatusBadge>
                <p>
                  Registration <strong className={styles.mono}>{reg.id}</strong> was submitted on {formatDateTime(reg.submittedAt)} and is
                  with the Super Admin.
                </p>
              </>
            )}
            {(reg?.state === 'Approved' || (!reg && hasAccount)) && (
              <>
                <StatusBadge tone="success">Approved</StatusBadge>
                <p>Your account is ready. <Link to="/login" className={styles.inlineLink}>Sign in</Link> with Parichay or your SAMALI ID.</p>
              </>
            )}
            {reg?.state === 'Rejected' && (
              <>
                <StatusBadge tone="danger">Not approved</StatusBadge>
                <p>Reason: <strong>{reg.reason}</strong></p>
                <p>You can fix this and <Link to="/register" className={styles.inlineLink}>register again</Link>.</p>
              </>
            )}
            {!reg && !hasAccount && (
              <p>
                We couldn’t find a registration for <strong className={styles.mono}>{username}</strong>. Check the spelling, or{' '}
                <Link to="/register" className={styles.inlineLink}>register</Link>.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
