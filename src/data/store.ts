import { useSyncExternalStore } from 'react'

// A tiny shared store kept in localStorage. It stands in for the SAMALI API, so a
// registration, a profile edit or a Super Admin change is visible everywhere,
// including after signing out and in again. Bump VERSION when the sample data changes shape.
const VERSION = 'v1'

export interface Store<T> {
  get: () => T
  set: (update: T | ((current: T) => T)) => void
  use: () => T
  reset: () => void
}

export function createStore<T>(name: string, initial: () => T): Store<T> {
  const key = `samali:demo:${VERSION}:${name}`
  const listeners = new Set<() => void>()

  const load = (): T => {
    try {
      const raw = localStorage.getItem(key)
      if (raw) return JSON.parse(raw) as T
    } catch {
      /* fall back to the sample data */
    }
    return initial()
  }

  let state = load()

  const emit = () => listeners.forEach((l) => l())

  const set: Store<T>['set'] = (update) => {
    state = typeof update === 'function' ? (update as (current: T) => T)(state) : update
    try {
      localStorage.setItem(key, JSON.stringify(state))
    } catch {
      /* storage full or blocked: keep the change for this visit only */
    }
    emit()
  }

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  // Keep other tabs in step
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key === key) {
        state = load()
        emit()
      }
    })
  }

  return {
    get: () => state,
    set,
    use: () => useSyncExternalStore(subscribe, () => state, () => state),
    reset: () => {
      try { localStorage.removeItem(key) } catch { /* ignore */ }
      state = initial()
      emit()
    },
  }
}
