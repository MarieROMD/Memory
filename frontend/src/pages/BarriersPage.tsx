import { useCallback, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import {
  Award,
  CheckCircle2,
  Eye,
  Flame,
  Gamepad2,
  Headphones,
  Keyboard,
  Play,
  ShieldCheck,
  Timer,
  Trophy,
  Type,
  Volume2,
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
  AchievementDefinition,
  GameScore,
  UnlockedAchievement,
} from '../types/api'

interface BarrierCard {
  barrier: string
  category: string
  correctSolution: string
  solutions: string[]
}

const BARRIER_DECK: BarrierCard[] = [
  {
    barrier: 'Museum chart lacks alternative text for screen-reader visitors',
    category: 'Web Accessibility',
    correctSolution: 'Add descriptive alt attribute plus structured summary table',
    solutions: [
      'Add descriptive alt attribute plus structured summary table',
      'Increase border thickness only',
      'Convert page into a flat JPEG image',
      'Remove the chart without explanation',
    ],
  },
  {
    barrier: 'Gallery entrance accessible only via a steep staircase',
    category: 'Physical Architecture',
    correctSolution: 'Install a 5% gentle ramp with dual-height handrails',
    solutions: [
      'Install a 5% gentle ramp with dual-height handrails',
      'Paint the steps bright neon',
      'Place a sign saying Difficult Entrance',
      'Dim the hallway lights',
    ],
  },
  {
    barrier: 'Light gray body text on white background (contrast 1.9:1)',
    category: 'Visual Legibility',
    correctSolution: 'Raise contrast to WCAG 2.2 AA ≥ 4.5:1',
    solutions: [
      'Raise contrast to WCAG 2.2 AA ≥ 4.5:1',
      'Set thin italic font weight',
      'Add a fast blinking animation',
      'Shrink font size to 10px',
    ],
  },
  {
    barrier: 'Interactive kiosk operable only with a mouse hover',
    category: 'Keyboard Navigation',
    correctSolution: 'Ensure every control is keyboard-focusable (Tab / Enter)',
    solutions: [
      'Ensure every control is keyboard-focusable (Tab / Enter)',
      'Require faster double-clicking',
      'Disable the Escape key',
      'Hide focus outlines completely',
    ],
  },
  {
    barrier: 'Emergency alert relies purely on an audio siren in Wing D',
    category: 'Sensory Design',
    correctSolution: 'Pair clear visual strobe-safe signage with tactile alerts',
    solutions: [
      'Pair clear visual strobe-safe signage with tactile alerts',
      'Increase audio siren by 30 dB',
      'Broadcast technical jargon only',
      'Remove wall signage',
    ],
  },
  {
    barrier: 'Everyday gear sealed with proprietary screws',
    category: 'Right to Repair',
    correctSolution: 'Standardize hex fasteners and publish open repair manuals',
    solutions: [
      'Standardize hex fasteners and publish open repair manuals',
      'Bond bearings with permanent epoxy',
      'Require factory shipping for minor tuning',
      'Discontinue spare parts after 12 months',
    ],
  },
]

const BRICK_LABELS = [
  'Low Contrast',
  'Stairs Only',
  'No Alt-Text',
  'Keyboard Trap',
  'Glued Part',
  'Audio Only',
  'Opaque Jargon',
  'Flat PDF',
  'Narrow Door',
  'No Captions',
  'Flash Hazard',
  'Locked Bolt',
]

const GAME_DURATION = 30

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const num = parseInt(clean, 16)
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const transform = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * transform(r) + 0.7152 * transform(g) + 0.0722 * transform(b)
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(hexToRgb(fgHex))
  const l2 = relativeLuminance(hexToRgb(bgHex))
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100
}

type StationTab = 'arcade' | 'keyboard' | 'contrast' | 'typography'

const STATIONS: LabStationQuickJump[] = [
  { id: 'arcade', label: 'Barrier Arcade Cabinet', x: -12, z: 2, yaw: 0.75, color: '#D4AF63' },
  { id: 'keyboard', label: 'Keyboard Maze Console', x: 0, z: -10, yaw: 0, color: '#22D3EE' },
  { id: 'contrast', label: 'WCAG Luminance Wall', x: 13, z: 2, yaw: -0.75, color: '#10B981' },
  { id: 'typography', label: 'Typography & Audio Beacon', x: 0, z: 5.5, yaw: 0, color: '#34D399' },
]

const CORRIDORS: LabCorridorLink[] = [
  { id: 'door-detective', label: 'Human or AI? Lab', route: '/detective', x: -21, z: 0, rotY: Math.PI / 2, colorHex: '#38BDF8' },
  { id: 'door-sport', label: 'Smart Sport Lab', route: '/sport-advisor', x: 21, z: 0, rotY: -Math.PI / 2, colorHex: '#10B981' },
  { id: 'door-main', label: 'Main 3D Rotunda', route: '/', x: 0, z: 18, rotY: Math.PI, colorHex: '#D4AF63' },
]

export function BarriersPage() {
  const { visitorCode, passport, notifyUnlocked, refreshPassport, recordModuleActivity, createPassport } =
    usePassport()
  const { playAudio } = useMuseumExperience()
  const roomMeta = MUSEUM_ROOMS.find((r) => r.id === 'barriers')!

  const [mode2D, setMode2D] = useState(false)
  const [activeStation, setActiveStation] = useState<StationTab | null>(null)
  const [labTab, setLabTab] = useState<StationTab>('arcade')

  const [alias, setAlias] = useState(passport?.alias || 'Explorer-2046')
  const [installationMode, setInstallationMode] = useState<'brick_breaker' | 'accessible_sprint'>('brick_breaker')
  const [playing, setPlaying] = useState(false)
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION)
  const [cardIndex, setCardIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [barriersBroken, setBarriersBroken] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [combo, setCombo] = useState(0)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [lastResult, setLastResult] = useState<{
    points: number
    unlocked: UnlockedAchievement[]
    finalScore: number
    broken: number
  } | null>(null)
  const [leaderboard, setLeaderboard] = useState<GameScore[]>([])
  const [achievements, setAchievements] = useState<AchievementDefinition[]>([])

  // Keyboard Navigation Maze State
  const [kbStep, setKbStep] = useState(0)
  const [kbCompleted, setKbCompleted] = useState(false)

  // Contrast Lab State
  const [fgColor, setFgColor] = useState('#F5F2EA')
  const [bgColor, setBgColor] = useState('#0B1325')
  const [contrastRecorded, setContrastRecorded] = useState(false)

  // Typography & Screen Reader Lab State
  const [sampleSize, setSampleSize] = useState(16)
  const [sampleLeading, setSampleLeading] = useState(1.6)
  const [sampleTracking, setSampleTracking] = useState(0)
  const [srDemoText, setSrDemoText] = useState(
    'Button: "Activate tactile floor beacon" — role=button, aria-pressed=false',
  )

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const stateRef = useRef({ score: 0, barriersBroken: 0, attempts: 0 })
  stateRef.current = { score, barriersBroken, attempts }

  const contrastScreenUpdateRef = useRef<((opts: Parameters<typeof drawScreenCanvas>[1]) => void) | null>(null)
  const arcadeScreenUpdateRef = useRef<((opts: Parameters<typeof drawScreenCanvas>[1]) => void) | null>(null)

  const ratio = contrastRatio(fgColor, bgColor)
  const wcagGrade =
    ratio >= 7 ? 'AAA (Enhanced)' : ratio >= 4.5 ? 'AA (Compliant)' : ratio >= 3 ? 'AA Large Only' : 'Fail (< 3:1)'

  const loadMeta = useCallback(() => {
    Promise.all([museumApi.getLeaderboard({ page: 1, page_size: 8 }), museumApi.getAchievements()])
      .then(([lb, achs]) => {
        setLeaderboard(lb.items)
        setAchievements(achs)
      })
      .catch(() => {
        // Non-blocking
      })
  }, [])

  useEffect(() => {
    loadMeta()
  }, [loadMeta])

  // Sync live WCAG Contrast & Hall of Fame telemetry to 3D lab walls!
  useEffect(() => {
    contrastScreenUpdateRef.current?.({
      badge: `LIVE WCAG LUMINANCE • ${ratio} : 1`,
      title: 'Legible Heritage for Every Visitor',
      subtitle: `Grade: ${wcagGrade} • Click Wall to Adjust Palette`,
      accentHex: ratio >= 4.5 ? '#10B981' : '#F43F5E',
      bgHex: bgColor,
      fgHex: fgColor,
      lines: [
        'WCAG 2.2 AA requires ≥ 4.5:1 contrast for body text so visitors with low vision can read without glare.',
        `Active Foreground: ${fgColor} | Surface: ${bgColor}`,
      ],
    })

    arcadeScreenUpdateRef.current?.({
      badge: 'HALL OF FAME • ACCESSIBILITY ARCADE',
      title: `Top Challenger: ${leaderboard[0]?.player_alias || 'Explorer-2046'}`,
      subtitle: `${leaderboard.length} Recorded Runs • Click Cabinet to Play 30s Run`,
      accentHex: '#D4AF63',
      bars: leaderboard.slice(0, 4).map((e) => ({
        label: e.player_alias,
        valueLabel: `${e.score} pts (${e.barriers_broken}⚡)`,
        pct: Math.min(100, (e.score / Math.max(800, leaderboard[0]?.score || 800)) * 100),
        color: '#10B981',
      })),
    })
  }, [fgColor, bgColor, ratio, wcagGrade, leaderboard])

  const finishGame = useCallback(async () => {
    setPlaying(false)
    const { score: finalScore, barriersBroken: broken, attempts: totalAtt } = stateRef.current
    const accuracy = totalAtt > 0 ? Math.min(100, Math.round((broken / totalAtt) * 1000) / 10) : 100
    setSubmitting(true)
    try {
      const res = await museumApi.submitBarriersScore({
        player_alias: alias.trim() || 'Explorer',
        game_mode: installationMode === 'brick_breaker' ? 'inclusion_architect' : 'accessibility_sprint',
        score: finalScore,
        barriers_broken: broken,
        duration_seconds: Math.max(1, GAME_DURATION - timeLeft || GAME_DURATION),
        accuracy_rate: accuracy,
        visitor_code: visitorCode,
      })
      setLastResult({
        points: res.passport_points_awarded,
        unlocked: res.newly_unlocked_achievements,
        finalScore,
        broken,
      })
      notifyUnlocked(res.newly_unlocked_achievements)
      if (visitorCode) void refreshPassport()
      loadMeta()
    } catch {
      // Non-blocking
    } finally {
      setSubmitting(false)
    }
  }, [alias, installationMode, timeLeft, visitorCode, notifyUnlocked, refreshPassport, loadMeta])

  useEffect(() => {
    if (!playing) return
    if (timeLeft <= 0) {
      void finishGame()
      return
    }
    const timer = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [playing, timeLeft, finishGame])

  // Canvas Brick-Breaker loop
  const activeTab = mode2D ? labTab : activeStation
  useEffect(() => {
    if (!playing || installationMode !== 'brick_breaker' || activeTab !== 'arcade') return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const width = canvas.width
    const height = canvas.height
    const paddleW = 108
    const paddleH = 12
    let paddleX = (width - paddleW) / 2
    let ballX = width / 2
    let ballY = height - 44
    let dx = 3.2
    let dy = -3.4
    const ballR = 8

    const cols = 4
    const rows = 3
    const brickW = (width - 60) / cols
    const brickH = 30
    const bricks = Array.from({ length: rows * cols }, (_, idx) => ({
      x: 20 + (idx % cols) * (brickW + 6),
      y: 26 + Math.floor(idx / cols) * (brickH + 8),
      alive: true,
      label: BRICK_LABELS[idx % BRICK_LABELS.length],
    }))

    const keys = { left: false, right: false }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') keys.left = true
      if (e.key === 'ArrowRight') keys.right = true
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') keys.left = false
      if (e.key === 'ArrowRight') keys.right = false
    }
    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      const relX = ((e.clientX - rect.left) / rect.width) * width
      paddleX = Math.max(0, Math.min(width - paddleW, relX - paddleW / 2))
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    canvas.addEventListener('pointermove', onPointerMove)

    let rafId = 0
    let stopped = false

    const tick = () => {
      if (stopped) return
      if (keys.left) paddleX = Math.max(0, paddleX - 6)
      if (keys.right) paddleX = Math.min(width - paddleW, paddleX + 6)

      ballX += dx
      ballY += dy
      if (ballX + ballR > width || ballX - ballR < 0) dx = -dx
      if (ballY - ballR < 0) dy = -dy

      if (
        ballY + ballR >= height - 22 &&
        ballY + ballR <= height - 8 &&
        ballX >= paddleX &&
        ballX <= paddleX + paddleW &&
        dy > 0
      ) {
        const hitPos = (ballX - (paddleX + paddleW / 2)) / (paddleW / 2)
        dx = hitPos * 4.2
        dy = -Math.abs(dy)
      }

      if (ballY - ballR > height) {
        setAttempts((a) => a + 1)
        setCombo(0)
        ballX = paddleX + paddleW / 2
        ballY = height - 42
        dy = -3.4
      }

      for (const b of bricks) {
        if (!b.alive) continue
        if (
          ballX + ballR > b.x &&
          ballX - ballR < b.x + brickW &&
          ballY + ballR > b.y &&
          ballY - ballR < b.y + brickH
        ) {
          b.alive = false
          dy = -dy
          setAttempts((a) => a + 1)
          setBarriersBroken((prev) => prev + 1)
          setCombo((c) => {
            const next = c + 1
            setScore((s) => s + 110 + next * 20)
            return next
          })
          setFeedback(`Barrier dismantled: "${b.label}"`)
          break
        }
      }

      if (bricks.every((b) => !b.alive)) {
        bricks.forEach((b) => {
          b.alive = true
        })
      }

      ctx.fillStyle = '#050811'
      ctx.fillRect(0, 0, width, height)
      ctx.strokeStyle = '#253659'
      ctx.lineWidth = 2
      ctx.strokeRect(4, 4, width - 8, height - 8)

      for (const b of bricks) {
        if (!b.alive) continue
        ctx.fillStyle = '#111C33'
        ctx.fillRect(b.x, b.y, brickW, brickH)
        ctx.strokeStyle = '#D4AF63'
        ctx.lineWidth = 1.5
        ctx.strokeRect(b.x, b.y, brickW, brickH)
        ctx.fillStyle = '#F5F2EA'
        ctx.font = '600 10px "Plus Jakarta Sans", sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(b.label, b.x + brickW / 2, b.y + brickH / 2)
      }

      ctx.fillStyle = '#22D3EE'
      ctx.fillRect(paddleX, height - 20, paddleW, paddleH)

      ctx.beginPath()
      ctx.arc(ballX, ballY, ballR, 0, Math.PI * 2)
      ctx.fillStyle = '#D4AF63'
      ctx.fill()
      ctx.closePath()

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      stopped = true
      cancelAnimationFrame(rafId)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      canvas.removeEventListener('pointermove', onPointerMove)
    }
  }, [playing, installationMode, activeTab])

  const startGame = () => {
    setScore(0)
    setBarriersBroken(0)
    setAttempts(0)
    setCombo(0)
    setCardIndex(0)
    setTimeLeft(GAME_DURATION)
    setFeedback(null)
    setLastResult(null)
    setPlaying(true)
  }

  const currentCard = BARRIER_DECK[cardIndex % BARRIER_DECK.length]

  const handleChoice = (choice: string) => {
    if (!playing) return
    setAttempts((a) => a + 1)
    if (choice === currentCard.correctSolution) {
      const nextCombo = combo + 1
      const gained = 100 + nextCombo * 25
      setCombo(nextCombo)
      setBarriersBroken((b) => b + 1)
      setScore((s) => s + gained)
      setFeedback(`Barrier dismantled! +${gained} pts (Combo x${nextCombo})`)
    } else {
      setCombo(0)
      setFeedback(`Inclusive solution: "${currentCard.correctSolution}"`)
    }
    setCardIndex((i) => i + 1)
  }

  const completeAccessibilityChallenge = async (challengeId: string, title: string) => {
    if (!visitorCode) {
      await createPassport('Explorer 2046')
    }
    await recordModuleActivity({
      activity_type: 'accessibility_lab_challenge',
      module: 'barriers',
      reference_id: challengeId,
      title,
      points_earned: 25,
    })
  }

  const renderStationContent = (tab: StationTab) => (
    <div className="space-y-6">
      {tab === 'arcade' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-4">
            {!playing ? (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setInstallationMode('brick_breaker')}
                    className={`p-3.5 rounded-xl border text-left ${
                      installationMode === 'brick_breaker'
                        ? 'bg-[#D4AF63]/15 border-[#D4AF63]'
                        : 'bg-white/[0.04] border-white/15'
                    }`}
                  >
                    <p className="font-display font-bold text-base text-white">Barrier Brick-Breaker</p>
                    <p className="text-xs text-slate-300">Pointer / touch or ← → keys (30s)</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInstallationMode('accessible_sprint')}
                    className={`p-3.5 rounded-xl border text-left ${
                      installationMode === 'accessible_sprint'
                        ? 'bg-[#10B981]/15 border-[#10B981]'
                        : 'bg-white/[0.04] border-white/15'
                    }`}
                  >
                    <p className="font-display font-bold text-base text-white">WCAG Accessible Sprint</p>
                    <p className="text-xs text-slate-300">100% keyboard &amp; screen-reader quiz (30s)</p>
                  </button>
                </div>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-white">Leaderboard Alias</span>
                  <input
                    type="text"
                    value={alias}
                    onChange={(e) => setAlias(e.target.value)}
                    maxLength={40}
                    className="fh-input w-full px-3.5 py-2.5 text-sm"
                  />
                </label>

                {lastResult && (
                  <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-xs space-y-1">
                    <p className="font-bold text-white">
                      Recorded Score: {lastResult.finalScore} pts ({lastResult.broken} barriers dismantled)
                    </p>
                    {lastResult.points > 0 && (
                      <p className="text-emerald-300 font-semibold">
                        +{lastResult.points} points credited to your Future Passport!
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  disabled={submitting}
                  onClick={startGame}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#D4AF63] text-[#050811] font-bold text-sm"
                >
                  <Play className="w-4 h-4" />
                  {submitting ? 'Saving Score...' : 'Start 30s Run'}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white/[0.04] rounded-xl p-3 border border-white/10">
                  <span className="flex items-center gap-1.5 font-mono font-bold text-rose-400">
                    <Timer className="w-4 h-4" /> {timeLeft}s
                  </span>
                  <div className="flex items-center gap-3 text-xs font-mono font-bold">
                    <span className="text-emerald-300">{score} pts</span>
                    <span className="text-white">{barriersBroken} broken</span>
                    <span className="inline-flex items-center gap-1 text-gold-300">
                      <Flame className="w-3.5 h-3.5" /> x{combo}
                    </span>
                  </div>
                </div>

                {installationMode === 'brick_breaker' ? (
                  <div className="space-y-1.5">
                    <canvas
                      ref={canvasRef}
                      width={540}
                      height={300}
                      className="w-full rounded-xl border border-white/15 touch-none cursor-ew-resize"
                    />
                    <p className="text-[11px] font-mono text-slate-400">Move paddle with mouse, touch, or ← → keys.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="p-4 rounded-xl bg-white/[0.05] border border-white/15 space-y-1">
                      <span className="text-[10px] font-mono uppercase text-cyan-300 font-bold">
                        Barrier • {currentCard.category}
                      </span>
                      <p className="text-lg font-display font-bold text-white">{currentCard.barrier}</p>
                    </div>
                    <div className="grid gap-2">
                      {currentCard.solutions.map((sol) => (
                        <button
                          key={sol}
                          type="button"
                          onClick={() => handleChoice(sol)}
                          className="fh-card w-full text-left p-3 text-xs sm:text-sm text-white hover:border-emerald-400"
                        >
                          {sol}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {feedback && (
                  <p aria-live="polite" className="text-xs font-semibold text-emerald-300">
                    {feedback}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 fh-card p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <h4 className="font-display font-bold text-lg text-white flex items-center gap-2">
                <Trophy className="w-4 h-4 text-gold-300" /> Hall of Fame
              </h4>
              <span className="text-xs font-mono text-slate-400">Top {leaderboard.length}</span>
            </div>
            <div className="divide-y divide-white/10">
              {leaderboard.map((entry, idx) => (
                <div key={entry.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 rounded bg-white/10 font-mono font-bold flex items-center justify-center text-gold-300">
                      {idx + 1}
                    </span>
                    <div className="truncate">
                      <p className="font-semibold text-white truncate">{entry.player_alias}</p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        {entry.barriers_broken} broken • {entry.accuracy_rate}%
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-emerald-300">{entry.score}</span>
                </div>
              ))}
            </div>

            {achievements.length > 0 && (
              <div className="pt-3 border-t border-white/10 space-y-2">
                <p className="font-mono text-[10px] uppercase text-gold-300 font-bold flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" /> Badges ({achievements.length})
                </p>
                <div className="grid gap-1.5 max-h-40 overflow-y-auto">
                  {achievements.slice(0, 4).map((ach) => (
                    <div key={ach.id} className="p-2 rounded-lg bg-white/[0.03] border border-white/10 text-[11px]">
                      <span className="font-semibold text-white flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3 text-emerald-400" /> {ach.title} (+{ach.points_reward} pts)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'keyboard' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-xl font-display font-bold text-white">Navigate Without a Mouse (Tab &amp; Enter)</h4>
              <p className="text-xs text-slate-300 mt-0.5">Activate checkpoints 1 → 2 → 3 → 4 in sequence.</p>
            </div>
            {kbCompleted && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-xs font-bold text-emerald-300">
                <CheckCircle2 className="w-4 h-4" /> Keyboard Flow Verified (+25 pts)
              </span>
            )}
          </div>
          <div className="grid sm:grid-cols-4 gap-3">
            {[
              { idx: 0, label: '01 • Skip Link Focus', hint: 'Press Enter here first' },
              { idx: 1, label: '02 • Semantic Landmark', hint: 'Tab to main region' },
              { idx: 2, label: '03 • Visible Focus Ring', hint: 'Confirm focus ring' },
              { idx: 3, label: '04 • Escape Trap Free', hint: 'Complete flow' },
            ].map((node) => {
              const unlocked = kbStep > node.idx
              const isNext = kbStep === node.idx
              return (
                <button
                  key={node.idx}
                  type="button"
                  onClick={() => {
                    if (isNext) {
                      const next = node.idx + 1
                      setKbStep(next)
                      if (next === 4 && !kbCompleted) {
                        setKbCompleted(true)
                        void completeAccessibilityChallenge('kb-maze', 'Completed Keyboard Navigation Maze')
                      }
                    }
                  }}
                  className={`p-4 rounded-2xl border text-left transition-all ${
                    unlocked
                      ? 'bg-emerald-500/15 border-emerald-400'
                      : isNext
                        ? 'bg-cyan-500/15 border-cyan-400 ring-2 ring-cyan-400/40'
                        : 'bg-white/[0.03] border-white/10 opacity-60'
                  }`}
                >
                  <p className="font-mono text-xs font-bold text-gold-300">{node.label}</p>
                  <p className="text-xs text-slate-300 mt-1">{node.hint}</p>
                  <p className="text-[11px] font-mono mt-2 text-white">
                    {unlocked ? 'Cleared ✓' : isNext ? 'Active Target →' : 'Locked'}
                  </p>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {tab === 'contrast' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xl font-display font-bold text-white">Live WCAG 2.2 Contrast Experiment</h4>
            <span
              className={`px-3 py-1 rounded-full font-mono text-xs font-bold border ${
                ratio >= 4.5
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                  : 'bg-rose-500/15 border-rose-400/40 text-rose-300'
              }`}
            >
              {ratio} : 1 — {wcagGrade}
            </span>
          </div>
          <div className="grid md:grid-cols-2 gap-5 items-center">
            <div className="space-y-3">
              <label className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.04] border border-white/10">
                <span className="text-xs font-semibold text-white">Foreground Text Color</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-slate-300">{fgColor}</span>
                  <input type="color" value={fgColor} onChange={(e) => setFgColor(e.target.value)} className="w-9 h-7 cursor-pointer" />
                </div>
              </label>
              <label className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.04] border border-white/10">
                <span className="text-xs font-semibold text-white">Background Surface Color</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-slate-300">{bgColor}</span>
                  <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="w-9 h-7 cursor-pointer" />
                </div>
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFgColor('#9CA3AF')
                    setBgColor('#FFFFFF')
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/15 text-xs text-slate-200"
                >
                  Load Low-Contrast Trap
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFgColor('#F5F2EA')
                    setBgColor('#0B1325')
                    if (!contrastRecorded) {
                      setContrastRecorded(true)
                      void completeAccessibilityChallenge('contrast-lab', 'Verified WCAG AA/AAA Contrast')
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-xs text-emerald-300 font-semibold"
                >
                  Apply Future Heritage AAA
                </button>
              </div>
            </div>

            <div className="p-6 rounded-2xl border border-white/20 space-y-2" style={{ backgroundColor: bgColor, color: fgColor }}>
              <p className="font-mono text-[10px] uppercase tracking-widest opacity-85">Live 3D Wall Placard Sync</p>
              <h5 className="font-display text-2xl font-bold">Legible Heritage for Every Visitor</h5>
              <p className="text-xs leading-relaxed">
                Normal body text requires at least 4.5:1 contrast under WCAG 2.2 AA. Notice the physical 3D wall screen
                in this lab updates live!
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'typography' && (
        <div className="grid md:grid-cols-2 gap-5">
          <div className="space-y-3 fh-card p-4">
            <label className="block space-y-1">
              <span className="text-xs font-mono text-slate-300">Font Size: {sampleSize}px</span>
              <input type="range" min={12} max={24} value={sampleSize} onChange={(e) => setSampleSize(Number(e.target.value))} className="w-full accent-cyan-400" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-mono text-slate-300">Line Height: {sampleLeading}</span>
              <input type="range" min={1.1} max={2.1} step={0.1} value={sampleLeading} onChange={(e) => setSampleLeading(Number(e.target.value))} className="w-full accent-emerald-400" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-mono text-slate-300">Letter Spacing: {sampleTracking}em</span>
              <input type="range" min={0} max={0.12} step={0.01} value={sampleTracking} onChange={(e) => setSampleTracking(Number(e.target.value))} className="w-full accent-gold-400" />
            </label>
            <div
              className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-white"
              style={{ fontSize: `${sampleSize}px`, lineHeight: sampleLeading, letterSpacing: `${sampleTracking}em` }}
            >
              Generous line-height (1.5+) and clear letter spacing reduce visual crowding for dyslexic and fatigued readers.
            </div>
          </div>

          <div className="space-y-3 fh-card p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Volume2 className="w-4 h-4 text-cyan-300" /> Screen-Reader Announcement Simulator
            </div>
            <button
              type="button"
              onClick={() => setSrDemoText('Good: button "Save Rhône Gravel Bike to Favorites" — aria-pressed="true"')}
              className="w-full text-left px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-xs font-semibold text-white"
            >
              Inspect Accessible Icon Button (with aria-label)
            </button>
            <button
              type="button"
              onClick={() => setSrDemoText('Barrier: "unlabeled button" — screen reader cannot announce its purpose!')}
              className="w-full text-left px-3.5 py-2 rounded-xl bg-rose-500/15 border border-rose-400/40 text-xs font-semibold text-white"
            >
              Inspect Unlabeled Icon Trap
            </button>
            <div aria-live="polite" className="p-3.5 rounded-xl bg-navy-950 border border-cyan-400/40 font-mono text-xs text-cyan-300">
              {srDemoText}
            </div>
          </div>
        </div>
      )}
    </div>
  )

  if (mode2D) {
    return (
      <div className="space-y-8">
        <section className="museum-frame p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-[var(--fh-emerald)] font-bold">
              Lab IV • 2D Accessible View
            </span>
            <h1 className="text-3xl font-display font-bold text-[var(--fh-text)]">Break the Barriers Lab</h1>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setMode2D(false)} className="btn-gold px-4 py-2 rounded-xl text-xs font-bold">
              Return to 3D Accessibility Center
            </button>
            <button type="button" onClick={() => playAudio(roomMeta.audioTrack)} className="px-3.5 py-2 rounded-xl border border-[var(--fh-border)] text-xs font-semibold flex items-center gap-1.5">
              <Headphones className="w-4 h-4 text-[var(--fh-cyan)]" /> Brief
            </button>
          </div>
        </section>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'arcade', label: 'Arcade & Sprint', icon: Gamepad2 },
              { id: 'keyboard', label: 'Keyboard Maze', icon: Keyboard },
              { id: 'contrast', label: 'Contrast Experiment', icon: Eye },
              { id: 'typography', label: 'Typography & Screen Reader', icon: Type },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setLabTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border ${
                labTab === id ? 'bg-[#22D3EE] text-[#050811] border-[#22D3EE]' : 'border-[var(--fh-border-subtle)]'
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>
        <section className="museum-frame p-6 sm:p-8">{renderStationContent(labTab)}</section>
        <RoomNavigator currentRoomId="barriers" />
      </div>
    )
  }

  return (
    <Lab3DViewport
      labCode="LAB IV • UNIVERSAL DESIGN"
      labTitle="Break the Barriers Innovation Center"
      labSubtitle="3D Universal Access Ramp Architecture, Live WCAG Luminance Wall, Keyboard Maze & Arcade Cabinet"
      accentColor="#10B981"
      audioTrack={roomMeta.audioTrack}
      spawnPos={[0, 1.7, 13]}
      spawnYaw={0}
      stations={STATIONS}
      corridorLinks={CORRIDORS}
      mapBounds={{ minX: -22, maxX: 22, minZ: -19, maxZ: 19 }}
      sceneDeps={[leaderboard.length]}
      onSwitchTo2D={() => setMode2D(true)}
      activeStationTitle={
        activeStation === 'arcade'
          ? 'Accessibility Arcade & Hall of Fame'
          : activeStation === 'keyboard'
            ? 'Keyboard Navigation Maze Challenge'
            : activeStation === 'contrast'
              ? 'Live WCAG 2.2 Contrast Laboratory'
              : activeStation === 'typography'
                ? 'Typography & Screen-Reader Beacon'
                : null
      }
      onCloseStation={() => setActiveStation(null)}
      buildScene={(h) => {
        h.setWalkBounds({
          minX: -20.5,
          maxX: 20.5,
          minZ: -17.5,
          maxZ: 17.5,
          obstacles: [{ minX: -14.8, maxX: -10.8, minZ: -5.2, maxZ: -1.8 }],
        })

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(44, 38),
          new THREE.MeshStandardMaterial({
            map: makeTechFloorTexture('#10B981'),
            roughness: 0.25,
            metalness: 0.38,
          }),
        )
        floor.rotation.x = -Math.PI / 2
        h.scene.add(floor)

        // Tactile high-contrast floor guidance strips connecting all 4 inclusive stations
        const stripMat = new THREE.MeshBasicMaterial({ color: 0xd4af63 })
        const nsStrip = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 22), stripMat)
        nsStrip.rotation.x = -Math.PI / 2
        nsStrip.position.set(0, 0.02, -2)
        const ewStrip = new THREE.Mesh(new THREE.PlaneGeometry(24, 0.45), stripMat)
        ewStrip.rotation.x = -Math.PI / 2
        ewStrip.position.set(0, 0.02, -3.5)
        h.scene.add(nsStrip, ewStrip)

        // Architectural 5% Universal Access Gentle Ramp showcase monument inside the center-right bay
        const rampGroup = new THREE.Group()
        rampGroup.position.set(-6, 0, 7)
        const rampDeck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 6.2), h.darkMetalMat)
        rampDeck.position.set(0, 0.4, 0)
        rampDeck.rotation.x = -0.11
        const railL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 6.2), h.trimMat)
        railL.position.set(-1.25, 1.25, 0)
        railL.rotation.x = -0.11
        const railR = railL.clone()
        railR.position.x = 1.25
        rampGroup.add(rampDeck, railL, railR)
        h.scene.add(rampGroup)

        const ceiling = new THREE.Mesh(
          new THREE.PlaneGeometry(44, 38),
          new THREE.MeshStandardMaterial({ color: 0x060d1b, roughness: 0.85 }),
        )
        ceiling.rotation.x = Math.PI / 2
        ceiling.position.y = 8.2
        h.scene.add(ceiling)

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

        const light = new THREE.PointLight(0x10b981, 3.0, 44, 1.2)
        light.position.set(0, 7.2, 0)
        h.scene.add(light)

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

        // 1. Arcade Cabinet (West bay)
        const cabinet = new THREE.Group()
        cabinet.position.set(-13, 0, -3.5)
        cabinet.rotation.y = Math.PI / 3
        const cabBody = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 1.8), h.darkMetalMat)
        cabBody.position.y = 1.7
        const cabTop = new THREE.Mesh(
          new THREE.TorusGeometry(0.7, 0.08, 10, 28),
          new THREE.MeshBasicMaterial({ color: 0xd4af63 }),
        )
        cabTop.position.set(0, 3.9, 0)
        cabinet.add(cabBody, cabTop)
        h.scene.add(cabinet)

        const arcadeMon = h.addMonitorScreen({
          id: 'barriers-arcade-cab',
          title: 'Accessibility Arcade & Sprint Cabinet',
          subtitle: 'Play 30s Brick-Breaker or WCAG Sprint + Hall of Fame',
          x: -12.3,
          y: 2.3,
          z: -2.4,
          rotY: Math.PI / 3,
          width: 3.4,
          height: 2.3,
          screenOpts: {
            badge: 'HALL OF FAME ARCADE',
            title: 'Break the Barriers Challenge',
            subtitle: 'Click Cabinet to Start Run',
            accentHex: '#D4AF63',
          },
          onActivate: () => setActiveStation('arcade'),
        })
        arcadeScreenUpdateRef.current = arcadeMon.update

        // 2. North Keyboard Maze Wall Terminal
        h.addMonitorScreen({
          id: 'barriers-kb-maze',
          title: 'Keyboard-Only Navigation Maze',
          subtitle: 'Tab + Enter Accessibility Flow Challenge',
          x: 0,
          y: 3.2,
          z: -16.8,
          width: 7.4,
          height: 4.0,
          screenOpts: {
            badge: 'KEYBOARD ACCESSIBILITY MAZE',
            title: 'Zero-Mouse Tab & Enter Verification Sequence',
            subtitle: '4 Landmarks • Visible Focus Rings • Escape-Trap Free',
            accentHex: '#22D3EE',
            lines: [
              '01 Skip Link Focus → 02 Semantic Landmark → 03 Focus Ring → 04 Trap-Free Escape',
              'Click console to run interactive keyboard flow & claim Passport XP.',
            ],
          },
          onActivate: () => setActiveStation('keyboard'),
        })

        // 3. East Live WCAG Luminance Contrast Wall
        const contrastMon = h.addMonitorScreen({
          id: 'barriers-contrast-wall',
          title: 'Live WCAG 2.2 Luminance Contrast Wall',
          subtitle: 'Real-Time Color & AAA/AA Ratio Experiment',
          x: 14.5,
          y: 3.1,
          z: -3,
          rotY: -Math.PI / 3,
          width: 5.8,
          height: 3.6,
          screenOpts: {
            badge: 'WCAG 2.2 LUMINANCE WALL',
            title: 'Legible Heritage for Every Visitor',
            subtitle: 'Click Wall to Adjust Foreground / Background',
            accentHex: '#10B981',
          },
          onActivate: () => setActiveStation('contrast'),
        })
        contrastScreenUpdateRef.current = contrastMon.update

        // 4. Center Typography & Screen-Reader Beacon
        const beacon = new THREE.Group()
        beacon.position.set(0, 0, 0)
        const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 1.1, 18), h.darkMetalMat)
        base.position.y = 0.55
        const orb = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.45, 0),
          new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.65 }),
        )
        orb.position.y = 1.8
        beacon.add(base, orb)
        h.scene.add(beacon)
        h.addInteractable({
          id: 'barriers-typo-beacon',
          title: 'Typography & Screen-Reader Simulator',
          subtitle: 'Adjust Dyslexia Spacing & Inspect ARIA Roles',
          position: new THREE.Vector3(0, 1.5, 0),
          parent: beacon,
          hitGeo: new THREE.CylinderGeometry(1.4, 1.4, 2.8, 12),
          hitY: 1.4,
          onActivate: () => setActiveStation('typography'),
        })

        h.onAnimate((now, dt) => {
          orb.rotation.y += dt * 0.7
          orb.position.y = 1.8 + Math.sin(now * 0.0024) * 0.08
          cabTop.rotation.y += dt * 0.5
        })
      }}
      stationModalContent={activeStation && renderStationContent(activeStation)}
    />
  )
}
