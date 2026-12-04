import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { Layout } from './components/Layout'
import { AccessibilityProvider } from './context/AccessibilityContext'
import { MuseumExperienceProvider } from './context/MuseumExperienceContext'
import { PassportProvider } from './context/PassportContext'

const EntrancePage = lazy(() =>
  import('./pages/EntrancePage').then((m) => ({ default: m.EntrancePage })),
)
const Museum3DPage = lazy(() =>
  import('./pages/Museum3DPage').then((m) => ({ default: m.Museum3DPage })),
)
const ReceptionHallPage = lazy(() =>
  import('./pages/ReceptionHallPage').then((m) => ({ default: m.ReceptionHallPage })),
)
const MuseumPage = lazy(() =>
  import('./pages/MuseumPage').then((m) => ({ default: m.MuseumPage })),
)
const ImpactAIPage = lazy(() =>
  import('./pages/ImpactAIPage').then((m) => ({ default: m.ImpactAIPage })),
)
const DetectivePage = lazy(() =>
  import('./pages/DetectivePage').then((m) => ({ default: m.DetectivePage })),
)
const BarriersPage = lazy(() =>
  import('./pages/BarriersPage').then((m) => ({ default: m.BarriersPage })),
)
const SportAdvisorPage = lazy(() =>
  import('./pages/SportAdvisorPage').then((m) => ({ default: m.SportAdvisorPage })),
)
const Horizon2046Page = lazy(() =>
  import('./pages/Horizon2046Page').then((m) => ({ default: m.Horizon2046Page })),
)
const FutureTwinPage = lazy(() =>
  import('./pages/FutureTwinPage').then((m) => ({ default: m.FutureTwinPage })),
)
const TimeCapsulePage = lazy(() =>
  import('./pages/TimeCapsulePage').then((m) => ({ default: m.TimeCapsulePage })),
)
const FutureQuestPage = lazy(() =>
  import('./pages/FutureQuestPage').then((m) => ({ default: m.FutureQuestPage })),
)
const ConstellationPage = lazy(() =>
  import('./pages/ConstellationPage').then((m) => ({ default: m.ConstellationPage })),
)
const EcoLabPage = lazy(() =>
  import('./pages/EcoLabPage').then((m) => ({ default: m.EcoLabPage })),
)
const PassportPage = lazy(() =>
  import('./pages/PassportPage').then((m) => ({ default: m.PassportPage })),
)

function RoomLoadingFallback() {
  return (
    <div className="fh-panel p-12 text-center space-y-3">
      <div className="w-8 h-8 rounded-full border-2 border-[#22D3EE] border-t-transparent animate-spin mx-auto" />
      <p className="font-mono text-xs uppercase tracking-widest text-[var(--fh-muted)]">
        Entering Exhibition Wing...
      </p>
    </div>
  )
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AccessibilityProvider>
        <PassportProvider>
          <MuseumExperienceProvider>
            <BrowserRouter>
              <Layout>
                <Suspense fallback={<RoomLoadingFallback />}>
                  <Routes>
                    <Route path="/" element={<Museum3DPage />} />
                    <Route path="/3d-museum" element={<Museum3DPage />} />
                    <Route path="/portal" element={<EntrancePage />} />
                    <Route path="/hall" element={<ReceptionHallPage />} />
                    <Route path="/museum" element={<MuseumPage />} />
                    <Route path="/impact-ai" element={<ImpactAIPage />} />
                    <Route path="/detective" element={<DetectivePage />} />
                    <Route path="/barriers" element={<BarriersPage />} />
                    <Route path="/sport-advisor" element={<SportAdvisorPage />} />
                    <Route path="/horizon-2046" element={<Horizon2046Page />} />
                    <Route path="/future-twin" element={<FutureTwinPage />} />
                    <Route path="/time-capsule" element={<TimeCapsulePage />} />
                    <Route path="/future-quest" element={<FutureQuestPage />} />
                    <Route path="/constellation" element={<ConstellationPage />} />
                    <Route path="/eco-lab" element={<EcoLabPage />} />
                    <Route path="/passport" element={<PassportPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Suspense>
              </Layout>
            </BrowserRouter>
          </MuseumExperienceProvider>
        </PassportProvider>
      </AccessibilityProvider>
    </MotionConfig>
  )
}

export default App
