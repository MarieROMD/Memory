import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { museumApi } from '../services/api'
import type { UnlockedAchievement, VisitorPassport } from '../types/api'

const STORAGE_KEY = 'humanity2046_visitor_code'

interface PassportContextValue {
  passport: VisitorPassport | null
  visitorCode: string | null
  loading: boolean
  backendOnline: boolean
  toastAchievement: UnlockedAchievement | null
  dismissToast: () => void
  createPassport: (alias?: string) => Promise<VisitorPassport | null>
  refreshPassport: () => Promise<void>
  recordModuleActivity: (payload: {
    activity_type: string
    module: string
    title: string
    reference_id?: string | null
    points_earned?: number
  }) => Promise<void>
  notifyUnlocked: (achievements: UnlockedAchievement[]) => void
}

const PassportContext = createContext<PassportContextValue | null>(null)

export function PassportProvider({ children }: { children: ReactNode }) {
  const [passport, setPassport] = useState<VisitorPassport | null>(null)
  const [visitorCode, setVisitorCode] = useState<string | null>(() =>
    localStorage.getItem(STORAGE_KEY),
  )
  const [loading, setLoading] = useState(false)
  const [backendOnline, setBackendOnline] = useState(true)
  const [toastAchievement, setToastAchievement] = useState<UnlockedAchievement | null>(null)

  const notifyUnlocked = useCallback((achievements: UnlockedAchievement[]) => {
    if (achievements.length > 0) {
      setToastAchievement(achievements[0])
    }
  }, [])

  const refreshPassport = useCallback(async () => {
    const code = localStorage.getItem(STORAGE_KEY)
    if (!code) return
    setLoading(true)
    try {
      const data = await museumApi.getVisitor(code)
      setPassport(data)
      setVisitorCode(data.visitor_code)
      setBackendOnline(true)
    } catch {
      // Stored code may belong to an ephemeral DB; clear smoothly
      localStorage.removeItem(STORAGE_KEY)
      setVisitorCode(null)
      setPassport(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    museumApi
      .health()
      .then(() => {
        setBackendOnline(true)
        return refreshPassport()
      })
      .catch(() => setBackendOnline(false))
  }, [refreshPassport])

  const createPassport = useCallback(async (alias = 'Nuitudiant 2026') => {
    setLoading(true)
    try {
      const created = await museumApi.createVisitor(alias)
      localStorage.setItem(STORAGE_KEY, created.visitor_code)
      setVisitorCode(created.visitor_code)
      setPassport(created)
      setBackendOnline(true)
      return created
    } catch {
      setBackendOnline(false)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const recordModuleActivity = useCallback(
    async (payload: {
      activity_type: string
      module: string
      title: string
      reference_id?: string | null
      points_earned?: number
    }) => {
      if (!visitorCode) return
      try {
        const res = await museumApi.recordActivity(visitorCode, payload)
        setPassport(res.passport)
        notifyUnlocked(res.newly_unlocked_achievements)
      } catch {
        // Non-blocking activity tracking
      }
    },
    [visitorCode, notifyUnlocked],
  )

  return (
    <PassportContext.Provider
      value={{
        passport,
        visitorCode,
        loading,
        backendOnline,
        toastAchievement,
        dismissToast: () => setToastAchievement(null),
        createPassport,
        refreshPassport,
        recordModuleActivity,
        notifyUnlocked,
      }}
    >
      {children}
    </PassportContext.Provider>
  )
}

export function usePassport() {
  const ctx = useContext(PassportContext)
  if (!ctx) throw new Error('usePassport must be used inside PassportProvider')
  return ctx
}
