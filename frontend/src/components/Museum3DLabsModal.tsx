import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  Compass,
  Send,
  ShieldCheck,
  Sliders,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react'
import { museumApi } from '../services/api'
import { usePassport } from '../context/PassportContext'
import { useMuseumExperience } from '../context/MuseumExperienceContext'
import { Object3DInspector } from './Object3DInspector'
import type { InteractablePayload } from '../three/museumWorld'
import type {
  DetectiveAnswerOutcome,
  ImpactAIResponse,
  SportRecommendation,
  StartedDetectiveSession,
  TwinMetrics,
  TwinParameters,
} from '../types/api'

interface Museum3DLabsModalProps {
  payload: Exclude<InteractablePayload, { kind: 'innovation' }>
  onClose: () => void
  onRideElevator: () => void
}

export function Museum3DLabsModal({
  payload,
  onClose,
  onRideElevator,
}: Museum3DLabsModalProps) {
  const navigate = useNavigate()
  const { visitorCode, passport, createPassport, refreshPassport } = usePassport()
  const { setBookGuideOpen, pushNotification } = useMuseumExperience()

  // IMPACT AI state
  const [aiQuestion, setAiQuestion] = useState('')
  const [aiMode, setAiMode] = useState<'standard' | 'simplified'>('standard')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResponse, setAiResponse] = useState<ImpactAIResponse | null>(null)

  // Human or AI? state
  const [detSession, setDetSession] = useState<StartedDetectiveSession | null>(null)
  const [detIdx, setDetIdx] = useState(0)
  const [detSelected, setDetSelected] = useState<string | null>(null)
  const [detOutcome, setDetOutcome] = useState<DetectiveAnswerOutcome | null>(null)
  const [detLoading, setDetLoading] = useState(false)

  // Break the Barriers Contrast & Sprint state
  const [fgHex, setFgHex] = useState('#F5F2EA')
  const [bgHex, setBgHex] = useState('#0B1325')

  // Smart Sport Advisor state
  const [sportCategory, setSportCategory] = useState<'gravel_bicycle' | 'sports_socks'>(
    'gravel_bicycle',
  )
  const [sportHeight, setSportHeight] = useState(176)
  const [sportRecs, setSportRecs] = useState<SportRecommendation[]>([])
  const [sportLoading, setSportLoading] = useState(false)

  // Horizon / Future Twin state
  const [twinParams, setTwinParams] = useState<TwinParameters>({
    renewable_energy_pct: 75,
    water_circularity_pct: 68,
    urban_green_pct: 64,
    sustainable_mobility_pct: 72,
    circular_economy_pct: 70,
  })
  const [twinMetrics, setTwinMetrics] = useState<TwinMetrics | null>(null)

  // Time Capsule state
  const [capTitle, setCapTitle] = useState('')
  const [capMsg, setCapMsg] = useState('')
  const [capPublic, setCapPublic] = useState(false)
  const [capBusy, setCapBusy] = useState(false)

  useEffect(() => {
    if (payload.moduleId === 'horizon_2046' || payload.moduleId === 'future_twin' || payload.moduleId === 'eco_lab') {
      museumApi
        .simulateTwin(twinParams)
        .then((res) => setTwinMetrics(res.metrics))
        .catch(() => setTwinMetrics(null))
    }
  }, [payload.moduleId, twinParams])

  const handleAskAI = async (e: FormEvent) => {
    e.preventDefault()
    if (aiQuestion.trim().length < 3) return
    setAiLoading(true)
    try {
      const res = await museumApi.askImpactAI({
        question: aiQuestion.trim(),
        mode: aiMode,
        visitor_code: visitorCode,
      })
      setAiResponse(res)
      if (visitorCode) void refreshPassport()
    } finally {
      setAiLoading(false)
    }
  }

  const startDetective = async () => {
    setDetLoading(true)
    setDetOutcome(null)
    setDetSelected(null)
    setDetIdx(0)
    try {
      const s = await museumApi.startDetectiveSession({
        question_count: 5,
        visitor_code: visitorCode,
      })
      setDetSession(s)
    } finally {
      setDetLoading(false)
    }
  }

  const submitDetective = async () => {
    if (!detSession || !detSelected) return
    setDetLoading(true)
    try {
      const res = await museumApi.submitDetectiveAnswer(detSession.session_id, {
        question_id: detSession.questions[detIdx].id,
        selected_option_id: detSelected,
      })
      setDetOutcome(res)
      if (res.session_completed && visitorCode) void refreshPassport()
    } finally {
      setDetLoading(false)
    }
  }

  const runSportAdvisor = async () => {
    setSportLoading(true)
    try {
      const res = await museumApi.recommendSport({
        category: sportCategory,
        usage: sportCategory === 'gravel_bicycle' ? 'bikepacking' : 'long_distance_trail',
        skill_level: 'intermediate',
        size: sportCategory === 'gravel_bicycle' ? 'M' : '39-42',
        rider_height_cm: sportCategory === 'gravel_bicycle' ? sportHeight : null,
        priority: 'repairability',
        limit: 2,
        visitor_code: visitorCode,
      })
      setSportRecs(res.recommendations)
      if (visitorCode) void refreshPassport()
    } finally {
      setSportLoading(false)
    }
  }

  const sealCapsule = async (e: FormEvent) => {
    e.preventDefault()
    if (capTitle.trim().length < 3 || capMsg.trim().length < 10) return
    setCapBusy(true)
    try {
      let code = visitorCode
      if (!code) {
        const created = await createPassport('Explorer 2046')
        code = created?.visitor_code ?? null
      }
      await museumApi.createTimeCapsule({
        title: capTitle.trim(),
        message: capMsg.trim(),
        category: 'ecological_hope',
        author_alias: passport?.alias || '3D Explorer 2046',
        is_public: capPublic,
        consent_public_share: capPublic,
        visitor_code: code,
      })
      setCapTitle('')
      setCapMsg('')
      pushNotification({
        title: 'Time Capsule Sealed in 3D',
        detail: capPublic ? 'Shared to public archive (+25 pts)' : 'Saved privately (+25 pts)',
        tone: 'gold',
      })
      if (code) void refreshPassport()
    } finally {
      setCapBusy(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="3d-lab-modal-title"
      className="fixed inset-0 z-50 bg-[#050811]/82 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div className="fh-panel max-w-3xl w-full p-6 sm:p-8 max-h-[92vh] overflow-y-auto space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--fh-border-subtle)] pb-4">
          <div>
            <span
              className="font-mono text-xs font-bold uppercase"
              style={{ color: payload.accentColor }}
            >
              {payload.subtitle}
            </span>
            <h2
              id="3d-lab-modal-title"
              className="font-display font-bold text-3xl text-[var(--fh-text)] mt-1"
            >
              {payload.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close laboratory modal"
            className="p-2 rounded-xl bg-[var(--fh-surface-alt)] text-[var(--fh-text)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive 360° Rotatable & Zoomable 3D Model */}
        <Object3DInspector preset={payload.modelPreset} label={payload.title} />

        <p className="text-sm text-[var(--fh-text)] leading-relaxed">{payload.description}</p>

        {/* ELEVATOR ACTION */}
        {payload.moduleId === 'elevator' && (
          <div className="p-5 rounded-2xl bg-[#22D3EE]/10 border border-[#22D3EE]/40 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-[var(--fh-text)]">
              Ready to travel between <strong>Floor 1 (Galleries &amp; Labs)</strong> and{' '}
              <strong>Floor 2 (Horizon 2046 Sky-City &amp; Passport Hall)</strong>?
            </p>
            <button
              type="button"
              onClick={() => {
                onClose()
                onRideElevator()
              }}
              className="px-5 py-2.5 rounded-xl bg-[#22D3EE] text-[#050811] text-xs font-bold"
            >
              Activate Glass Sky-Elevator
            </button>
          </div>
        )}

        {/* IN-3D IMPACT AI LAB */}
        {(payload.moduleId === 'impact_ai' || payload.moduleId === 'welcome_2046') && (
          <div className="p-5 rounded-2xl bg-[var(--fh-surface-alt)] border border-[var(--fh-border)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-[var(--fh-cyan)] inline-flex items-center gap-1.5">
                <Bot className="w-4 h-4" /> IMPACT AI Live Console
              </span>
              <div className="flex gap-1.5">
                {(['standard', 'simplified'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setAiMode(m)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono ${
                      aiMode === m ? 'bg-[#22D3EE] text-[#050811] font-bold' : 'bg-[var(--fh-surface)] text-[var(--fh-muted)]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <form onSubmit={handleAskAI} className="flex gap-2">
              <input
                type="text"
                value={aiQuestion}
                onChange={(e) => setAiQuestion(e.target.value)}
                placeholder="Ask IMPACT AI (e.g., Why are AI detectors unreliable?)..."
                className="fh-input flex-1 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={aiLoading || aiQuestion.trim().length < 3}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#22D3EE] text-[#050811] text-xs font-bold disabled:opacity-45"
              >
                <Send className="w-3.5 h-3.5" /> {aiLoading ? '...' : 'Ask'}
              </button>
            </form>
            {aiResponse && (
              <div className="pt-2 border-t border-[var(--fh-border-subtle)] text-xs space-y-1.5">
                <p className="font-mono text-[10px] text-[var(--fh-gold)]">
                  Uncertainty: {aiResponse.uncertainty_level.toUpperCase()} •{' '}
                  {aiResponse.sources.length} cited source(s)
                </p>
                <p className="text-[var(--fh-text)] leading-relaxed">
                  {aiMode === 'simplified' && aiResponse.simplified_summary
                    ? aiResponse.simplified_summary
                    : aiResponse.answer}
                </p>
              </div>
            )}
          </div>
        )}

        {/* IN-3D HUMAN OR AI? INVESTIGATION */}
        {payload.moduleId === 'detective' && (
          <div className="p-5 rounded-2xl bg-[var(--fh-surface-alt)] border border-[var(--fh-border)] space-y-4">
            {!detSession ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-xs font-bold text-[#38BDF8]">
                    Live 5-Dossier Investigation
                  </p>
                  <p className="text-xs text-[var(--fh-muted)]">
                    Play a full Human or AI? session directly inside the 3D Evidence Lab.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={detLoading}
                  onClick={() => void startDetective()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#38BDF8] text-[#050811] text-xs font-bold"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {detLoading ? 'Opening...' : 'Start 5-Case Session'}
                </button>
              </div>
            ) : detOutcome?.session_completed && detOutcome.evaluation ? (
              <div className="space-y-2">
                <p className="font-display font-bold text-xl text-[var(--fh-emerald)]">
                  {detOutcome.evaluation.critical_thinking_profile} ({detOutcome.evaluation.accuracy_percentage}%)
                </p>
                <p className="text-xs text-[var(--fh-text)]">{detOutcome.evaluation.reasoned_summary}</p>
                <p className="text-[11px] text-[var(--fh-gold)]">{detOutcome.evaluation.limitations_notice}</p>
                <button
                  type="button"
                  onClick={() => void startDetective()}
                  className="px-3.5 py-2 rounded-xl bg-[#38BDF8] text-[#050811] text-xs font-bold"
                >
                  New Session
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <span className="font-mono text-[10px] text-[#38BDF8]">
                  Dossier {detIdx + 1} / {detSession.question_count}
                </span>
                <h3 className="font-display font-bold text-lg text-[var(--fh-text)]">
                  {detSession.questions[detIdx].title}
                </h3>
                <p className="text-xs text-[var(--fh-muted)]">
                  {detSession.questions[detIdx].prompt_context}
                </p>
                <div className="space-y-1.5">
                  {detSession.questions[detIdx].options.map((opt) => (
                    <button
                      key={opt.option_id}
                      type="button"
                      disabled={Boolean(detOutcome)}
                      onClick={() => setDetSelected(opt.option_id)}
                      className={`w-full text-left p-2.5 rounded-xl border text-xs ${
                        detSelected === opt.option_id
                          ? 'border-[#38BDF8] bg-[#38BDF8]/15'
                          : 'border-[var(--fh-border-subtle)] bg-[var(--fh-surface)]'
                      }`}
                    >
                      <strong className="font-mono uppercase text-[var(--fh-gold)] mr-1.5">
                        {opt.option_id}.
                      </strong>
                      {opt.label}
                    </button>
                  ))}
                </div>
                {!detOutcome ? (
                  <button
                    type="button"
                    disabled={!detSelected || detLoading}
                    onClick={() => void submitDetective()}
                    className="px-4 py-2 rounded-xl bg-[#38BDF8] text-[#050811] text-xs font-bold disabled:opacity-40"
                  >
                    Verify Choice
                  </button>
                ) : (
                  <div className="p-3 rounded-xl bg-[#10B981]/10 border border-[#10B981]/35 text-xs space-y-1">
                    <p className="font-semibold text-[var(--fh-emerald)]">{detOutcome.answer_record.feedback}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setDetOutcome(null)
                        setDetSelected(null)
                        setDetIdx((i) => i + 1)
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#D4AF63] text-[#050811] font-bold mt-1"
                    >
                      Next Case →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* IN-3D BREAK THE BARRIERS */}
        {payload.moduleId === 'barriers' && (
          <div className="p-5 rounded-2xl bg-[var(--fh-surface-alt)] border border-[var(--fh-border)] space-y-3">
            <p className="font-mono text-xs font-bold text-[var(--fh-emerald)]">
              In-3D Universal Contrast Experiment
            </p>
            <div className="grid sm:grid-cols-2 gap-3 items-center">
              <div className="space-y-2 text-xs">
                <label className="flex items-center justify-between">
                  <span>Text Color</span>
                  <input type="color" value={fgHex} onChange={(e) => setFgHex(e.target.value)} />
                </label>
                <label className="flex items-center justify-between">
                  <span>Background</span>
                  <input type="color" value={bgHex} onChange={(e) => setBgHex(e.target.value)} />
                </label>
              </div>
              <div
                className="p-4 rounded-xl border border-[var(--fh-border)] text-xs font-semibold"
                style={{ color: fgHex, backgroundColor: bgHex }}
              >
                Live Placard Legibility Preview — Accessible contrast empowers everyone.
              </div>
            </div>
          </div>
        )}

        {/* IN-3D SMART SPORT ADVISOR */}
        {payload.moduleId === 'sport_advisor' && (
          <div className="p-5 rounded-2xl bg-[var(--fh-surface-alt)] border border-[var(--fh-border)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-[#34D399] inline-flex items-center gap-1.5">
                <Wrench className="w-4 h-4" /> In-3D Circular Configurator
              </span>
              <div className="flex gap-2">
                {(['gravel_bicycle', 'sports_socks'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSportCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                      sportCategory === cat ? 'bg-[#10B981] text-[#050811]' : 'bg-[var(--fh-surface)]'
                    }`}
                  >
                    {cat === 'gravel_bicycle' ? 'Gravel Bike' : 'Merino Socks'}
                  </button>
                ))}
              </div>
            </div>
            {sportCategory === 'gravel_bicycle' && (
              <label className="block text-xs">
                Rider Height: <strong className="font-mono text-[var(--fh-cyan)]">{sportHeight} cm</strong>
                <input
                  type="range"
                  min={150}
                  max={200}
                  value={sportHeight}
                  onChange={(e) => setSportHeight(Number(e.target.value))}
                  className="w-full accent-[#10B981]"
                />
              </label>
            )}
            <button
              type="button"
              disabled={sportLoading}
              onClick={() => void runSportAdvisor()}
              className="px-4 py-2 rounded-xl bg-[#10B981] text-[#050811] text-xs font-bold"
            >
              {sportLoading ? 'Computing...' : 'Recommend Circular Gear'}
            </button>
            {sportRecs.length > 0 && (
              <div className="grid sm:grid-cols-2 gap-2.5 pt-2">
                {sportRecs.map((r) => (
                  <div key={r.product.id} className="p-3 rounded-xl bg-[var(--fh-surface)] border border-[var(--fh-border-subtle)] text-xs space-y-1">
                    <p className="font-bold text-[var(--fh-text)]">{r.product.name}</p>
                    <p className="font-mono text-[11px] text-[var(--fh-emerald)]">
                      Size {r.recommended_size} • Repair {r.product.repairability_score}/10 • {r.product.carbon_footprint_kg} kg CO2e
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* IN-3D HORIZON 2046 / FUTURE TWIN */}
        {(payload.moduleId === 'horizon_2046' ||
          payload.moduleId === 'future_twin' ||
          payload.moduleId === 'eco_lab') && (
          <div className="p-5 rounded-2xl bg-[var(--fh-surface-alt)] border border-[var(--fh-border)] space-y-3">
            <p className="font-mono text-xs font-bold text-[var(--fh-cyan)] inline-flex items-center gap-1.5">
              <Sliders className="w-4 h-4" /> Live 2046 City Simulator (Illustrative Model)
            </p>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <label>
                Renewables: <strong className="font-mono">{twinParams.renewable_energy_pct}%</strong>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={twinParams.renewable_energy_pct}
                  onChange={(e) =>
                    setTwinParams((p) => ({ ...p, renewable_energy_pct: Number(e.target.value) }))
                  }
                  className="w-full accent-[#22D3EE]"
                />
              </label>
              <label>
                Urban Canopy: <strong className="font-mono">{twinParams.urban_green_pct}%</strong>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={twinParams.urban_green_pct}
                  onChange={(e) =>
                    setTwinParams((p) => ({ ...p, urban_green_pct: Number(e.target.value) }))
                  }
                  className="w-full accent-[#10B981]"
                />
              </label>
            </div>
            {twinMetrics && (
              <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                <div className="p-2 rounded-lg bg-[var(--fh-surface)]">
                  <span className="block text-[10px] text-[var(--fh-muted)]">CO2 Cut</span>
                  <strong className="text-[var(--fh-emerald)]">
                    -{twinMetrics.environmental_indicators.co2_reduction_pct}%
                  </strong>
                </div>
                <div className="p-2 rounded-lg bg-[var(--fh-surface)]">
                  <span className="block text-[10px] text-[var(--fh-muted)]">Cooling</span>
                  <strong className="text-[var(--fh-cyan)]">
                    {twinMetrics.environmental_indicators.urban_heat_delta_c}°C
                  </strong>
                </div>
                <div className="p-2 rounded-lg bg-[var(--fh-surface)]">
                  <span className="block text-[10px] text-[var(--fh-muted)]">Resilience</span>
                  <strong className="text-[var(--fh-gold)]">
                    {twinMetrics.social_indicators.horizon_2046_resilience_score}/100
                  </strong>
                </div>
              </div>
            )}
          </div>
        )}

        {/* IN-3D PASSPORT & TIME CAPSULE */}
        {(payload.moduleId === 'passport' || payload.moduleId === 'time_capsule') && (
          <div className="p-5 rounded-2xl bg-[var(--fh-surface-alt)] border border-[var(--fh-border)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-[var(--fh-gold)] inline-flex items-center gap-1.5">
                <Award className="w-4 h-4" />
                {passport
                  ? `${passport.visitor_code} • ${passport.total_points} pts (${passport.rank_title})`
                  : 'Anonymous Pass Not Yet Issued'}
              </span>
              {!passport && (
                <button
                  type="button"
                  onClick={() => void createPassport('Explorer 2046')}
                  className="px-3 py-1 rounded-lg bg-[#D4AF63] text-[#050811] text-xs font-bold"
                >
                  Issue Pass
                </button>
              )}
            </div>

            <form onSubmit={sealCapsule} className="space-y-2.5 border-t border-[var(--fh-border-subtle)] pt-3">
              <p className="font-mono text-[11px] uppercase text-[var(--fh-emerald)] font-bold">
                Seal a 2046 Time Capsule
              </p>
              <input
                type="text"
                value={capTitle}
                onChange={(e) => setCapTitle(e.target.value)}
                placeholder="Capsule title..."
                className="fh-input w-full px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                value={capMsg}
                onChange={(e) => setCapMsg(e.target.value)}
                placeholder="Your message to humanity in 2046..."
                className="fh-input w-full px-3 py-2 text-xs"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs text-[var(--fh-muted)]">
                  <input
                    type="checkbox"
                    checked={capPublic}
                    onChange={(e) => setCapPublic(e.target.checked)}
                    className="accent-[#10B981]"
                  />
                  Voluntarily share publicly
                </label>
                <button
                  type="submit"
                  disabled={capBusy || capTitle.trim().length < 3 || capMsg.trim().length < 10}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#10B981] text-[#050811] text-xs font-bold disabled:opacity-45"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Seal (+25 pts)
                </button>
              </div>
            </form>
          </div>
        )}

        <ul className="space-y-1">
          {payload.highlights.map((h) => (
            <li key={h} className="flex items-center gap-2 text-xs text-[var(--fh-muted)]">
              <Sparkles className="w-3.5 h-3.5 text-[var(--fh-gold)] shrink-0" />
              <span>{h}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--fh-border-subtle)]">
          <button
            type="button"
            onClick={() => {
              onClose()
              setBookGuideOpen(true)
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--fh-surface-alt)] text-xs font-semibold text-[var(--fh-gold)]"
          >
            <BookOpen className="w-3.5 h-3.5" /> Open Book Guide
          </button>
          {payload.moduleId !== 'elevator' && (
            <button
              type="button"
              onClick={() => {
                onClose()
                navigate(payload.route)
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF63] to-[#E6C981] text-[#050811] text-xs font-bold"
            >
              <Compass className="w-3.5 h-3.5" /> Open Full Accessible Wing
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
