import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Compass,
  Headphones,
  Layers,
  MapPin,
  NotebookPen,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { museumApi } from '../services/api'
import { MUSEUM_ROOMS, useMuseumExperience } from '../context/MuseumExperienceContext'
import { usePassport } from '../context/PassportContext'
import type { Innovation } from '../types/api'

interface TourItinerary {
  id: string
  title: string
  duration: string
  theme: string
  stops: {
    id: string
    label: string
    route: string
    teleportId?: string
    note: string
  }[]
}

const BOOK_TOURS: TourItinerary[] = [
  {
    id: 'tour-eco',
    title: 'I. Ecological Transition & Living Cities',
    duration: '12 min',
    theme: 'Climate & Regeneration',
    stops: [
      {
        id: 'eco-stop-1',
        label: 'Walk West Gallery: Sponge-City Corridors',
        route: '/',
        teleportId: 'sponge-city-thermal-corridors',
        note: 'Observe permeable biochar bike corridors on the 3D pedestal.',
      },
      {
        id: 'eco-stop-2',
        label: 'Explore Horizon 2046 Living City',
        route: '/horizon-2046',
        note: 'Inspect all 6 districts and test alternative urban scenarios.',
      },
      {
        id: 'eco-stop-3',
        label: 'Simulate Pathways in Future Twin',
        route: '/future-twin',
        note: 'Adjust renewable, water, and canopy sliders.',
      },
    ],
  },
  {
    id: 'tour-truth',
    title: 'II. Responsible AI & Provenance Rigor',
    duration: '10 min',
    theme: 'Epistemic Literacy',
    stops: [
      {
        id: 'truth-stop-1',
        label: 'Walk West Gallery: C2PA Provenance Ledger',
        route: '/',
        teleportId: 'c2pa-civic-provenance-ledger',
        note: 'Inspect cryptographic content credentials in 3D.',
      },
      {
        id: 'truth-stop-2',
        label: 'Consult IMPACT AI Companion',
        route: '/impact-ai',
        note: 'Test simplified explanations and verify cited primary sources.',
      },
      {
        id: 'truth-stop-3',
        label: 'Investigate in Human or AI? Lab',
        route: '/detective',
        note: 'Complete a 5-dossier critical verification session.',
      },
    ],
  },
  {
    id: 'tour-design',
    title: 'III. Universal Design & Circular Engineering',
    duration: '12 min',
    theme: 'Inclusion & Longevity',
    stops: [
      {
        id: 'design-stop-1',
        label: 'Walk West Gallery: Modular Gravel Commons',
        route: '/',
        teleportId: 'modular-steel-gravel-commons',
        note: 'Inspect the open-standard chromoly gravel display.',
      },
      {
        id: 'design-stop-2',
        label: 'Experiment in Break the Barriers Lab',
        route: '/barriers',
        note: 'Complete the Keyboard Maze and WCAG Contrast Experiment.',
      },
      {
        id: 'design-stop-3',
        label: 'Compare Gear in Smart Sport Advisor',
        route: '/sport-advisor',
        note: 'Inspect repairability indices and second-life pathways.',
      },
    ],
  },
]

const ROOM_3D_TELEPORT_BY_ID: Record<string, string> = {
  entrance: 'welcome',
  hall: 'welcome',
  'museum-3d': 'welcome',
  galleries: 'digital_museum',
  'impact-ai': 'impact_ai',
  detective: 'detective_lab',
  barriers: 'barriers_lab',
  sport: 'sport_advisor',
  horizon: 'horizon_city',
  passport: 'passport_hall',
}

const CHAPTERS = [
  { id: 0, code: 'I', title: 'Preface & 3D Walk' },
  { id: 1, code: 'II', title: 'Wings & Portals' },
  { id: 2, code: 'III', title: 'Guided Tours' },
  { id: 3, code: 'IV', title: 'Artifact Index' },
  { id: 4, code: 'V', title: 'Field Notes' },
]

const NOTES_STORAGE_KEY = 'humanity2046_book_notes'
const TOUR_CHECKS_KEY = 'humanity2046_book_tour_checks'

export function MuseumBookGuide() {
  const navigate = useNavigate()
  const {
    bookGuideOpen,
    setBookGuideOpen,
    visitedRoomIds,
    savedArtifacts,
    toggleSaveArtifact,
    isArtifactSaved,
    playAudio,
    requestTeleport3D,
  } = useMuseumExperience()
  const { passport } = usePassport()

  const [chapter, setChapter] = useState(0)
  const [innovations, setInnovations] = useState<Innovation[]>([])
  const [catalogSearch, setCatalogSearch] = useState('')
  const [selectedArtifact, setSelectedArtifact] = useState<Innovation | null>(null)
  const [notes, setNotes] = useState(() => localStorage.getItem(NOTES_STORAGE_KEY) || '')
  const [checkedStops, setCheckedStops] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(TOUR_CHECKS_KEY)
      return raw ? (JSON.parse(raw) as string[]) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    if (!bookGuideOpen || innovations.length > 0) return
    museumApi
      .getInnovations({ page: 1, page_size: 50 })
      .then((res) => {
        setInnovations(res.items)
        if (res.items.length > 0) setSelectedArtifact(res.items[0])
      })
      .catch(() => setInnovations([]))
  }, [bookGuideOpen, innovations.length])

  useEffect(() => {
    if (!bookGuideOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBookGuideOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [bookGuideOpen, setBookGuideOpen])

  if (!bookGuideOpen) return null

  const toggleTourCheck = (id: string) => {
    setCheckedStops((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      localStorage.setItem(TOUR_CHECKS_KEY, JSON.stringify(next))
      return next
    })
  }

  const handleNotesChange = (val: string) => {
    setNotes(val)
    localStorage.setItem(NOTES_STORAGE_KEY, val)
  }

  const goToRoute = (route: string, teleportId?: string) => {
    if (teleportId) {
      requestTeleport3D(teleportId)
    }
    setBookGuideOpen(false)
    navigate(route)
  }

  const filteredInnovations = innovations.filter((inn) => {
    const q = catalogSearch.trim().toLowerCase()
    if (!q) return true
    return (
      inn.title.toLowerCase().includes(q) ||
      inn.artifact_code.toLowerCase().includes(q) ||
      inn.summary.toLowerCase().includes(q) ||
      (inn.category_name ?? '').toLowerCase().includes(q)
    )
  })

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-guide-title"
      className="fixed inset-0 z-50 bg-[#050811]/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative max-w-6xl w-full max-h-[92vh] flex flex-col rounded-3xl border-2 border-[#D4AF63]/60 bg-[#0B1325] shadow-gallery overflow-hidden"
      >
        {/* Top Book Spine Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-[#050811] via-[#111C33] to-[#050811] border-b border-[#D4AF63]/35 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#D4AF63] text-[#050811] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4AF63] font-bold">
                Illuminated Companion Edition • Press B anytime
              </p>
              <h2 id="book-guide-title" className="font-display font-bold text-xl sm:text-2xl text-[#F5F2EA]">
                MEMORA // Official Museum Book Guide
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goToRoute('/')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#22D3EE] text-[#050811] text-xs font-bold"
            >
              <Compass className="w-3.5 h-3.5" /> Enter 3D Museum
            </button>
            <button
              type="button"
              onClick={() => setBookGuideOpen(false)}
              aria-label="Close Book Guide"
              className="p-2 rounded-xl border border-white/15 text-[#B8C2D4] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Chapter Bookmark Tabs */}
        <div className="px-4 py-2.5 bg-[#080E1D] border-b border-white/10 flex flex-wrap gap-1.5">
          {CHAPTERS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => setChapter(ch.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                chapter === ch.id
                  ? 'bg-[#D4AF63] text-[#050811] shadow-glowGold'
                  : 'bg-[#111C33] text-[#B8C2D4] hover:text-[#F5F2EA] border border-white/10'
              }`}
            >
              <span className="font-mono text-[10px] opacity-80">{ch.code}.</span>
              {ch.title}
            </button>
          ))}
        </div>

        {/* Open Two-Page Book Spread */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#070C18]">
          <AnimatePresence mode="wait">
            <motion.div
              key={chapter}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.2 }}
              className="grid lg:grid-cols-2 gap-0 rounded-2xl overflow-hidden border border-[#D4AF63]/40 shadow-2xl"
            >
              {/* CHAPTER I: PREFACE & 3D CONTROLS */}
              {chapter === 0 && (
                <>
                  <div className="p-6 sm:p-8 bg-[#FAF5E9] text-[#1A1612] border-b lg:border-b-0 lg:border-r border-[#D6C7A9] space-y-5">
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#8A6627] uppercase tracking-widest">
                      <span>Folio 01 • Curator&apos;s Preface</span>
                      <span>2006–2046</span>
                    </div>
                    <h3 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-[#14100C]">
                      Welcome Inside the Living Museum of 2046
                    </h3>
                    <p className="text-sm leading-relaxed text-[#3E352B]">
                      This companion book travels with you through every hall of{' '}
                      <strong>MEMORA // HUMANITY 2046</strong>. Whether you are walking in full 3D
                      through the Grand Rotunda or conducting experiments in our interactive labs,
                      every page connects physical architecture to verified science.
                    </p>
                    <div className="p-4 rounded-xl bg-[#EFE6D2] border border-[#D3C19C] space-y-2">
                      <p className="font-mono text-[11px] uppercase font-bold text-[#7C5824]">
                        Curatorial Principle
                      </p>
                      <p className="text-xs leading-relaxed text-[#2B2118]">
                        Every artifact displayed on our 3D pedestals pairs measurable ecological or
                        social impact with explicit ethical safeguards—never techno-hype.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => playAudio(MUSEUM_ROOMS[1].audioTrack)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1A1612] text-[#FAF5E9] text-xs font-semibold"
                    >
                      <Headphones className="w-4 h-4 text-[#D4AF63]" /> Listen to Book Introduction
                    </button>
                  </div>

                  <div className="p-6 sm:p-8 bg-[#0E172B] text-[#F5F2EA] space-y-5">
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#22D3EE] uppercase tracking-widest">
                      <span>Folio 02 • Walking Inside 3D</span>
                      <span>Controls</span>
                    </div>
                    <h3 className="font-display text-3xl font-bold">
                      How to Navigate the 3D Museum
                    </h3>
                    <div className="space-y-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-[#15223D] border border-white/10 flex items-center justify-between gap-3">
                        <span className="font-semibold text-[#F5F2EA]">Walk Forward / Strafe</span>
                        <span className="font-mono text-[#22D3EE]">W A S D or Arrow Keys</span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#15223D] border border-white/10 flex items-center justify-between gap-3">
                        <span className="font-semibold text-[#F5F2EA]">Look Around 360°</span>
                        <span className="font-mono text-[#D4AF63]">Drag Mouse or Lock FPS</span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#15223D] border border-white/10 flex items-center justify-between gap-3">
                        <span className="font-semibold text-[#F5F2EA]">Inspect Artifact / Portal</span>
                        <span className="font-mono text-[#10B981]">Click Object or Press E</span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#15223D] border border-white/10 flex items-center justify-between gap-3">
                        <span className="font-semibold text-[#F5F2EA]">Toggle Book Guide / Search</span>
                        <span className="font-mono text-[#22D3EE]">B (Book) / Ctrl+K</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => goToRoute('/')}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-gradient-to-r from-[#D4AF63] to-[#E6C981] text-[#050811] text-xs font-bold uppercase tracking-wider"
                    >
                      <Compass className="w-4 h-4" /> Step Into the 3D Rotunda Now
                    </button>
                  </div>
                </>
              )}

              {/* CHAPTER II: WINGS & PORTALS */}
              {chapter === 1 && (
                <>
                  <div className="p-6 sm:p-8 bg-[#FAF5E9] text-[#1A1612] border-b lg:border-b-0 lg:border-r border-[#D6C7A9] space-y-4">
                    <p className="font-mono text-[11px] uppercase tracking-widest text-[#8A6627]">
                      Folio 03 • Core Architecture
                    </p>
                    <h3 className="font-display text-3xl font-bold">Core Museum Wings</h3>
                    <div className="space-y-2.5">
                      {MUSEUM_ROOMS.filter((r) => r.group === 'core').map((room) => {
                        const visited = visitedRoomIds.includes(room.id)
                        return (
                          <div
                            key={room.id}
                            className="p-3 rounded-xl bg-[#FFFDF8] border border-[#D8CBB4] flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-[10px] font-mono">
                                <span className="font-bold text-[#8A6627]">{room.code}</span>
                                {visited && <span className="text-[#047857] font-bold">• Visited ✓</span>}
                              </div>
                              <p className="font-display font-bold text-base text-[#1A1612] truncate">
                                {room.title}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {ROOM_3D_TELEPORT_BY_ID[room.id] && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    goToRoute('/', ROOM_3D_TELEPORT_BY_ID[room.id])
                                  }
                                  className="px-2.5 py-1.5 rounded-lg bg-[#0E7490] text-white text-[11px] font-semibold"
                                >
                                  3D
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => goToRoute(room.route)}
                                className="px-3 py-1.5 rounded-lg bg-[#1A1612] text-[#FAF5E9] text-[11px] font-semibold"
                              >
                                Enter →
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  <div className="p-6 sm:p-8 bg-[#0E172B] text-[#F5F2EA] space-y-4">
                    <p className="font-mono text-[11px] uppercase tracking-widest text-[#22D3EE]">
                      Folio 04 • Signature Laboratories
                    </p>
                    <h3 className="font-display text-3xl font-bold">2046 Interactive Labs</h3>
                    <div className="space-y-2.5">
                      {MUSEUM_ROOMS.filter((r) => r.group === 'signature').map((room) => (
                        <div
                          key={room.id}
                          className="p-3.5 rounded-xl bg-[#15223D] border border-white/10 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <span className="font-mono text-[10px] text-[#22D3EE]">{room.code}</span>
                            <p className="font-display font-bold text-lg text-[#F5F2EA] truncate">
                              {room.title}
                            </p>
                            <p className="text-xs text-[#A6B4CC] truncate">{room.subtitle}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => goToRoute(room.route)}
                            className="px-3 py-1.5 rounded-lg bg-[#22D3EE] text-[#050811] text-[11px] font-bold shrink-0"
                          >
                            Open →
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* CHAPTER III: GUIDED TOURS */}
              {chapter === 2 && (
                <>
                  <div className="p-6 sm:p-8 bg-[#FAF5E9] text-[#1A1612] border-b lg:border-b-0 lg:border-r border-[#D6C7A9] space-y-4">
                    <p className="font-mono text-[11px] uppercase tracking-widest text-[#8A6627]">
                      Folio 05 • Curated Trails
                    </p>
                    <h3 className="font-display text-3xl font-bold">Guided Book Itineraries</h3>
                    <p className="text-xs text-[#4F4336] leading-relaxed">
                      Follow these 3 curated routes combining 3D gallery inspections with our
                      interactive laboratories. Check off each stop as you explore.
                    </p>

                    <div className="space-y-4">
                      {BOOK_TOURS.slice(0, 2).map((tour) => (
                        <div key={tour.id} className="p-4 rounded-xl bg-[#FFFDF8] border border-[#D8CBB4] space-y-2.5">
                          <div className="flex justify-between text-[10px] font-mono text-[#8A6627]">
                            <span>{tour.theme}</span>
                            <span>{tour.duration}</span>
                          </div>
                          <h4 className="font-display font-bold text-lg">{tour.title}</h4>
                          <div className="space-y-1.5">
                            {tour.stops.map((stop) => {
                              const done = checkedStops.includes(stop.id)
                              return (
                                <div key={stop.id} className="flex items-start justify-between gap-2 text-xs">
                                  <button
                                    type="button"
                                    onClick={() => toggleTourCheck(stop.id)}
                                    className="flex items-start gap-2 text-left"
                                  >
                                    <CheckCircle2
                                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                                        done ? 'text-[#047857]' : 'text-[#A69882]'
                                      }`}
                                    />
                                    <span className={done ? 'line-through opacity-70' : ''}>
                                      {stop.label}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => goToRoute(stop.route, stop.teleportId)}
                                    className="font-mono text-[10px] text-[#0E7490] underline shrink-0"
                                  >
                                    Go →
                                  </button>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-6 sm:p-8 bg-[#0E172B] text-[#F5F2EA] space-y-5">
                    <p className="font-mono text-[11px] uppercase tracking-widest text-[#10B981]">
                      Folio 06 • Trail III &amp; Progress
                    </p>
                    {BOOK_TOURS.slice(2).map((tour) => (
                      <div key={tour.id} className="p-5 rounded-xl bg-[#15223D] border border-white/10 space-y-3">
                        <div className="flex justify-between text-[10px] font-mono text-[#D4AF63]">
                          <span>{tour.theme}</span>
                          <span>{tour.duration}</span>
                        </div>
                        <h4 className="font-display font-bold text-xl">{tour.title}</h4>
                        <div className="space-y-2">
                          {tour.stops.map((stop) => {
                            const done = checkedStops.includes(stop.id)
                            return (
                              <div key={stop.id} className="flex items-start justify-between gap-2 text-xs">
                                <button
                                  type="button"
                                  onClick={() => toggleTourCheck(stop.id)}
                                  className="flex items-start gap-2 text-left"
                                >
                                  <CheckCircle2
                                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                                      done ? 'text-[#10B981]' : 'text-[#64748B]'
                                    }`}
                                  />
                                  <div>
                                    <p className={done ? 'line-through opacity-60' : 'font-medium'}>
                                      {stop.label}
                                    </p>
                                    <p className="text-[11px] text-[#A6B4CC]">{stop.note}</p>
                                  </div>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => goToRoute(stop.route, stop.teleportId)}
                                  className="px-2 py-1 rounded bg-[#22D3EE] text-[#050811] font-mono text-[10px] font-bold shrink-0"
                                >
                                  Go
                                </button>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    ))}

                    <div className="p-4 rounded-xl bg-[#10B981]/10 border border-[#10B981]/35 flex items-center justify-between">
                      <div>
                        <p className="font-mono text-[10px] uppercase text-[#10B981]">
                          Tour Checkpoints Cleared
                        </p>
                        <p className="font-mono text-2xl font-bold">
                          {checkedStops.length} / {BOOK_TOURS.reduce((acc, t) => acc + t.stops.length, 0)}
                        </p>
                      </div>
                      <Sparkles className="w-6 h-6 text-[#D4AF63]" />
                    </div>
                  </div>
                </>
              )}

              {/* CHAPTER IV: ARTIFACT FIELD NOTES */}
              {chapter === 3 && (
                <>
                  <div className="p-6 sm:p-8 bg-[#FAF5E9] text-[#1A1612] border-b lg:border-b-0 lg:border-r border-[#D6C7A9] space-y-4">
                    <p className="font-mono text-[11px] uppercase tracking-widest text-[#8A6627]">
                      Folio 07 • Curated Index
                    </p>
                    <h3 className="font-display text-3xl font-bold">Artifact Field Catalog</h3>
                    <label className="relative block">
                      <Search className="w-4 h-4 text-[#6B5B45] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={catalogSearch}
                        onChange={(e) => setCatalogSearch(e.target.value)}
                        placeholder="Filter catalog..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#D8CBB4] text-xs text-[#1A1612]"
                      />
                    </label>
                    <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                      {filteredInnovations.map((inn) => (
                        <button
                          key={inn.id}
                          type="button"
                          onClick={() => setSelectedArtifact(inn)}
                          className={`w-full text-left p-3 rounded-xl border transition-colors ${
                            selectedArtifact?.id === inn.id
                              ? 'bg-[#EFE6D2] border-[#8A6627]'
                              : 'bg-[#FFFDF8] border-[#D8CBB4] hover:border-[#8A6627]'
                          }`}
                        >
                          <div className="flex justify-between text-[10px] font-mono text-[#8A6627]">
                            <span>{inn.artifact_code}</span>
                            <span>TRL {inn.trl_level}/9</span>
                          </div>
                          <p className="font-display font-bold text-base text-[#1A1612]">
                            {inn.title}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-6 sm:p-8 bg-[#0E172B] text-[#F5F2EA] space-y-4">
                    <p className="font-mono text-[11px] uppercase tracking-widest text-[#22D3EE]">
                      Folio 08 • Artifact Dossier
                    </p>
                    {selectedArtifact ? (
                      <div className="space-y-4">
                        <div>
                          <span className="font-mono text-xs text-[#D4AF63]">
                            {selectedArtifact.artifact_code} • {selectedArtifact.year_introduced} →{' '}
                            {selectedArtifact.year_horizon}
                          </span>
                          <h4 className="font-display font-bold text-2xl mt-1">
                            {selectedArtifact.title}
                          </h4>
                          <p className="text-xs text-[#22D3EE] mt-0.5">
                            {selectedArtifact.category_name} • {selectedArtifact.origin_region}
                          </p>
                        </div>

                        <p className="text-sm text-[#D6DFEE] leading-relaxed">
                          {selectedArtifact.summary}
                        </p>

                        <div className="p-3.5 rounded-xl bg-[#10B981]/10 border border-[#10B981]/35 text-xs">
                          <strong className="text-[#10B981] block font-mono uppercase text-[10px] mb-1">
                            Measured / Projected Impact
                          </strong>
                          {selectedArtifact.impact_description}
                        </div>

                        <div className="p-3.5 rounded-xl bg-[#22D3EE]/10 border border-[#22D3EE]/35 text-xs">
                          <strong className="text-[#22D3EE] block font-mono uppercase text-[10px] mb-1">
                            Ethical Safeguard
                          </strong>
                          {selectedArtifact.ethical_considerations}
                        </div>

                        <div className="flex flex-wrap gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => goToRoute('/', selectedArtifact.slug)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#22D3EE] text-[#050811] text-xs font-bold"
                          >
                            <MapPin className="w-3.5 h-3.5" /> Locate in 3D Hall
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              playAudio({
                                roomId: `book-art-${selectedArtifact.id}`,
                                title: selectedArtifact.title,
                                durationLabel: '0:25',
                                narration: `${selectedArtifact.title}. ${selectedArtifact.summary} ${selectedArtifact.impact_description}`,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15223D] border border-white/15 text-xs font-semibold"
                          >
                            <Headphones className="w-3.5 h-3.5 text-[#D4AF63]" /> Audio
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              toggleSaveArtifact({
                                id: `inn-${selectedArtifact.id}`,
                                title: selectedArtifact.title,
                                category: selectedArtifact.category_name || 'Collection',
                                year: `${selectedArtifact.year_introduced} → ${selectedArtifact.year_horizon}`,
                                artifactCode: selectedArtifact.artifact_code,
                                image: '/images/gallery-exhibits.jpg',
                                summary: selectedArtifact.summary,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15223D] border border-white/15 text-xs font-semibold"
                          >
                            <Bookmark className="w-3.5 h-3.5 text-[#D4AF63]" />
                            {isArtifactSaved(`inn-${selectedArtifact.id}`) ? 'Saved ✓' : 'Bookmark'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-[#A6B4CC]">Select an artifact from the left page.</p>
                    )}
                  </div>
                </>
              )}

              {/* CHAPTER V: EXPLORER'S NOTEBOOK & PASSPORT */}
              {chapter === 4 && (
                <>
                  <div className="p-6 sm:p-8 bg-[#FAF5E9] text-[#1A1612] border-b lg:border-b-0 lg:border-r border-[#D6C7A9] space-y-4">
                    <p className="font-mono text-[11px] uppercase tracking-widest text-[#8A6627]">
                      Folio 09 • Personal Field Notebook
                    </p>
                    <h3 className="font-display text-3xl font-bold flex items-center gap-2">
                      <NotebookPen className="w-6 h-6 text-[#8A6627]" /> Visitor Notes
                    </h3>
                    <p className="text-xs text-[#4F4336]">
                      Jot down reflections during your 3D museum walk. Notes are saved locally on
                      your device with zero server tracking.
                    </p>
                    <textarea
                      value={notes}
                      onChange={(e) => handleNotesChange(e.target.value)}
                      rows={10}
                      placeholder="Write your observations, questions for IMPACT AI, or ideas for 2046..."
                      className="w-full p-4 rounded-xl bg-[#FFFDF8] border border-[#D8CBB4] text-sm text-[#1A1612] focus:outline-none focus:border-[#8A6627]"
                    />
                  </div>

                  <div className="p-6 sm:p-8 bg-[#0E172B] text-[#F5F2EA] space-y-5">
                    <p className="font-mono text-[11px] uppercase tracking-widest text-[#D4AF63]">
                      Folio 10 • Future Passport Stamp
                    </p>
                    <h3 className="font-display text-3xl font-bold">
                      {passport ? passport.alias : 'Open Museum Visitor'}
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-4 rounded-xl bg-[#15223D] border border-white/10">
                        <span className="font-mono text-[10px] text-[#A6B4CC]">POINTS</span>
                        <p className="font-mono text-2xl font-bold text-[#D4AF63]">
                          {passport?.total_points ?? 0} pts
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-[#15223D] border border-white/10">
                        <span className="font-mono text-[10px] text-[#A6B4CC]">BOOKMARKS</span>
                        <p className="font-mono text-2xl font-bold text-[#10B981]">
                          {savedArtifacts.length}
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-[#15223D] border border-white/10">
                        <span className="font-mono text-[10px] text-[#A6B4CC]">WINGS VISITED</span>
                        <p className="font-mono text-2xl font-bold text-[#22D3EE]">
                          {visitedRoomIds.length}/{MUSEUM_ROOMS.length}
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-[#15223D] border border-white/10">
                        <span className="font-mono text-[10px] text-[#A6B4CC]">BADGES</span>
                        <p className="font-mono text-2xl font-bold text-[#F5F2EA]">
                          {passport?.achievements.length ?? 0}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => goToRoute('/passport')}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#D4AF63] text-[#050811] text-xs font-bold"
                      >
                        <Award className="w-4 h-4" /> Open Full Passport &amp; Export
                      </button>
                      <button
                        type="button"
                        onClick={() => goToRoute('/time-capsule')}
                        className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#15223D] border border-[#22D3EE]/40 text-xs font-semibold text-[#22D3EE]"
                      >
                        <Layers className="w-4 h-4" /> Seal Time Capsule
                      </button>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom Book Page Turn Controls */}
        <div className="px-5 py-3 bg-[#080E1D] border-t border-white/10 flex items-center justify-between text-xs">
          <button
            type="button"
            disabled={chapter === 0}
            onClick={() => setChapter((c) => Math.max(0, c - 1))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111C33] text-[#F5F2EA] disabled:opacity-35"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Previous Page
          </button>
          <span className="font-mono text-[11px] text-[#D4AF63]">
            Chapter {chapter + 1} of {CHAPTERS.length}
          </span>
          <button
            type="button"
            disabled={chapter === CHAPTERS.length - 1}
            onClick={() => setChapter((c) => Math.min(CHAPTERS.length - 1, c + 1))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111C33] text-[#F5F2EA] disabled:opacity-35"
          >
            Turn Page <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </motion.div>
    </div>
  )
}
