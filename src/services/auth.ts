import { formatTime } from '../data/dashboard'
import {
  DEMO_PASSWORD,
  attemptStore,
  isLocked,
  lockSettingsStore,
  registrationStore,
  userStore,
} from '../data/users'

const API_BASE = import.meta.env.VITE_API_BASE_URL
const PARICHAY_URL = import.meta.env.VITE_PARICHAY_LOGIN_URL

export const isMockAuth = !API_BASE
export const isParichayConfigured = Boolean(PARICHAY_URL)

export interface SamaliIdCredentials {
  samaliId: string
  password: string
}

export class AuthError extends Error {}

// Remembers who is signed in on this tab, so the portal can send signed-out visitors to the
// login page. The real session lives in the API's cookie; this only steers navigation.
const SESSION_KEY = 'samali:session'
const ACTIVE_KEY = 'samali:lastActive'
/** BR-05: sessions time out after 30 minutes */
export const SESSION_TIMEOUT_MS = 30 * 60_000

/** Router state notice used when the idle timeout signs the user out */
export const SESSION_TIMED_OUT = 'session-timed-out'

/** Records activity, keeping the session alive */
export function touchSession() {
  try { sessionStorage.setItem(ACTIVE_KEY, String(Date.now())) } catch { /* ignore */ }
}

export function sessionExpired(): boolean {
  try {
    const last = Number(sessionStorage.getItem(ACTIVE_KEY))
    return Boolean(last) && Date.now() - last > SESSION_TIMEOUT_MS
  } catch {
    return false
  }
}

export function sessionUsername(): string | null {
  try {
    return sessionStorage.getItem(SESSION_KEY)
  } catch {
    return null
  }
}

export function hasSession(): boolean {
  const username = sessionUsername()
  if (!username || sessionExpired()) return false
  if (!isMockAuth) return true
  return Boolean(username && userStore.get().some((u) => u.username === username && u.status === 'Active'))
}

function startSession(username: string) {
  try { sessionStorage.setItem(SESSION_KEY, username) } catch { /* ignore */ }
  touchSession()
}

export function signOut() {
  try {
    sessionStorage.removeItem(SESSION_KEY)
    sessionStorage.removeItem(ACTIVE_KEY)
  } catch { /* ignore */ }
  if (!isMockAuth) {
    void fetch(`${API_BASE}/auth/logout`, { method: 'POST', credentials: 'include' }).catch(() => {})
  }
}

const MISMATCH = 'That SAMALI ID and password don’t match. Check them and try again.'
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const lockedMessage = (until: string) =>
  `Too many failed attempts, so this account is locked until ${formatTime(until)}. Try again then, or ask the Super Admin to unlock it.`

// Development stand-in until the SAMALI API is available. Follows the same rules:
// pending registrations can't sign in, and repeated wrong passwords lock the account.
function mockSignIn(samaliId: string, password: string) {
  const username = samaliId.toLowerCase()
  if (registrationStore.get().some((r) => r.username === username && r.state === 'Pending')) {
    throw new AuthError('Your registration is waiting for approval from the Super Admin.')
  }
  const user = userStore.get().find((u) => u.username === username)
  if (!user) throw new AuthError(MISMATCH)
  if (user.status === 'Inactive') {
    throw new AuthError('This account has been deactivated. Contact the SAMALI helpdesk if you still need access.')
  }

  const attempts = attemptStore.get()[username]
  if (isLocked(attempts)) throw new AuthError(lockedMessage(attempts!.lockedUntil!))

  if (password !== DEMO_PASSWORD) {
    const { maxAttempts, durationMinutes } = lockSettingsStore.get()
    const failed = (isLocked(attempts) ? 0 : attempts?.failed ?? 0) + 1
    const now = new Date().toISOString()
    const lockedUntil = failed >= maxAttempts ? new Date(Date.now() + durationMinutes * 60_000).toISOString() : undefined
    attemptStore.set((all) => ({ ...all, [username]: { failed, lockedUntil, lastFailedAt: now } }))
    if (lockedUntil) throw new AuthError(lockedMessage(lockedUntil))
    const left = maxAttempts - failed
    throw new AuthError(
      `${MISMATCH} ${plural(left, 'attempt')} left before the account is locked for ${durationMinutes} minutes.`,
    )
  }

  attemptStore.set((all) => {
    const { [username]: _cleared, ...rest } = all
    return rest
  })
  startSession(username)
}

export async function signInWithSamaliId({ samaliId, password }: SamaliIdCredentials): Promise<void> {
  if (isMockAuth) {
    await new Promise((r) => setTimeout(r, 600))
    mockSignIn(samaliId, password)
    return
  }

  let res: Response
  try {
    res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ samaliId, password }),
    })
  } catch {
    throw new AuthError('We couldn’t reach SAMALI. Check your connection and try again.')
  }

  if (res.status === 401) throw new AuthError(MISMATCH)
  if (res.status === 403) throw new AuthError('Your registration is waiting for approval from the Super Admin.')
  if (res.status === 423) {
    const body = (await res.json().catch(() => null)) as { lockedUntil?: string } | null
    throw new AuthError(body?.lockedUntil ? lockedMessage(body.lockedUntil) : 'This account is locked after too many failed attempts. Try again later.')
  }
  if (!res.ok) throw new AuthError('Something went wrong on our side. Please try again in a few minutes.')
  startSession(samaliId.toLowerCase())
}

export function startParichayLogin(): boolean {
  if (!PARICHAY_URL) return false
  window.location.assign(PARICHAY_URL)
  return true
}
