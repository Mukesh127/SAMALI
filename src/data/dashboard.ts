// Sample portal data, standing in for the SAMALI API until it is connected.

export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral'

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
    app: 'ARISE',
    kind: 'Latest asset request',
    id: 'ARS-2026-0087',
    title: 'Asset request · Laptop with docking station',
    at: '2026-12-02T15:30:00+05:30',
    status: { label: 'Approved', tone: 'success' },
    href: '/apps/arise/assets',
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

const notificationSeed: PortalNotification[] = [
  {
    id: 'n3',
    app: 'STIRA',
    text: 'Your item request N/08DEC26/005 was approved and will be issued shortly.',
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
    id: 'n4',
    app: 'STIRA',
    text: 'Your return request R/12DEC26/003 was received and is waiting for approval.',
    at: '2026-12-12T12:06:00+05:30',
    read: false,
    href: '/apps/stira/returns',
  },
  {
    id: 'n1',
    app: 'ARISE',
    text: 'Asset request ARS-2026-0087 (laptop with docking station) was approved.',
    at: '2026-12-02T16:05:00+05:30',
    read: true,
    href: '/apps/arise/assets',
  },
]

/** Newest first, as SAMALI lists them */
export const sampleNotifications = () => [...notificationSeed].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))

export interface ActivityEntry {
  id: number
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
      app = 'ARISE'
    }

    entries.push({
      id: 97 - i,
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
/** 10:09 am */
export const formatTime = (iso: string) => timeFmt.format(new Date(iso))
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
