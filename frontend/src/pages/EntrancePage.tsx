import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Clock,
  Compass,
  Cpu,
  Globe2,
  Headphones,
  Layers,
  Leaf,
  Orbit,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { museumApi } from '../services/api'
import { MUSEUM_ROOMS, useMuseumExperience } from '../context/MuseumExperienceContext'
import { usePassport } from '../context/PassportContext'
import { getVisualForInnovation } from '../data/exhibitVisuals'
import type { Exhibition, Innovation, TimelineEra } from '../types/api'

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Enter the Rotunda',
    detail: 'Claim an anonymous Future Passport or explore freely with zero personal data collected.',
    route: '/hall',
  },
  {
    step: '02',
    title: 'Inspect the Galleries',
    detail: 'Explore curated exhibitions, TRL ratings, audio placards, and 2026–2046 timelines.',
    route: '/museum',
  },
  {
    step: '03',
    title: 'Test & Simulate',
    detail: 'Interrogate IMPACT AI, audit media provenance, play Barriers Lab, and run Future Twin.',
    route: '/future-twin',
  },
  {
    step: '04',
    title: 'Seal Your 2046 Legacy',
    detail: 'Complete a Future Quest, leave a Time Capsule for 2046, and export your Digital Passport.',
    route: '/passport',
  },
]

export function EntrancePage() {
  const navigate = useNavigate()
  const { passport, createPassport } = usePassport()
  const { playAudio, setBookGuideOpen } = useMuseumExperience()
  const entranceMeta = MUSEUM_ROOMS[0]

  const [entering, setEntering] = useState(false)
  const [exhibitions, setExhibitions] = useState<Exhibition[]>([])
  const [innovations, setInnovations] = useState<Innovation[]>([])
  const [timeline, setTimeline] = useState<TimelineEra[]>([])
  const [activeEraIdx, setActiveEraIdx] = useState(0)

  useEffect(() => {
    Promise.all([
      museumApi.getExhibitions({ featured: true, page: 1, page_size: 3 }),
      museumApi.getInnovations({ page: 1, page_size: 4 }),
      museumApi.getTimeline(),
    ])
      .then(([exs, inns, tl]) => {
        setExhibitions(exs.items)
        setInnovations(inns.items)
        setTimeline(tl)
      })
      .catch(() => {
        // Non-blocking fallback when backend is offline
      })
  }, [])

  const handleEnterFuture = async () => {
    setEntering(true)
    if (!passport) {
      await createPassport('Explorer 2046')
    }
    window.setTimeout(() => {
      navigate('/3d-museum')
    }, 650)
  }

  return (
    <div className="space-y-20">
      {/* Portal Transition Overlay */}
      {entering && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 bg-[#050811] flex flex-col items-center justify-center text-center px-6 space-y-4"
        >
          <Orbit className="w-12 h-12 text-[#22D3EE] animate-spin" />
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-[#D4AF63]">
            Temporal Aperture Opening
          </p>
          <h2 className="font-display text-4xl sm:text-5xl font-bold text-[#F5F2EA]">
            Entering MEMORA // 2046
          </h2>
        </motion.div>
      )}

      {/* Cinematic Portal Hero */}
      <section className="relative overflow-hidden rounded-[2rem] border border-[var(--fh-border)] shadow-gallery bg-[#050811]">
        <img
          src="/images/museum-entrance.jpg"
          alt="Monumental entrance facade of MEMORA HUMANITY 2046 Digital Museum"
          className="w-full h-[540px] sm:h-[600px] object-cover opacity-45 scale-105"
        />
        <div className="absolute inset-0 fh-grid-bg opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050811] via-[#0B1325]/75 to-[#050811]/35" />

        <div className="absolute inset-0 p-6 sm:p-12 lg:p-16 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B1325]/85 backdrop-blur-md border border-[#D4AF63]/40 text-[11px] font-mono uppercase tracking-[0.2em] text-[#D4AF63]">
              <Clock className="w-3.5 h-3.5 text-[#22D3EE]" />
              MEMORA // HUMANITY 2046 • Digital Exhibition
            </span>

            <span className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/35 text-[11px] font-mono text-[#10B981]">
              <ShieldCheck className="w-3.5 h-3.5" /> Zero-PII Anonymous Museum Pass
            </span>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-4xl space-y-6"
          >
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-display font-bold leading-[0.98] text-[#F5F2EA]">
              Where the Memory of <span className="text-[#D4AF63]">2026</span> Meets the Resilience
              of <span className="text-[#22D3EE]">2046</span>.
            </h1>
            <p className="text-base sm:text-lg text-[#B8C2D4] max-w-2xl leading-relaxed">
              Step inside an interactive digital museum chronicling twenty years of circular
              engineering, universal accessibility, ecological city design, and verifiable human
              intelligence.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={() => void handleEnterFuture()}
                className="inline-flex items-center gap-3 px-7 py-4 rounded-xl bg-gradient-to-r from-[#D4AF63] via-[#E2C27A] to-[#D4AF63] text-[#050811] font-mono text-xs sm:text-sm font-bold uppercase tracking-widest shadow-glowGold hover:scale-[1.02] transition-transform"
              >
                ENTER THE FUTURE (3D)
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setBookGuideOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-4 rounded-xl bg-[#0B1325]/90 border border-[#D4AF63]/50 text-[#D4AF63] text-xs sm:text-sm font-semibold hover:bg-[#D4AF63] hover:text-[#050811] transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                Open Book Guide
              </button>

              <button
                type="button"
                onClick={() => playAudio(entranceMeta.audioTrack)}
                className="inline-flex items-center gap-2 px-5 py-4 rounded-xl bg-[#0B1325]/90 border border-[#22D3EE]/40 text-[#F5F2EA] text-xs sm:text-sm font-semibold hover:border-[#22D3EE] transition-colors"
              >
                <Headphones className="w-4 h-4 text-[#22D3EE]" />
                Audio ({entranceMeta.audioTrack.durationLabel})
              </button>

              <Link
                to="/constellation"
                className="inline-flex items-center gap-2 px-5 py-4 rounded-xl bg-transparent border border-white/20 text-[#F5F2EA] text-xs sm:text-sm font-semibold hover:border-[#10B981] hover:text-[#10B981] transition-colors"
              >
                <Orbit className="w-4 h-4" /> Constellation
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Museum Mission — Editorial Split */}
      <section className="grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5 space-y-4">
          <span className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--fh-cyan)] font-semibold">
            01 // Curatorial Mission
          </span>
          <h2 className="text-3xl sm:text-5xl font-display font-bold text-[var(--fh-text)] leading-tight">
            Future Heritage: Technology Governed by Human Dignity
          </h2>
          <p className="text-sm sm:text-base text-[var(--fh-muted)] leading-relaxed">
            MEMORA rejects empty techno-utopianism. Every exhibit documents measurable transitions—from
            open digital repair passports and chromoly mobility to frugal source-cited AI and
            barrier-free civic architecture.
          </p>
        </div>

        <div className="lg:col-span-7 grid sm:grid-cols-3 gap-4">
          <div className="fh-panel p-5 space-y-2.5">
            <Leaf className="w-6 h-6 text-[var(--fh-emerald)]" />
            <h3 className="font-display font-bold text-xl text-[var(--fh-text)]">
              Ecological Sobriety
            </h3>
            <p className="text-xs text-[var(--fh-muted)] leading-relaxed">
              Verified repairability metrics, circular lifecycles, and regenerative urban cooling.
            </p>
          </div>
          <div className="fh-panel p-5 space-y-2.5">
            <Bot className="w-6 h-6 text-[var(--fh-cyan)]" />
            <h3 className="font-display font-bold text-xl text-[var(--fh-text)]">
              Epistemic Rigor
            </h3>
            <p className="text-xs text-[var(--fh-muted)] leading-relaxed">
              Source-grounded AI mediation that discloses uncertainty and teaches lateral verification.
            </p>
          </div>
          <div className="fh-panel p-5 space-y-2.5">
            <Globe2 className="w-6 h-6 text-[var(--fh-gold)]" />
            <h3 className="font-display font-bold text-xl text-[var(--fh-text)]">
              Universal Access
            </h3>
            <p className="text-xs text-[var(--fh-muted)] leading-relaxed">
              Interactive accessibility labs, keyboard mastery, and zero-surveillance visitor passes.
            </p>
          </div>
        </div>
      </section>

      {/* Featured Exhibitions */}
      {exhibitions.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--fh-gold)] font-semibold">
                02 // Featured Exhibitions
              </span>
              <h2 className="text-3xl sm:text-4xl font-display font-bold text-[var(--fh-text)] mt-1">
                Curated Wings of 2026–2046
              </h2>
            </div>
            <Link
              to="/museum"
              className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[var(--fh-cyan)] hover:underline"
            >
              Browse All Galleries <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid lg:grid-cols-3 gap-5">
            {exhibitions.map((ex, i) => (
              <Link
                key={ex.id}
                to={`/museum?exhibition=${ex.id}`}
                className={`fh-panel p-6 flex flex-col justify-between space-y-5 group hover:border-[var(--fh-gold)] transition-all ${
                  i === 0 ? 'lg:border-[var(--fh-gold)]/50' : ''
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-[var(--fh-cyan)]">{ex.location_wing}</span>
                    <span className="px-2 py-0.5 rounded bg-[var(--fh-surface-alt)] text-[var(--fh-gold)]">
                      {ex.year_start}–{ex.year_end}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-2xl text-[var(--fh-text)] group-hover:text-[var(--fh-gold)] transition-colors">
                    {ex.title}
                  </h3>
                  <p className="text-xs font-semibold text-[var(--fh-emerald)]">{ex.subtitle}</p>
                  <p className="text-xs text-[var(--fh-muted)] leading-relaxed line-clamp-3">
                    {ex.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--fh-border-subtle)] flex items-center justify-between text-xs font-semibold text-[var(--fh-gold)]">
                  <span>{ex.sustainability_focus}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Future Timeline Preview */}
      {timeline.length > 0 && (
        <section className="fh-panel p-6 sm:p-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--fh-emerald)] font-semibold">
                03 // Future Timeline Preview
              </span>
              <h2 className="text-3xl sm:text-4xl font-display font-bold text-[var(--fh-text)] mt-1">
                Three Eras of the 2046 Transition
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {timeline.map((era, idx) => (
                <button
                  key={era.era_label}
                  type="button"
                  onClick={() => setActiveEraIdx(idx)}
                  className={`px-3.5 py-2 rounded-xl font-mono text-xs font-semibold border transition-all ${
                    activeEraIdx === idx
                      ? 'bg-[#22D3EE] text-[#050811] border-[#22D3EE]'
                      : 'bg-[var(--fh-surface-alt)] text-[var(--fh-muted)] border-[var(--fh-border-subtle)] hover:text-[var(--fh-text)]'
                  }`}
                >
                  {era.year_start}–{era.year_end}
                </button>
              ))}
            </div>
          </div>

          {timeline[activeEraIdx] && (
            <div className="grid md:grid-cols-3 gap-4 pt-2">
              {timeline[activeEraIdx].innovations.slice(0, 3).map((inn) => (
                <Link
                  key={inn.id}
                  to={`/museum?exhibition=${inn.exhibition_id}`}
                  className="fh-card p-5 space-y-2.5 block"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-[var(--fh-emerald)] font-bold">
                      {inn.year_introduced} → {inn.year_horizon}
                    </span>
                    <span className="text-[var(--fh-muted)]">{inn.artifact_code}</span>
                  </div>
                  <h3 className="font-display font-bold text-xl text-[var(--fh-text)]">
                    {inn.title}
                  </h3>
                  <p className="text-xs text-[var(--fh-muted)] line-clamp-2">{inn.summary}</p>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Featured Innovations */}
      {innovations.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--fh-cyan)] font-semibold">
                04 // Permanent Collection Highlights
              </span>
              <h2 className="text-3xl sm:text-4xl font-display font-bold text-[var(--fh-text)] mt-1">
                Featured Artifacts &amp; Prototypes
              </h2>
            </div>
            <Link
              to="/eco-lab"
              className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[var(--fh-emerald)] hover:underline"
            >
              Inspect in Eco Impact Lab <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {innovations.map((inn) => {
              const visual = getVisualForInnovation(inn.slug, inn.category_name)
              return (
                <Link
                  key={inn.id}
                  to={`/museum?exhibition=${inn.exhibition_id}`}
                  className="fh-card overflow-hidden flex flex-col justify-between group"
                >
                  <div>
                    <div className="relative h-40 overflow-hidden bg-[#0B1325]">
                      <img
                        src={visual.image}
                        alt={inn.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90"
                        loading="lazy"
                      />
                      <span className="absolute top-3 left-3 font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[#050811]/85 border border-[#D4AF63]/40 text-[#D4AF63]">
                        {inn.artifact_code}
                      </span>
                    </div>
                    <div className="p-4 space-y-1.5">
                      <p className="font-mono text-[10px] text-[var(--fh-cyan)]">
                        TRL {inn.trl_level}/9 • {inn.origin_region}
                      </p>
                      <h3 className="font-display font-bold text-lg text-[var(--fh-text)] leading-snug">
                        {inn.title}
                      </h3>
                      <p className="text-xs text-[var(--fh-muted)] line-clamp-2">{inn.summary}</p>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* Exploration Journey */}
      <section className="space-y-6">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--fh-gold)] font-semibold">
            05 // Visitor Exploration Journey
          </span>
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-[var(--fh-text)] mt-1">
            Four Stages Through the Museum
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {JOURNEY_STEPS.map((item) => (
            <Link key={item.step} to={item.route} className="fh-panel p-5 space-y-3 group">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-[var(--fh-surface-alt)] text-[var(--fh-gold)]">
                  STAGE {item.step}
                </span>
                <Compass className="w-4 h-4 text-[var(--fh-cyan)] opacity-70 group-hover:opacity-100" />
              </div>
              <h3 className="font-display font-bold text-2xl text-[var(--fh-text)] group-hover:text-[var(--fh-cyan)] transition-colors">
                {item.title}
              </h3>
              <p className="text-xs text-[var(--fh-muted)] leading-relaxed">{item.detail}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Quick Signature Discovery Strip */}
      <section className="fh-panel p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 border-[var(--fh-cyan)]/40">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#22D3EE]/15 border border-[#22D3EE]/40 text-[#22D3EE] flex items-center justify-center shrink-0">
            <Cpu className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--fh-cyan)] font-bold">
              Signature Experience Highlight
            </p>
            <h2 className="font-display font-bold text-2xl text-[var(--fh-text)]">
              Ready to test 2046 urban resilience or seal a Time Capsule?
            </h2>
            <p className="text-xs sm:text-sm text-[var(--fh-muted)]">
              Jump straight into the Future Twin simulator, explore Horizon 2046 districts, or start
              a guided Future Quest.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            to="/future-twin"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#22D3EE] text-[#050811] text-xs font-bold uppercase tracking-wider"
          >
            <Layers className="w-4 h-4" /> Future Twin
          </Link>
          <Link
            to="/future-quest"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[var(--fh-gold)] text-[var(--fh-gold)] text-xs font-bold uppercase tracking-wider hover:bg-[var(--fh-gold)] hover:text-[#050811] transition-colors"
          >
            <Sparkles className="w-4 h-4" /> Future Quest
          </Link>
          <Link
            to="/passport"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[var(--fh-border-subtle)] text-[var(--fh-text)] text-xs font-bold uppercase tracking-wider"
          >
            <Award className="w-4 h-4 text-[var(--fh-emerald)]" /> Passport
          </Link>
        </div>
      </section>
    </div>
  )
}
