import { createStore } from './store'

export type FeedbackType = 'Suggestion' | 'Problem' | 'Appreciation'
export type FeedbackState = 'New' | 'Reviewed'

export interface FeedbackItem {
  id: string
  type: FeedbackType
  app: string
  subject: string
  message: string
  username: string
  name: string
  submittedAt: string
  state: FeedbackState
}

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()

const seed = (): FeedbackItem[] => [
  {
    id: 'FB-2026-0014',
    type: 'Problem',
    app: 'STIRA',
    subject: 'Return request shows no status after submitting',
    message: 'I returned two toner cartridges on Monday. The request was saved but its status is blank on the STIRA dashboard.',
    username: 'user1234',
    name: 'Ritu Sharma',
    submittedAt: hoursAgo(5),
    state: 'New',
  },
  {
    id: 'FB-2026-0013',
    type: 'Suggestion',
    app: 'MILAN',
    subject: 'Show room capacity in the booking list',
    message: 'It would help to see how many people each room seats before opening it.',
    username: 'arjun.nair',
    name: 'Arjun Nair',
    submittedAt: hoursAgo(28),
    state: 'New',
  },
  {
    id: 'FB-2026-0012',
    type: 'Appreciation',
    app: 'SAMALI',
    subject: 'Signing in through Parichay is much quicker',
    message: 'One sign-in for every application saves a lot of time. Thank you.',
    username: 'kavita.iyer',
    name: 'Kavita Iyer',
    submittedAt: hoursAgo(74),
    state: 'Reviewed',
  },
  {
    id: 'FB-2026-0011',
    type: 'Problem',
    app: 'ARISE',
    subject: 'Exit NOC form does not accept PDF over 1 MB',
    message: 'The handover document is 1.4 MB and the upload fails without a message.',
    username: 'manoj.kumar',
    name: 'Manoj Kumar',
    submittedAt: hoursAgo(120),
    state: 'Reviewed',
  },
]

/** Feedback sent from the portal, newest first. Admins see it on the Admin dashboard (FR-SAM-08). */
export const feedbackStore = createStore<FeedbackItem[]>('feedback', seed)

export function submitFeedback(item: Omit<FeedbackItem, 'id' | 'submittedAt' | 'state'>) {
  feedbackStore.set((all) => {
    const next = all.reduce((max, f) => Math.max(max, Number(f.id.slice(-4)) || 0), 0) + 1
    const entry: FeedbackItem = {
      ...item,
      id: `FB-${new Date().getFullYear()}-${String(next).padStart(4, '0')}`,
      submittedAt: new Date().toISOString(),
      state: 'New',
    }
    return [entry, ...all]
  })
}

export function markFeedbackReviewed(id: string) {
  feedbackStore.set((all) => all.map((f) => (f.id === id ? { ...f, state: 'Reviewed' } : f)))
}
