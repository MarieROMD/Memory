import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  ExternalLink,
  GitCompare,
  Headphones,
  Info,
  MessageSquare,
  Send,
  ShieldAlert,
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
import { makePlacardTexture } from '../three/museumTextures'
import type { AIStatus, ImpactAIResponse, KnowledgeArticle } from '../types/api'

const SUGGESTED_QUESTIONS = [
  'Why are automated AI detectors unreliable and how should we verify claims?',
  'How does HUMANITY 2046 design frugal and accountable AI?',
  'Why do modular Gravel bicycles achieve high repairability?',
  'How can we extend the lifespan of sports socks and cut microplastics?',
]

const UNCERTAINTY_BADGE: Record<ImpactAIResponse['uncertainty_level'], string> = {
  low: 'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/40',
  medium: 'bg-[#D4AF63]/15 text-[#D4AF63] border-[#D4AF63]/40',
  high: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
}

interface ConversationExchange {
  id: string
  question: string
  mode: 'standard' | 'simplified' | 'comparison'
  response: ImpactAIResponse
}

type ActiveStation = 'dialogue' | 'archive' | 'prompts' | null

const STATIONS: LabStationQuickJump[] = [
  { id: 'neural-core', label: 'AI Neural Core', x: 0, z: 6, yaw: 0, color: '#22D3EE' },
  { id: 'synthesis-wall', label: 'Synthesis Monitor Wall', x: 0, z: -10, yaw: 0, color: '#38BDF8' },
  { id: 'kb-vault', label: 'Audited Archive Rack', x: -13, z: -3, yaw: 1.0, color: '#10B981' },
  { id: 'prompt-kiosk', label: 'Suggested Prompts Kiosk', x: 13, z: -3, yaw: -1.0, color: '#D4AF63' },
]

const CORRIDORS: LabCorridorLink[] = [
  { id: 'door-detective', label: 'Human or AI? Lab', route: '/detective', x: 21, z: 0, rotY: -Math.PI / 2, colorHex: '#38BDF8' },
  { id: 'door-horizon', label: 'Horizon 2046 City', route: '/horizon-2046', x: -21, z: 0, rotY: Math.PI / 2, colorHex: '#D4AF63' },
  { id: 'door-main', label: 'Main 3D Rotunda', route: '/', x: 0, z: 18, rotY: Math.PI, colorHex: '#22D3EE' },
]

export function ImpactAIPage() {
  const { visitorCode, refreshPassport } = usePassport()
  const { playAudio } = useMuseumExperience()
  const roomMeta = MUSEUM_ROOMS.find((r) => r.id === 'impact-ai')!

  const [mode2D, setMode2D] = useState(false)
  const [activeStation, setActiveStation] = useState<ActiveStation>(null)

  const [status, setStatus] = useState<AIStatus | null>(null)
  const [articles, setArticles] = useState<KnowledgeArticle[]>([])
  const [question, setQuestion] = useState('')
  const [topicFilter, setTopicFilter] = useState('')
  const [mode, setMode] = useState<'standard' | 'simplified' | 'comparison'>('standard')
  const [compareTopic, setCompareTopic] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<ConversationExchange[]>([])
  const [showKB, setShowKB] = useState(false)

  const wallScreenUpdateRef = useRef<((opts: Parameters<typeof drawScreenCanvas>[1]) => void) | null>(null)
  const archiveScreenUpdateRef = useRef<((opts: Parameters<typeof drawScreenCanvas>[1]) => void) | null>(null)

  useEffect(() => {
    Promise.all([museumApi.getAIStatus(), museumApi.getKnowledgeBase()])
      .then(([st, kb]) => {
        setStatus(st)
        setArticles(kb.items)
      })
      .catch(() => {
        // Non-blocking
      })
  }, [])

  const activeExchange = history[0] ?? null

  useEffect(() => {
    wallScreenUpdateRef.current?.({
      badge: `IMPACT AI • ${status?.provider_mode?.toUpperCase() || 'ACTIVE'}`,
      title: activeExchange ? `Q: ${activeExchange.question}` : 'Frugal Verified Intelligence Core',
      subtitle: activeExchange
        ? `Uncertainty: ${activeExchange.response.uncertainty_level.toUpperCase()} • ${activeExchange.response.sources.length} Sources`
        : `${status?.knowledge_base_count ?? 0} Audited Dossiers Ready • Click to Ask`,
      accentHex: '#22D3EE',
      lines: activeExchange
        ? [
            activeExchange.response.simplified_summary || activeExchange.response.answer.slice(0, 220),
            `Uncertainties: ${activeExchange.response.uncertainty_explanation}`,
          ]
        : SUGGESTED_QUESTIONS.slice(0, 3),
    })

    archiveScreenUpdateRef.current?.({
      badge: 'AUDITED ARCHIVE VAULT',
      title: `${articles.length} Primary Museum Dossiers`,
      subtitle: 'Zero invented sources • Grounded epistemic retrieval',
      accentHex: '#10B981',
      lines: articles.slice(0, 4).map((a) => `• ${a.title} (${a.source_reference})`),
    })
  }, [status, articles, activeExchange])

  const submitQuestion = async (text: string) => {
    const trimmed = text.trim()
    if (trimmed.length < 3) return
    setLoading(true)
    setError(null)
    try {
      const conversationHistory = history.flatMap((turn) => [
        { role: 'user' as const, content: turn.question },
        { role: 'assistant' as const, content: turn.response.answer.slice(0, 400) },
      ])
      const res = await museumApi.askImpactAI({
        question: trimmed,
        topic_filter: topicFilter || undefined,
        visitor_code: visitorCode,
        mode,
        compare_topic: mode === 'comparison' ? compareTopic.trim() || undefined : undefined,
        conversation_history: conversationHistory.slice(-6),
      })
      setHistory((prev) => [
        {
          id: `${Date.now()}`,
          question: trimmed,
          mode,
          response: res,
        },
        ...prev,
      ])
      setQuestion('')
      if (visitorCode) {
        void refreshPassport()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach IMPACT AI service.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void submitQuestion(question)
  }

  const renderDialogueConsole = () => (
    <div className="space-y-6">
      {status && (
        <div className="px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
            <Bot className="w-4 h-4 text-cyan-300" />
            Provider Mode: <span className="font-mono text-emerald-300">{status.provider_mode}</span>
          </span>
          <span className="font-mono text-slate-400">
            {status.knowledge_base_count} verified dossiers • External Key:{' '}
            {status.external_api_key_configured ? 'configured' : 'local fallback active'}
          </span>
        </div>
      )}

      <div className="fh-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'standard', label: 'Scientific Synthesis' },
                { id: 'simplified', label: 'Simplified Explanation' },
                { id: 'comparison', label: 'Compare Innovations' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  mode === item.id
                    ? 'bg-[#22D3EE] text-[#050811] border-[#22D3EE]'
                    : 'bg-white/[0.04] text-slate-300 border-white/15 hover:text-white'
                }`}
              >
                {item.id === 'comparison' && <GitCompare className="w-3.5 h-3.5" />}
                {item.label}
              </button>
            ))}
          </div>

          {history.length > 0 && (
            <span className="font-mono text-xs text-slate-400">
              {history.length} turn{history.length > 1 ? 's' : ''} in session memory
            </span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask IMPACT AI (e.g., Why are AI detectors unreliable?)..."
              aria-label="Question for IMPACT AI"
              className="fh-input flex-1 px-4 py-3 text-sm"
            />
            {mode === 'comparison' && (
              <input
                type="text"
                value={compareTopic}
                onChange={(e) => setCompareTopic(e.target.value)}
                placeholder="Compare against (e.g., gravel bike vs textile)"
                aria-label="Comparison topic"
                className="fh-input sm:w-64 px-4 py-3 text-sm"
              />
            )}
            <select
              aria-label="Filter by topic"
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="fh-input px-3.5 py-3 text-sm"
            >
              <option value="">All Dossiers</option>
              <option value="responsible_ai">Responsible AI</option>
              <option value="media_literacy">Media Literacy</option>
              <option value="ecological_transition">Ecological Transition</option>
              <option value="circular_mobility">Circular Mobility</option>
              <option value="circular_sport">Circular Sport</option>
              <option value="inclusive_society">Inclusive Society</option>
              <option value="future_passport">Future Passport</option>
            </select>
            <button
              type="submit"
              disabled={loading || question.trim().length < 3}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#0E7490] to-[#22D3EE] text-[#050811] text-sm font-bold hover:opacity-95 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {loading ? 'Synthesizing...' : 'Ask Guide'}
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono text-slate-400">Suggested prompts:</span>
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setQuestion(q)
                void submitQuestion(q)
              }}
              className="text-xs px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/15 hover:border-cyan-400 text-slate-200 transition-colors text-left"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-rose-950/50 border border-rose-500/40 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {activeExchange && (
        <article className="fh-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h3 className="font-display font-bold text-xl text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-gold-300" /> Curated Response
              </h3>
              <p className="text-xs font-mono text-slate-400 mt-0.5">Query: &ldquo;{activeExchange.question}&rdquo;</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                  UNCERTAINTY_BADGE[activeExchange.response.uncertainty_level]
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Uncertainty: {activeExchange.response.uncertainty_level.toUpperCase()}
              </span>
              <span className="font-mono text-[11px] px-2.5 py-1 rounded-full bg-white/10 text-slate-300">
                {activeExchange.response.model_used}
              </span>
            </div>
          </div>

          {activeExchange.response.simplified_summary && (
            <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-400/30 space-y-1">
              <p className="font-mono text-[11px] uppercase font-bold text-cyan-300">Simplified Explanation</p>
              <p className="text-sm text-white leading-relaxed">{activeExchange.response.simplified_summary}</p>
            </div>
          )}

          <div className="whitespace-pre-line text-sm text-slate-100 leading-relaxed">
            {activeExchange.response.answer}
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-gold-500/10 border border-gold-400/30 space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase text-gold-300">
                <Info className="w-4 h-4" /> Epistemic Uncertainty
              </p>
              <p className="text-xs text-slate-200">{activeExchange.response.uncertainty_explanation}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase text-slate-300">
                <ShieldAlert className="w-4 h-4" /> System Limitations
              </p>
              <ul className="text-xs text-slate-400 space-y-1 list-disc list-inside">
                {activeExchange.response.limitations.map((lim) => (
                  <li key={lim}>{lim}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-sm font-display font-bold text-white flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-emerald-400" /> Cited Sources ({activeExchange.response.sources.length})
            </h4>
            {activeExchange.response.sources.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No verified archive matched sufficiently to cite.</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {activeExchange.response.sources.map((src) => (
                  <div key={src.source_reference} className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-400/25 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs text-white">{src.title}</span>
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-navy-950 text-emerald-300">
                        {Math.round(src.relevance_score * 100)}%
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300">
                      {src.source_name} — <span className="font-mono">{src.source_reference}</span>
                    </p>
                    {src.source_url && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-cyan-300 font-mono break-all">
                        <ExternalLink className="w-3 h-3 shrink-0" /> {src.source_url}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {((activeExchange.response.related_innovations?.length ?? 0) > 0 ||
            (activeExchange.response.recommended_exhibitions?.length ?? 0) > 0) && (
            <div className="grid md:grid-cols-2 gap-4">
              {activeExchange.response.related_innovations && activeExchange.response.related_innovations.length > 0 && (
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
                  <p className="font-mono text-[10px] uppercase text-emerald-300 font-bold">Related Innovations</p>
                  {activeExchange.response.related_innovations.map((inn) => (
                    <Link
                      key={inn.id}
                      to="/museum"
                      className="flex items-center justify-between text-xs p-2 rounded-lg bg-white/[0.04] hover:border-emerald-400 border border-transparent"
                    >
                      <span className="font-semibold text-white">{inn.title}</span>
                      <span className="font-mono text-slate-400">{inn.artifact_code}</span>
                    </Link>
                  ))}
                </div>
              )}
              {activeExchange.response.recommended_exhibitions && activeExchange.response.recommended_exhibitions.length > 0 && (
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
                  <p className="font-mono text-[10px] uppercase text-gold-300 font-bold">Recommended Exhibitions</p>
                  {activeExchange.response.recommended_exhibitions.map((ex) => (
                    <Link
                      key={ex.id}
                      to={`/museum?exhibition=${ex.id}`}
                      className="flex items-center justify-between text-xs p-2 rounded-lg bg-white/[0.04] hover:border-gold-400 border border-transparent"
                    >
                      <div>
                        <p className="font-semibold text-white">{ex.title}</p>
                        <p className="text-[10px] text-slate-400">{ex.location_wing}</p>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-gold-300" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-2">
            <h4 className="text-sm font-display font-bold text-white">Recommended Next Steps</h4>
            <ul className="space-y-1">
              {activeExchange.response.actionable_recommendations.map((rec) => (
                <li key={rec} className="flex items-start gap-2 text-xs text-slate-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        </article>
      )}

      {history.length > 1 && (
        <div className="space-y-2">
          <h4 className="font-display font-bold text-base text-white flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-cyan-300" /> Session Turn History
          </h4>
          {history.slice(1).map((item) => (
            <div key={item.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/10 space-y-1">
              <div className="flex justify-between text-xs font-mono text-gold-300">
                <span>{item.question}</span>
                <span>{item.response.uncertainty_level.toUpperCase()}</span>
              </div>
              <p className="text-xs text-slate-400 line-clamp-2">{item.response.answer}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )

  const renderArchivePanel = () => (
    <div className="space-y-4">
      <p className="text-xs text-slate-300">
        Inspect every audited primary knowledge dossier grounding IMPACT AI synthesis and epistemic citations.
      </p>
      <div className="grid md:grid-cols-2 gap-4">
        {articles.map((art) => (
          <div key={art.id} className="fh-card p-4 space-y-1.5">
            <span className="font-mono text-[11px] uppercase text-cyan-300 font-semibold">
              {art.topic} • {art.source_reference}
            </span>
            <h4 className="font-display font-bold text-white text-base">{art.title}</h4>
            <p className="text-xs text-slate-300 leading-relaxed">{art.content}</p>
          </div>
        ))}
      </div>
    </div>
  )

  if (mode2D) {
    return (
      <div className="space-y-8">
        <section className="museum-frame p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-[var(--fh-cyan)] font-bold">
              Rotunda • 2D Accessible View
            </span>
            <h1 className="text-3xl sm:text-4xl font-display font-bold text-[var(--fh-text)] mt-1">
              IMPACT AI — Verified Mediation
            </h1>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setMode2D(false)} className="btn-gold px-4 py-2 rounded-xl text-xs font-bold">
              Enter 3D AI Research Center
            </button>
            <button
              type="button"
              onClick={() => playAudio(roomMeta.audioTrack)}
              className="px-3.5 py-2 rounded-xl border border-[var(--fh-border-subtle)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Headphones className="w-4 h-4 text-[var(--fh-cyan)]" /> Audio
            </button>
          </div>
        </section>
        {renderDialogueConsole()}
        <section className="fh-panel p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl text-[var(--fh-text)]">Audited Knowledge Base</h2>
            <button
              type="button"
              onClick={() => setShowKB((v) => !v)}
              className="px-4 py-2 rounded-xl border border-[var(--fh-border)] text-xs font-semibold"
            >
              {showKB ? 'Close Dossiers' : `Open Archive (${articles.length})`}
            </button>
          </div>
          {showKB && renderArchivePanel()}
        </section>
        <RoomNavigator currentRoomId="impact-ai" />
      </div>
    )
  }

  return (
    <Lab3DViewport
      labCode="AI CENTER • IMPACT AI"
      labTitle="IMPACT AI Scientific Research Center"
      labSubtitle="3D Holographic Qubit Core, Audited Knowledge Vault Monoliths & Synthesis Monitors"
      accentColor="#22D3EE"
      audioTrack={roomMeta.audioTrack}
      spawnPos={[0, 1.7, 13.5]}
      spawnYaw={0}
      stations={STATIONS}
      corridorLinks={CORRIDORS}
      mapBounds={{ minX: -22, maxX: 22, minZ: -19, maxZ: 19 }}
      sceneDeps={[articles.length]}
      onSwitchTo2D={() => setMode2D(true)}
      activeStationTitle={
        activeStation === 'dialogue'
          ? 'IMPACT AI Scientific Dialogue & Comparison Console'
          : activeStation === 'archive'
            ? 'Audited Knowledge Base Server Vault'
            : activeStation === 'prompts'
              ? 'Research Prompts & Guided Queries'
              : null
      }
      onCloseStation={() => setActiveStation(null)}
      buildScene={(h) => {
        h.setWalkBounds({
          minX: -20.5,
          maxX: 20.5,
          minZ: -17.5,
          maxZ: 17.5,
          obstacles: [{ minX: -3.2, maxX: 3.2, minZ: -3.2, maxZ: 3.2 }],
        })

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(44, 38),
          new THREE.MeshStandardMaterial({
            map: makeTechFloorTexture('#22D3EE'),
            roughness: 0.2,
            metalness: 0.5,
            envMapIntensity: 1.0,
          }),
        )
        floor.rotation.x = -Math.PI / 2
        h.scene.add(floor)

        const ceiling = new THREE.Mesh(
          new THREE.PlaneGeometry(44, 38),
          new THREE.MeshStandardMaterial({ color: 0x040916, roughness: 0.85 }),
        )
        ceiling.rotation.x = Math.PI / 2
        ceiling.position.y = 8.4
        h.scene.add(ceiling)

        // Glowing ceiling halo
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(6.5, 0.14, 12, 48),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
        )
        halo.rotation.x = Math.PI / 2
        halo.position.y = 8.1
        h.scene.add(halo)

        const addWall = (w: number, ht: number, d: number, x: number, y: number, z: number) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, ht, d), h.wallMat)
          m.position.set(x, y, z)
          h.scene.add(m)
        }
        addWall(44, 8.4, 0.5, 0, 4.2, -18.5)
        addWall(19, 8.4, 0.5, -12, 4.2, 18.5)
        addWall(19, 8.4, 0.5, 12, 4.2, 18.5)
        addWall(0.5, 8.4, 15.5, -21.5, 4.2, -10.8)
        addWall(0.5, 8.4, 15.5, -21.5, 4.2, 10.8)
        addWall(0.5, 8.4, 15.5, 21.5, 4.2, -10.8)
        addWall(0.5, 8.4, 15.5, 21.5, 4.2, 10.8)

        const coreLight = new THREE.PointLight(0x22d3ee, 3.6, 44, 1.2)
        coreLight.position.set(0, 6.8, 0)
        h.scene.add(coreLight)

        CORRIDORS.forEach((c) => {
          h.addCorridorDoor({
            id: c.id,
            wingTag: 'CONNECTED RESEARCH WING',
            title: c.label,
            route: c.route,
            x: c.x,
            z: c.z,
            rotY: c.rotY,
            colorHex: c.colorHex,
          })
        })

        // Central AI Holographic Neural Core
        const coreGroup = new THREE.Group()
        const dais = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.3, 0.7, 32), h.darkMetalMat)
        dais.position.y = 0.35
        const ringBase = new THREE.Mesh(
          new THREE.TorusGeometry(2.8, 0.06, 12, 48),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
        )
        ringBase.rotation.x = Math.PI / 2
        ringBase.position.y = 0.72
        const coreCrystal = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.95, 1),
          new THREE.MeshStandardMaterial({
            color: 0x22d3ee,
            emissive: 0x0891b2,
            emissiveIntensity: 0.75,
            roughness: 0.15,
            metalness: 0.4,
          }),
        )
        coreCrystal.position.y = 2.6
        const gyro1 = new THREE.Mesh(
          new THREE.TorusGeometry(1.55, 0.05, 12, 40),
          new THREE.MeshBasicMaterial({ color: 0xd4af63 }),
        )
        gyro1.position.y = 2.6
        const gyro2 = new THREE.Mesh(
          new THREE.TorusGeometry(1.9, 0.04, 12, 40),
          new THREE.MeshBasicMaterial({ color: 0x10b981 }),
        )
        gyro2.position.y = 2.6
        coreGroup.add(dais, ringBase, coreCrystal, gyro1, gyro2)
        h.scene.add(coreGroup)

        h.addInteractable({
          id: 'ai-neural-core',
          title: 'IMPACT AI Neural Synthesis Core',
          subtitle: 'Open Dialogue Console, Comparisons & Cited Sources',
          position: new THREE.Vector3(0, 2.2, 0),
          parent: coreGroup,
          hitGeo: new THREE.CylinderGeometry(3.1, 3.1, 4.4, 20),
          hitY: 2.2,
          onActivate: () => setActiveStation('dialogue'),
        })

        // Curved North Synthesis Monitor
        const wallMon = h.addMonitorScreen({
          id: 'ai-wall-screen',
          title: 'Curated AI Response & Uncertainty Monitor',
          subtitle: 'Click to Compose New Scientific Query',
          x: 0,
          y: 3.4,
          z: -16.8,
          width: 9.6,
          height: 4.8,
          screenOpts: {
            badge: 'IMPACT AI SYNTHESIS DISPLAY',
            title: 'Verifiable Scientific Companion',
            subtitle: 'Awaiting Visitor Inquiry',
            accentHex: '#22D3EE',
          },
          onActivate: () => setActiveStation('dialogue'),
        })
        wallScreenUpdateRef.current = wallMon.update

        // West Audited Archive Server Vault
        const kbRack = new THREE.Group()
        kbRack.position.set(-15, 0, -5)
        kbRack.rotation.y = Math.PI / 3
        for (let r = -1; r <= 1; r++) {
          const rack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.2, 0.8), h.darkMetalMat)
          rack.position.set(r * 1.9, 2.1, 0)
          const ledStrip = new THREE.Mesh(
            new THREE.BoxGeometry(1.3, 0.14, 0.85),
            new THREE.MeshBasicMaterial({ color: 0x10b981 }),
          )
          ledStrip.position.set(r * 1.9, 3.5, 0)
          kbRack.add(rack, ledStrip)
        }
        h.scene.add(kbRack)

        const archMon = h.addMonitorScreen({
          id: 'ai-archive-rack',
          title: 'Audited Knowledge Base Server Vault',
          subtitle: `Inspect ${articles.length} Primary Curatorial Dossiers`,
          x: -14.2,
          y: 2.6,
          z: -3.2,
          rotY: Math.PI / 3,
          width: 4.4,
          height: 2.8,
          screenOpts: {
            badge: 'PRIMARY ARCHIVE VAULT',
            title: 'Museum Knowledge Dossiers',
            subtitle: 'Click to browse verified articles',
            accentHex: '#10B981',
          },
          onActivate: () => setActiveStation('archive'),
        })
        archiveScreenUpdateRef.current = archMon.update

        // East Quick Prompt Terminal
        const promptPed = new THREE.Group()
        promptPed.position.set(14.5, 0, -4)
        promptPed.rotation.y = -Math.PI / 3
        const desk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 1.4), h.darkMetalMat)
        desk.position.y = 0.6
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(3.2, 1.2),
          new THREE.MeshBasicMaterial({
            map: makePlacardTexture('PROMPT TERMINAL', 'Suggested Research Queries', '#D4AF63'),
            side: THREE.DoubleSide,
          }),
        )
        sign.position.set(0, 2.1, 0)
        promptPed.add(desk, sign)
        h.scene.add(promptPed)
        h.addInteractable({
          id: 'ai-prompt-kiosk',
          title: 'Research Prompts Kiosk',
          subtitle: 'Launch Verified Questions One-Click',
          position: new THREE.Vector3(14.5, 1.8, -4),
          parent: promptPed,
          hitGeo: new THREE.BoxGeometry(3.4, 3.0, 2.0),
          hitY: 1.5,
          onActivate: () => setActiveStation('prompts'),
        })

        h.onAnimate((now, dt) => {
          coreCrystal.rotation.y += dt * 0.65
          coreCrystal.position.y = 2.6 + Math.sin(now * 0.0022) * 0.14
          gyro1.rotation.x += dt * 0.75
          gyro1.rotation.y += dt * 0.35
          gyro2.rotation.z -= dt * 0.55
          gyro2.rotation.x += dt * 0.25
        })
      }}
      stationModalContent={
        activeStation && (
          <>
            {activeStation === 'dialogue' && renderDialogueConsole()}
            {activeStation === 'archive' && renderArchivePanel()}
            {activeStation === 'prompts' && (
              <div className="space-y-4">
                <p className="text-xs text-slate-300">
                  Select any curated scientific inquiry below to submit directly to IMPACT AI and view cited museum
                  dossiers:
                </p>
                <div className="grid gap-3">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        setQuestion(q)
                        setActiveStation('dialogue')
                        void submitQuestion(q)
                      }}
                      className="p-4 rounded-2xl bg-white/[0.04] border border-white/15 hover:border-cyan-400 text-left text-sm font-semibold text-white transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )
      }
    />
  )
}
