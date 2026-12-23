import { useState } from 'react'
import Dialog from '../../components/portal/Dialog'
import EmptyState from '../../components/portal/EmptyState'
import PillButton from '../../components/ui/PillButton'
import TextAreaField from '../../components/ui/TextAreaField'
import Icon from '../../components/ui/Icon'
import { formatDate, formatDateTime, initials } from '../../data/dashboard'
import { designationStore, divisionStore, eligibleApps, officeStore } from '../../data/masters'
import {
  approveRegistration,
  maskEmail,
  registrationStore,
  rejectRegistration,
  type Registration,
} from '../../data/users'
import styles from './Admin.module.css'

/** Pending registrations with View, Approve and Reject; `limit` shows only the oldest few */
export default function RegistrationRequests({ limit }: { limit?: number }) {
  const registrations = registrationStore.use()
  const designations = designationStore.use()
  const divisions = divisionStore.use()
  const offices = officeStore.use()
  const [viewing, setViewing] = useState<Registration | null>(null)
  const [rejecting, setRejecting] = useState<Registration | null>(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [message, setMessage] = useState('')

  const pending = registrations
    .filter((r) => r.state === 'Pending')
    .sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt))
  const shown = limit ? pending.slice(0, limit) : pending

  const designation = (r: Registration) => designations.find((d) => d.id === r.designationId)
  const describe = (r: Registration) => {
    const d = designation(r)
    return [
      { label: 'Designation · Pay level', value: d ? `${d.short} · ${d.payLevel}` : '—' },
      { label: 'Division', value: divisions.find((x) => x.id === r.divisionId)?.short ?? '—' },
      { label: 'Office', value: offices.find((x) => x.id === r.officeId)?.name ?? '—' },
      { label: 'Transfer case', value: r.transferCase ? `Yes · ${r.previousMinistry ?? 'ministry not given'}` : 'No' },
      { label: 'Date of joining', value: formatDate(r.dateOfJoining) },
    ]
  }

  const approve = (r: Registration) => {
    approveRegistration(r.id)
    setViewing(null)
    setMessage(`${r.fullName} (${r.username}) is approved and can now sign in.`)
  }

  const confirmReject = () => {
    if (!rejecting) return
    if (!reason.trim()) {
      setReasonError('Give a reason, so the applicant knows what to fix')
      return
    }
    rejectRegistration(rejecting.id, reason.trim())
    setMessage(`The registration from ${rejecting.fullName} was rejected.`)
    setRejecting(null)
    setViewing(null)
    setReason('')
    setReasonError('')
  }

  return (
    <>
      <p role="status" className={styles.status}>{message}</p>

      {shown.length === 0 ? (
        <EmptyState title="No registrations waiting" body="New registration requests will appear here for approval." />
      ) : (
        <ul className={styles.requests}>
          {shown.map((r) => (
            <li key={r.id} className={styles.request}>
              <div className={styles.requestHead}>
                <div className={styles.person}>
                  <span className={styles.initials} aria-hidden="true">{initials(r.fullName)}</span>
                  <div>
                    <p className={styles.personName}>{r.fullName} <span className={`${styles.mono} ${styles.muted}`}>· {r.username}</span></p>
                    <p className={styles.personMeta}>{maskEmail(r.email)} · submitted {formatDateTime(r.submittedAt)}</p>
                  </div>
                </div>
                <div className={styles.rowActions}>
                  <button type="button" className={styles.ghost} onClick={() => setViewing(r)}>
                    <Icon name="eye" size={14} /> View
                  </button>
                  <button type="button" className={`${styles.ghost} ${styles.danger}`} onClick={() => setRejecting(r)}>
                    Reject
                  </button>
                  <PillButton onClick={() => approve(r)} icon="check">Approve</PillButton>
                </div>
              </div>
              <dl className={styles.facts}>
                {describe(r).map((f) => (
                  <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      )}

      {limit && pending.length > limit && (
        <p className={styles.more}>{pending.length - limit} more waiting in Manage users.</p>
      )}

      {viewing && (
        <Dialog
          size="md"
          title={viewing.fullName}
          description={`Registration ${viewing.id} · submitted ${formatDateTime(viewing.submittedAt)}`}
          onClose={() => setViewing(null)}
          actions={
            <>
              <button type="button" className={`${styles.ghost} ${styles.danger}`} onClick={() => setRejecting(viewing)}>Reject</button>
              <PillButton onClick={() => approve(viewing)} icon="check">Approve</PillButton>
            </>
          }
        >
          <dl className={styles.facts}>
            <div><dt>Username</dt><dd className={styles.mono}>{viewing.username}</dd></div>
            <div><dt>Email</dt><dd>{maskEmail(viewing.email)}</dd></div>
            <div><dt>Office mobile</dt><dd>{viewing.phone}</dd></div>
            {describe(viewing).map((f) => (
              <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>
            ))}
            <div>
              <dt>Applications on approval</dt>
              <dd>{eligibleApps(designation(viewing)?.payLevel, true).join(', ')}</dd>
            </div>
            <div><dt>Supporting document</dt><dd><Icon name="file" size={14} /> {viewing.document.name}</dd></div>
          </dl>
        </Dialog>
      )}

      {rejecting && (
        <Dialog
          title={`Reject ${rejecting.fullName}?`}
          description="They’ll see this reason when they check their registration status."
          onClose={() => {
            setRejecting(null)
            setReasonError('')
          }}
          actions={
            <>
              <button type="button" className={styles.ghost} onClick={() => setRejecting(null)}>Cancel</button>
              <PillButton onClick={confirmReject}>Reject registration</PillButton>
            </>
          }
        >
          <TextAreaField
            label="Reason"
            value={reason}
            maxLength={250}
            error={reasonError}
            onChange={(e) => {
              setReason(e.target.value)
              setReasonError('')
            }}
            placeholder="e.g. The supporting document isn’t readable. Please upload a clear copy."
          />
        </Dialog>
      )}
    </>
  )
}
