// STIRA requests shown on SAMALI dashboards. Sample data until the STIRA API is connected.
import { formatDateTime, type StatusTone } from './dashboard'
import type { RequestRow } from '../components/portal/RequestList'

/** Pending → Approved → Issued (or Rejected) */
export type StiraStatus = 'Pending' | 'Approved' | 'Issued' | 'Rejected'

export const STIRA_STATUS: Record<StiraStatus, { label: string; tone: StatusTone }> = {
  Pending: { label: 'Pending approval', tone: 'warning' },
  Approved: { label: 'Approved · to be issued', tone: 'neutral' },
  Issued: { label: 'Issued', tone: 'success' },
  Rejected: { label: 'Rejected', tone: 'danger' },
}

/** Usual days from approval to issue; longer waits are flagged */
export const ISSUE_TARGET_DAYS = 3
/** Usual days for an Admin to act on a request; longer waits are flagged */
export const APPROVAL_TARGET_DAYS = 2

export interface StiraItemRequest {
  id: string
  items: string
  requestedBy: string
  submittedAt: string
  approvedAt?: string
  status: StiraStatus
}

export interface StiraReturnRequest {
  id: string
  /** The item request the returned items were issued against */
  forRequest: string
  items: string
  returnedBy: string
  submittedAt: string
  status: StiraStatus
}

export const STIRA_LINKS = {
  myRequests: '/apps/stira/requests',
  myReturns: '/apps/stira/returns',
  itemApprovals: '/apps/stira/approvals',
  returnApprovals: '/apps/stira/return-approvals',
}

/** The signed-in user's active requisition; BR-08 allows only one at a time */
export const myItemRequests = (username: string): StiraItemRequest[] => [
  {
    id: 'N/08DEC26/005',
    items: 'A4 copier paper · 2 reams',
    requestedBy: username,
    submittedAt: '2026-12-08T15:51:00+05:30',
    approvedAt: '2026-12-08T17:12:00+05:30',
    status: 'Approved',
  },
]

export const myReturnRequests = (username: string): StiraReturnRequest[] => [
  {
    id: 'R/12DEC26/003',
    forRequest: 'N/02DEC26/011',
    items: 'Stapler (heavy duty) · 1',
    returnedBy: username,
    submittedAt: '2026-12-12T12:05:00+05:30',
    status: 'Pending',
  },
]

const ITEMS = [
  'A4 copier paper · 5 reams',
  'Ball pens (blue) · 20',
  'Toner cartridge 88A · 1',
  'Box files · 6',
  'Stapler pins 24/6 · 10 boxes',
  'Highlighters · 4',
  'Register (200 pages) · 2',
]
const PEOPLE = ['a023m87001', 'spi0003', 'user123', 'richa123', 'deepa.paliwal', 'amit.gupta']

const stamp = (iso: string) => {
  const d = new Date(iso)
  const mon = d.toLocaleString('en-US', { month: 'short', timeZone: 'Asia/Kolkata' }).toUpperCase()
  const day = d.toLocaleString('en-US', { day: '2-digit', timeZone: 'Asia/Kolkata' })
  return `${day}${mon}${String(d.getUTCFullYear()).slice(2)}`
}

/** Every request waiting for an Admin, oldest first */
export const pendingItemApprovals: StiraItemRequest[] = Array.from({ length: 15 }, (_, i) => {
  const at = new Date(Date.parse('2026-10-26T16:19:00+05:30') + i * 3.7 * 86_400_000).toISOString()
  return {
    id: `N/${stamp(at)}/${String(i * 7 + 3).padStart(3, '0')}`,
    items: ITEMS[i % ITEMS.length],
    requestedBy: PEOPLE[i % PEOPLE.length],
    submittedAt: at,
    status: 'Pending',
  }
})

export const pendingReturnApprovals: StiraReturnRequest[] = Array.from({ length: 5 }, (_, i) => {
  const at = new Date(Date.parse('2026-10-23T13:42:00+05:30') + i * 9.5 * 86_400_000).toISOString()
  return {
    id: `R/${stamp(at)}/${String(i + 1).padStart(3, '0')}`,
    forRequest: `N/${stamp(new Date(Date.parse(at) - 20 * 86_400_000).toISOString())}/${String(i * 4 + 2).padStart(3, '0')}`,
    items: ITEMS[(i + 3) % ITEMS.length],
    returnedBy: PEOPLE[(i + 2) % PEOPLE.length],
    submittedAt: at,
    status: 'Pending',
  }
})

/* ---------- Rows for dashboards ---------- */

const DAY = 86_400_000
export const daysSince = (iso: string, now: number) => Math.max(0, Math.floor((now - Date.parse(iso)) / DAY))

/** How long the request has waited for its next step, and whether that's longer than usual */
export function waitingFor(req: { status: StiraStatus; submittedAt: string; approvedAt?: string }, now: number) {
  if (req.status === 'Approved' && req.approvedAt) {
    const days = daysSince(req.approvedAt, now)
    return { days, label: 'to be issued', overdue: days > ISSUE_TARGET_DAYS }
  }
  const days = daysSince(req.submittedAt, now)
  return { days, label: 'for approval', overdue: days > APPROVAL_TARGET_DAYS }
}

export function itemRequestRow(req: StiraItemRequest, now: number, opts: { admin?: boolean } = {}): RequestRow {
  return {
    id: req.id,
    title: req.items,
    status: STIRA_STATUS[req.status],
    meta: [
      ...(opts.admin ? [`Requested by ${req.requestedBy}`] : []),
      `Submitted ${formatDateTime(req.submittedAt)}`,
    ],
    waiting: waitingFor(req, now),
    href: opts.admin ? `${STIRA_LINKS.itemApprovals}?id=${encodeURIComponent(req.id)}` : STIRA_LINKS.myRequests,
  }
}

export function returnRequestRow(req: StiraReturnRequest, now: number, opts: { admin?: boolean } = {}): RequestRow {
  return {
    id: req.id,
    title: req.items,
    status: STIRA_STATUS[req.status],
    meta: [
      ...(opts.admin ? [`Returned by ${req.returnedBy}`] : []),
      `For ${req.forRequest}`,
      `Submitted ${formatDateTime(req.submittedAt)}`,
    ],
    waiting: waitingFor(req, now),
    href: opts.admin ? `${STIRA_LINKS.returnApprovals}?id=${encodeURIComponent(req.id)}` : STIRA_LINKS.myReturns,
  }
}
