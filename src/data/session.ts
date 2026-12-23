import { applications, type Application } from './home'
import { sampleNotifications, type PortalNotification } from './dashboard'
import { designationStore, divisionStore, officeStore, type Designation, type Division, type OfficeLocation, type AppName } from './masters'
import { appsFor, userStore, type UserRecord } from './users'
import { createStore, type Store } from './store'
import { sessionUsername } from '../services/auth'

export interface CurrentUser extends UserRecord {
  designation?: Designation
  division?: Division
  office?: OfficeLocation
  apps: AppName[]
  /** Application records (links, names) for the apps this user can open */
  applications: Application[]
  isAdmin: boolean
  isSuperAdmin: boolean
}

export function resolveUser(
  user: UserRecord,
  designations: Designation[],
  divisions: Division[],
  offices: OfficeLocation[],
): CurrentUser {
  const apps = appsFor(user)
  return {
    ...user,
    designation: designations.find((d) => d.id === user.designationId),
    division: divisions.find((d) => d.id === user.divisionId),
    office: offices.find((o) => o.id === user.officeId),
    apps,
    applications: applications.filter((a) => apps.includes(a.name as AppName)),
    isAdmin: user.role === 'Admin',
    isSuperAdmin: user.role === 'Super Admin',
  }
}

/** The signed-in user, kept up to date with profile and Super Admin changes */
export function useCurrentUser(): CurrentUser | null {
  const users = userStore.use()
  const designations = designationStore.use()
  const divisions = divisionStore.use()
  const offices = officeStore.use()
  const username = sessionUsername()
  const user = users.find((u) => u.username === username)
  return user ? resolveUser(user, designations, divisions, offices) : null
}

export function updateUser(username: string, changes: Partial<UserRecord>) {
  userStore.set((users) =>
    users.map((u) => (u.username === username ? { ...u, ...changes, updatedAt: new Date().toISOString() } : u)),
  )
}

const notificationStores = new Map<string, Store<PortalNotification[]>>()

/** Each user's notifications, newest first */
export function notificationStoreFor(username: string) {
  let store = notificationStores.get(username)
  if (!store) {
    store = createStore(`notifications:${username}`, sampleNotifications)
    notificationStores.set(username, store)
  }
  return store
}
