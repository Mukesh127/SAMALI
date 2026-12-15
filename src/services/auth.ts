const API_BASE = import.meta.env.VITE_API_BASE_URL
const PARICHAY_URL = import.meta.env.VITE_PARICHAY_LOGIN_URL

export const isMockAuth = !API_BASE
export const isParichayConfigured = Boolean(PARICHAY_URL)

export interface SamaliIdCredentials {
  samaliId: string
  password: string
}

export class AuthError extends Error {}

// Marks this tab as signed in, so the portal can send signed-out visitors to the login page.
// The real session lives in the API's cookie; this flag only steers navigation.
const SESSION_KEY = 'samali:session'

export function hasSession(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1'
  } catch {
    return false
  }
}

function startSession() {
  try { sessionStorage.setItem(SESSION_KEY, '1') } catch { /* ignore */ }
}

export function signOut() {
  try { sessionStorage.removeItem(SESSION_KEY) } catch { /* ignore */ }
  if (!isMockAuth) {
    void fetch(`${API_BASE}/auth/logout`, { method: 'POST', credentials: 'include' }).catch(() => {})
  }
}

export async function signInWithSamaliId({ samaliId, password }: SamaliIdCredentials): Promise<void> {
  if (isMockAuth) {
    // Development stand-in until the SAMALI API is available: any credentials succeed.
    await new Promise((r) => setTimeout(r, 800))
    startSession()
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

  if (res.status === 401) throw new AuthError('That SAMALI ID and password don’t match. Check them and try again.')
  if (res.status === 403) throw new AuthError('Your account is awaiting approval from the Super Admin.')
  if (!res.ok) throw new AuthError('Something went wrong on our side. Please try again in a few minutes.')
  startSession()
}

export function startParichayLogin(): boolean {
  if (!PARICHAY_URL) return false
  window.location.assign(PARICHAY_URL)
  return true
}
