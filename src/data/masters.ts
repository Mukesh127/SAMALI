// Master data the Super Admin maintains: designations (with pay level), office locations
// and divisions. Sample values until the SAMALI API is connected.
import { createStore } from './store'

export interface Designation {
  id: number
  short: string
  fullName: string
  payLevel: number
  active: boolean
}

export interface OfficeLocation {
  id: number
  name: string
  district: string
  state: string
  active: boolean
}

export interface Division {
  id: number
  short: string
  displayName: string
  code: string
  active: boolean
}

const designationSeed: [string, string, number][] = [
  ['CSI & Secy.', 'Chief Statistician of India & Secretary', 18],
  ['DG', 'Director General', 17],
  ['ADDL. SECRETARY', 'Additional Secretary', 15],
  ['Addl. Dir. General', 'Additional Director General', 14],
  ['JS', 'Joint Secretary', 14],
  ['DDG', 'Deputy Director General', 14],
  ['Director', 'Director', 13],
  ['Sr. PPS', 'Senior Principal Private Secretary', 13],
  ['DS', 'Deputy Secretary', 12],
  ['JD', 'Joint Director', 12],
  ['PPS', 'Principal Private Secretary', 12],
  ['US', 'Under Secretary', 11],
  ['DD', 'Deputy Director', 11],
  ['Addl. P.S.', 'Additional Private Secretary', 11],
  ['AD', 'Assistant Director', 10],
  ['PS', 'Private Secretary', 10],
  ['SO', 'Section Officer', 8],
  ['SSO', 'Senior Statistical Officer', 7],
  ['ASSISTANT', 'Assistant Section Officer', 7],
  ['PA', 'Personal Assistant', 7],
  ['JSO', 'Junior Statistical Officer', 6],
  ['2nd PA', 'Second Personal Assistant', 6],
  ['Steno Gr. D', 'Stenographer Grade D', 4],
  ['UDC', 'Upper Division Clerk', 4],
  ['LDC', 'Lower Division Clerk', 2],
  ['Staff Car Driver', 'Staff Car Driver', 2],
  ['MTS', 'Multi-Tasking Staff', 1],
  ['Consultant', 'Consultant', 0],
  ['Young Professional', 'Young Professional', 0],
]

const officeSeed: [string, string, string][] = [
  ['Khurshid Lal Bhawan', 'New Delhi', 'Delhi (UT)'],
  ['Sardar Patel Bhavan', 'New Delhi', 'Delhi (UT)'],
  ['Sankhyiki Bhawan', 'New Delhi', 'Delhi (UT)'],
  ['NSSTA, Greater Noida', 'Gautam Buddha Nagar', 'Uttar Pradesh'],
  ['Mahalanobis Bhawan', 'Kolkata', 'West Bengal'],
  ['Field Operations Division, Faridabad', 'Faridabad', 'Haryana'],
]

const divisionSeed: [string, string, string][] = [
  ['Administration', 'Administration', 'Admin'],
  ['Administrative Statistics and Policy Division', 'Administrative Statistics – ASPD', 'ASPD'],
  ['Budget & Finance Division', 'Budget & Finance – BFD', 'BFD'],
  ['Capacity Development Division & NSSTA', 'Capacity Development – NSSTA', 'CDD & NSSTA'],
  ['Controller of Accounts', 'Controller of Accounts – CA', 'CoA'],
  ['Coordination and Publication Division', 'Coordination & Publication – CPD', 'CPD'],
  ['Data Informatics and Innovation Division', 'Data Informatics – DIID', 'DIID'],
  ['Data Quality Assurance Division', 'Data Quality – DQAD', 'DQAD'],
  ['Economic Statistics Division', 'Economic Statistics – ESD', 'ESD'],
  ['Field Operations Division', 'Field Operations – FOD', 'FOD'],
  ['Infrastructure and Project Monitoring Division', 'Infrastructure & Projects – IPMD', 'IPMD'],
  ['MPLADS Division', 'MPLADS', 'MPLADS'],
  ['National Accounts Division', 'National Accounts – NAD', 'NAD'],
  ['National Informatics Centre', 'NIC Cell', 'NIC'],
  ['Price Statistics Division', 'Price Statistics – PSD', 'PSD'],
  ['Social Statistics Division', 'Social Statistics – SSD', 'SSD'],
  ['Survey Design and Research Division', 'Survey Design & Research – SDRD', 'SDRD'],
]

export const designationStore = createStore<Designation[]>('designations', () =>
  designationSeed.map(([short, fullName, payLevel], i) => ({ id: i + 1, short, fullName, payLevel, active: true })),
)

export const officeStore = createStore<OfficeLocation[]>('offices', () =>
  officeSeed.map(([name, district, state], i) => ({ id: i + 1, name, district, state, active: true })),
)

export const divisionStore = createStore<Division[]>('divisions', () =>
  divisionSeed.map(([short, displayName, code], i) => ({ id: i + 1, short, displayName, code, active: true })),
)

export const designationById = (id: number) => designationStore.get().find((d) => d.id === id)
export const officeById = (id: number) => officeStore.get().find((o) => o.id === id)
export const divisionById = (id: number) => divisionStore.get().find((d) => d.id === id)

export const nextId = (rows: { id: number }[]) => rows.reduce((max, r) => Math.max(max, r.id), 0) + 1

/* ---------- Application access by pay level ---------- */

export const APP_NAMES = ['STIRA', 'MILAN', 'ARISE', 'AEBAS'] as const
export type AppName = (typeof APP_NAMES)[number]

/**
 * Applications a user is eligible for:
 * pay level 16–18 → STIRA, MILAN, ARISE, AEBAS · 7 to below 16 → STIRA, MILAN, ARISE ·
 * 1–6 → MILAN, ARISE · users without Parichay → ARISE only.
 */
export function eligibleApps(payLevel: number | undefined, parichay: boolean): AppName[] {
  if (!parichay) return ['ARISE']
  if (payLevel === undefined) return ['ARISE']
  if (payLevel >= 16) return ['STIRA', 'MILAN', 'ARISE', 'AEBAS']
  if (payLevel >= 7) return ['STIRA', 'MILAN', 'ARISE']
  if (payLevel >= 1) return ['MILAN', 'ARISE']
  return ['ARISE']
}

export const ACCESS_RULES = [
  { who: 'Pay level 16–18', apps: 'STIRA, MILAN, ARISE, AEBAS' },
  { who: 'Pay level 7 to below 16', apps: 'STIRA, MILAN, ARISE' },
  { who: 'Pay level 1–6', apps: 'MILAN, ARISE' },
  { who: 'Without Parichay', apps: 'ARISE' },
]
