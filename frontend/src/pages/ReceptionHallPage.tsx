import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Compass,
  Headphones,
  Map,
  Orbit,
  Sparkles,
} from 'lucide-react'
import { museumApi } from '../services/api'
import { MUSEUM_ROOMS, useMuseumExperience } from '../context/MuseumExperienceContext'
import { usePassport } from '../context/PassportContext'
import { RoomNavigator } from '../components/RoomNavigator'
import type { Exhibition } from '../types/api'

const GUIDED_CIRCUITS = [
  {
    id: 'circuit-history',
    tag: 'Circuit A • 10 min',
    title: 'Memory of Resilient Engineering (2006–2046)',
    description:
      'Traverse the West Wing galleries to inspect right-to-repair artifacts, chromoly mobility, and lifecycle trade-offs.',
    startRoute: '/museum',
  },
  {
    id: 'circuit-truth',
    tag: 'Circuit B • 12 min',
    title: 'Truth, Provenance & Epistemic Rigor',
    description:
      'Consult the IMPACT AI Companion and investigate dossiers in the Human or AI? Evidence Lab.',
    startRoute: '/detective',
  },
  {
    id: 'circuit-future',
    tag: 'Circuit C • 15 min',
    title: 'Inclusion, City 2046 & Future Twin',
    description:
      'Experiment inside Break the Barriers Lab, explore Horizon 2046 districts, and simulate 2046 pathways.',
    startRoute: '/horizon-2046',
  },
]

export function ReceptionHallPage() {
  const { passport } = usePassport()
  const { visitedRoomIds, setFloorPlanOpen, setBookGuideOpen, playAudio, setActiveTourId } =
    useMuseumExperience()
  const [exhibitions, setExhibitions] = useState<Exhibition[]>([])
  const hallMeta = MUSEUM_ROOMS.find((r) => r.id === 'hall')!

  useEffect(() => {
    museumApi
      .getExhibitions({ page: 1, page_size: 4 })
      .then((res) => setExhibitions(res.items))
      .catch(() => setExhibitions([]))
  }, [])

  const coreWingRooms = MUSEUM_ROOMS.filter(
    (r) => r.group === 'core' && r.id !== 'entrance' && r.id !== 'hall',
  )
  const signatureRooms = MUSEUM_ROOMS.filter((r) => r.group === 'signature')

  return (
    <div className="space-y-12">
      {/* Rotunda Hero */}
      <section className="museum-frame overflow-hidden grid lg:grid-cols-12">
        <div className="lg:col-span-6 relative min-h-[290px] bg-[#0B1325]">
          <img
            src="/images/museum-rotunda.jpg"
            alt="Central Rotunda of MEMORA HUMANITY 2046 Museum"
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050811]/80 via-transparent to-transparent" />
          <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#050811]/85 border border-[#D4AF63]/40 text-[#D4AF63] text-[11px] font-mono uppercase tracking-wider">
            Rotunda 01 • Central Atrium
          </span>
        </div>

        <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <span className="font-mono text-xs uppercase tracking-widest text-[var(--fh-cyan)] font-bold">
              Orientation &amp; Curatorial Desk
            </span>
            <h1 className="text-3xl sm:text-4xl font-display font-bold text-[var(--fh-text)]">
              Welcome to the Grand Rotunda
            </h1>
            <p className="text-sm text-[var(--fh-muted)] leading-relaxed">
              Every wing and signature laboratory radiates from this atrium. Choose a guided circuit,
              inspect live exhibitions, or open the interactive architectural blueprint.
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-2.5">
            <Link
              to="/3d-museum"
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#22D3EE] text-[#050811] text-xs sm:text-sm font-bold hover:opacity-95 transition-opacity"
            >
              <Compass className="w-4 h-4" /> Walk in 3D
            </Link>

            <button
              type="button"
              onClick={() => setBookGuideOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-[#B89042] to-[#D4AF63] text-[#050811] text-xs sm:text-sm font-bold hover:opacity-95 transition-opacity"
            >
              <BookOpen className="w-4 h-4" /> Book Guide
            </button>

            <button
              type="button"
              onClick={() => playAudio(hallMeta.audioTrack)}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[var(--fh-border)] bg-[var(--fh-surface-alt)] text-[var(--fh-text)] text-xs sm:text-sm font-semibold hover:border-[var(--fh-cyan)] transition-colors"
            >
              <Headphones className="w-4 h-4 text-[var(--fh-cyan)]" /> Audio
            </button>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setFloorPlanOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--fh-gold)] hover:underline"
            >
              <Map className="w-3.5 h-3.5" /> Open Architectural Floor Plan
            </button>
          </div>

          <div className="pt-3 border-t border-[var(--fh-border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--fh-muted)]">
            <span>
              Active Pass:{' '}
              <strong className="text-[var(--fh-text)] font-mono">
                {passport ? `${passport.visitor_code} (${passport.rank_title})` : 'Open Visit'}
              </strong>
            </span>
            <Link
              to="/impact-ai"
              className="inline-flex items-center gap-1 font-semibold text-[var(--fh-cyan)] hover:underline"
            >
              <Bot className="w-3.5 h-3.5" /> Ask IMPACT AI Companion
            </Link>
          </div>
        </div>
      </section>

      {/* Guided Circuits */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-[var(--fh-emerald)] font-bold">
              Curated Journeys
            </span>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[var(--fh-text)]">
              Recommended Guided Circuits
            </h2>
          </div>
          <Compass className="w-6 h-6 text-[var(--fh-gold)]" />
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {GUIDED_CIRCUITS.map((c) => (
            <Link
              key={c.id}
              to={c.startRoute}
              onClick={() => setActiveTourId(c.id)}
              className="fh-panel p-6 hover:border-[var(--fh-gold)] transition-all flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-2">
                <span className="font-mono text-[11px] font-bold uppercase text-[var(--fh-gold)]">
                  {c.tag}
                </span>
                <h3 className="text-xl font-display font-bold text-[var(--fh-text)] group-hover:text-[var(--fh-cyan)] transition-colors">
                  {c.title}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--fh-muted)] leading-relaxed">
                  {c.description}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--fh-emerald)]">
                Begin Circuit{' '}
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Core Wings */}
      <section className="space-y-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-widest text-[var(--fh-gold)] font-bold">
            Permanent Architecture
          </span>
          <h2 className="text-2xl sm:text-3xl font-display font-bold text-[var(--fh-text)]">
            Museum Wings &amp; Interactive Galleries
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {coreWingRooms.map((room) => {
            const visited = visitedRoomIds.includes(room.id)
            return (
              <Link
                key={room.id}
                to={room.route}
                className="gallery-card overflow-hidden group hover:border-[var(--fh-gold)] transition-all flex flex-col"
              >
                <div className="relative h-44 overflow-hidden bg-[#0B1325]">
                  <img
                    src={room.image}
                    alt={room.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-85"
                    loading="lazy"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded bg-[#050811]/90 border border-[#D4AF63]/40 font-mono text-[11px] font-bold text-[#D4AF63]">
                    {room.code}
                  </span>
                  {visited && (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#10B981] text-[#050811] text-[11px] font-bold">
                      <CheckCircle2 className="w-3 h-3" /> Visited
                    </span>
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <p className="text-[11px] font-mono text-[var(--fh-muted)]">{room.wing}</p>
                    <h3 className="text-xl font-display font-bold text-[var(--fh-text)] mt-0.5 group-hover:text-[var(--fh-gold)] transition-colors">
                      {room.title}
                    </h3>
                    <p className="text-xs text-[var(--fh-muted)] mt-1">{room.subtitle}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--fh-cyan)]">
                    Enter Wing <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Signature Laboratories */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Orbit className="w-5 h-5 text-[var(--fh-cyan)]" />
          <h2 className="text-2xl sm:text-3xl font-display font-bold text-[var(--fh-text)]">
            Signature 2046 Laboratories
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {signatureRooms.map((room) => (
            <Link
              key={room.id}
              to={room.route}
              className="fh-panel p-5 flex flex-col justify-between space-y-3 hover:border-[var(--fh-cyan)] transition-colors group"
            >
              <div className="space-y-1.5">
                <span className="font-mono text-[10px] font-bold text-[var(--fh-cyan)]">
                  {room.code}
                </span>
                <h3 className="font-display font-bold text-lg text-[var(--fh-text)] group-hover:text-[var(--fh-cyan)] leading-snug">
                  {room.title}
                </h3>
                <p className="text-xs text-[var(--fh-muted)]">{room.subtitle}</p>
              </div>
              <span className="text-xs font-mono text-[var(--fh-gold)]">Launch →</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Current Exhibitions Noticeboard */}
      {exhibitions.length > 0 && (
        <section className="fh-panel p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--fh-gold)]" />
            <h2 className="text-2xl font-display font-bold text-[var(--fh-text)]">
              On View in the West Wing
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {exhibitions.map((ex) => (
              <Link
                key={ex.id}
                to={`/museum?exhibition=${ex.id}`}
                className="fh-card p-4 space-y-1.5"
              >
                <span className="font-mono text-[10px] font-bold text-[var(--fh-emerald)] uppercase">
                  {ex.location_wing}
                </span>
                <h3 className="font-display font-bold text-lg text-[var(--fh-text)] leading-snug">
                  {ex.title}
                </h3>
                <p className="text-xs font-mono text-[var(--fh-muted)]">
                  {ex.year_start}–{ex.year_end}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <RoomNavigator currentRoomId="hall" />
    </div>
  )
}
