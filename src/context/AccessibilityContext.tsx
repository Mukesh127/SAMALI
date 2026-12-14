import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

const FONT_SCALES = [0.875, 1, 1.125] as const
type FontScaleStep = 0 | 1 | 2

interface AccessibilityState {
  fontStep: FontScaleStep
  setFontStep: (step: FontScaleStep) => void
  highContrast: boolean
  toggleContrast: () => void
}

const AccessibilityContext = createContext<AccessibilityState | null>(null)

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [fontStep, setFontStep] = useState<FontScaleStep>(() => readStored('samali:fontStep', 1))
  const [highContrast, setHighContrast] = useState(() => readStored('samali:contrast', false))

  useEffect(() => {
    document.documentElement.style.setProperty('--font-scale', String(FONT_SCALES[fontStep]))
    try { localStorage.setItem('samali:fontStep', JSON.stringify(fontStep)) } catch { /* ignore */ }
  }, [fontStep])

  useEffect(() => {
    document.documentElement.dataset.contrast = highContrast ? 'high' : 'normal'
    try { localStorage.setItem('samali:contrast', JSON.stringify(highContrast)) } catch { /* ignore */ }
  }, [highContrast])

  return (
    <AccessibilityContext.Provider
      value={{ fontStep, setFontStep, highContrast, toggleContrast: () => setHighContrast((v) => !v) }}
    >
      {children}
    </AccessibilityContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAccessibility() {
  const ctx = useContext(AccessibilityContext)
  if (!ctx) throw new Error('useAccessibility must be used inside AccessibilityProvider')
  return ctx
}
