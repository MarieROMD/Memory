import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Map } from 'lucide-react'
import { MUSEUM_ROOMS, useMuseumExperience } from '../context/MuseumExperienceContext'

export function RoomNavigator({ currentRoomId }: { currentRoomId: string }) {
  const { setFloorPlanOpen } = useMuseumExperience()
  const idx = MUSEUM_ROOMS.findIndex((r) => r.id === currentRoomId)
  const prevRoom = idx > 0 ? MUSEUM_ROOMS[idx - 1] : null
  const nextRoom = idx >= 0 && idx < MUSEUM_ROOMS.length - 1 ? MUSEUM_ROOMS[idx + 1] : null

  return (
    <nav
      aria-label="Museum room circulation"
      className="museum-plaque p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 no-print"
    >
      {prevRoom ? (
        <Link
          to={prevRoom.route}
          className="fh-card inline-flex items-center gap-2.5 px-4 py-2.5 text-left"
        >
          <ArrowLeft className="w-4 h-4 text-[var(--fh-gold)] shrink-0" />
          <div>
            <span className="block text-[10px] font-mono uppercase text-[var(--fh-muted)]">
              Previous • {prevRoom.code}
            </span>
            <span className="font-display font-bold text-base text-[var(--fh-text)]">
              {prevRoom.title}
            </span>
          </div>
        </Link>
      ) : (
        <div />
      )}

      <button
        type="button"
        onClick={() => setFloorPlanOpen(true)}
        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--fh-border)] bg-[var(--fh-surface-alt)] hover:border-[var(--fh-gold)] text-xs font-mono font-semibold uppercase tracking-wider text-[var(--fh-gold)] transition-colors"
      >
        <Map className="w-4 h-4" /> Floor Plan
      </button>

      {nextRoom ? (
        <Link
          to={nextRoom.route}
          className="inline-flex items-center justify-end gap-2.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0F3F3C] to-[#10B981]/80 hover:opacity-95 text-white text-right transition-all shadow-glowTeal"
        >
          <div>
            <span className="block text-[10px] font-mono uppercase text-emerald-100">
              Next Wing • {nextRoom.code}
            </span>
            <span className="font-display font-bold text-base">{nextRoom.title}</span>
          </div>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </Link>
      ) : (
        <Link
          to="/passport"
          className="inline-flex items-center justify-end gap-2.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#8D6C2E] to-[#D4AF63] text-[#050811] text-right transition-all font-semibold"
        >
          <div>
            <span className="block text-[10px] font-mono uppercase opacity-80">Journey Summary</span>
            <span className="font-display font-bold text-base">Open Future Passport</span>
          </div>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </Link>
      )}
    </nav>
  )
}
