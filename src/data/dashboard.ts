// Sample portal data, standing in for the SAMALI API until it is connected.

export interface PortalUser {
  username: string
  fullName: string
  role: 'Admin' | 'User'
  designation: string
  division: string
  email: string
  phone: string
  landline: string
  office: string
  employment: {
    transferCase: boolean
    previousMinistry: string
    dateOfJoining: string
    joinedSamali: string
  }
  document?: { name: string; url?: string }
}

/** The fields a user can change themselves; the rest are set by the Super Admin */
export type EditableProfile = Pick<PortalUser, 'fullName' | 'phone' | 'landline' | 'office'>

export const currentUser: PortalUser = {
  username: 'admin123',
  fullName: 'Admin User',
  role: 'Admin',
  designation: 'Assistant',
  division: 'Administration',
  email: 'admin123[at]gov[dot]in',
  phone: '8989888889',
  landline: '',
  office: 'Khurshid Lal Bhawan',
  employment: {
    transferCase: true,
    previousMinistry: 'Ministry of Finance',
    dateOfJoining: '2026-11-12',
    joinedSamali: '2026-11-20',
  },
  document: { name: 'Transfer order.pdf' },
}

export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral'

export interface RequestStep {
  label: string
  /** When the step was reached; omitted while it is still to come */
  at?: string
}

export const stiraLatestRequest = {
  id: 'N/08DEC26/005',
  item: 'A4 copier paper · 2 reams',
  submittedAt: '2026-12-08T15:51:00+05:30',
  /** The badge shows where the request is now, not the last step it passed */
  status: { label: 'Awaiting disbursal', tone: 'warning' as StatusTone },
  /** Usual days from approval to disbursal; longer waits are flagged */
  disbursalTargetDays: 3,
  href: '/apps/stira/requests',
  steps: [
    { label: 'Submitted', at: '2026-12-08T15:51:00+05:30' },
    { label: 'Approved', at: '2026-12-08T17:12:00+05:30' },
    { label: 'Disbursed' },
  ] satisfies RequestStep[],
}

export interface ServiceRequest {
  app: string
  kind: string
  id: string
  title: string
  at: string
  status: { label: string; tone: StatusTone }
  href: string
  actionLabel: string
}

export const otherRequests: ServiceRequest[] = [
  {
    app: 'MILAN',
    kind: 'Latest meeting request',
    id: 'MLN-2026-0142',
    title: 'Conference Room 2 · Quarterly review meeting',
    at: '2026-12-05T11:00:00+05:30',
    status: { label: 'Pending', tone: 'warning' },
    href: '/apps/milan/bookings',
    actionLabel: 'View booking',
  },
  {
    app: 'MIDAS',
    kind: 'Latest asset request',
    id: 'MDS-2026-0087',
    title: 'Access request for digital application assets',
    at: '2026-12-02T15:30:00+05:30',
    status: { label: 'Approved', tone: 'success' },
    href: '/apps/midas/assets',
    actionLabel: 'View request',
  },
]

export interface PortalNotification {
  id: string
  app: string
  text: string
  at: string
  read: boolean
  /** The request or booking the notification is about */
  href: string
}

export const sampleNotifications: PortalNotification[] = [
  {
    id: 'n3',
    app: 'STIRA',
    text: 'Your item request N/08DEC26/005 was approved and is waiting for disbursal.',
    at: '2026-12-08T17:12:00+05:30',
    read: false,
    href: '/apps/stira/requests',
  },
  {
    id: 'n2',
    app: 'MILAN',
    text: 'Your booking for Conference Room 2 on 05 Dec is awaiting confirmation.',
    at: '2026-12-04T09:40:00+05:30',
    read: false,
    href: '/apps/milan/bookings',
  },
  {
    id: 'n1',
    app: 'MIDAS',
    text: 'Access request MDS-2026-0087 for digital application assets was approved.',
    at: '2026-12-02T16:05:00+05:30',
    read: true,
    href: '/apps/midas/assets',
  },
]

export interface ActivityEntry {
  id: number
  username: string
  activity: string
  description: string
  app: string
  status: 'Success' | 'Failed'
  at: string
  ip: string
}

// 97 entries, newest first, spaced a few hours apart from 09 Dec 2026 backwards
function buildActivity(): ActivityEntry[] {
  const entries: ActivityEntry[] = []
  let t = Date.parse('2026-12-09T10:09:00+05:30')
  for (let i = 0; i < 97; i++) {
    let activity = i % 2 === 0 ? 'Login' : 'Logout'
    let description = i % 2 === 0 ? 'Login successful.' : 'User logged out successfully.'
    let app = 'SAMALI'
    let status: ActivityEntry['status'] = 'Success'

    if (i === 9) {
      activity = 'Login'
      description = 'Incorrect password.'
      status = 'Failed'
    } else if (i % 13 === 6) {
      activity = 'Request submitted'
      description = 'Item request submitted for approval.'
      app = 'STIRA'
    } else if (i % 19 === 11) {
      activity = 'Room booked'
      description = 'Meeting room booking requested.'
      app = 'MILAN'
    } else if (i % 23 === 15) {
      activity = 'Request submitted'
      description = 'Asset access request submitted.'
      app = 'MIDAS'
    }

    entries.push({
      id: 97 - i,
      username: currentUser.username,
      activity,
      description,
      app,
      status,
      at: new Date(t).toISOString(),
      ip: `10.206.121.${i % 5 === 0 ? 97 : 96}`,
    })
    t -= (3 * 60 + ((i * 47) % 300)) * 60_000
  }
  return entries
}

export const activityLog = buildActivity()

const IST = 'Asia/Kolkata'
const dateFmt = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: IST })
const timeFmt = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: IST })
const keyFmt = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: IST })

/** 09 Dec 2026 */
export const formatDate = (iso: string) => dateFmt.format(new Date(iso))
/** 09 Dec 2026, 10:09 am */
export const formatDateTime = (iso: string) => `${formatDate(iso)}, ${timeFmt.format(new Date(iso))}`
/** 2026-12-09 in IST, comparable with <input type="date"> values */
export const dateKey = (iso: string) => keyFmt.format(new Date(iso))

/** "Admin User" → "AU" */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
