import { useState, type FormEvent } from 'react'
import Card from '../../components/portal/Card'
import DataTable, { type Column } from '../../components/portal/DataTable'
import PageHeader from '../../components/portal/PageHeader'
import SectionHead from '../../components/portal/SectionHead'
import StatusBadge from '../../components/portal/StatusBadge'
import PillButton from '../../components/ui/PillButton'
import TextField from '../../components/ui/TextField'
import { usePortal } from '../../components/layout/PortalLayout'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDateTime, formatTime } from '../../data/dashboard'
import { attemptStore, isLocked, lockSettingsStore, unlockAccount, userStore, type LoginAttempts } from '../../data/users'
import styles from './Admin.module.css'

interface AttemptRow extends LoginAttempts {
  username: string
  fullName: string
  locked: boolean
}

const LIMITS = { attempts: [1, 10], minutes: [5, 1440] } as const

export default function AccountLockPage() {
  usePageTitle('Account lock')
  const { user } = usePortal()
  const settings = lockSettingsStore.use()
  const attempts = attemptStore.use()
  const users = userStore.use()
  const [editing, setEditing] = useState(false)
  const [maxAttempts, setMaxAttempts] = useState(String(settings.maxAttempts))
  const [minutes, setMinutes] = useState(String(settings.durationMinutes))
  const [errors, setErrors] = useState<{ attempts?: string; minutes?: string }>({})
  const [message, setMessage] = useState('')
  const [now] = useState(() => Date.now())

  const rows: AttemptRow[] = Object.entries(attempts)
    .filter(([, a]) => a.failed > 0)
    .map(([username, a]) => ({
      ...a,
      username,
      fullName: users.find((u) => u.username === username)?.fullName ?? '—',
      locked: isLocked(a, now),
    }))
  const lockedCount = rows.filter((r) => r.locked).length

  const onSave = (e: FormEvent) => {
    e.preventDefault()
    const a = Number(maxAttempts)
    const m = Number(minutes)
    const found: typeof errors = {}
    if (!Number.isInteger(a) || a < LIMITS.attempts[0] || a > LIMITS.attempts[1]) {
      found.attempts = `Enter a whole number from ${LIMITS.attempts[0]} to ${LIMITS.attempts[1]}`
    }
    if (!Number.isInteger(m) || m < LIMITS.minutes[0] || m > LIMITS.minutes[1]) {
      found.minutes = `Enter a whole number of minutes from ${LIMITS.minutes[0]} to ${LIMITS.minutes[1]}`
    }
    setErrors(found)
    if (Object.keys(found).length) return
    lockSettingsStore.set({ maxAttempts: a, durationMinutes: m, updatedAt: new Date().toISOString(), updatedBy: user.username })
    setEditing(false)
    setMessage('Account lock settings saved. They apply to the next failed sign-in.')
  }

  const onCancel = () => {
    setMaxAttempts(String(settings.maxAttempts))
    setMinutes(String(settings.durationMinutes))
    setErrors({})
    setEditing(false)
  }

  const columns: Column<AttemptRow>[] = [
    {
      key: 'user',
      label: 'User',
      sortValue: (r) => r.fullName,
      render: (r) => (
        <>
          <span className={styles.strong}>{r.fullName}</span>
          <br />
          <span className={`${styles.mono} ${styles.muted}`}>{r.username}</span>
        </>
      ),
    },
    { key: 'failed', label: 'Failed attempts', sortValue: (r) => r.failed, render: (r) => r.failed },
    { key: 'last', label: 'Last failed', sortValue: (r) => Date.parse(r.lastFailedAt ?? '0'), render: (r) => (r.lastFailedAt ? formatDateTime(r.lastFailedAt) : '—') },
    {
      key: 'status',
      label: 'Status',
      sortValue: (r) => (r.locked ? 0 : 1),
      render: (r) =>
        r.locked ? (
          <StatusBadge tone="danger">Locked until {formatTime(r.lockedUntil!)}</StatusBadge>
        ) : (
          <StatusBadge tone="warning">{settings.maxAttempts - r.failed > 0 ? `${settings.maxAttempts - r.failed} left` : 'Lock expired'}</StatusBadge>
        ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'end',
      render: (r) => (
        <button
          type="button"
          className={styles.ghost}
          onClick={() => {
            unlockAccount(r.username)
            setMessage(`${r.fullName}’s account was ${r.locked ? 'unlocked' : 'reset'}. They can sign in again.`)
          }}
        >
          {r.locked ? 'Unlock' : 'Reset count'}
        </button>
      ),
    },
  ]

  return (
    <div className={styles.page}>
      <PageHeader
        title="Account lock"
        description="Repeated wrong SAMALI ID passwords lock an account for a while. Set the rules and unlock accounts here."
      />

      <p role="status" className={styles.status}>{message}</p>

      <Card
        title="Account lock settings"
        aside={!editing && <button type="button" className={styles.ghost} onClick={() => setEditing(true)}>Edit settings</button>}
      >
        {editing ? (
          <form className={styles.form} onSubmit={onSave} noValidate>
            <TextField
              label="Maximum failed sign-in attempts"
              type="number"
              inputMode="numeric"
              min={LIMITS.attempts[0]}
              max={LIMITS.attempts[1]}
              value={maxAttempts}
              error={errors.attempts}
              onChange={(e) => setMaxAttempts(e.target.value)}
            />
            <TextField
              label="Lock duration (minutes)"
              type="number"
              inputMode="numeric"
              min={LIMITS.minutes[0]}
              max={LIMITS.minutes[1]}
              value={minutes}
              error={errors.minutes}
              onChange={(e) => setMinutes(e.target.value)}
            />
            <div className={`${styles.wide} ${styles.rowActions}`}>
              <button type="button" className={styles.ghost} onClick={onCancel}>Cancel</button>
              <PillButton type="submit">Save settings</PillButton>
            </div>
          </form>
        ) : (
          <dl className={styles.facts}>
            <div><dt>Maximum failed attempts</dt><dd className={styles.statValue}>{settings.maxAttempts}</dd></div>
            <div><dt>Lock duration</dt><dd className={styles.statValue}>{settings.durationMinutes}<span className={styles.muted}> min</span></dd></div>
            <div><dt>Last updated</dt><dd>{formatDateTime(settings.updatedAt)}</dd></div>
            <div><dt>Updated by</dt><dd className={styles.mono}>{settings.updatedBy}</dd></div>
          </dl>
        )}
      </Card>

      <section aria-labelledby="locked-heading">
        <SectionHead id="locked-heading" title={`Failed sign-ins · ${lockedCount} locked`} />
        <DataTable
          caption="Accounts with failed sign-ins"
          columns={columns}
          rows={rows}
          rowKey={(r) => r.username}
          searchText={(r) => `${r.fullName} ${r.username}`}
          searchLabel="Search by name or username"
          initialSort={{ key: 'status', dir: 'asc' }}
          emptyTitle="No failed sign-ins"
        />
      </section>
    </div>
  )
}
