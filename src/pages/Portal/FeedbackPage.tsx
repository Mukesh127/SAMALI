import { useRef, useState, type FormEvent } from 'react'
import Card from '../../components/portal/Card'
import PageHeader from '../../components/portal/PageHeader'
import PillButton from '../../components/ui/PillButton'
import SelectField from '../../components/ui/SelectField'
import TextAreaField from '../../components/ui/TextAreaField'
import TextField from '../../components/ui/TextField'
import { usePageTitle } from '../../hooks/usePageTitle'
import { applications } from '../../data/home'
import { submitFeedback, type FeedbackType } from '../../data/feedback'
import { usePortal } from '../../components/layout/PortalLayout'
import styles from './FeedbackPage.module.css'

const TYPES: FeedbackType[] = ['Suggestion', 'Problem', 'Appreciation']
const MAX = 1000

interface FeedbackErrors {
  subject?: string
  message?: string
}

export default function FeedbackPage() {
  usePageTitle('Feedback')
  const { user } = usePortal()
  const formRef = useRef<HTMLFormElement>(null)
  const [type, setType] = useState(TYPES[0])
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<FeedbackErrors>({})
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const found: FeedbackErrors = {}
    if (!String(data.get('subject') ?? '').trim()) found.subject = 'Add a short subject'
    if (message.trim().length < 10) found.message = 'Tell us a little more (at least 10 characters)'
    setErrors(found)
    const firstInvalid = Object.keys(found)[0]
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }
    setSending(true)
    // Stand-in for the feedback API
    await new Promise((r) => setTimeout(r, 600))
    submitFeedback({
      type,
      app: String(data.get('app') ?? 'SAMALI'),
      subject: String(data.get('subject') ?? '').trim(),
      message: message.trim(),
      username: user.username,
      name: user.fullName,
    })
    setSending(false)
    setSent(true)
    form.reset()
    setMessage('')
    setType(TYPES[0])
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title="Feedback"
        description="Tell us what works, what doesn’t, or what you’d like SAMALI to do next."
      />

      <Card title="Send feedback" className={styles.card}>
        {sent && (
          <div className={styles.sent} role="status">
            <p>Thanks — your feedback has been sent to the SAMALI admins.</p>
            <button type="button" onClick={() => setSent(false)}>Send another</button>
          </div>
        )}
        <form ref={formRef} className={styles.form} onSubmit={onSubmit} noValidate hidden={sent}>
          <fieldset className={styles.types}>
            <legend>Type</legend>
            {TYPES.map((t) => (
              <label key={t} className={styles.type}>
                <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} />
                <span>{t}</span>
              </label>
            ))}
          </fieldset>

          <SelectField label="Application" name="app" defaultValue="SAMALI">
            <option value="SAMALI">SAMALI (portal)</option>
            {applications.map((app) => <option key={app.slug} value={app.name}>{app.name}</option>)}
          </SelectField>

          <TextField
            label="Subject"
            name="subject"
            maxLength={120}
            error={errors.subject}
            onChange={() => errors.subject && setErrors((f) => ({ ...f, subject: undefined }))}
          />

          <TextAreaField
            label="Message"
            name="message"
            maxLength={MAX}
            value={message}
            labelAside={`${message.length}/${MAX}`}
            error={errors.message}
            onChange={(e) => {
              setMessage(e.target.value)
              if (errors.message) setErrors((f) => ({ ...f, message: undefined }))
            }}
          />

          <div className={styles.actions}>
            <PillButton type="submit" icon="arrowRight" disabled={sending} aria-busy={sending}>
              {sending ? 'Sending…' : 'Send feedback'}
            </PillButton>
          </div>
        </form>
      </Card>
    </div>
  )
}
