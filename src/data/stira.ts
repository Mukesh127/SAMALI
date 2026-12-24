// STIRA requisitions, returns and stock movements. Kept in the demo store until the STIRA API is
// connected, so a requisition raised by a user shows up in the Admin's queue and back again.
import { formatDateTime, type StatusTone } from './dashboard'
import type { RequestRow } from '../components/portal/RequestList'
import { createStore } from './store'
import { appsFor, userStore } from './users'
import { notificationStoreFor } from './session'
import { stiraYear, summarise, type StockItem } from './stiraInventory'

/* ---------- Types ---------- */

/** Pending → Approved → Issued, or Rejected / Cancelled */
export type StiraStatus = 'Pending' | 'Approved' | 'Issued' | 'Rejected' | 'Cancelled'
export type ReturnStatus = 'Pending' | 'Approved' | 'Rejected'

export const STIRA_STATUS: Record<StiraStatus, { label: string; tone: StatusTone }> = {
  Pending: { label: 'Pending approval', tone: 'warning' },
  Approved: { label: 'Approved · to be issued', tone: 'neutral' },
  Issued: { label: 'Issued', tone: 'success' },
  Rejected: { label: 'Rejected', tone: 'danger' },
  Cancelled: { label: 'Cancelled', tone: 'neutral' },
}

export const RETURN_STATUS: Record<ReturnStatus, { label: string; tone: StatusTone }> = {
  Pending: { label: 'Pending approval', tone: 'warning' },
  Approved: { label: 'Returned to store', tone: 'success' },
  Rejected: { label: 'Rejected', tone: 'danger' },
}

/** Usual days from approval to issue; longer waits are flagged */
export const ISSUE_TARGET_DAYS = 3
/** Usual days for an Admin to act on a request; longer waits are flagged */
export const APPROVAL_TARGET_DAYS = 2
/** Items allowed on one requisition */
export const MAX_LINES = 10
export const REMARKS_MAX = 250

export interface RequestLine {
  itemId: number
  qty: number
  /** Set when approved; 0 means not approved */
  approvedQty?: number
}

export interface StiraItemRequest {
  id: string
  requestedBy: string
  lines: RequestLine[]
  remarks: string
  submittedAt: string
  status: StiraStatus
  approvedAt?: string
  approvedBy?: string
  issuedAt?: string
  issuedBy?: string
  handedTo?: string
  issueNote?: string
  /** Why it was rejected or cancelled */
  reason?: string
}

export interface ReturnLine {
  itemId: number
  qty: number
  reason: string
}

export interface StiraReturnRequest {
  id: string
  /** The requisition the items were issued against */
  forRequest: string
  returnedBy: string
  lines: ReturnLine[]
  submittedAt: string
  status: ReturnStatus
  decidedAt?: string
  decidedBy?: string
  reason?: string
}

export interface StockMovement {
  id: string
  itemId: number
  /** Positive for deliveries and returns, negative for issues */
  qty: number
  kind: 'Delivery' | 'Issue' | 'Return'
  ref: string
  at: string
  by: string
}

export const STIRA_LINKS = {
  dashboard: '/apps/stira',
  apply: '/apps/stira/requisition',
  returnItem: '/apps/stira/return',
  myRequests: '/apps/stira/requests',
  myReturns: '/apps/stira/requests?view=returns',
  itemApprovals: '/apps/stira/approvals',
  returnApprovals: '/apps/stira/return-approvals',
  issue: '/apps/stira/issue',
  stock: '/apps/stira/stock',
  reports: '/apps/stira/reports',
}

/* ---------- Catalogue and stock ---------- */

const baseYear = () => stiraYear('2026-27')
export const catalogue = (): StockItem[] => baseYear().items
export const itemById = (id: number) => catalogue().find((i) => i.id === id)

let baseStock: Map<number, number> | null = null
const generatedStock = () => {
  if (!baseStock) baseStock = new Map(summarise(baseYear(), '3m').map((r) => [r.item.id, r.inHand]))
  return baseStock
}

export const movementStore = createStore<StockMovement[]>('stira:movements', () => [])

/** Units in the store now: the sample stock plus deliveries, issues and returns made here */
export function stockLevels(movements: StockMovement[] = movementStore.get()): Map<number, number> {
  const levels = new Map(generatedStock())
  for (const m of movements) levels.set(m.itemId, Math.max(0, (levels.get(m.itemId) ?? 0) + m.qty))
  return levels
}

/* ---------- IDs ---------- */

const stamp = (iso: string) => {
  const d = new Date(iso)
  const part = (o: Intl.DateTimeFormatOptions) => d.toLocaleString('en-US', { ...o, timeZone: 'Asia/Kolkata' })
  return `${part({ day: '2-digit' })}${part({ month: 'short' }).toUpperCase()}${part({ year: '2-digit' })}`
}

function nextId(prefix: 'N' | 'R', iso: string, existing: { id: string }[]) {
  const day = `${prefix}/${stamp(iso)}/`
  const n = existing.filter((r) => r.id.startsWith(day)).length + 1
  return `${day}${String(n).padStart(3, '0')}`
}

/* ---------- Sample data ---------- */

const DAY = 86_400_000
const at = (iso: string, plusDays = 0, hour?: number) => {
  const d = new Date(Date.parse(iso) + plusDays * DAY)
  if (hour !== undefined) d.setUTCHours(hour - 5, 30)
  return d.toISOString()
}

function staff() {
  return userStore
    .get()
    .filter((u) => u.status === 'Active' && appsFor(u).includes('STIRA') && !['user1234', 'admin123', 'super123'].includes(u.username))
    .map((u) => u.username)
}

function seedRequests(): StiraItemRequest[] {
  const people = staff()
  const ids = catalogue().map((i) => i.id)
  const pick = (k: number) => ids[(k * 7 + 3) % ids.length]
  const list: StiraItemRequest[] = []
  const add = (r: Omit<StiraItemRequest, 'id'>) => list.push({ ...r, id: nextId('N', r.submittedAt, list) })

  // Ritu Sharma (user1234): history and one active requisition
  add({ requestedBy: 'user1234', lines: [{ itemId: 5, qty: 10, approvedQty: 10 }, { itemId: 14, qty: 2, approvedQty: 0 }], remarks: 'For the survey training batch', submittedAt: '2026-08-27T12:00:00+05:30', status: 'Cancelled', reason: 'No longer needed' })
  add({ requestedBy: 'user1234', lines: [{ itemId: 12, qty: 2, approvedQty: 2 }], remarks: 'Diary registers for the section', submittedAt: '2026-09-18T14:55:00+05:30', approvedAt: '2026-09-18T17:20:00+05:30', approvedBy: 'admin123', issuedAt: '2026-09-19T10:10:00+05:30', issuedBy: 'admin123', handedTo: 'Ritu Sharma', status: 'Issued' })
  add({ requestedBy: 'user1234', lines: [{ itemId: 1, qty: 3, approvedQty: 3 }, { itemId: 13, qty: 2, approvedQty: 2 }], remarks: 'Monthly requirement', submittedAt: '2026-10-06T11:20:00+05:30', approvedAt: '2026-10-07T10:00:00+05:30', approvedBy: 'admin123', issuedAt: '2026-10-08T16:05:00+05:30', issuedBy: 'admin123', handedTo: 'Ritu Sharma', status: 'Issued' })
  add({ requestedBy: 'user1234', lines: [{ itemId: 20, qty: 1 }], remarks: 'Printer in room 214', submittedAt: '2026-10-29T09:40:00+05:30', status: 'Rejected', reason: 'Room 214 printer is covered by the AMC; raise it with IT.' })
  add({ requestedBy: 'user1234', lines: [{ itemId: 11, qty: 4, approvedQty: 4 }, { itemId: 2, qty: 10, approvedQty: 10 }], remarks: 'File records for audit', submittedAt: '2026-11-14T15:02:00+05:30', approvedAt: '2026-11-15T11:00:00+05:30', approvedBy: 'admin123', issuedAt: '2026-11-17T11:45:00+05:30', issuedBy: 'admin123', handedTo: 'Ritu Sharma', status: 'Issued' })
  add({ requestedBy: 'user1234', lines: [{ itemId: 10, qty: 1, approvedQty: 1 }, { itemId: 9, qty: 2, approvedQty: 2 }], remarks: 'Stapler for the new desk', submittedAt: '2026-12-02T10:14:00+05:30', approvedAt: '2026-12-03T10:00:00+05:30', approvedBy: 'admin123', issuedAt: '2026-12-04T12:30:00+05:30', issuedBy: 'admin123', handedTo: 'Ritu Sharma', status: 'Issued' })
  add({ requestedBy: 'user1234', lines: [{ itemId: 1, qty: 2, approvedQty: 2 }], remarks: 'Printing the quarterly bulletin', submittedAt: '2026-12-08T15:51:00+05:30', approvedAt: '2026-12-08T17:12:00+05:30', approvedBy: 'admin123', status: 'Approved' })

  // The Admin's own requisition, waiting for another Admin
  add({ requestedBy: 'admin123', lines: [{ itemId: 30, qty: 6 }, { itemId: 32, qty: 2 }], remarks: 'Pantry and washroom supplies', submittedAt: '2026-12-15T11:05:00+05:30', status: 'Pending' })

  // Issued requisitions across the year, for the reports
  for (let k = 0; k < 64; k++) {
    const submitted = at('2026-04-03T10:00:00+05:30', k * 3.9, 10 + (k % 6))
    const lines = Array.from({ length: 1 + (k % 3) }, (_, j) => {
      const qty = 1 + ((k + j * 3) % 6)
      return { itemId: pick(k + j * 5), qty, approvedQty: qty }
    })
    add({
      requestedBy: people[k % people.length],
      lines,
      remarks: ['Monthly requirement', 'For the training programme', 'Section stock', 'Meeting on Friday'][k % 4],
      submittedAt: submitted,
      approvedAt: at(submitted, 1),
      approvedBy: k % 3 ? 'admin123' : 'kavita.rao',
      issuedAt: at(submitted, 2 + (k % 3)),
      issuedBy: 'admin123',
      handedTo: 'Self',
      status: k % 17 === 9 ? 'Rejected' : 'Issued',
      reason: k % 17 === 9 ? 'Quantity is more than the monthly limit for the section.' : undefined,
    })
  }

  // Approved and waiting to be issued
  for (let k = 0; k < 4; k++) {
    const submitted = at('2026-12-09T11:00:00+05:30', k * 2, 11 + k)
    add({ requestedBy: people[(k * 5 + 2) % people.length], lines: [{ itemId: pick(k + 40), qty: 2 + k, approvedQty: 2 + k }], remarks: 'Monthly requirement', submittedAt: submitted, approvedAt: at(submitted, 1), approvedBy: 'admin123', status: 'Approved' })
  }

  // Waiting for approval, oldest first
  for (let k = 0; k < 15; k++) {
    const submitted = at('2026-10-26T16:19:00+05:30', k * 3.7)
    const lines = Array.from({ length: 1 + (k % 4) }, (_, j) => ({ itemId: pick(k * 3 + j + 11), qty: 1 + ((k + j) % 5) }))
    add({ requestedBy: people[(k * 3 + 1) % people.length], lines, remarks: ['Please approve', 'Needed for the review meeting', 'Monthly requirement', 'Urgent: training next week'][k % 4], submittedAt: submitted, status: 'Pending' })
  }

  return list.sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))
}

function seedReturns(): StiraReturnRequest[] {
  const people = staff()
  const ids = catalogue().map((i) => i.id)
  const list: StiraReturnRequest[] = []
  const add = (r: Omit<StiraReturnRequest, 'id'>) => list.push({ ...r, id: nextId('R', r.submittedAt, list) })
  for (let k = 0; k < 7; k++) {
    const submitted = at('2026-07-14T12:00:00+05:30', k * 17)
    add({ returnedBy: people[(k * 4 + 3) % people.length], forRequest: 'N/01JUL26/002', lines: [{ itemId: ids[(k * 5) % ids.length], qty: 1, reason: ['Not compatible with the printer', 'Excess quantity', 'Wrong size'][k % 3] }], submittedAt: submitted, decidedAt: at(submitted, 1), decidedBy: 'admin123', status: k === 4 ? 'Rejected' : 'Approved', reason: k === 4 ? 'Packet already opened.' : undefined })
  }
  for (let k = 0; k < 4; k++) {
    const submitted = at('2026-10-23T13:42:00+05:30', k * 11)
    add({ returnedBy: people[(k + 2) % people.length], forRequest: 'N/02OCT26/004', lines: [{ itemId: ids[(k * 9 + 4) % ids.length], qty: 1 + (k % 2), reason: ['Excess quantity', 'Not compatible', 'Damaged on receipt', 'No longer needed'][k] }], submittedAt: submitted, status: 'Pending' })
  }
  add({ returnedBy: 'user1234', forRequest: 'N/02DEC26/001', lines: [{ itemId: 10, qty: 1, reason: 'A stapler was already on the desk' }], submittedAt: '2026-12-12T12:05:00+05:30', status: 'Pending' })
  return list.sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))
}

export const requestStore = createStore<StiraItemRequest[]>('stira:requests', seedRequests)
export const returnStore = createStore<StiraReturnRequest[]>('stira:returns', seedReturns)

/* ---------- Reading ---------- */

export const isOpen = (r: StiraItemRequest) => r.status === 'Pending' || r.status === 'Approved'
export const units = (lines: { qty: number }[]) => lines.reduce((s, l) => s + l.qty, 0)

/** e.g. "A4 copier paper · 2, Box file · 4" */
export function linesSummary(lines: { itemId: number; qty: number }[], max = 2) {
  const parts = lines.map((l) => `${itemById(l.itemId)?.name ?? 'Item'} · ${l.qty}`)
  return parts.length > max ? `${parts.slice(0, max).join(', ')} and ${parts.length - max} more` : parts.join(', ')
}

/** The user's open requisition; BR-08 allows only one at a time */
export const myItemRequests = (username: string, all = requestStore.get()) => all.filter((r) => r.requestedBy === username && isOpen(r))
export const myReturnRequests = (username: string, all = returnStore.get()) => all.filter((r) => r.returnedBy === username && r.status === 'Pending')
export const pendingItemApprovals = (all = requestStore.get()) => all.filter((r) => r.status === 'Pending')
export const pendingReturnApprovals = (all = returnStore.get()) => all.filter((r) => r.status === 'Pending')

/** The last time this person asked for this item, before the given request */
export function lastRequested(req: StiraItemRequest, itemId: number, all = requestStore.get()) {
  const earlier = all
    .filter((r) => r.requestedBy === req.requestedBy && r.id !== req.id && r.submittedAt < req.submittedAt)
    .map((r) => ({ r, line: r.lines.find((l) => l.itemId === itemId) }))
    .filter((x) => x.line)
    .at(-1)
  return earlier ? { at: earlier.r.submittedAt, qty: earlier.line!.qty } : undefined
}

/* ---------- Changing ---------- */

const notify = (username: string, text: string, href: string) =>
  notificationStoreFor(username).set((list) => [
    { id: `stira-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, app: 'STIRA', text, at: new Date().toISOString(), read: false, href },
    ...list,
  ])

export function submitRequisition(username: string, lines: RequestLine[], remarks: string): StiraItemRequest {
  const now = new Date().toISOString()
  let created!: StiraItemRequest
  requestStore.set((all) => {
    if (all.some((r) => r.requestedBy === username && isOpen(r))) throw new Error('You already have an open requisition.')
    created = { id: nextId('N', now, all), requestedBy: username, lines, remarks, submittedAt: now, status: 'Pending' }
    return [...all, created]
  })
  notify(username, `Your item request ${created.id} was received and is waiting for approval.`, STIRA_LINKS.myRequests)
  return created
}

/** BR-09: only before approval */
export function cancelRequisition(id: string, reason: string) {
  requestStore.set((all) => all.map((r) => (r.id === id && r.status === 'Pending' ? { ...r, status: 'Cancelled', reason } : r)))
}

export function approveRequisition(id: string, approved: Record<number, number>, by: string) {
  const now = new Date().toISOString()
  let req: StiraItemRequest | undefined
  requestStore.set((all) =>
    all.map((r) => {
      if (r.id !== id || r.status !== 'Pending') return r
      req = { ...r, status: 'Approved', approvedAt: now, approvedBy: by, lines: r.lines.map((l) => ({ ...l, approvedQty: approved[l.itemId] ?? l.qty })) }
      return req
    }),
  )
  if (req) notify(req.requestedBy, `Your item request ${req.id} was approved and will be issued shortly.`, STIRA_LINKS.myRequests)
}

export function rejectRequisition(id: string, reason: string, by: string) {
  const now = new Date().toISOString()
  let req: StiraItemRequest | undefined
  requestStore.set((all) => all.map((r) => (r.id === id && r.status === 'Pending' ? (req = { ...r, status: 'Rejected', reason, approvedAt: now, approvedBy: by }) : r)))
  if (req) notify(req.requestedBy, `Your item request ${req.id} was not approved: ${reason}`, STIRA_LINKS.myRequests)
}

export function issueRequisition(id: string, handedTo: string, note: string, by: string) {
  const now = new Date().toISOString()
  let req: StiraItemRequest | undefined
  requestStore.set((all) => all.map((r) => (r.id === id && r.status === 'Approved' ? (req = { ...r, status: 'Issued', issuedAt: now, issuedBy: by, handedTo, issueNote: note || undefined }) : r)))
  if (!req) return
  const issued = req
  movementStore.set((list) => [
    ...list,
    ...issued.lines
      .filter((l) => (l.approvedQty ?? 0) > 0)
      .map((l, i) => ({ id: `${issued.id}-${i}`, itemId: l.itemId, qty: -(l.approvedQty ?? 0), kind: 'Issue' as const, ref: issued.id, at: now, by })),
  ])
  notify(issued.requestedBy, `Items for ${issued.id} were issued to ${handedTo}.`, STIRA_LINKS.myRequests)
}

export function submitReturn(username: string, forRequest: string, lines: ReturnLine[]): StiraReturnRequest {
  const now = new Date().toISOString()
  let created!: StiraReturnRequest
  returnStore.set((all) => {
    created = { id: nextId('R', now, all), forRequest, returnedBy: username, lines, submittedAt: now, status: 'Pending' }
    return [...all, created]
  })
  notify(username, `Your return request ${created.id} was received and is waiting for approval.`, STIRA_LINKS.myReturns)
  return created
}

export function decideReturn(id: string, approve: boolean, by: string, reason = '') {
  const now = new Date().toISOString()
  let ret: StiraReturnRequest | undefined
  returnStore.set((all) =>
    all.map((r) => (r.id === id && r.status === 'Pending' ? (ret = { ...r, status: approve ? 'Approved' : 'Rejected', decidedAt: now, decidedBy: by, reason: reason || undefined }) : r)),
  )
  if (!ret) return
  const done = ret
  if (approve) {
    movementStore.set((list) => [...list, ...done.lines.map((l, i) => ({ id: `${done.id}-${i}`, itemId: l.itemId, qty: l.qty, kind: 'Return' as const, ref: done.id, at: now, by }))])
  }
  notify(done.returnedBy, approve ? `Your return ${done.id} was accepted into the store.` : `Your return ${done.id} was not accepted: ${reason}`, STIRA_LINKS.myReturns)
}

export function recordDelivery(itemId: number, qty: number, ref: string, by: string) {
  const now = new Date().toISOString()
  movementStore.set((list) => [...list, { id: `D-${Date.now()}`, itemId, qty, kind: 'Delivery', ref, at: now, by }])
}

/* ---------- Rows for dashboards ---------- */

export const daysSince = (iso: string, now: number) => Math.max(0, Math.floor((now - Date.parse(iso)) / DAY))

/** How long the request has waited for its next step, and whether that's longer than usual */
export function waitingFor(req: { status: string; submittedAt: string; approvedAt?: string }, now: number) {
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
    title: linesSummary(req.lines),
    status: STIRA_STATUS[req.status],
    meta: [...(opts.admin ? [`Requested by ${displayName(req.requestedBy)}`] : []), `Submitted ${formatDateTime(req.submittedAt)}`],
    waiting: waitingFor(req, now),
    href: opts.admin ? `${STIRA_LINKS.itemApprovals}?id=${encodeURIComponent(req.id)}` : `${STIRA_LINKS.myRequests}?id=${encodeURIComponent(req.id)}`,
  }
}

export function returnRequestRow(req: StiraReturnRequest, now: number, opts: { admin?: boolean } = {}): RequestRow {
  return {
    id: req.id,
    title: linesSummary(req.lines),
    status: RETURN_STATUS[req.status],
    meta: [...(opts.admin ? [`Returned by ${displayName(req.returnedBy)}`] : []), `For ${req.forRequest}`, `Submitted ${formatDateTime(req.submittedAt)}`],
    waiting: waitingFor(req, now),
    href: opts.admin
      ? `${STIRA_LINKS.returnApprovals}?id=${encodeURIComponent(req.id)}`
      : `${STIRA_LINKS.myRequests}?view=returns&id=${encodeURIComponent(req.id)}`,
  }
}

export const displayName = (username: string) => userStore.get().find((u) => u.username === username)?.fullName ?? username
