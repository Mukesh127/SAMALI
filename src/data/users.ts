// SAMALI accounts, registration requests and account-lock rules. Sample data standing in
// for the SAMALI API until it is connected.
import { createStore } from './store'
import { designationById, eligibleApps, type AppName } from './masters'

export type Role = 'User' | 'Admin' | 'Super Admin'
export const ROLES: Role[] = ['User', 'Admin', 'Super Admin']

export interface UserRecord {
  username: string
  fullName: string
  email: string
  phone: string
  landline: string
  role: Role
  status: 'Active' | 'Inactive'
  designationId: number
  divisionId: number
  officeId: number
  /** Has a Parichay account; users without one only get ARISE */
  parichay: boolean
  /** Applications granted by the Super Admin; when unset, access follows pay level */
  appAccess?: AppName[]
  photo?: string
  dateOfJoining: string
  joinedSamali: string
  updatedAt: string
  transferCase: boolean
  previousMinistry?: string
  document?: { name: string }
}

export interface Registration {
  id: string
  username: string
  fullName: string
  email: string
  phone: string
  designationId: number
  divisionId: number
  officeId: number
  dateOfJoining: string
  transferCase: boolean
  previousMinistry?: string
  document: { name: string }
  submittedAt: string
  state: 'Pending' | 'Approved' | 'Rejected'
  decidedAt?: string
  reason?: string
}

/* ---------- Demo accounts (mock sign-in) ---------- */

/** Password for every demo account while the API isn't connected */
export const DEMO_PASSWORD = 'Samali@123'

const demoAccounts: UserRecord[] = [
  {
    username: 'admin123',
    fullName: 'Admin User',
    email: 'admin123@gov.in',
    phone: '8989888889',
    landline: '',
    role: 'Admin',
    status: 'Active',
    designationId: 19,
    divisionId: 1,
    officeId: 1,
    parichay: true,
    dateOfJoining: '2026-11-12',
    joinedSamali: '2026-11-20',
    updatedAt: '2026-12-04T10:00:00+05:30',
    transferCase: true,
    previousMinistry: 'Ministry of Finance',
    document: { name: 'Transfer order.pdf' },
  },
  {
    username: 'super123',
    fullName: 'Super Admin User',
    email: 'super123@gov.in',
    phone: '9810012345',
    landline: '011 2334 5678',
    role: 'Super Admin',
    status: 'Active',
    designationId: 6,
    divisionId: 14,
    officeId: 1,
    parichay: true,
    dateOfJoining: '2025-04-01',
    joinedSamali: '2026-10-01',
    updatedAt: '2026-12-02T16:16:00+05:30',
    transferCase: false,
    document: { name: 'Office order.pdf' },
  },
  {
    username: 'user1234',
    fullName: 'Ritu Sharma',
    email: 'ritu.sharma@gov.in',
    phone: '9876543210',
    landline: '',
    role: 'User',
    status: 'Active',
    designationId: 17,
    divisionId: 9,
    officeId: 2,
    parichay: true,
    dateOfJoining: '2024-07-15',
    joinedSamali: '2026-11-02',
    updatedAt: '2026-12-01T12:30:00+05:30',
    transferCase: false,
    document: { name: 'Joining report.pdf' },
  },
]

const FIRST = ['Deepa', 'Richa', 'Amit', 'Sunil', 'Kavita', 'Rahul', 'Neha', 'Vikram', 'Anjali', 'Manoj', 'Pooja', 'Arun', 'Sneha', 'Rajesh', 'Meena', 'Sanjay', 'Priya', 'Ashok', 'Nisha', 'Gaurav']
const LAST = ['Paliwal', 'Verma', 'Gupta', 'Singh', 'Rao', 'Iyer', 'Mehta', 'Kumar', 'Das', 'Joshi', 'Nair', 'Bose']

function buildUsers(): UserRecord[] {
  const users = [...demoAccounts]
  const designations = [10, 19, 17, 21, 22, 12, 13, 24, 25, 27, 15, 2, 18, 16]
  let t = Date.parse('2026-12-04T11:00:00+05:30')
  for (let i = 0; i < 38; i++) {
    const first = FIRST[i % FIRST.length]
    const last = LAST[(i * 7) % LAST.length]
    const username = `${first.toLowerCase()}.${last.toLowerCase()}`.slice(0, 15)
    if (users.some((u) => u.username === username)) continue
    users.push({
      username,
      fullName: `${first} ${last}`,
      email: `${username}@gov.in`,
      phone: `98${String(10000000 + i * 104729).slice(0, 8)}`,
      landline: '',
      role: i === 0 ? 'Super Admin' : i % 9 === 4 ? 'Admin' : 'User',
      status: i % 6 === 5 ? 'Inactive' : 'Active',
      designationId: designations[i % designations.length],
      divisionId: (i % 17) + 1,
      officeId: (i % 3) + 1,
      parichay: i % 11 !== 7,
      dateOfJoining: new Date(Date.parse('2019-01-01') + i * 61 * 86_400_000).toISOString().slice(0, 10),
      joinedSamali: '2026-10-15',
      updatedAt: new Date(t).toISOString(),
      transferCase: i % 5 === 2,
      previousMinistry: i % 5 === 2 ? 'Ministry of Home Affairs' : undefined,
      document: { name: 'Joining report.pdf' },
    })
    t -= (5 + ((i * 13) % 40)) * 3_600_000
  }
  return users
}

export const userStore = createStore<UserRecord[]>('users', buildUsers)

export const registrationStore = createStore<Registration[]>('registrations', () => [
  {
    id: 'REG-2026-0031',
    username: 'sumit1234',
    fullName: 'Sumit Kumar',
    email: 'sumit1234@gov.in',
    phone: '9811122233',
    designationId: 22,
    divisionId: 1,
    officeId: 1,
    dateOfJoining: '2024-02-01',
    transferCase: false,
    document: { name: 'Joining report.pdf' },
    submittedAt: '2026-12-15T10:20:00+05:30',
    state: 'Pending',
  },
  {
    id: 'REG-2026-0032',
    username: 'anita.rao',
    fullName: 'Anita Rao',
    email: 'anita.rao@gov.in',
    phone: '9899011223',
    designationId: 13,
    divisionId: 16,
    officeId: 3,
    dateOfJoining: '2026-01-01',
    transferCase: true,
    previousMinistry: 'Ministry of Rural Development',
    document: { name: 'Transfer order.pdf' },
    submittedAt: '2026-12-17T15:05:00+05:30',
    state: 'Pending',
  },
])

/* ---------- Application access ---------- */

export function appsFor(user: Pick<UserRecord, 'designationId' | 'parichay' | 'appAccess'>): AppName[] {
  return user.appAccess ?? eligibleApps(designationById(user.designationId)?.payLevel, user.parichay)
}

/* ---------- Account lock ---------- */

export interface LockSettings {
  maxAttempts: number
  durationMinutes: number
  updatedAt: string
  updatedBy: string
}

export const lockSettingsStore = createStore<LockSettings>('lockSettings', () => ({
  maxAttempts: 5,
  durationMinutes: 30,
  updatedAt: '2026-12-02T16:16:00+05:30',
  updatedBy: 'super123',
}))

export interface LoginAttempts {
  failed: number
  lockedUntil?: string
  lastFailedAt?: string
}

const minutesFromNow = (m: number) => new Date(Date.now() + m * 60_000).toISOString()

export const attemptStore = createStore<Record<string, LoginAttempts>>('loginAttempts', () => ({
  'vikram.verma': { failed: 5, lockedUntil: minutesFromNow(25), lastFailedAt: minutesFromNow(-5) },
  'neha.mehta': { failed: 5, lockedUntil: minutesFromNow(12), lastFailedAt: minutesFromNow(-18) },
}))

export const isLocked = (a: LoginAttempts | undefined, now = Date.now()) =>
  Boolean(a?.lockedUntil && Date.parse(a.lockedUntil) > now)

/** Formats [at][dot] masked emails used across SAMALI */
export const maskEmail = (email: string) => email.replace('@', '[at]').replace(/\./g, '[dot]')

/* ---------- Super Admin actions ---------- */

export function approveRegistration(id: string) {
  const reg = registrationStore.get().find((r) => r.id === id)
  if (!reg || reg.state !== 'Pending') return
  const now = new Date().toISOString()
  userStore.set((users) => [
    {
      username: reg.username,
      fullName: reg.fullName,
      email: reg.email,
      phone: reg.phone,
      landline: '',
      role: 'User',
      status: 'Active',
      designationId: reg.designationId,
      divisionId: reg.divisionId,
      officeId: reg.officeId,
      parichay: true,
      dateOfJoining: reg.dateOfJoining,
      joinedSamali: now.slice(0, 10),
      updatedAt: now,
      transferCase: reg.transferCase,
      previousMinistry: reg.previousMinistry,
      document: reg.document,
    },
    ...users.filter((u) => u.username !== reg.username),
  ])
  registrationStore.set((list) => list.map((r) => (r.id === id ? { ...r, state: 'Approved', decidedAt: now } : r)))
}

export function rejectRegistration(id: string, reason: string) {
  const now = new Date().toISOString()
  registrationStore.set((list) =>
    list.map((r) => (r.id === id ? { ...r, state: 'Rejected', decidedAt: now, reason } : r)),
  )
}

export function unlockAccount(username: string) {
  attemptStore.set((all) => {
    const { [username]: _removed, ...rest } = all
    return rest
  })
}
