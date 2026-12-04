import { Link, useLocation } from 'react-router-dom'
import { CheckCircle2, Compass, MapPin, Sparkles, X } from 'lucide-react'
import { MUSEUM_ROOMS, useMuseumExperience } from '../context/MuseumExperienceContext'

export function FloorPlanModal() {
  const { floorPlanOpen, setFloorPlanOpen, visitedRoomIds } = useMuseumExperience()
  const location = useLocation()

  if (!floorPlanOpen) return null

  const coreRooms = MUSEUM_ROOMS.filter((r) => r.group === 'core')
  const signatureRooms = MUSEUM_ROOMS.filter((r) => r.group === 'signature')

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="floor-plan-title"
      className="fixed inset-0 z-50 bg-[#050811]/75 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div className="fh-panel max-w-5xl w-full p-6 sm:p-8 shadow-gallery max-h-[90vh] overflow-y-auto space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--fh-border-subtle)] pb-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-[var(--fh-gold)] font-semibold">
              Architectural Blueprint
            </span>
            <h2 id="floor-plan-title" className="text-3xl font-display font-bold text-[var(--fh-text)] mt-1">
              MEMORA // HUMANITY 2046 Floor Plan
            </h2>
            <p className="text-sm text-[var(--fh-muted)] mt-1">
              Navigate freely between core exhibition wings and interactive signature laboratories.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFloorPlanOpen(false)}
            aria-label="Close floor plan"
            className="p-2 rounded-xl border border-[var(--fh-border-subtle)] text-[var(--fh-muted)] hover:text-[var(--fh-text)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-mono uppercase tracking-widest text-[var(--fh-cyan)]">
            Core Exhibition Wings
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {coreRooms.map((room) => {
              const isCurrent = location.pathname === room.route
              const isVisited = visitedRoomIds.includes(room.id)
              return (
                <Link
                  key={room.id}
                  to={room.route}
                  onClick={() => setFloorPlanOpen(false)}
                  className={`fh-card p-4 flex flex-col justify-between gap-3 ${
                    isCurrent ? 'border-[var(--fh-gold)] ring-1 ring-[var(--fh-gold)]/40' : ''
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-[var(--fh-surface-alt)] text-[var(--fh-gold)] font-bold">
                        {room.code}
                      </span>
                      {isCurrent ? (
                        <span className="inline-flex items-center gap-1 text-[var(--fh-cyan)] font-bold">
                          <MapPin className="w-3.5 h-3.5" /> Current
                        </span>
                      ) : isVisited ? (
                        <span className="inline-flex items-center gap-1 text-[var(--fh-emerald)] font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Visited
                        </span>
                      ) : (
                        <span className="text-[var(--fh-muted)]">Unexplored</span>
                      )}
                    </div>
                    <h4 className="font-display font-bold text-lg text-[var(--fh-text)]">{room.title}</h4>
                    <p className="text-xs text-[var(--fh-muted)]">{room.subtitle}</p>
                  </div>
                  <div className="pt-2 border-t border-[var(--fh-border-subtle)] flex items-center justify-between text-[11px] font-mono text-[var(--fh-muted)]">
                    <span className="truncate">{room.wing}</span>
                    <span className="text-[var(--fh-gold)] font-semibold shrink-0">Enter →</span>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-mono uppercase tracking-widest text-[var(--fh-emerald)] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Signature Interactive Laboratories
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {signatureRooms.map((room) => {
              const isCurrent = location.pathname === room.route
              const isVisited = visitedRoomIds.includes(room.id)
              return (
                <Link
                  key={room.id}
                  to={room.route}
                  onClick={() => setFloorPlanOpen(false)}
                  className={`fh-card p-4 flex flex-col justify-between gap-2.5 ${
                    isCurrent ? 'border-[var(--fh-cyan)] ring-1 ring-[var(--fh-cyan)]/40' : ''
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-[var(--fh-cyan)] font-bold">{room.code}</span>
                    {isCurrent ? (
                      <span className="text-[var(--fh-cyan)]">Here</span>
                    ) : isVisited ? (
                      <span className="text-[var(--fh-emerald)]">Visited</span>
                    ) : (
                      <span className="text-[var(--fh-muted)]">New</span>
                    )}
                  </div>
                  <div>
                    <h4 className="font-display font-bold text-lg text-[var(--fh-text)]">{room.title}</h4>
                    <p className="text-xs text-[var(--fh-muted)] mt-0.5">{room.subtitle}</p>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[var(--fh-muted)] border-t border-[var(--fh-border-subtle)]">
          <span className="inline-flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-[var(--fh-gold)]" />
            Spaces explored:{' '}
            <strong className="font-mono text-[var(--fh-text)]">
              {visitedRoomIds.length} / {MUSEUM_ROOMS.length}
            </strong>
          </span>
          <Link
            to="/passport"
            onClick={() => setFloorPlanOpen(false)}
            className="font-semibold text-[var(--fh-emerald)] hover:underline"
          >
            Open Future Passport →
          </Link>
        </div>
      </div>
    </div>
  )
}
