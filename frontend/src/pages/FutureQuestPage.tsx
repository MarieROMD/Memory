import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Headphones,
  Lock,
  Sparkles,
  Trophy,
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
import type { QuestMission } from '../types/api'

type ActiveStation = { slug: string } | 'all' | null

const STATIONS: LabStationQuickJump[] = [
  { id: 'quest-board', label: 'Expedition Hologram Desk', x: 0, z: 5.5, yaw: 0, color: '#D4AF63' },
  { id: 'xp-wall', label: 'Mission Progress Wall', x: 0, z: -10.5, yaw: 0, color: '#10B981' },
]

const CORRIDORS: LabCorridorLink[] = [
  { id: 'door-constellation', label: 'Knowledge Constellation', route: '/constellation', x: -21, z: 0, rotY: Math.PI / 2, colorHex: '#22D3EE' },
  { id: 'door-passport', label: 'Future Passport Hall', route: '/passport', x: 21, z: 0, rotY: -Math.PI / 2, colorHex: '#D4AF63' },
  { id: 'door-main', label: 'Main 3D Rotunda', route: '/', x: 0, z: 18, rotY: Math.PI, colorHex: '#10B981' },
]

export function FutureQuestPage() {
  const { visitorCode, createPassport, refreshPassport } = usePassport()
  const { playAudio, pushNotification } = useMuseumExperience()
  const roomMeta = MUSEUM_ROOMS.find((r) => r.id === 'future-quest')!

  const [mode2D, setMode2D] = useState(false)
  const [activeStation, setActiveStation] = useState<ActiveStation>(null)

  const [missions, setMissions] = useState<QuestMission[]>([])
  const [totalXp, setTotalXp] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({})
  const [feedbackBySlug, setFeedbackBySlug] = useState<Record<string, { correct: boolean; text: string }>>({})
  const [busy, setBusy] = useState(false)

  const wallUpdateRef = useRef<((opts: Parameters<typeof drawScreenCanvas>[1]) => void) | null>(null)

  const loadMissions = useCallback(() => {
    museumApi
      .getQuestMissions(visitorCode)
      .then((res) => {
        setMissions(res.missions)
        setTotalXp(res.total_quest_xp)
      })
      .catch(() => {
        // Non-blocking
      })
  }, [visitorCode])

  useEffect(() => {
    loadMissions()
  }, [loadMissions])

  const completedCount = missions.filter((m) => m.progress.completed).length

  useEffect(() => {
    wallUpdateRef.current?.({
      badge: 'FUTURE QUEST • EXPEDITION ROTUNDA',
      title: `Quest XP: ${totalXp} XP • ${completedCount}/${missions.length} Completed`,
      subtitle: 'Approach Mission Pylons or Central Hologram Desk to Accept Challenges',
      accentHex: '#10B981',
      bars: missions.map((m) => {
        const pct = Math.round(((m.progress.completed_step_ids.length + (m.progress.puzzle_solved ? 1 : 0)) / (m.steps.length + 1)) * 100)
        return {
          label: m.title,
          valueLabel: `${pct}% (${m.xp_reward} XP)`,
          pct,
          color: m.progress.completed ? '#10B981' : '#D4AF63',
        }
      }),
    })
  }, [missions, totalXp, completedCount])

  const ensureVisitor = async (): Promise<string | null> => {
    if (visitorCode) return visitorCode
    const created = await createPassport('Quest Explorer')
    return created?.visitor_code ?? null
  }

  const handleCompleteStep = async (missionSlug: string, stepId: string) => {
    setBusy(true)
    try {
      const code = await ensureVisitor()
      if (!code) return
      const res = await museumApi.updateQuestProgress(missionSlug, {
        visitor_code: code,
        complete_step_id: stepId,
      })
      if (res.xp_delta > 0) {
        pushNotification({ title: `Quest XP +${res.xp_delta}`, detail: 'Exploration checkpoint logged!', tone: 'emerald' })
      }
      loadMissions()
      void refreshPassport()
    } finally {
      setBusy(false)
    }
  }

  const handleSolvePuzzle = async (missionSlug: string) => {
    const chosen = selectedAnswers[missionSlug]
    if (!chosen) return
    setBusy(true)
    try {
      const code = await ensureVisitor()
      if (!code) return
      const res = await museumApi.updateQuestProgress(missionSlug, {
        visitor_code: code,
        puzzle_option_id: chosen,
      })
      if (res.puzzle_feedback) {
        setFeedbackBySlug((prev) => ({
          ...prev,
          [missionSlug]: { correct: Boolean(res.puzzle_correct), text: res.puzzle_feedback! },
        }))
      }
      if (res.completed) {
        pushNotification({ title: 'Mission Complete!', detail: `Earned full XP (${res.xp_earned} XP)`, tone: 'gold' })
      }
      loadMissions()
      void refreshPassport()
    } finally {
      setBusy(false)
    }
  }

  const renderMissionsConsole = (filterSlug?: string) => {
    const displayed = filterSlug ? missions.filter((m) => m.slug === filterSlug) : missions
    return (
      <div className="space-y-5">
        {!visitorCode && (
          <div className="p-4 rounded-xl bg-gold-500/10 border border-gold-400/35 flex flex-wrap items-center justify-between gap-3 text-xs text-white">
            <span className="flex items-center gap-2"><Lock className="w-4 h-4 text-gold-300" /> Completing any checkpoint auto-issues your anonymous Future Passport.</span>
            <button type="button" onClick={() => void createPassport('Quest Explorer')} className="px-3.5 py-1.5 rounded-lg bg-[#D4AF63] text-[#050811] font-bold">
              Issue Passport
            </button>
          </div>
        )}

        {displayed.map((mission) => {
          const doneSteps = mission.progress.completed_step_ids.length
          const totalSteps = mission.steps.length
          const pct = Math.round(((doneSteps + (mission.progress.puzzle_solved ? 1 : 0)) / (totalSteps + 1)) * 100)
          const fb = feedbackBySlug[mission.slug]
          return (
            <article key={mission.slug} className="fh-card p-5 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex items-center gap-2 text-[11px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-white/10 text-cyan-300 font-bold">{mission.theme}</span>
                    <span className="text-gold-300">{mission.difficulty}</span>
                    {mission.progress.completed && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400 text-[#050811] font-bold">
                        <Trophy className="w-3 h-3" /> Completed
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-display font-bold text-white">{mission.title}</h3>
                  <p className="text-xs text-slate-300">{mission.summary}</p>
                </div>
                <div className="text-right space-y-1">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-gold-500/15 border border-gold-400/35 font-mono text-xs font-bold text-gold-300">
                    <Award className="w-3.5 h-3.5" /> {mission.xp_reward} XP
                  </span>
                  <p className="font-mono text-xs text-emerald-300">{pct}% Done</p>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-3">
                {mission.steps.map((step) => {
                  const completed = mission.progress.completed_step_ids.includes(step.id)
                  return (
                    <div key={step.id} className={`p-3.5 rounded-xl border flex flex-col justify-between space-y-2.5 ${completed ? 'border-emerald-400/50 bg-emerald-500/10' : 'border-white/10 bg-white/[0.03]'}`}>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="text-cyan-300">Step</span>
                          {completed && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                        </div>
                        <p className="font-display font-bold text-sm text-white">{step.title}</p>
                        <p className="text-xs text-slate-400">{step.hint}</p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-white/10">
                        <Link to={step.module_route} className="text-[11px] font-semibold text-cyan-300 hover:underline inline-flex items-center gap-1">
                          Visit Wing <ArrowRight className="w-3 h-3" />
                        </Link>
                        <button
                          type="button"
                          disabled={busy || completed}
                          onClick={() => void handleCompleteStep(mission.slug, step.id)}
                          className="px-2 py-1 rounded bg-white/10 border border-white/15 text-[11px] font-semibold text-white disabled:opacity-45"
                        >
                          {completed ? 'Logged ✓' : 'Check (+20 XP)'}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-3">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="uppercase font-bold text-gold-300 flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> Scientific Puzzle (+40 XP)</span>
                  {mission.progress.puzzle_solved && <span className="text-emerald-300 font-bold">Solved ✓</span>}
                </div>
                <p className="text-sm font-semibold text-white">{mission.puzzle.prompt}</p>
                <div className="grid sm:grid-cols-3 gap-2">
                  {mission.puzzle.options.map((opt) => {
                    const selected = selectedAnswers[mission.slug] === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={mission.progress.puzzle_solved}
                        onClick={() => setSelectedAnswers((prev) => ({ ...prev, [mission.slug]: opt.id }))}
                        className={`p-2.5 rounded-xl border text-left text-xs ${
                          selected ? 'border-cyan-400 bg-cyan-500/15 text-white' : 'border-white/10 text-slate-300 hover:text-white'
                        }`}
                      >
                        <strong className="font-mono uppercase text-gold-300 mr-1">{opt.id}.</strong> {opt.label}
                      </button>
                    )
                  })}
                </div>
                {!mission.progress.puzzle_solved && (
                  <button
                    type="button"
                    disabled={busy || !selectedAnswers[mission.slug]}
                    onClick={() => void handleSolvePuzzle(mission.slug)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#22D3EE] text-[#050811] text-xs font-bold disabled:opacity-40"
                  >
                    <Compass className="w-3.5 h-3.5" /> Verify Answer
                  </button>
                )}
                {fb && <p className={`text-xs font-semibold ${fb.correct ? 'text-emerald-300' : 'text-gold-300'}`}>{fb.text}</p>}
              </div>
            </article>
          )
        })}
      </div>
    )
  }

  if (mode2D) {
    return (
      <div className="space-y-8">
        <section className="museum-frame p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-[var(--fh-gold)] font-bold">Signature Lab C • 2D Accessible View</span>
            <h1 className="text-3xl font-display font-bold text-[var(--fh-text)]">Future Quest — Expeditions</h1>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setMode2D(false)} className="btn-gold px-4 py-2 rounded-xl text-xs font-bold">
              Enter 3D Expedition Rotunda
            </button>
            <button type="button" onClick={() => playAudio(roomMeta.audioTrack)} className="px-3.5 py-2 rounded-xl border border-[var(--fh-border)] text-xs font-semibold flex items-center gap-1.5">
              <Headphones className="w-4 h-4 text-[var(--fh-cyan)]" /> Audio
            </button>
          </div>
        </section>
        {renderMissionsConsole()}
        <RoomNavigator currentRoomId="future-quest" />
      </div>
    )
  }

  return (
    <Lab3DViewport
      labCode="LAB C • FUTURE QUEST"
      labTitle="Future Quest Expedition Rotunda"
      labSubtitle="Walk Among 3D Mission Pylons, Solve Scientific Puzzles & Earn Experience Points"
      accentColor="#10B981"
      audioTrack={roomMeta.audioTrack}
      spawnPos={[0, 1.7, 13]}
      spawnYaw={0}
      stations={STATIONS}
      corridorLinks={CORRIDORS}
      mapBounds={{ minX: -22, maxX: 22, minZ: -19, maxZ: 19 }}
      sceneDeps={[missions.length, totalXp]}
      onSwitchTo2D={() => setMode2D(true)}
      activeStationTitle="Future Quest — Active Missions & Scientific Puzzles"
      onCloseStation={() => setActiveStation(null)}
      buildScene={(h) => {
        h.setWalkBounds({
          minX: -20.5,
          maxX: 20.5,
          minZ: -17.5,
          maxZ: 17.5,
          obstacles: [{ minX: -2.2, maxX: 2.2, minZ: -2.2, maxZ: 2.2 }],
        })

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(44, 38),
          new THREE.MeshStandardMaterial({ map: makeTechFloorTexture('#10B981'), roughness: 0.22, metalness: 0.45 }),
        )
        floor.rotation.x = -Math.PI / 2
        h.scene.add(floor)

        const light = new THREE.PointLight(0x10b981, 3.2, 44, 1.2)
        light.position.set(0, 7.2, 0)
        h.scene.add(light)

        CORRIDORS.forEach((c) => {
          h.addCorridorDoor({
            id: c.id,
            wingTag: 'CONNECTED EXPEDITION',
            title: c.label,
            route: c.route,
            x: c.x,
            z: c.z,
            rotY: c.rotY,
            colorHex: c.colorHex,
          })
        })

        // Central Expedition Command Table
        const holo = new THREE.Group()
        const base = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.2, 1.1, 20), h.darkMetalMat)
        base.position.y = 0.55
        const gem = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.65, 0),
          new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.7 }),
        )
        gem.position.y = 2.1
        holo.add(base, gem)
        h.scene.add(holo)

        h.addInteractable({
          id: 'quest-command-table',
          title: 'All Future Quest Missions',
          subtitle: `${completedCount}/${missions.length} Missions Completed • ${totalXp} XP`,
          position: new THREE.Vector3(0, 1.6, 0),
          parent: holo,
          hitGeo: new THREE.CylinderGeometry(2.2, 2.2, 3.2, 14),
          hitY: 1.6,
          onActivate: () => setActiveStation('all'),
        })

        // North Progress Wall
        const wallMon = h.addMonitorScreen({
          id: 'quest-progress-wall',
          title: 'Expedition XP & Mission Status Board',
          subtitle: 'Click to Inspect Missions & Puzzles',
          x: 0,
          y: 3.4,
          z: -16.8,
          width: 9.2,
          height: 4.8,
          screenOpts: {
            badge: 'FUTURE QUEST BOARD',
            title: 'Museum Exploration Expeditions',
            subtitle: 'Complete checkpoints & solve scientific puzzles',
            accentHex: '#10B981',
          },
          onActivate: () => setActiveStation('all'),
        })
        wallUpdateRef.current = wallMon.update

        // Physical Mission Pillars in Semi-Circle
        const crystals: THREE.Mesh[] = []
        missions.forEach((m, idx) => {
          const mx = -12 + idx * (24 / Math.max(1, missions.length - 1))
          const mz = -7
          const pylon = new THREE.Group()
          pylon.position.set(mx, 0, mz)
          const pBase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 1.5), h.darkMetalMat)
          pBase.position.y = 0.7
          const pGem = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.45, 0),
            new THREE.MeshStandardMaterial({
              color: m.progress.completed ? 0x10b981 : 0xd4af63,
              emissive: m.progress.completed ? 0x047857 : 0x854d0e,
              emissiveIntensity: 0.65,
            }),
          )
          pGem.position.y = 2.2
          crystals.push(pGem)

          const sign = new THREE.Mesh(
            new THREE.PlaneGeometry(2.2, 0.85),
            new THREE.MeshBasicMaterial({
              map: makePlacardTexture(`${m.xp_reward} XP • ${m.theme}`, m.title, m.progress.completed ? '#10B981' : '#D4AF63'),
              side: THREE.DoubleSide,
            }),
          )
          sign.position.set(0, 1.15, 0.9)
          sign.rotation.x = -0.3
          pylon.add(pBase, pGem, sign)
          h.scene.add(pylon)

          h.addInteractable({
            id: `quest-pillar-${m.slug}`,
            title: m.title,
            subtitle: `${m.xp_reward} XP • Click to Open Mission & Puzzle`,
            position: new THREE.Vector3(mx, 1.8, mz),
            parent: pylon,
            hitGeo: new THREE.BoxGeometry(1.9, 3.0, 1.9),
            hitY: 1.5,
            onActivate: () => setActiveStation({ slug: m.slug }),
          })
        })

        h.onAnimate((now, dt) => {
          gem.rotation.y += dt * 0.7
          gem.position.y = 2.1 + Math.sin(now * 0.0022) * 0.09
          crystals.forEach((c, i) => {
            c.rotation.y += dt * (0.6 + i * 0.08)
          })
        })
      }}
      stationModalContent={
        activeStation &&
        renderMissionsConsole(typeof activeStation === 'object' ? activeStation.slug : undefined)
      }
    />
  )
}
