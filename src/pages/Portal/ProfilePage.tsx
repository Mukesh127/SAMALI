import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useBlocker } from 'react-router-dom'
import Card from '../../components/portal/Card'
import Dialog from '../../components/portal/Dialog'
import PageHeader from '../../components/portal/PageHeader'
import PillButton from '../../components/ui/PillButton'
import SelectField from '../../components/ui/SelectField'
import TextField from '../../components/ui/TextField'
import Icon from '../../components/ui/Icon'
import { usePortal } from '../../components/layout/PortalLayout'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDate, initials } from '../../data/dashboard'
import { designationStore, divisionStore, eligibleApps, officeStore } from '../../data/masters'
import { updateUser } from '../../data/session'
import { maskEmail } from '../../data/users'
import styles from './ProfilePage.module.css'

/** What a user can change themselves, without approval */
interface EditableProfile {
  phone: string
  landline: string
  designationId: string
  divisionId: string
  officeId: string
}
type ProfileErrors = Partial<Record<keyof EditableProfile, string>>

function validate(values: EditableProfile): ProfileErrors {
  const errors: ProfileErrors = {}
  const phone = values.phone.replace(/\s/g, '')
  const landline = values.landline.replace(/[\s-]/g, '')
  if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = 'Enter a 10-digit mobile number'
  if (landline && !/^0?\d{10}$/.test(landline)) errors.landline = 'Enter the number with its STD code, e.g. 011 2345 6789'
  if (!values.designationId) errors.designationId = 'Choose your designation'
  if (!values.divisionId) errors.divisionId = 'Choose your division'
  if (!values.officeId) errors.officeId = 'Choose your office location'
  return errors
}

const sameValues = (a: EditableProfile, b: EditableProfile) =>
  (Object.keys(a) as (keyof EditableProfile)[]).every((k) => a[k] === b[k])

/* ---------- Photo rules (FR-SAM-05): JPEG, PNG or WEBP · up to 2 MB · 100–4,000 px each side ---------- */

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const PHOTO_MAX_BYTES = 2 * 1024 * 1024

async function readPhoto(file: File): Promise<string> {
  if (!PHOTO_TYPES.includes(file.type)) throw new Error('Choose a JPEG, PNG or WEBP image.')
  if (file.size > PHOTO_MAX_BYTES) throw new Error('Choose an image of 2 MB or less.')
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('That image couldn’t be read. Try another file.'))
    reader.readAsDataURL(file)
  })
  const { width, height } = await new Promise<{ width: number; height: number }>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = () => reject(new Error('That image couldn’t be read. Try another file.'))
    img.src = url
  })
  if (Math.min(width, height) < 100 || Math.max(width, height) > 4000) {
    throw new Error(`The image is ${width} × ${height} px. Each side must be between 100 and 4,000 px.`)
  }
  return url
}

export default function ProfilePage() {
  usePageTitle('Profile')
  const { user } = usePortal()
  const designations = designationStore.use()
  const divisions = divisionStore.use()
  const offices = officeStore.use()
  const formRef = useRef<HTMLFormElement>(null)
  const photoRef = useRef<HTMLInputElement>(null)

  const fromUser = (): EditableProfile => ({
    phone: user.phone,
    landline: user.landline,
    designationId: String(user.designationId),
    divisionId: String(user.divisionId),
    officeId: String(user.officeId),
  })
  const [saved, setSaved] = useState<EditableProfile>(fromUser)
  const [values, setValues] = useState<EditableProfile>(saved)
  const [errors, setErrors] = useState<ProfileErrors>({})
  const [saving, setSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const [photoMessage, setPhotoMessage] = useState<{ text: string; error?: boolean } | null>(null)
  const dirty = !sameValues(values, saved)

  // Ask before leaving the page (in the app or by closing the tab) with unsaved edits
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  const change = (name: keyof EditableProfile, value: string) => {
    setValues((v) => ({ ...v, [name]: value }))
    setJustSaved(false)
    if (errors[name]) setErrors((f) => ({ ...f, [name]: undefined }))
  }
  const field = (name: keyof EditableProfile) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => change(name, e.target.value),
  })

  // Access follows pay level, unless the Super Admin granted applications by hand
  const chosenDesignation = designations.find((d) => d.id === Number(values.designationId))
  const currentApps = user.apps.join(', ')
  const nextApps = user.appAccess ? currentApps : eligibleApps(chosenDesignation?.payLevel, user.parichay).join(', ')
  const accessChanges = nextApps !== currentApps

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const found = validate(values)
    setErrors(found)
    const firstInvalid = Object.keys(found)[0]
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }
    setSaving(true)
    // Stand-in for the profile API
    await new Promise((r) => setTimeout(r, 500))
    const next = { ...values, phone: values.phone.replace(/\s/g, ''), landline: values.landline.trim() }
    updateUser(user.username, {
      phone: next.phone,
      landline: next.landline,
      designationId: Number(next.designationId),
      divisionId: Number(next.divisionId),
      officeId: Number(next.officeId),
    })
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

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const photo = await readPhoto(file)
      updateUser(user.username, { photo })
      setPhotoMessage({ text: 'Photo updated.' })
    } catch (err) {
      setPhotoMessage({ text: err instanceof Error ? err.message : 'That image couldn’t be used.', error: true })
    }
  }

  const activeOrCurrent = <T extends { id: number; active: boolean }>(rows: T[], currentId: string) =>
    rows.filter((r) => r.active || String(r.id) === currentId)

  return (
    <div className={styles.page}>
      <PageHeader title="Profile" description="Changes you make here apply straight away; no approval is needed." />

      <div className={styles.layout}>
        <aside className={styles.summary}>
          <div className={styles.identity}>
            <span className={styles.avatar}>
              {user.photo ? <img src={user.photo} alt={`Photo of ${user.fullName}`} /> : <span aria-hidden="true">{initials(user.fullName)}</span>}
            </span>
            <div>
              <p className={styles.name}>{user.fullName}</p>
              <p className="eyebrow">{user.designation?.short} · {user.division?.code}</p>
            </div>
          </div>

          <div className={styles.photoActions}>
            <input
              ref={photoRef}
              type="file"
              accept={PHOTO_TYPES.join(',')}
              className="visually-hidden"
              tabIndex={-1}
              onChange={onPhoto}
              aria-hidden="true"
            />
            <button type="button" className={styles.photoButton} onClick={() => photoRef.current?.click()}>
              <Icon name="upload" size={14} />
              {user.photo ? 'Change photo' : 'Upload photo'}
            </button>
            {user.photo && (
              <button
                type="button"
                className={styles.reset}
                onClick={() => {
                  updateUser(user.username, { photo: undefined })
                  setPhotoMessage({ text: 'Photo removed.' })
                }}
              >
                Remove
              </button>
            )}
            <p className={styles.photoHint}>JPEG, PNG or WEBP · up to 2 MB · 100–4,000 px</p>
            <p role="status" className={photoMessage?.error ? styles.photoError : styles.saved}>
              {photoMessage?.text}
            </p>
          </div>

          <section aria-labelledby="account-heading" className={styles.block}>
            <h2 id="account-heading" className="eyebrow">Managed by the Super Admin</h2>
            <dl className={styles.facts}>
              <div><dt>Username</dt><dd>{user.username}</dd></div>
              <div><dt>Role</dt><dd>{user.role}</dd></div>
              <div className={styles.wide}><dt>Official email</dt><dd>{maskEmail(user.email)}</dd></div>
              <div className={styles.wide}>
                <dt>Applications</dt>
                <dd>{currentApps || 'None'}{user.appAccess && ' · set by the Super Admin'}</dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="employment-heading" className={styles.block}>
            <h2 id="employment-heading" className="eyebrow">Employment</h2>
            <dl className={styles.facts}>
              <div><dt>Transfer case</dt><dd>{user.transferCase ? 'Yes' : 'No'}</dd></div>
              {user.previousMinistry && <div><dt>Previous ministry</dt><dd>{user.previousMinistry}</dd></div>}
              <div><dt>Date of joining</dt><dd>{formatDate(user.dateOfJoining)}</dd></div>
              <div><dt>Joined SAMALI</dt><dd>{formatDate(user.joinedSamali)}</dd></div>
            </dl>

            {user.document && (
              <div className={styles.document}>
                <Icon name="file" size={18} />
                <span className={styles.docName}>{user.document.name}</span>
              </div>
            )}
          </section>
        </aside>

        <Card title="Work and contact details" className={styles.details}>
          <form ref={formRef} className={styles.form} onSubmit={onSubmit} noValidate>
            <SelectField label="Designation" {...field('designationId')}>
              <option value="">Choose designation</option>
              {activeOrCurrent(designations, values.designationId).map((d) => (
                <option key={d.id} value={d.id}>{d.fullName}</option>
              ))}
            </SelectField>
            <SelectField label="Division" {...field('divisionId')}>
              <option value="">Choose division</option>
              {activeOrCurrent(divisions, values.divisionId).map((d) => (
                <option key={d.id} value={d.id}>{d.short}</option>
              ))}
            </SelectField>

            {accessChanges && (
              <p className={styles.accessNote} role="note">
                <strong>This designation changes your applications.</strong> After saving you’ll have {nextApps || 'no applications'} instead of {currentApps}.
              </p>
            )}

            <SelectField label="Office location" {...field('officeId')}>
              <option value="">Choose office location</option>
              {activeOrCurrent(offices, values.officeId).map((o) => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </SelectField>
            <TextField label="Mobile" type="tel" inputMode="numeric" autoComplete="tel-national" {...field('phone')} />
            <TextField label="Landline (optional)" type="tel" {...field('landline')} />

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
        <Dialog
          title="Leave without saving?"
          description="Your changes to your profile haven’t been saved and will be lost."
          onClose={() => blocker.reset()}
          actions={
            <>
              <button type="button" className={styles.reset} onClick={() => blocker.proceed()}>Discard changes</button>
              <PillButton onClick={() => blocker.reset()} autoFocus>Keep editing</PillButton>
            </>
          }
        />
      )}
    </div>
  )
}
