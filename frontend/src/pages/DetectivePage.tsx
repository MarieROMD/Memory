import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import {
  AlertCircle,
  Award,
  BarChart3,
  CheckCircle2,
  Compass,
  Headphones,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { museumApi } from '../services/api'
import { MUSEUM_ROOMS, useMuseumExperience } from '../context/MuseumExperienceContext'
import { usePassport } from '../context/PassportContext'
import { RoomNavigator } from '../components/RoomNavigator'
import {
  Lab3DViewport,
  type LabCorridorLink,
  type LabStationQuickJump,
} from '../components/Lab3DViewport'
import { drawScreenCanvas, makeTechFloorTexture } from '../three/labTextures'
import type {
  DetectiveAnswerOutcome,
  DetectiveStats,
  StartedDetectiveSession,
} from '../types/api'

const DIMENSION_LABELS: Record<string, string> = {
  source_verification: 'Primary Source Verification',
  provenance_awareness: 'Provenance & Context Checking',
  skepticism_calibration: 'Calibrated Skepticism',
  overreliance_avoidance: 'Avoiding Unreliable AI Detectors',
}

type ActiveStation = 'investigation' | 'stats' | null

const STATIONS: LabStationQuickJump[] = [
  { id: 'evidence-desk', label: 'Evidence Examination Desk', x: 0, z: 5.5, yaw: 0, color: '#38BDF8' },
  { id: 'projection-wall', label: 'Live Case Projection Screen', x: 0, z: -10.5, yaw: 0, color: '#22D3EE' },
  { id: 'stats-pillar', label: 'Database Benchmarks Tower', x: 12, z: -4, yaw: -0.9, color: '#D4AF63' },
]

const CORRIDORS: LabCorridorLink[] = [
  { id: 'door-ai', label: 'IMPACT AI Center', route: '/impact-ai', x: -21, z: 0, rotY: Math.PI / 2, colorHex: '#22D3EE' },
  { id: 'door-barriers', label: 'Break the Barriers', route: '/barriers', x: 21, z: 0, rotY: -Math.PI / 2, colorHex: '#10B981' },
  { id: 'door-main', label: 'Main 3D Rotunda', route: '/', x: 0, z: 18, rotY: Math.PI, colorHex: '#D4AF63' },
]

export function DetectivePage() {
  const { visitorCode, passport, refreshPassport } = usePassport()
  const { playAudio } = useMuseumExperience()
  const roomMeta = MUSEUM_ROOMS.find((r) => r.id === 'detective')!

  const [mode2D, setMode2D] = useState(false)
  const [activeStation, setActiveStation] = useState<ActiveStation>(null)

  const [questionCount, setQuestionCount] = useState(5)
  const [difficulty, setDifficulty] = useState<string>('')
  const [category, setCategory] = useState<string>('')
  const [stats, setStats] = useState<DetectiveStats | null>(null)
  const [session, setSession] = useState<StartedDetectiveSession | null>(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedOption, setSelectedOption] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<DetectiveAnswerOutcome | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const wallScreenUpdateRef = useRef<((opts: Parameters<typeof drawScreenCanvas>[1]) => void) | null>(null)
  const statsScreenUpdateRef = useRef<((opts: Parameters<typeof drawScreenCanvas>[1]) => void) | null>(null)

  const loadStats = () => {
    museumApi
      .getDetectiveStats()
      .then(setStats)
      .catch(() => setStats(null))
  }

  useEffect(() => {
    loadStats()
  }, [])

  const evaluation = outcome?.session_completed ? outcome.evaluation : null
  const detectiveBadgeUnlocked = passport?.achievements.some((a) => a.achievement_code === 'critical_verifier_80')

  // Sync live active case / evaluation + database benchmarks onto 3D lab walls
  useEffect(() => {
    if (evaluation) {
      wallScreenUpdateRef.current?.({
        badge: 'FORENSIC EVALUATION COMPLETE',
        title: `${evaluation.critical_thinking_profile} (${evaluation.accuracy_percentage}%)`,
        subtitle: `Score: ${evaluation.total_score}/${evaluation.max_score} pts • Click Desk to Restart`,
        accentHex: '#10B981',
        lines: [evaluation.reasoned_summary],
        bars: Object.entries(evaluation.dimension_scores).map(([k, v]) => ({
          label: DIMENSION_LABELS[k] || k,
          valueLabel: `${v.earned}/${v.max}`,
          pct: v.max > 0 ? Math.round((v.earned / v.max) * 100) : 0,
          color: '#10B981',
        })),
      })
    } else if (session) {
      const q = session.questions[currentIndex]
      wallScreenUpdateRef.current?.({
        badge: `CASE ${currentIndex + 1} / ${session.question_count} • ${q.scenario_type.toUpperCase()}`,
        title: q.title,
        subtitle: `${q.difficulty ? q.difficulty.toUpperCase() : 'MIXED'} TIER • Click Console to Answer`,
        accentHex: '#38BDF8',
        lines: [q.prompt_context, `Excerpt: "${q.media_excerpt}"`, q.question_text],
      })
    } else {
      wallScreenUpdateRef.current?.({
        badge: 'HUMAN OR AI? PROVENANCE LAB',
        title: 'Digital Evidence & Provenance Workstation',
        subtitle: `Ready: ${questionCount} Cases • Click Console or Desk to Begin`,
        accentHex: '#38BDF8',
        lines: [
          'Methodological Reminder: Neither humans nor automated detectors reliably spot AI without provenance verification.',
          `Active Config: Difficulty=${difficulty || 'Mixed'}, Category=${category || 'All'}`,
        ],
      })
    }

    statsScreenUpdateRef.current?.({
      badge: 'LIVE DATABASE TELEMETRY',
      title: `Completed Sessions: ${stats?.total_sessions_completed ?? 0}`,
      subtitle: `Global Visitor Accuracy: ${stats?.average_accuracy_percentage ?? 0}%`,
      accentHex: '#D4AF63',
      bars: Object.entries(DIMENSION_LABELS).map(([k, label]) => ({
        label,
        valueLabel: `${stats?.dimension_averages?.[k] ?? 0}%`,
        pct: stats?.dimension_averages?.[k] ?? 0,
        color: '#22D3EE',
      })),
    })
  }, [session, currentIndex, evaluation, questionCount, difficulty, category, stats])

  const handleStart = async () => {
    setLoading(true)
    setError(null)
    setOutcome(null)
    setSelectedOption(null)
    setCurrentIndex(0)
    try {
      const started = await museumApi.startDetectiveSession({
        question_count: questionCount,
        visitor_code: visitorCode,
        difficulty: difficulty || null,
        category: category || null,
      })
      setSession(started)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start verification session.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmitAnswer = async () => {
    if (!session || !selectedOption) return
    const currentQuestion = session.questions[currentIndex]
    setLoading(true)
    setError(null)
    try {
      const res = await museumApi.submitDetectiveAnswer(session.session_id, {
        question_id: currentQuestion.id,
        selected_option_id: selectedOption,
      })
      setOutcome(res)
      if (res.session_completed) {
        loadStats()
        if (visitorCode) void refreshPassport()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error submitting answer.')
    } finally {
      setLoading(false)
    }
  }

  const handleNext = () => {
    setOutcome(null)
    setSelectedOption(null)
    setCurrentIndex((i) => i + 1)
  }

  const renderInvestigationWorkstation = () => (
    <div className="space-y-6">
      {error && (
        <div className="rounded-2xl bg-rose-950/50 border border-rose-500/40 p-4 text-sm text-rose-200">{error}</div>
      )}

      {!session && (
        <div className="space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-display font-bold text-white">Configure Investigation Dossier</h3>
              <p className="text-xs text-slate-300">Select dossier length (5–8 cases), difficulty tier, and forensic category.</p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-mono uppercase text-slate-400">Difficulty Tier</span>
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="fh-input w-full px-3.5 py-2.5 text-sm">
                <option value="">Mixed (All Tiers)</option>
                <option value="foundation">Foundation</option>
                <option value="intermediate">Intermediate</option>
                <option value="expert">Expert Forensic</option>
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-mono uppercase text-slate-400">Challenge Category</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="fh-input w-full px-3.5 py-2.5 text-sm">
                <option value="">All Categories</option>
                <option value="media_provenance">Media Provenance</option>
                <option value="scientific_integrity">Scientific Integrity</option>
                <option value="synthetic_audio_visual">Synthetic Audio &amp; Visuals</option>
                <option value="tech_claims">Extraordinary Tech Claims</option>
              </select>
            </label>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-mono uppercase text-slate-400">
              Case Count: <span className="text-cyan-300 font-bold">{questionCount}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {[5, 6, 7, 8].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setQuestionCount(n)}
                  className={`px-4 py-2 rounded-xl font-mono text-sm font-bold border ${
                    questionCount === n
                      ? 'bg-[#22D3EE] text-[#050811] border-[#22D3EE]'
                      : 'bg-white/[0.04] text-slate-200 border-white/15 hover:border-cyan-400'
                  }`}
                >
                  {n} cases
                </button>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-gold-500/10 border border-gold-400/35 text-xs text-gold-200 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Methodological Reminder: No automated detector or human eye detects AI content with certainty. Prioritize
              provenance and primary sources.
            </span>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void handleStart()}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#10B981] text-[#050811] font-bold hover:opacity-95"
          >
            <Compass className="w-4 h-4" />
            {loading ? 'Preparing Dossiers...' : 'Begin Forensic Investigation'}
          </button>
        </div>
      )}

      {session && !evaluation && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <span className="font-mono text-xs font-bold px-3 py-1 rounded-full bg-cyan-500/15 text-cyan-300">
              Exhibit {currentIndex + 1} / {session.question_count}
            </span>
            <div className="flex items-center gap-2 text-xs font-mono">
              {session.questions[currentIndex].difficulty && (
                <span className="px-2.5 py-0.5 rounded bg-white/10 text-gold-300 uppercase">
                  {session.questions[currentIndex].difficulty}
                </span>
              )}
              <span className="uppercase text-slate-400">{session.questions[currentIndex].scenario_type}</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-2xl font-display font-bold text-white">{session.questions[currentIndex].title}</h3>
            <p className="text-sm text-slate-200">{session.questions[currentIndex].prompt_context}</p>
            <blockquote className="p-4 rounded-xl bg-white/[0.04] border-l-4 border-gold-400 font-mono text-xs text-slate-100">
              {session.questions[currentIndex].media_excerpt}
            </blockquote>
            <p className="font-semibold text-cyan-300 text-sm pt-1">{session.questions[currentIndex].question_text}</p>
          </div>

          <div className="space-y-2">
            {session.questions[currentIndex].options.map((opt) => {
              const isSelected = selectedOption === opt.option_id
              return (
                <button
                  key={opt.option_id}
                  type="button"
                  disabled={Boolean(outcome)}
                  onClick={() => setSelectedOption(opt.option_id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 ${
                    isSelected
                      ? 'border-[#22D3EE] bg-[#22D3EE]/10 ring-1 ring-[#22D3EE]/40'
                      : 'border-white/10 bg-white/[0.03] hover:border-gold-400'
                  }`}
                >
                  <span className="w-6 h-6 rounded bg-navy-950 border border-white/20 font-mono text-xs font-bold flex items-center justify-center shrink-0 uppercase text-gold-300">
                    {opt.option_id}
                  </span>
                  <span className="text-xs sm:text-sm text-slate-100">{opt.label}</span>
                </button>
              )
            })}
          </div>

          {!outcome ? (
            <button
              type="button"
              disabled={!selectedOption || loading}
              onClick={() => void handleSubmitAnswer()}
              className="px-6 py-3 rounded-xl bg-[#22D3EE] text-[#050811] font-bold hover:opacity-95 disabled:opacity-40"
            >
              {loading ? 'Evaluating...' : 'Submit Assessment'}
            </button>
          ) : (
            <div className="space-y-4">
              <div
                className={`p-4 rounded-2xl border space-y-2 ${
                  outcome.answer_record.is_optimal_practice
                    ? 'bg-emerald-500/10 border-emerald-400/40'
                    : 'bg-gold-500/10 border-gold-400/40'
                }`}
              >
                <div className="flex items-center justify-between text-sm font-bold text-white">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    {outcome.answer_record.points_earned} / {outcome.answer_record.max_points} pts
                  </span>
                  <span className="text-xs font-mono text-slate-300">
                    {DIMENSION_LABELS[outcome.answer_record.dimension] ?? outcome.answer_record.dimension}
                  </span>
                </div>
                <p className="text-xs text-slate-100">{outcome.answer_record.feedback}</p>
                <p className="text-xs text-slate-300">
                  <strong className="text-white">Curator Note:</strong> {outcome.pedagogical_explanation}
                </p>
                <p className="text-xs font-semibold text-emerald-300">Takeaway: {outcome.verification_takeaway}</p>
              </div>
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-2.5 rounded-xl bg-[#D4AF63] text-[#050811] font-bold text-sm"
              >
                Next Case →
              </button>
            </div>
          )}
        </div>
      )}

      {evaluation && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3">
            <div>
              <span className="text-xs font-mono uppercase text-emerald-300 font-bold">Investigation Report</span>
              <h3 className="text-2xl font-display font-bold text-white mt-0.5">{evaluation.critical_thinking_profile}</h3>
            </div>
            <div className="text-right">
              <p className="text-2xl font-mono font-bold text-cyan-300">{evaluation.accuracy_percentage}%</p>
              <p className="text-xs text-slate-400">Score: {evaluation.total_score} / {evaluation.max_score} pts</p>
            </div>
          </div>

          <p className="text-sm text-slate-200 leading-relaxed">{evaluation.reasoned_summary}</p>

          <div className="grid sm:grid-cols-2 gap-3">
            {Object.entries(evaluation.dimension_scores).map(([dim, vals]) => {
              const pct = vals.max > 0 ? Math.round((vals.earned / vals.max) * 100) : 0
              return (
                <div key={dim} className="fh-card p-3.5 space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold text-white">
                    <span>{DIMENSION_LABELS[dim] ?? dim}</span>
                    <span className="font-mono text-cyan-300">{vals.earned}/{vals.max}</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-400" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/35 space-y-1.5">
            <h4 className="font-display font-bold text-base text-white flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-300" /> Recommended Practices
            </h4>
            <ul className="space-y-1 text-xs text-slate-200 list-disc list-inside">
              {evaluation.recommended_practices.map((rec) => (
                <li key={rec}>{rec}</li>
              ))}
            </ul>
          </div>

          <div className="p-3.5 rounded-xl bg-gold-500/10 border border-gold-400/35 text-xs text-gold-200">
            <strong>Methodological Limitations:</strong> {evaluation.limitations_notice}
          </div>

          <button
            type="button"
            onClick={() => {
              setSession(null)
              setOutcome(null)
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4AF63] text-[#050811] text-xs font-bold"
          >
            <RotateCcw className="w-4 h-4" /> Start Another Investigation
          </button>
        </div>
      )}
    </div>
  )

  const renderStatsPanel = () => (
    <div className="space-y-5">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <h3 className="font-display font-bold text-xl text-white flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-gold-300" /> Live Forensic Database Telemetry
        </h3>
        {detectiveBadgeUnlocked && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gold-500/15 border border-gold-400/35 text-xs font-mono text-gold-300">
            <Award className="w-3.5 h-3.5" /> Rigorous Verifier Unlocked
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="fh-card p-4">
          <p className="font-mono text-[10px] uppercase text-slate-400">Completed Labs</p>
          <p className="text-2xl font-mono font-bold text-white mt-1">{stats?.total_sessions_completed ?? 0}</p>
        </div>
        <div className="fh-card p-4">
          <p className="font-mono text-[10px] uppercase text-slate-400">Average Accuracy</p>
          <p className="text-2xl font-mono font-bold text-emerald-300 mt-1">{stats?.average_accuracy_percentage ?? 0}%</p>
        </div>
      </div>

      <div className="space-y-3">
        {Object.entries(DIMENSION_LABELS).map(([key, label]) => {
          const val = stats?.dimension_averages?.[key] ?? 0
          return (
            <div key={key} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-200">{label}</span>
                <span className="font-mono text-cyan-300">{val}%</span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-[#22D3EE] to-[#10B981]" style={{ width: `${val}%` }} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )

  if (mode2D) {
    return (
      <div className="space-y-8 max-w-5xl mx-auto">
        <section className="museum-frame p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-[var(--fh-cyan)] font-bold">
              Lab III • 2D Accessible View
            </span>
            <h1 className="text-3xl font-display font-bold text-[var(--fh-text)]">Human or AI? Intelligence Lab</h1>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setMode2D(false)} className="btn-gold px-4 py-2 rounded-xl text-xs font-bold">
              Return to 3D Investigation Lab
            </button>
            <button
              type="button"
              onClick={() => playAudio(roomMeta.audioTrack)}
              className="px-3.5 py-2 rounded-xl border border-[var(--fh-border-subtle)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Headphones className="w-4 h-4 text-[var(--fh-cyan)]" /> Brief
            </button>
          </div>
        </section>
        <section className="museum-frame p-6 sm:p-8">{renderInvestigationWorkstation()}</section>
        <section className="fh-panel p-6 sm:p-8">{renderStatsPanel()}</section>
        <RoomNavigator currentRoomId="detective" />
      </div>
    )
  }

  return (
    <Lab3DViewport
      labCode="LAB III • FORENSIC LAB"
      labTitle="Human or AI? Digital Investigation Lab"
      labSubtitle="3D Forensic Evidence Examination Table, Live Case Projection Screen & Verification Benchmarks"
      accentColor="#38BDF8"
      audioTrack={roomMeta.audioTrack}
      spawnPos={[0, 1.7, 13]}
      spawnYaw={0}
      stations={STATIONS}
      corridorLinks={CORRIDORS}
      mapBounds={{ minX: -22, maxX: 22, minZ: -19, maxZ: 19 }}
      sceneDeps={[stats?.total_sessions_completed ?? 0]}
      onSwitchTo2D={() => setMode2D(true)}
      activeStationTitle={
        activeStation === 'investigation'
          ? 'Digital Provenance & Critical Verification Console'
          : activeStation === 'stats'
            ? 'Verification Benchmark Analytics Tower'
            : null
      }
      onCloseStation={() => setActiveStation(null)}
      buildScene={(h) => {
        h.setWalkBounds({
          minX: -20.5,
          maxX: 20.5,
          minZ: -17.5,
          maxZ: 17.5,
          obstacles: [{ minX: -3.2, maxX: 3.2, minZ: -2.2, maxZ: 2.2 }],
        })

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(44, 38),
          new THREE.MeshStandardMaterial({
            map: makeTechFloorTexture('#38BDF8'),
            roughness: 0.24,
            metalness: 0.45,
          }),
        )
        floor.rotation.x = -Math.PI / 2
        h.scene.add(floor)

        const ceiling = new THREE.Mesh(
          new THREE.PlaneGeometry(44, 38),
          new THREE.MeshStandardMaterial({ color: 0x050b18, roughness: 0.85 }),
        )
        ceiling.rotation.x = Math.PI / 2
        ceiling.position.y = 8.2
        h.scene.add(ceiling)

        // Overhead Forensic Spotlight Trusses
        for (const z of [-10, 0, 10]) {
          const truss = new THREE.Mesh(new THREE.BoxGeometry(36, 0.35, 0.4), h.darkMetalMat)
          truss.position.set(0, 7.6, z)
          h.scene.add(truss)
        }

        const addWall = (w: number, ht: number, d: number, x: number, y: number, z: number) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, ht, d), h.wallMat)
          m.position.set(x, y, z)
          h.scene.add(m)
        }
        addWall(44, 8.2, 0.5, 0, 4.1, -18.5)
        addWall(19, 8.2, 0.5, -12, 4.1, 18.5)
        addWall(19, 8.2, 0.5, 12, 4.1, 18.5)
        addWall(0.5, 8.2, 15.5, -21.5, 4.1, -10.8)
        addWall(0.5, 8.2, 15.5, -21.5, 4.1, 10.8)
        addWall(0.5, 8.2, 15.5, 21.5, 4.1, -10.8)
        addWall(0.5, 8.2, 15.5, 21.5, 4.1, 10.8)

        const spotLight = new THREE.PointLight(0x38bdf8, 3.2, 42, 1.2)
        spotLight.position.set(0, 7.2, 0)
        h.scene.add(spotLight)

        CORRIDORS.forEach((c) => {
          h.addCorridorDoor({
            id: c.id,
            wingTag: 'CONNECTED LABORATORY',
            title: c.label,
            route: c.route,
            x: c.x,
            z: c.z,
            rotY: c.rotY,
            colorHex: c.colorHex,
          })
        })

        // Forensic Examination Table Centerpiece
        const deskGroup = new THREE.Group()
        const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.05, 3.2), h.darkMetalMat)
        base.position.y = 0.525
        const screenGlass = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.08, 2.8), h.glassMat)
        screenGlass.position.y = 1.09
        const scannerArch = new THREE.Mesh(
          new THREE.TorusGeometry(1.4, 0.05, 10, 32, Math.PI),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
        )
        scannerArch.position.set(0, 1.12, 0)
        const prism = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.42, 0),
          new THREE.MeshStandardMaterial({ color: 0xd4af63, emissive: 0x92400e, emissiveIntensity: 0.5 }),
        )
        prism.position.set(0, 1.9, 0)
        deskGroup.add(base, screenGlass, scannerArch, prism)
        h.scene.add(deskGroup)

        h.addInteractable({
          id: 'detective-desk',
          title: 'Forensic Evidence Examination Desk',
          subtitle: session ? `Active Dossier (${currentIndex + 1}/${session.question_count})` : 'Launch 5–8 Verification Cases',
          position: new THREE.Vector3(0, 1.6, 0),
          parent: deskGroup,
          hitGeo: new THREE.BoxGeometry(5.8, 3.0, 3.4),
          hitY: 1.5,
          onActivate: () => setActiveStation('investigation'),
        })

        // Huge Case Projection Wall
        const wallMon = h.addMonitorScreen({
          id: 'detective-wall-screen',
          title: 'Active Forensic Case & Profile Projection',
          subtitle: 'Click to Inspect & Submit Evidence Assessment',
          x: 0,
          y: 3.5,
          z: -16.8,
          width: 9.8,
          height: 4.8,
          screenOpts: {
            badge: 'HUMAN OR AI? PROVENANCE LAB',
            title: 'Provenance & Source Verification Workstation',
            subtitle: 'Click Desk or Screen to Begin Dossier',
            accentHex: '#38BDF8',
          },
          onActivate: () => setActiveStation('investigation'),
        })
        wallScreenUpdateRef.current = wallMon.update

        // East Statistics Benchmarks Screen Pillar
        const statsMon = h.addMonitorScreen({
          id: 'detective-stats-pillar',
          title: 'Lab Statistics & Dimension Benchmarks',
          subtitle: 'Live SQLite/PostgreSQL Telemetry',
          x: 15,
          y: 2.7,
          z: -4,
          rotY: -Math.PI / 3,
          width: 4.8,
          height: 3.1,
          screenOpts: {
            badge: 'LIVE DATABASE STATS',
            title: 'Critical Verification Benchmarks',
            subtitle: 'Loading session statistics...',
            accentHex: '#D4AF63',
          },
          onActivate: () => setActiveStation('stats'),
        })
        statsScreenUpdateRef.current = statsMon.update

        h.onAnimate((now, dt) => {
          prism.rotation.y += dt * 0.8
          prism.position.y = 1.9 + Math.sin(now * 0.0025) * 0.09
        })
      }}
      stationModalContent={
        activeStation && (
          <>
            {activeStation === 'investigation' && renderInvestigationWorkstation()}
            {activeStation === 'stats' && renderStatsPanel()}
          </>
        )
      }
    />
  )
}
