import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import PillButton from '../../components/ui/PillButton'
import SelectField from '../../components/ui/SelectField'
import TextField from '../../components/ui/TextField'
import Icon from '../../components/ui/Icon'
import { usePageTitle } from '../../hooks/usePageTitle'
import { ACCESS_RULES, designationStore, divisionStore, officeStore } from '../../data/masters'
import { registrationStore, userStore } from '../../data/users'
import styles from './RegisterPage.module.css'

interface Values {
  fullName: string
  username: string
  designationId: string
  divisionId: string
  officeId: string
  phone: string
  transferCase: boolean
  previousMinistry: string
  dateOfJoining: string
  email: string
  password: string
}
type Errors = Partial<Record<keyof Values | 'document', string>>

const EMPTY: Values = {
  fullName: '',
  username: '',
  designationId: '',
  divisionId: '',
  officeId: '',
  phone: '',
  transferCase: false,
  previousMinistry: '',
  dateOfJoining: '',
  email: '',
  password: '',
}

const DOC_MAX_BYTES = 2 * 1024 * 1024

const PASSWORD_RULES = [
  { label: '8 to 128 characters', test: (p: string) => p.length >= 8 && p.length <= 128 },
  { label: 'An uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'A lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'A number', test: (p: string) => /\d/.test(p) },
  { label: 'A special character', test: (p: string) => /[^A-Za-z0-9]/.test(p) },
]

const today = () => new Date().toISOString().slice(0, 10)

function validate(v: Values, document: File | null): Errors {
  const e: Errors = {}
  const username = v.username.trim()
  const email = v.email.trim().toLowerCase()
  if (!v.fullName.trim()) e.fullName = 'Enter your full name'
  if (!/^[a-z0-9.]{8,15}$/.test(username)) {
    e.username = 'Use 8–15 characters: lowercase letters, numbers and full stops only'
  } else if (
    userStore.get().some((u) => u.username === username) ||
    registrationStore.get().some((r) => r.username === username && r.state === 'Pending')
  ) {
    e.username = 'This username is taken. Try another'
  }
  if (!v.designationId) e.designationId = 'Choose your designation'
  if (!v.divisionId) e.divisionId = 'Choose your division'
  if (!v.officeId) e.officeId = 'Choose your office location'
  if (!/^[6-9]\d{9}$/.test(v.phone.replace(/\s/g, ''))) e.phone = 'Enter a 10-digit mobile number'
  if (v.transferCase && !v.previousMinistry.trim()) e.previousMinistry = 'Enter the ministry you’re transferring from'
  if (!v.dateOfJoining) e.dateOfJoining = 'Enter your date of joining'
  else if (v.dateOfJoining > today()) e.dateOfJoining = 'The date of joining can’t be in the future'
  if (!/^[^\s@]+@gov\.in$/.test(email)) e.email = 'Use your official email address ending in @gov.in'
  else if (userStore.get().some((u) => u.email.toLowerCase() === email)) e.email = 'An account already uses this email'
  if (!PASSWORD_RULES.every((r) => r.test(v.password))) e.password = 'The password doesn’t meet all the rules below'
  if (!document) e.document = 'Upload your supporting document as a PDF'
  return e
}

export default function RegisterPage() {
  usePageTitle('Register')
  const designations = designationStore.use().filter((d) => d.active)
  const divisions = divisionStore.use().filter((d) => d.active)
  const offices = officeStore.use().filter((o) => o.active)
  const formRef = useRef<HTMLFormElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [values, setValues] = useState<Values>(EMPTY)
  const [document, setDocument] = useState<File | null>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState<{ id: string; username: string } | null>(null)

  const set = (name: keyof Values, value: string | boolean) => {
    setValues((v) => ({ ...v, [name]: value }))
    if (errors[name]) setErrors((x) => ({ ...x, [name]: undefined }))
  }
  const field = (name: Exclude<keyof Values, 'transferCase'>) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => set(name, e.target.value),
  })

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setErrors((x) => ({ ...x, document: 'Choose a PDF file' }))
      return
    }
    if (file.size > DOC_MAX_BYTES) {
      setErrors((x) => ({ ...x, document: 'Choose a PDF of 2 MB or less' }))
      return
    }
    setDocument(file)
    setErrors((x) => ({ ...x, document: undefined }))
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const found = validate(values, document)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      const target = first === 'document' ? fileRef.current?.nextElementSibling : formRef.current?.querySelector(`[name="${first}"]`)
      ;(target as HTMLElement | null)?.focus()
      return
    }
    setSubmitting(true)
    // Stand-in for the registration API
    await new Promise((r) => setTimeout(r, 700))
    const list = registrationStore.get()
    const id = `REG-2026-${String(31 + list.length).padStart(4, '0')}`
    const username = values.username.trim()
    registrationStore.set((all) => [
      ...all,
      {
        id,
        username,
        fullName: values.fullName.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone.replace(/\s/g, ''),
        designationId: Number(values.designationId),
        divisionId: Number(values.divisionId),
        officeId: Number(values.officeId),
        dateOfJoining: values.dateOfJoining,
        transferCase: values.transferCase,
        previousMinistry: values.transferCase ? values.previousMinistry.trim() : undefined,
        document: { name: document!.name },
        submittedAt: new Date().toISOString(),
        state: 'Pending',
      },
    ])
    setSubmitting(false)
    setSubmitted({ id, username })
    window.scrollTo({ top: 0 })
  }

  return (
    <section className={`container ${styles.page}`}>
      <div className={styles.intro}>
        <h1 className={styles.title}>Register</h1>
        <p className={styles.lede}>For MoSPI officials who need a SAMALI account.</p>
        <ol className={styles.steps}>
          <li><span>01</span> Fill in your details and upload a supporting document.</li>
          <li><span>02</span> The Super Admin checks and approves your request.</li>
          <li><span>03</span> Sign in with Parichay or your SAMALI ID.</li>
        </ol>
        <div className={styles.rules}>
          <p className="eyebrow">Applications you’ll get</p>
          <dl>
            {ACCESS_RULES.map((r) => (
              <div key={r.who}><dt>{r.who}</dt><dd>{r.apps}</dd></div>
            ))}
          </dl>
        </div>
      </div>

      <div className={styles.panel}>
        {submitted ? (
          <div className={styles.success} role="status">
            <span className={styles.successIcon} aria-hidden="true"><Icon name="check" size={20} /></span>
            <h2 className={styles.successTitle}>Registration submitted</h2>
            <p>
              Your reference is <strong className={styles.mono}>{submitted.id}</strong>. The Super Admin will review it;
              you can sign in as <strong className={styles.mono}>{submitted.username}</strong> once it’s approved.
            </p>
            <div className={styles.successActions}>
              <PillButton to={`/registration-status?username=${encodeURIComponent(submitted.username)}`} icon="arrowRight">
                Check status
              </PillButton>
              <Link to="/" className={styles.inlineLink}>Back to home</Link>
            </div>
          </div>
        ) : (
          <form ref={formRef} className={styles.form} onSubmit={onSubmit} noValidate>
            <TextField label="Full name" autoComplete="name" {...field('fullName')} />
            <TextField
              label="Username (PFMS ID)"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              hint="8–15 characters: a–z, 0–9 and full stops"
              {...field('username')}
              onChange={(e) => set('username', e.target.value.toLowerCase())}
            />
            <SelectField label="Designation" {...field('designationId')}>
              <option value="">Choose designation</option>
              {designations.map((d) => <option key={d.id} value={d.id}>{d.fullName}</option>)}
            </SelectField>
            <SelectField label="Division" {...field('divisionId')}>
              <option value="">Choose division</option>
              {divisions.map((d) => <option key={d.id} value={d.id}>{d.short}</option>)}
            </SelectField>
            <SelectField label="Office location" {...field('officeId')}>
              <option value="">Choose office location</option>
              {offices.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </SelectField>
            <TextField label="Office mobile number" type="tel" inputMode="numeric" autoComplete="tel-national" {...field('phone')} />
            <TextField label="Date of joining" type="date" max={today()} {...field('dateOfJoining')} />
            <TextField
              label="Official email"
              type="email"
              autoComplete="email"
              hint="Must end in @gov.in"
              {...field('email')}
            />

            <label className={`${styles.check} ${styles.wide}`}>
              <input
                type="checkbox"
                checked={values.transferCase}
                onChange={(e) => set('transferCase', e.target.checked)}
              />
              I’m transferring from another ministry
            </label>
            {values.transferCase && (
              <div className={styles.wide}>
                <TextField label="Previous ministry" {...field('previousMinistry')} />
              </div>
            )}

            <div className={styles.wide}>
              <TextField label="Password" type="password" autoComplete="new-password" {...field('password')} />
              <ul className={styles.passwordRules} aria-label="Password rules">
                {PASSWORD_RULES.map((r) => {
                  const ok = r.test(values.password)
                  return (
                    <li key={r.label} className={ok ? styles.ruleOk : undefined}>
                      <Icon name={ok ? 'check' : 'plus'} size={12} />
                      {r.label}
                      <span className="visually-hidden">{ok ? ', done' : ', not yet'}</span>
                    </li>
                  )
                })}
              </ul>
            </div>

            <div className={`${styles.wide} ${styles.upload} ${errors.document ? styles.uploadInvalid : ''}`}>
              <p className={styles.uploadLabel} id="doc-label">Supporting document</p>
              <input ref={fileRef} type="file" accept="application/pdf,.pdf" className="visually-hidden" tabIndex={-1} onChange={onFile} aria-hidden="true" />
              <button
                type="button"
                className={styles.uploadBox}
                onClick={() => fileRef.current?.click()}
                aria-describedby="doc-label doc-hint"
              >
                <Icon name={document ? 'file' : 'upload'} size={18} />
                <span className={styles.uploadText}>
                  <span>{document ? document.name : 'Choose a PDF'}</span>
                  <span id="doc-hint" className={styles.uploadHint}>
                    {document ? `${(document.size / 1024).toFixed(0)} KB · click to replace` : 'Required · PDF up to 2 MB, e.g. joining report or transfer order'}
                  </span>
                </span>
              </button>
              {errors.document && <p className={styles.error}>{errors.document}</p>}
            </div>

            <div className={styles.wide}>
              <PillButton type="submit" size="lg" block disabled={submitting} aria-busy={submitting}>
                {submitting ? 'Submitting…' : 'Submit for approval'}
              </PillButton>
              <p className={styles.footer}>
                Already registered? <Link to="/login" className={styles.inlineLink}>Sign in</Link>
                <span aria-hidden="true">·</span>
                <Link to="/registration-status" className={styles.inlineLink}>Check status</Link>
              </p>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}
