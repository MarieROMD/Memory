import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  Accessibility,
  Award,
  BookOpen,
  Bookmark,
  ChevronDown,
  Compass,
  Eye,
  Headphones,
  Landmark,
  Map,
  Menu,
  Moon,
  Pause,
  Play,
  Search,
  Sparkles,
  Square,
  Sun,
  Type,
  X,
  Zap,
} from 'lucide-react'
import { useAccessibility } from '../context/AccessibilityContext'
import { MUSEUM_ROOMS, useMuseumExperience } from '../context/MuseumExperienceContext'
import { usePassport } from '../context/PassportContext'
import { FloorPlanModal } from './FloorPlanModal'
import { GlobalSearchModal } from './GlobalSearchModal'
import { MuseumBookGuide } from './MuseumBookGuide'

const PRIMARY_NAV = [
  { to: '/', label: '3D Museum' },
  { to: '/portal', label: '2D Portal' },
  { to: '/hall', label: 'Rotunda' },
  { to: '/museum', label: 'Galleries' },
  { to: '/impact-ai', label: 'IMPACT AI' },
  { to: '/detective', label: 'Human or AI' },
  { to: '/barriers', label: 'Barriers Lab' },
  { to: '/sport-advisor', label: 'Sport Advisor' },
  { to: '/horizon-2046', label: 'Horizon 2046' },
]

const SIGNATURE_NAV = [
  { to: '/future-twin', label: 'Future Twin Simulator', tag: 'SIG A' },
  { to: '/time-capsule', label: 'Time Capsule 2046', tag: 'SIG B' },
  { to: '/future-quest', label: 'Future Quest Missions', tag: 'SIG C' },
  { to: '/constellation', label: 'Knowledge Constellation', tag: 'SIG D' },
  { to: '/eco-lab', label: 'Eco Impact Lab', tag: 'SIG E' },
]

export function Layout({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [a11yOpen, setA11yOpen] = useState(false)
  const [labsOpen, setLabsOpen] = useState(false)
  const location = useLocation()
  const a11y = useAccessibility()
  const { passport, backendOnline, createPassport, toastAchievement, dismissToast } = usePassport()
  const {
    visitedRoomIds,
    markRoomVisited,
    savedArtifacts,
    setFloorPlanOpen,
    setBookGuideOpen,
    setSearchOpen,
    activeAudio,
    isSpeaking,
    playAudio,
    stopAudio,
    notifications,
    dismissNotification,
  } = useMuseumExperience()

  const currentRoom =
    MUSEUM_ROOMS.find((room) => room.route === location.pathname) ?? MUSEUM_ROOMS[0]

  useEffect(() => {
    markRoomVisited(currentRoom.id)
    setLabsOpen(false)
    setMobileOpen(false)
  }, [currentRoom.id, location.pathname, markRoomVisited])

  const isSignatureActive = SIGNATURE_NAV.some((item) => item.to === location.pathname)

  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Future Heritage Header */}
      <header className="sticky top-0 z-40 bg-[var(--fh-surface)]/90 backdrop-blur-xl border-b border-[var(--fh-border-subtle)] no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-3 shrink-0 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D4AF63] via-[#B48A3B] to-[#0B1325] p-[1px] shadow-glowGold group-hover:scale-105 transition-transform">
              <div className="w-full h-full rounded-[11px] bg-[#0B1325] flex items-center justify-center text-[#D4AF63]">
                <Landmark className="w-5 h-5" aria-hidden="true" />
              </div>
            </div>
            <div>
              <span className="font-display font-bold text-xl tracking-tight text-[var(--fh-text)] block leading-none">
                MEMORA <span className="text-[var(--fh-gold)]">// 2046</span>
              </span>
              <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[var(--fh-muted)]">
                Future Heritage Museum
              </span>
            </div>
          </Link>

          {/* Primary Navigation */}
          <nav aria-label="Museum wings" className="hidden xl:flex items-center gap-0.5">
            {PRIMARY_NAV.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-[var(--fh-surface-alt)] text-[var(--fh-gold)] border border-[var(--fh-border)]'
                      : 'text-[var(--fh-muted)] hover:text-[var(--fh-text)] hover:bg-[var(--fh-surface-alt)]/60'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}

            {/* Signature Labs Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setLabsOpen((o) => !o)}
                aria-expanded={labsOpen}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  isSignatureActive || labsOpen
                    ? 'bg-[var(--fh-surface-alt)] text-[var(--fh-cyan)] border border-[var(--fh-cyan)]/40'
                    : 'text-[var(--fh-muted)] hover:text-[var(--fh-text)] hover:bg-[var(--fh-surface-alt)]/60'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--fh-cyan)]" />
                Labs
                <ChevronDown className="w-3 h-3" />
              </button>

              {labsOpen && (
                <div className="absolute right-0 mt-2 w-64 fh-panel p-2 shadow-gallery z-50 space-y-1">
                  {SIGNATURE_NAV.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        `flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                          isActive
                            ? 'bg-[var(--fh-surface-alt)] text-[var(--fh-cyan)]'
                            : 'text-[var(--fh-text)] hover:bg-[var(--fh-surface-alt)]'
                        }`
                      }
                    >
                      <span>{item.label}</span>
                      <span className="font-mono text-[10px] text-[var(--fh-gold)]">{item.tag}</span>
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          </nav>

          {/* Museum Controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Global museum search"
              title="Search museum (Ctrl+K)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[var(--fh-border-subtle)] bg-[var(--fh-surface-alt)] text-xs font-semibold text-[var(--fh-text)] hover:border-[var(--fh-cyan)] transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-[var(--fh-cyan)]" aria-hidden="true" />
              <span className="hidden md:inline">Search</span>
            </button>

            <button
              type="button"
              onClick={() => setBookGuideOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#D4AF63]/45 bg-[#D4AF63]/15 text-xs font-semibold text-[var(--fh-gold)] hover:bg-[#D4AF63] hover:text-[#050811] transition-colors"
              title="Open Museum Book Guide (B)"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Book</span>
            </button>

            <button
              type="button"
              onClick={() => setFloorPlanOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[var(--fh-border-subtle)] bg-[var(--fh-surface-alt)] text-xs font-semibold text-[var(--fh-text)] hover:border-[var(--fh-gold)] transition-colors"
              title="Open architectural floor plan"
            >
              <Map className="w-3.5 h-3.5 text-[var(--fh-gold)]" aria-hidden="true" />
              <span className="hidden md:inline">Map</span>
            </button>

            <button
              type="button"
              onClick={() =>
                isSpeaking && activeAudio?.roomId === currentRoom.id
                  ? stopAudio()
                  : playAudio(currentRoom.audioTrack)
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                activeAudio?.roomId === currentRoom.id && isSpeaking
                  ? 'bg-[#10B981] border-[#10B981] text-[#050811]'
                  : 'border-[var(--fh-border-subtle)] bg-[var(--fh-surface-alt)] text-[var(--fh-text)] hover:border-[var(--fh-emerald)]'
              }`}
              title="Room audio guide"
              aria-label="Room audio guide"
            >
              <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={a11y.toggleTheme}
              aria-label={`Switch to ${a11y.theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Theme: ${a11y.theme === 'dark' ? 'Midnight Space' : 'Gallery Ivory'}`}
              className="p-1.5 rounded-xl border border-[var(--fh-border-subtle)] bg-[var(--fh-surface-alt)] text-[var(--fh-gold)] hover:border-[var(--fh-gold)] transition-colors"
            >
              {a11y.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setA11yOpen((o) => !o)}
              aria-expanded={a11yOpen}
              aria-label="Accessibility options"
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                a11yOpen || a11y.highContrast || a11y.largeText || a11y.dyslexiaSpacing
                  ? 'bg-[#22D3EE] border-[#22D3EE] text-[#050811]'
                  : 'border-[var(--fh-border-subtle)] bg-[var(--fh-surface-alt)] text-[var(--fh-muted)] hover:text-[var(--fh-text)]'
              }`}
            >
              <Accessibility className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            {passport ? (
              <Link
                to="/passport"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--fh-surface-alt)] border border-[var(--fh-border)] text-xs font-semibold text-[var(--fh-text)] hover:border-[var(--fh-gold)] transition-all"
              >
                <Bookmark className="w-3.5 h-3.5 text-[var(--fh-gold)]" aria-hidden="true" />
                <span className="font-mono font-bold text-[var(--fh-gold)]">{passport.total_points} pts</span>
                {savedArtifacts.length > 0 && (
                  <span className="hidden sm:inline font-mono text-[11px] text-[var(--fh-emerald)]">
                    • {savedArtifacts.length}
                  </span>
                )}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => void createPassport('Explorer 2046')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#B89042] to-[#D4AF63] text-[#050811] text-xs font-bold hover:opacity-95 transition-opacity"
              >
                <Award className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Get Pass</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="xl:hidden p-2 rounded-xl border border-[var(--fh-border-subtle)] bg-[var(--fh-surface-alt)] text-[var(--fh-text)]"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Telemetry Wayfinding Bar */}
        <div className="border-t border-[var(--fh-border-subtle)] bg-[var(--fh-bg)]/70 px-4 sm:px-6 lg:px-8 py-1.5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[var(--fh-muted)]">
            <div className="flex items-center gap-2">
              <Compass className="w-3.5 h-3.5 text-[var(--fh-cyan)]" />
              <span className="font-bold text-[var(--fh-gold)]">{currentRoom.code}</span>
              <span>•</span>
              <span className="text-[var(--fh-text)] font-semibold">{currentRoom.title}</span>
              <span className="hidden sm:inline">({currentRoom.wing})</span>
            </div>
            <div className="flex items-center gap-3">
              <span>
                Explored:{' '}
                <strong className="text-[var(--fh-text)]">
                  {visitedRoomIds.length}/{MUSEUM_ROOMS.length}
                </strong>
              </span>
              <Link to="/future-quest" className="text-[var(--fh-emerald)] hover:underline">
                Quests
              </Link>
              <button
                type="button"
                onClick={() => setFloorPlanOpen(true)}
                className="underline text-[var(--fh-cyan)] hover:opacity-80"
              >
                Floor Plan
              </button>
            </div>
          </div>
        </div>

        {/* Accessibility Bar */}
        {a11yOpen && (
          <div
            role="region"
            aria-label="Universal Accessibility Toolbar"
            className="border-t border-[var(--fh-border-subtle)] bg-[var(--fh-surface)] px-4 py-3"
          >
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono uppercase tracking-wider text-[var(--fh-muted)] mr-1">
                  Universal Comfort:
                </span>
                <button
                  type="button"
                  onClick={a11y.toggleLargeText}
                  aria-pressed={a11y.largeText}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                    a11y.largeText
                      ? 'bg-[#22D3EE] text-[#050811] border-[#22D3EE]'
                      : 'bg-[var(--fh-surface-alt)] text-[var(--fh-text)] border-[var(--fh-border-subtle)]'
                  }`}
                >
                  <Type className="w-3.5 h-3.5" /> Larger Text
                </button>
                <button
                  type="button"
                  onClick={a11y.toggleHighContrast}
                  aria-pressed={a11y.highContrast}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                    a11y.highContrast
                      ? 'bg-white text-black border-white'
                      : 'bg-[var(--fh-surface-alt)] text-[var(--fh-text)] border-[var(--fh-border-subtle)]'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" /> High Contrast
                </button>
                <button
                  type="button"
                  onClick={a11y.toggleDyslexiaSpacing}
                  aria-pressed={a11y.dyslexiaSpacing}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                    a11y.dyslexiaSpacing
                      ? 'bg-[#10B981] text-[#050811] border-[#10B981]'
                      : 'bg-[var(--fh-surface-alt)] text-[var(--fh-text)] border-[var(--fh-border-subtle)]'
                  }`}
                >
                  Reading Spacing
                </button>
                <button
                  type="button"
                  onClick={a11y.toggleReducedMotion}
                  aria-pressed={a11y.reducedMotion}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                    a11y.reducedMotion
                      ? 'bg-[#D4AF63] text-[#050811] border-[#D4AF63]'
                      : 'bg-[var(--fh-surface-alt)] text-[var(--fh-text)] border-[var(--fh-border-subtle)]'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" /> Reduced Motion
                </button>
              </div>
              <button
                type="button"
                onClick={a11y.resetAll}
                className="text-xs font-semibold text-[var(--fh-muted)] hover:text-[var(--fh-text)] underline"
              >
                Reset all
              </button>
            </div>
          </div>
        )}

        {/* Mobile Drawer */}
        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="xl:hidden border-t border-[var(--fh-border-subtle)] bg-[var(--fh-surface)] px-4 py-4 space-y-3"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PRIMARY_NAV.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-xl text-xs font-semibold text-center ${
                      isActive
                        ? 'bg-[#D4AF63] text-[#050811]'
                        : 'text-[var(--fh-text)] bg-[var(--fh-surface-alt)] border border-[var(--fh-border-subtle)]'
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
            </div>
            <div className="pt-2 border-t border-[var(--fh-border-subtle)]">
              <p className="text-[10px] font-mono uppercase tracking-widest text-[var(--fh-cyan)] mb-2">
                Signature Laboratories
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {SIGNATURE_NAV.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `px-3 py-2 rounded-xl text-xs font-semibold text-center ${
                        isActive
                          ? 'bg-[#22D3EE] text-[#050811]'
                          : 'text-[var(--fh-text)] bg-[var(--fh-surface-alt)] border border-[var(--fh-border-subtle)]'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            </div>
          </nav>
        )}
      </header>

      {!backendOnline && (
        <div
          role="status"
          className="bg-amber-950/70 border-b border-amber-500/40 text-amber-200 text-xs px-4 py-2 text-center font-medium no-print"
        >
          Offline archive mode: dynamic collections &amp; simulations require the FastAPI service (
          <code className="font-mono">http://127.0.0.1:8000</code>).
        </div>
      )}

      {/* Audio Guide Player */}
      {activeAudio && (
        <div
          role="region"
          aria-label="Museum Audio Guide Player"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md z-40 fh-panel p-4 no-print"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#10B981]/20 border border-[#10B981]/40 text-[#10B981] flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[10px] font-mono uppercase tracking-widest text-[var(--fh-gold)] font-bold">
                  Audio Guide • {activeAudio.durationLabel}
                </p>
                <p className="font-display font-bold text-base text-[var(--fh-text)] leading-tight">
                  {activeAudio.title}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => (isSpeaking ? stopAudio() : playAudio(activeAudio))}
                aria-label={isSpeaking ? 'Pause audio' : 'Play audio'}
                className="p-1.5 rounded-lg bg-[var(--fh-surface-alt)] text-[var(--fh-text)] hover:border-[var(--fh-gold)] border border-transparent"
              >
                {isSpeaking ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={stopAudio}
                aria-label="Close audio guide"
                className="p-1.5 rounded-lg bg-[var(--fh-surface-alt)] text-[var(--fh-text)]"
              >
                <Square className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <p className="text-xs text-[var(--fh-muted)] mt-2.5 leading-relaxed border-t border-[var(--fh-border-subtle)] pt-2">
            {activeAudio.narration}
          </p>
        </div>
      )}

      {/* Interactive Notifications Stack */}
      {notifications.length > 0 && (
        <div className="fixed top-20 right-4 z-40 space-y-2 max-w-xs w-full no-print">
          {notifications.map((note) => (
            <div
              key={note.id}
              role="status"
              className="fh-panel p-3.5 flex items-start justify-between gap-3 border-[var(--fh-cyan)]/40"
            >
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--fh-cyan)] font-bold">
                  {note.title}
                </p>
                <p className="text-xs text-[var(--fh-text)] mt-0.5">{note.detail}</p>
              </div>
              <button
                type="button"
                onClick={() => dismissNotification(note.id)}
                aria-label="Dismiss notification"
                className="text-[var(--fh-muted)] hover:text-[var(--fh-text)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Achievement Toast */}
      {toastAchievement && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-5 z-50 max-w-sm fh-panel p-4 flex items-start gap-3 shadow-glowGold no-print"
        >
          <div className="w-10 h-10 rounded-xl bg-[#D4AF63] text-[#050811] flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--fh-gold)] font-semibold">
              Badge Unlocked (+{toastAchievement.points_reward} pts)
            </p>
            <p className="font-display font-bold text-lg text-[var(--fh-text)]">
              {toastAchievement.title}
            </p>
            <p className="text-xs text-[var(--fh-muted)] mt-0.5">{toastAchievement.description}</p>
          </div>
          <button
            type="button"
            onClick={dismissToast}
            className="text-[var(--fh-muted)] hover:text-[var(--fh-text)] p-1"
            aria-label="Dismiss badge notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <FloorPlanModal />
      <GlobalSearchModal />
      <MuseumBookGuide />

      <main
        id="main-content"
        key={location.pathname}
        className={`flex-1 w-full mx-auto room-transition ${
          [
            '/',
            '/3d-museum',
            '/museum',
            '/eco-lab',
            '/impact-ai',
            '/detective',
            '/barriers',
            '/sport-advisor',
            '/horizon-2046',
            '/future-twin',
            '/time-capsule',
            '/future-quest',
            '/constellation',
            '/passport',
          ].includes(location.pathname)
            ? 'max-w-none px-3 sm:px-5 py-3'
            : 'max-w-7xl px-4 sm:px-6 lg:px-8 py-8'
        }`}
      >
        {children}
      </main>

      {/* Premium Future Heritage Footer */}
      <footer className="border-t border-[var(--fh-border-subtle)] bg-[var(--fh-surface)]/80 mt-16 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid md:grid-cols-4 gap-8 text-xs">
          <div className="space-y-2.5 md:col-span-2">
            <p className="font-display font-bold text-2xl text-[var(--fh-text)]">
              MEMORA <span className="text-[var(--fh-gold)]">// HUMANITY 2046</span>
            </p>
            <p className="text-[var(--fh-muted)] max-w-md leading-relaxed">
              An international digital museum dedicated to ecological resilience, universal design,
              circular engineering, and accountable intelligence across 2006–2046.
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-mono uppercase tracking-widest text-[10px] text-[var(--fh-gold)] font-bold">
              Core Galleries
            </p>
            <ul className="space-y-1.5 text-[var(--fh-muted)]">
              <li><Link to="/museum" className="hover:text-[var(--fh-text)]">Digital Museum</Link></li>
              <li><Link to="/impact-ai" className="hover:text-[var(--fh-text)]">IMPACT AI Companion</Link></li>
              <li><Link to="/detective" className="hover:text-[var(--fh-text)]">Human or AI? Lab</Link></li>
              <li><Link to="/horizon-2046" className="hover:text-[var(--fh-text)]">Horizon 2046 City</Link></li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="font-mono uppercase tracking-widest text-[10px] text-[var(--fh-cyan)] font-bold">
              Signature Labs
            </p>
            <ul className="space-y-1.5 text-[var(--fh-muted)]">
              <li><Link to="/future-twin" className="hover:text-[var(--fh-text)]">Future Twin Simulator</Link></li>
              <li><Link to="/time-capsule" className="hover:text-[var(--fh-text)]">Time Capsule 2046</Link></li>
              <li><Link to="/future-quest" className="hover:text-[var(--fh-text)]">Future Quest</Link></li>
              <li><Link to="/constellation" className="hover:text-[var(--fh-text)]">Knowledge Constellation</Link></li>
              <li><Link to="/eco-lab" className="hover:text-[var(--fh-text)]">Eco Impact Lab</Link></li>
              <li><Link to="/passport" className="hover:text-[var(--fh-emerald)]">Future Passport</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[var(--fh-border-subtle)] py-4 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-[var(--fh-muted)]">
            <span>MEMORA / HUMANITY 2046 • Privacy-by-Design Anonymous Experience</span>
            <span>La Nuit de l&apos;Info 2026 • Future Heritage Edition</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
