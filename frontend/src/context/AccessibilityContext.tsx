import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export type MuseumTheme = 'dark' | 'light'

interface AccessibilityState {
  theme: MuseumTheme
  largeText: boolean
  highContrast: boolean
  dyslexiaSpacing: boolean
  reducedMotion: boolean
  toggleTheme: () => void
  toggleLargeText: () => void
  toggleHighContrast: () => void
  toggleDyslexiaSpacing: () => void
  toggleReducedMotion: () => void
  resetAll: () => void
}

const THEME_STORAGE_KEY = 'humanity2046_theme'
const AccessibilityContext = createContext<AccessibilityState | null>(null)

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<MuseumTheme>(() => {
    if (typeof window === 'undefined') return 'dark'
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    return stored === 'light' ? 'light' : 'dark'
  })
  const [largeText, setLargeText] = useState(false)
  const [highContrast, setHighContrast] = useState(false)
  const [dyslexiaSpacing, setDyslexiaSpacing] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  )

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.classList.toggle('light', theme === 'light')
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  }, [theme])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('a11y-large-text', largeText)
    root.classList.toggle('a11y-high-contrast', highContrast)
    root.classList.toggle('a11y-dyslexia-spacing', dyslexiaSpacing)
    root.classList.toggle('a11y-reduced-motion', reducedMotion)
  }, [largeText, highContrast, dyslexiaSpacing, reducedMotion])

  return (
    <AccessibilityContext.Provider
      value={{
        theme,
        largeText,
        highContrast,
        dyslexiaSpacing,
        reducedMotion,
        toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
        toggleLargeText: () => setLargeText((v) => !v),
        toggleHighContrast: () => setHighContrast((v) => !v),
        toggleDyslexiaSpacing: () => setDyslexiaSpacing((v) => !v),
        toggleReducedMotion: () => setReducedMotion((v) => !v),
        resetAll: () => {
          setLargeText(false)
          setHighContrast(false)
          setDyslexiaSpacing(false)
          setReducedMotion(false)
          setTheme('dark')
        },
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  )
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext)
  if (!ctx) throw new Error('useAccessibility must be used inside AccessibilityProvider')
  return ctx
}
