import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useBlocker } from 'react-router-dom'
import Card from '../../components/portal/Card'
import PageHeader from '../../components/portal/PageHeader'
import PillButton from '../../components/ui/PillButton'
import TextField from '../../components/ui/TextField'
import Icon from '../../components/ui/Icon'
import { usePageTitle } from '../../hooks/usePageTitle'
import { currentUser, formatDate, initials, type EditableProfile } from '../../data/dashboard'
import styles from './ProfilePage.module.css'

type ProfileErrors = Partial<Record<keyof EditableProfile, string>>

function validate(values: EditableProfile): ProfileErrors {
  const errors: ProfileErrors = {}
  const phone = values.phone.replace(/\s/g, '')
  const landline = values.landline.replace(/[\s-]/g, '')
  if (!values.fullName.trim()) errors.fullName = 'Enter your full name'
  if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = 'Enter a 10-digit mobile number'
  if (landline && !/^0?\d{10}$/.test(landline)) errors.landline = 'Enter the number with its STD code, e.g. 011 2345 6789'
  if (!values.office.trim()) errors.office = 'Enter your office location'
  return errors
}

const pick = ({ fullName, phone, landline, office }: EditableProfile): EditableProfile => ({ fullName, phone, landline, office })
const sameValues = (a: EditableProfile, b: EditableProfile) =>
  (Object.keys(a) as (keyof EditableProfile)[]).every((k) => a[k] === b[k])

function UnsavedChangesDialog({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby="unsaved-title"
      onCancel={(e) => {
        e.preventDefault()
        onStay()
      }}
    >
      <p id="unsaved-title" className={styles.dialogTitle}>Leave without saving?</p>
      <p className={styles.dialogBody}>Your changes to your profile haven’t been saved and will be lost.</p>
      <div className={styles.dialogActions}>
        <button type="button" className={styles.reset} onClick={onLeave}>Discard changes</button>
        <PillButton onClick={onStay} autoFocus>Keep editing</PillButton>
      </div>
    </dialog>
  )
}

export default function ProfilePage() {
  usePageTitle('Profile')
  const user = currentUser
  const formRef = useRef<HTMLFormElement>(null)
  const [saved, setSaved] = useState<EditableProfile>(() => pick(user))
  const [values, setValues] = useState<EditableProfile>(saved)
  const [errors, setErrors] = useState<ProfileErrors>({})
  const [saving, setSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const dirty = !sameValues(values, saved)

  // Ask before leaving the page (in the app or by closing the tab) with unsaved edits
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  const field = (name: keyof EditableProfile) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      setValues((v) => ({ ...v, [name]: e.target.value }))
      setJustSaved(false)
      if (errors[name]) setErrors((f) => ({ ...f, [name]: undefined }))
    },
  })

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const found = validate(values)
    setErrors(found)
    const firstInvalid = Object.keys(found)[0]
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }
    setSaving(true)
    // Stand-in for the profile API
    await new Promise((r) => setTimeout(r, 600))
    const next = { ...values, fullName: values.fullName.trim() }
    setSaved(next)
    setValues(next)
    setSaving(false)
    setJustSaved(true)
  }

  const onReset = () => {
    setValues(saved)
    setErrors({})
    setJustSaved(false)
  }

  return (
    <div className={styles.page}>
      <PageHeader title="Profile" description="Keep your contact details up to date so requests reach you." />

      <div className={styles.layout}>
        <aside className={styles.summary}>
          <div className={styles.identity}>
            <span className={styles.avatar} aria-hidden="true">{initials(saved.fullName)}</span>
            <div>
              <p className={styles.name}>{saved.fullName}</p>
              <p className="eyebrow">{user.designation} · {user.division}</p>
            </div>
          </div>

          <section aria-labelledby="managed-heading" className={styles.block}>
            <h2 id="managed-heading" className="eyebrow">Managed by the Super Admin</h2>
            <dl className={styles.facts}>
              <div><dt>Username</dt><dd>{user.username}</dd></div>
              <div><dt>Designation</dt><dd>{user.designation}</dd></div>
              <div className={styles.wide}><dt>Official email</dt><dd>{user.email}</dd></div>
              <div><dt>Division</dt><dd>{user.division}</dd></div>
            </dl>
          </section>

          <section aria-labelledby="employment-heading" className={styles.block}>
            <h2 id="employment-heading" className="eyebrow">Employment</h2>
            <dl className={styles.facts}>
              <div><dt>Transfer case</dt><dd>{user.employment.transferCase ? 'Yes' : 'No'}</dd></div>
              <div><dt>Previous ministry</dt><dd>{user.employment.previousMinistry}</dd></div>
              <div><dt>Date of joining</dt><dd>{formatDate(user.employment.dateOfJoining)}</dd></div>
              <div><dt>Joined SAMALI</dt><dd>{formatDate(user.employment.joinedSamali)}</dd></div>
            </dl>

            {user.document && (
              <div className={styles.document}>
                <Icon name="file" size={18} />
                <span className={styles.docName}>{user.document.name}</span>
                {user.document.url && (
                  <span className={styles.docActions}>
                    <a href={user.document.url} target="_blank" rel="noreferrer" aria-label={`View ${user.document.name}`}>
                      <Icon name="eye" size={16} />
                    </a>
                    <a href={user.document.url} download aria-label={`Download ${user.document.name}`}>
                      <Icon name="download" size={16} />
                    </a>
                  </span>
                )}
              </div>
            )}
          </section>
        </aside>

        <Card title="Contact details" className={styles.details}>
          <form ref={formRef} className={styles.form} onSubmit={onSubmit} noValidate>
            <TextField label="Full name" autoComplete="name" {...field('fullName')} />
            <TextField label="Mobile" type="tel" inputMode="numeric" autoComplete="tel-national" {...field('phone')} />
            <TextField label="Landline (optional)" type="tel" {...field('landline')} />
            <TextField label="Office location" {...field('office')} />

            <div className={styles.actions}>
              <p role="status" className={dirty ? styles.unsaved : styles.saved}>
                {dirty ? 'Unsaved changes' : justSaved ? 'Changes saved.' : ''}
              </p>
              <button type="button" className={styles.reset} onClick={onReset} disabled={!dirty || saving}>
                Reset
              </button>
              <PillButton type="submit" disabled={!dirty || saving} aria-busy={saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </PillButton>
            </div>
          </form>
        </Card>
      </div>

      {blocker.state === 'blocked' && (
        <UnsavedChangesDialog onStay={() => blocker.reset()} onLeave={() => blocker.proceed()} />
      )}
    </div>
  )
}
