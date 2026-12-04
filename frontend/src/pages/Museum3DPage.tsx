import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as THREE from 'three'
import {
  ArrowUpDown,
  Award,
  BookOpen,
  Compass,
  DoorOpen,
  Eye,
  Layers,
  MapPin,
  Monitor,
  Music,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { museumApi } from '../services/api'
import { useMuseumExperience } from '../context/MuseumExperienceContext'
import { usePassport } from '../context/PassportContext'
import { MuseumAudioEngine } from '../utils/museumAudio'
import { Object3DInspector } from '../components/Object3DInspector'
import { Museum3DLabsModal } from '../components/Museum3DLabsModal'
import {
  buildMuseumWorld,
  FLOOR_HEIGHT,
  getRoomLabelAt,
  getStaircaseElevation,
  isOnStaircase,
  isPointWalkableOnFloor,
  ROOM_TELEPORTS,
  WALKABLE_ZONES,
  type BuiltMuseumWorld,
  type InteractablePayload,
} from '../three/museumWorld'
import type { ImpactAIResponse, Innovation } from '../types/api'

type QualityTier = 'ultra' | 'balanced' | 'eco'

export function Museum3DPage() {
  const navigate = useNavigate()
  const {
    markRoomVisited,
    toggleSaveArtifact,
    isArtifactSaved,
    setBookGuideOpen,
    setFloorPlanOpen,
    teleportTarget,
    requestTeleport3D,
  } = useMuseumExperience()
  const { recordModuleActivity } = usePassport()

  const mountRef = useRef<HTMLDivElement | null>(null)
  const audioRef = useRef<MuseumAudioEngine | null>(null)
  const worldRef = useRef<BuiltMuseumWorld | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)

  const [innovations, setInnovations] = useState<Innovation[]>([])
  const [webglError, setWebglError] = useState<string | null>(null)
  const [quality, setQuality] = useState<QualityTier>('balanced')

  const [isPointerLocked, setIsPointerLocked] = useState(false)
  const [showWelcomeBanner, setShowWelcomeBanner] = useState(true)
  const [activeFloor, setActiveFloor] = useState<1 | 2>(1)
  const [mapFloor, setMapFloor] = useState<1 | 2>(1)
  const [ridingElevator, setRidingElevator] = useState(false)
  const [currentRoomLabel, setCurrentRoomLabel] = useState('Floor 1 • Entrance & Grand Rotunda')
  const [hoveredInteractable, setHoveredInteractable] = useState<{
    title: string
    subtitle: string
    kind: 'innovation' | 'installation'
  } | null>(null)
  const [selectedPayload, setSelectedPayload] = useState<InteractablePayload | null>(null)
  const [inspect3DMode, setInspect3DMode] = useState(false)

  // Live AI Companion panel inside 3D artifact modal
  const [aiExplain, setAiExplain] = useState<ImpactAIResponse | null>(null)
  const [aiLoading, setAiLoading] = useState(false)

  // Audio & Pause controls
  const [ambientOn, setAmbientOn] = useState(false)
  const [musicOn, setMusicOn] = useState(false)
  const [volume, setVolume] = useState(0.55)
  const [audioControlsOpen, setAudioControlsOpen] = useState(false)
  const [pauseMenuOpen, setPauseMenuOpen] = useState(false)
  const [sensitivity, setSensitivity] = useState(1.0)
  const [fpsDisplay, setFpsDisplay] = useState(60)
  const [playerRadar, setPlayerRadar] = useState<{ x: number; z: number; yaw: number; floor: 1 | 2 }>({
    x: 0,
    z: 9,
    yaw: 0,
    floor: 1,
  })

  // Player kinematic ref shared with Three.js loop
  const playerRef = useRef({
    pos: new THREE.Vector3(0, 1.7, 9.0),
    yaw: 0,
    pitch: 0,
    velY: 0,
    isGrounded: true,
    floor: 1 as 1 | 2,
    ridingElevator: false,
    elevatorTargetFloor: 1 as 1 | 2,
    elevatorCurrentY: 0,
  })

  const keysRef = useRef<Record<string, boolean>>({})
  const virtualMoveRef = useRef({ forward: 0, strafe: 0 })
  const draggingLookRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  })
  const selectedPayloadRef = useRef<InteractablePayload | null>(null)
  selectedPayloadRef.current = selectedPayload
  const pauseMenuRef = useRef(false)
  pauseMenuRef.current = pauseMenuOpen
  const sensitivityRef = useRef(1.0)
  sensitivityRef.current = sensitivity

  useEffect(() => {
    markRoomVisited('museum-3d')
    museumApi
      .getInnovations()
      .then((res) => setInnovations(res.items))
      .catch(() => setInnovations([]))
  }, [markRoomVisited])

  useEffect(() => {
    const engine = new MuseumAudioEngine()
    audioRef.current = engine
    return () => {
      engine.dispose()
    }
  }, [])

  useEffect(() => {
    audioRef.current?.setVolume(volume)
  }, [volume])

  const rideElevator = useCallback((forcedTarget?: 1 | 2) => {
    const p = playerRef.current
    if (p.ridingElevator) return
    const target: 1 | 2 = forcedTarget ?? (p.floor === 1 ? 2 : 1)
    p.elevatorCurrentY = p.floor === 2 ? FLOOR_HEIGHT : 0
    p.elevatorTargetFloor = target
    p.ridingElevator = true
    p.pos.set(9.5, p.elevatorCurrentY + 1.7, -9.5)
    p.yaw = Math.PI
    setRidingElevator(true)
    setShowWelcomeBanner(false)
    setSelectedPayload(null)
    audioRef.current?.playChime(target === 2 ? 783.99 : 523.25)
  }, [])

  const teleportTo = useCallback(
    (x: number, z: number, yaw = 0, floor: 1 | 2 = 1) => {
      const yOffset = floor === 2 ? FLOOR_HEIGHT : 0
      playerRef.current.ridingElevator = false
      playerRef.current.floor = floor
      playerRef.current.pos.set(x, yOffset + 1.7, z)
      playerRef.current.yaw = yaw
      playerRef.current.pitch = 0
      if (worldRef.current) {
        worldRef.current.elevatorCab.position.y = yOffset
      }
      setRidingElevator(false)
      setActiveFloor(floor)
      setMapFloor(floor)
      setPlayerRadar({ x, z, yaw, floor })
      setCurrentRoomLabel(getRoomLabelAt(x, z, floor))
      setShowWelcomeBanner(false)
      audioRef.current?.playChime(659.25)
    },
    [],
  )

  // Listen to teleport commands triggered from MuseumBookGuide or FloorPlanModal
  useEffect(() => {
    if (!teleportTarget) return
    const roomSpot = ROOM_TELEPORTS.find((r) => r.id === teleportTarget)
    if (roomSpot) {
      teleportTo(roomSpot.x, roomSpot.z, roomSpot.yaw, roomSpot.floor)
      requestTeleport3D(null)
      return
    }
    const world = worldRef.current
    if (world) {
      const targetItem = world.interactables.find((item) => {
        if (item.payload.kind === 'innovation') {
          return item.payload.innovation.slug === teleportTarget
        }
        return item.payload.moduleId === teleportTarget
      })
      if (targetItem) {
        teleportTo(targetItem.position.x, targetItem.position.z + 2.6, 0, targetItem.floor)
        requestTeleport3D(null)
      }
    }
  }, [teleportTarget, teleportTo, requestTeleport3D])

  const openInteractable = useCallback(
    (payload: InteractablePayload) => {
      if (document.pointerLockElement) {
        document.exitPointerLock()
      }
      setSelectedPayload(payload)
      setInspect3DMode(false)
      setAiExplain(null)
      audioRef.current?.playChime(payload.kind === 'innovation' ? 659.25 : 783.99)
      if (payload.kind === 'innovation') {
        void recordModuleActivity({
          activity_type: 'artifact_inspect_3d',
          module: 'museum',
          title: payload.innovation.title,
          reference_id: payload.innovation.slug,
          points_earned: 40,
        })
      } else {
        void recordModuleActivity({
          activity_type: 'lab_interact_3d',
          module: 'museum',
          title: payload.title,
          reference_id: payload.moduleId,
          points_earned: 25,
        })
      }
    },
    [recordModuleActivity],
  )

  const handleAskAIForSelected = async (mode: 'standard' | 'simplified' = 'standard') => {
    if (!selectedPayload || selectedPayload.kind !== 'innovation') return
    setAiLoading(true)
    try {
      const cat = selectedPayload.innovation.category_name || 'Future Innovation'
      const res = await museumApi.askImpactAI({
        question: `In the context of the MEMORA 2046 museum exhibition, explain "${selectedPayload.innovation.title}" (${cat}): how does it work scientifically, what are its measurable 2046 impacts, and why does it matter for sustainable society?`,
        mode,
      })
      setAiExplain(res)
    } catch {
      setAiExplain(null)
    } finally {
      setAiLoading(false)
    }
  }

  // Initialize & maintain multi-floor Three.js WebGL scene
  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: quality !== 'eco',
        powerPreference: quality === 'eco' ? 'low-power' : 'high-performance',
      })
    } catch {
      setWebglError(
        'Your device or browser has WebGL disabled. Use the 2D Accessible Museum below for full functionality.',
      )
      return
    }
    rendererRef.current = renderer

    const highQuality = quality !== 'eco'
    const pixelRatio =
      quality === 'ultra' ? Math.min(window.devicePixelRatio, 2) : quality === 'balanced' ? 1.25 : 0.85
    renderer.setPixelRatio(pixelRatio)
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.shadowMap.enabled = highQuality
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#040814')
    scene.fog = new THREE.FogExp2('#050A18', quality === 'eco' ? 0.015 : 0.01)

    const camera = new THREE.PerspectiveCamera(
      68,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      190,
    )
    scene.add(camera)

    const builtWorld = buildMuseumWorld(scene, renderer, innovations, highQuality)
    worldRef.current = builtWorld

    const raycaster = new THREE.Raycaster()
    const centerNDC = new THREE.Vector2(0, 0)

    const handlePointerLockChange = () => {
      const locked = document.pointerLockElement === renderer.domElement
      setIsPointerLocked(locked)
      if (locked) setShowWelcomeBanner(false)
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return
      const key = e.key.toLowerCase()
      keysRef.current[key] = true
      if (key === ' ' && !selectedPayloadRef.current && !pauseMenuRef.current && playerRef.current.isGrounded) {
        e.preventDefault()
        playerRef.current.velY = 6.2
        playerRef.current.isGrounded = false
      } else if (key === 'escape') {
        if (!selectedPayloadRef.current) {
          setPauseMenuOpen((v) => !v)
        }
      } else if (key === 'e' && !selectedPayloadRef.current && !pauseMenuRef.current) {
        // Trigger centered interactable OR nearby elevator
        raycaster.setFromCamera(centerNDC, camera)
        const hits = raycaster.intersectObjects(builtWorld.clickableMeshes, false)
        const hit = hits.find((h) => h.distance <= 8.5)
        if (hit) {
          const idx = hit.object.userData.interactableIndex as number | undefined
          const item = typeof idx === 'number' ? builtWorld.interactables[idx] : undefined
          if (item) openInteractable(item.payload)
        }
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (selectedPayloadRef.current || pauseMenuRef.current) return
      if (document.pointerLockElement === renderer.domElement) {
        playerRef.current.yaw -= e.movementX * 0.0022 * sensitivityRef.current
        playerRef.current.pitch = Math.max(
          -1.15,
          Math.min(1.15, playerRef.current.pitch - e.movementY * 0.0022 * sensitivityRef.current),
        )
      } else if (draggingLookRef.current.active) {
        const dx = e.clientX - draggingLookRef.current.lastX
        const dy = e.clientY - draggingLookRef.current.lastY
        draggingLookRef.current.lastX = e.clientX
        draggingLookRef.current.lastY = e.clientY
        playerRef.current.yaw -= dx * 0.0045 * sensitivityRef.current
        playerRef.current.pitch = Math.max(-1.15, Math.min(1.15, playerRef.current.pitch - dy * 0.0045 * sensitivityRef.current))
      }
    }

    const handleMouseDown = (e: MouseEvent) => {
      if (selectedPayloadRef.current) return
      setShowWelcomeBanner(false)
      if (e.button === 0) {
        draggingLookRef.current = { active: true, lastX: e.clientX, lastY: e.clientY }
      }
    }

    const handleMouseUp = () => {
      draggingLookRef.current.active = false
    }

    const handleClick = (e: MouseEvent) => {
      if (selectedPayloadRef.current) return
      const rect = renderer.domElement.getBoundingClientRect()
      const mouseNDC =
        document.pointerLockElement === renderer.domElement
          ? centerNDC
          : new THREE.Vector2(
              ((e.clientX - rect.left) / rect.width) * 2 - 1,
              -((e.clientY - rect.top) / rect.height) * 2 + 1,
            )
      raycaster.setFromCamera(mouseNDC, camera)
      const hits = raycaster.intersectObjects(builtWorld.clickableMeshes, false)
      const hit = hits.find((h) => h.distance <= 14.0)
      if (hit) {
        const idx = hit.object.userData.interactableIndex as number | undefined
        const item = typeof idx === 'number' ? builtWorld.interactables[idx] : undefined
        if (item) openInteractable(item.payload)
      }
    }

    const handleResize = () => {
      if (!container) return
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight)
      camera.updateProjectionMatrix()
      renderer.setSize(container.clientWidth, container.clientHeight)
    }

    document.addEventListener('pointerlockchange', handlePointerLockChange)
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('mousemove', handleMouseMove)
    renderer.domElement.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('mouseup', handleMouseUp)
    renderer.domElement.addEventListener('click', handleClick)
    window.addEventListener('resize', handleResize)

    let rafId = 0
    let lastTime = performance.now()
    let hudTimer = 0
    let frameCount = 0
    let fpsAccum = 0

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate)
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      frameCount++
      fpsAccum += dt
      if (fpsAccum >= 0.8) {
        setFpsDisplay(Math.round(frameCount / fpsAccum))
        frameCount = 0
        fpsAccum = 0
      }

      const p = playerRef.current
      builtWorld.animatedUpdate(now, dt, p.pos, p.floor)

      // Smooth elevator travel animation
      if (p.ridingElevator) {
        const destY = p.elevatorTargetFloor === 2 ? FLOOR_HEIGHT : 0
        const diff = destY - p.elevatorCurrentY
        const step = Math.sign(diff) * Math.min(Math.abs(diff), 4.8 * dt)
        p.elevatorCurrentY += step
        builtWorld.elevatorCab.position.y = p.elevatorCurrentY
        p.pos.set(9.5, p.elevatorCurrentY + 1.7, -9.5)

        if (Math.abs(destY - p.elevatorCurrentY) < 0.04) {
          p.elevatorCurrentY = destY
          builtWorld.elevatorCab.position.y = destY
          p.floor = p.elevatorTargetFloor
          p.pos.set(9.5, destY + 1.7, -8.2)
          p.velY = 0
          p.isGrounded = true
          p.ridingElevator = false
          setRidingElevator(false)
          setActiveFloor(p.floor)
          setMapFloor(p.floor)
          setCurrentRoomLabel(getRoomLabelAt(p.pos.x, p.pos.z, p.floor))
          audioRef.current?.playChime(659.25)
        }
      } else if (!selectedPayloadRef.current && !pauseMenuRef.current) {
        const keys = keysRef.current
        let forward = virtualMoveRef.current.forward
        let strafe = virtualMoveRef.current.strafe
        if (keys['w'] || keys['z'] || keys['arrowup']) forward += 1
        if (keys['s'] || keys['arrowdown']) forward -= 1
        if (keys['d'] || keys['arrowright']) strafe += 1
        if (keys['a'] || keys['q'] || keys['arrowleft']) strafe -= 1

        if (forward !== 0 || strafe !== 0) {
          const speed = (keys['shift'] ? 9.2 : 5.8) * dt
          const dirX = -Math.sin(p.yaw) * forward + Math.cos(p.yaw) * strafe
          const dirZ = -Math.cos(p.yaw) * forward - Math.sin(p.yaw) * strafe
          const len = Math.hypot(dirX, dirZ) || 1
          const stepX = (dirX / len) * speed
          const stepZ = (dirZ / len) * speed

          const tryMove = (nx: number, nz: number): boolean => {
            const baseGroundY = p.floor === 2 ? FLOOR_HEIGHT : 0

            if (isOnStaircase(nx, nz)) {
              const stairY = getStaircaseElevation(nz)
              if (Math.abs(stairY - (p.pos.y - 1.7)) < 2.8) {
                p.pos.x = nx
                p.pos.z = nz
                if (p.isGrounded) p.pos.y = stairY + 1.7
                p.floor = stairY >= FLOOR_HEIGHT * 0.5 ? 2 : 1
                return true
              }
            }

            const floorTarget: 1 | 2 = (p.isGrounded ? p.pos.y - 1.7 : baseGroundY) >= FLOOR_HEIGHT * 0.6 ? 2 : 1
            if (isPointWalkableOnFloor(nx, nz, floorTarget)) {
              if (floorTarget === 1 && isOnStaircase(nx, nz) && getStaircaseElevation(nz) > 2.2) {
                return false
              }
              p.pos.x = nx
              p.pos.z = nz
              p.floor = floorTarget
              return true
            }
            return false
          }

          if (!tryMove(p.pos.x + stepX, p.pos.z + stepZ)) {
            if (!tryMove(p.pos.x + stepX, p.pos.z)) {
              tryMove(p.pos.x, p.pos.z + stepZ)
            }
          }
        }

        // Jump gravity & ground surface resolution
        const groundY = isOnStaircase(p.pos.x, p.pos.z)
          ? getStaircaseElevation(p.pos.z)
          : p.floor === 2
            ? FLOOR_HEIGHT
            : 0
        const targetEyeY = groundY + 1.7
        if (!p.isGrounded || p.velY !== 0) {
          p.velY -= 18.0 * dt
          p.pos.y += p.velY * dt
          if (p.pos.y <= targetEyeY) {
            p.pos.y = targetEyeY
            p.velY = 0
            p.isGrounded = true
          }
        } else {
          p.pos.y = targetEyeY
        }
      }

      camera.position.copy(p.pos)
      camera.rotation.order = 'YXZ'
      camera.rotation.y = p.yaw
      camera.rotation.x = p.pitch

      // Crosshair hover raycast + room/floor HUD (~10Hz)
      if (now - hudTimer > 100) {
        hudTimer = now
        setCurrentRoomLabel(getRoomLabelAt(p.pos.x, p.pos.z, p.floor))
        setActiveFloor((prev) => {
          if (prev !== p.floor) setMapFloor(p.floor)
          return p.floor
        })
        setPlayerRadar({ x: p.pos.x, z: p.pos.z, yaw: p.yaw, floor: p.floor })

        if (!selectedPayloadRef.current) {
          raycaster.setFromCamera(centerNDC, camera)
          const hits = raycaster.intersectObjects(builtWorld.clickableMeshes, false)
          const hit = hits.find((h) => h.distance <= 8.5)
          if (hit) {
            const idx = hit.object.userData.interactableIndex as number | undefined
            const found = typeof idx === 'number' ? builtWorld.interactables[idx] : undefined
            if (found) {
              setHoveredInteractable({
                title:
                  found.payload.kind === 'innovation'
                    ? found.payload.innovation.title
                    : found.payload.title,
                subtitle:
                  found.payload.kind === 'innovation'
                    ? `${found.payload.innovation.year_horizon} • ${found.payload.innovation.category_name || 'Gallery'}`
                    : found.payload.subtitle,
                kind: found.payload.kind,
              })
            } else {
              setHoveredInteractable(null)
            }
          } else {
            setHoveredInteractable(null)
          }
        }
      }

      renderer.render(scene, camera)
    }

    rafId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(rafId)
      document.removeEventListener('pointerlockchange', handlePointerLockChange)
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('mousemove', handleMouseMove)
      renderer.domElement.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('mouseup', handleMouseUp)
      renderer.domElement.removeEventListener('click', handleClick)
      window.removeEventListener('resize', handleResize)
      renderer.dispose()
      worldRef.current = null
      rendererRef.current = null
    }
  }, [innovations, openInteractable, quality])

  const requestWalkLock = () => {
    setShowWelcomeBanner(false)
    rendererRef.current?.domElement?.requestPointerLock?.()
  }

  const miniMapZones = useMemo(() => {
    const minX = -48
    const maxX = 48
    const minZ = -44
    const maxZ = 56
    return {
      minX,
      maxX,
      minZ,
      maxZ,
      toPx: (x: number, z: number) => ({
        left: `${((x - minX) / (maxX - minX)) * 100}%`,
        top: `${((z - minZ) / (maxZ - minZ)) * 100}%`,
      }),
      zones: WALKABLE_ZONES.filter((z) => z.floor === mapFloor),
      teleports: ROOM_TELEPORTS.filter((t) => t.floor === mapFloor),
    }
  }, [mapFloor])

  if (webglError) {
    return (
      <div className="surface-card rounded-3xl p-8 max-w-2xl mx-auto text-center space-y-5">
        <h1 className="font-display text-3xl font-bold">3D Museum Fallback Mode</h1>
        <p className="text-sm text-[color:var(--text-secondary)]">{webglError}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link to="/portal" className="btn-gold px-5 py-2.5 rounded-xl text-sm font-semibold">
            Open 2D Portal & Wings
          </Link>
          <Link to="/museum" className="btn-outline px-5 py-2.5 rounded-xl text-sm">
            Digital Galleries
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Compact Museum Architect Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 rounded-2xl border border-white/10 bg-navy-900/70 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.2em] text-gold-300">
            <Compass className="w-3.5 h-3.5 text-cyan-400" />
            MEMORA 2046
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/25 text-xs font-semibold text-cyan-200 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            {currentRoomLabel}
          </span>
          <span className="px-2 py-1 rounded-lg bg-gold-500/15 border border-gold-400/30 text-[11px] font-mono text-gold-200">
            Floor {activeFloor} / 2
          </span>
          {ridingElevator && (
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-xs text-emerald-200 animate-pulse">
              Sky-Elevator Moving → Floor {playerRef.current.elevatorTargetFloor}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => rideElevator(activeFloor === 1 ? 2 : 1)}
            disabled={ridingElevator}
            className="btn-outline px-2.5 py-1.5 rounded-xl text-xs flex items-center gap-1.5 text-cyan-200"
            title="Take glass sky-elevator between Floor 1 and Floor 2"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            Elevator → F{activeFloor === 1 ? 2 : 1}
          </button>

          <button
            type="button"
            onClick={requestWalkLock}
            className="btn-gold px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5"
          >
            {isPointerLocked ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPointerLocked ? 'Walk Active (ESC)' : 'Walk (WASD)'}
          </button>

          <button
            type="button"
            onClick={() => teleportTo(0, 9.0, 0, 1)}
            className="btn-outline px-2.5 py-1.5 rounded-xl text-xs flex items-center gap-1"
            title="Return to Entrance Rotunda"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Entrance
          </button>

          {/* Quality Tier Selector */}
          <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] p-0.5 text-[11px]">
            {(['ultra', 'balanced', 'eco'] as QualityTier[]).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setQuality(q)}
                className={`px-2 py-1 rounded-lg capitalize transition-colors ${
                  quality === q ? 'bg-cyan-500/25 text-cyan-200 font-semibold' : 'text-slate-400 hover:text-white'
                }`}
                title={`Graphics preset: ${q}`}
              >
                {q === 'ultra' ? 'High' : q === 'balanced' ? 'Balanced' : 'Eco'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setBookGuideOpen(true)}
            className="btn-outline px-2.5 py-1.5 rounded-xl text-xs flex items-center gap-1.5 text-gold-200"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Book Guide
          </button>

          <button
            type="button"
            onClick={() => setFloorPlanOpen(true)}
            className="btn-outline px-2.5 py-1.5 rounded-xl text-xs flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5" />
            2D Map
          </button>

          <Link
            to="/portal"
            className="btn-outline px-2.5 py-1.5 rounded-xl text-xs flex items-center gap-1.5 text-emerald-200"
            title="Switch to 2D Accessible Edition"
          >
            <Monitor className="w-3.5 h-3.5" />
            2D Accessible
          </Link>

          <button
            type="button"
            onClick={() => {
              const next = !ambientOn
              setAmbientOn(next)
              audioRef.current?.toggleAmbient(next)
            }}
            className={`px-2.5 py-1.5 rounded-xl text-xs border flex items-center gap-1 ${
              ambientOn
                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                : 'border-white/10 text-slate-300'
            }`}
            title="Toggle spatial atrium sound"
          >
            {ambientOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !musicOn
              setMusicOn(next)
              audioRef.current?.toggleMusic(next)
            }}
            className={`px-2.5 py-1.5 rounded-xl text-xs border flex items-center gap-1 ${
              musicOn
                ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200'
                : 'border-white/10 text-slate-300'
            }`}
            title="Toggle museum music"
          >
            <Music className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setAudioControlsOpen((v) => !v)}
            className="btn-outline px-2 py-1.5 rounded-xl text-xs"
            title="Volume settings"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {audioControlsOpen && (
        <div className="px-4 py-2.5 rounded-xl border border-white/10 bg-navy-900/90 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <span className="text-[color:var(--text-secondary)]">Spatial Volume:</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-36 accent-cyan-400"
            />
            <span className="font-mono">{Math.round(volume * 100)}%</span>
          </div>
          <p className="text-[color:var(--text-secondary)]">
            Controls: <strong>WASD / ZQSD / Arrows</strong> move · <strong>Shift</strong> sprint ·{' '}
            <strong>Mouse drag or Lock</strong> look · <strong>Walk through doors, stairs, or glass elevator</strong> ·{' '}
            <strong>Click / E</strong> inspect exhibits & open 3D labs.
          </p>
        </div>
      )}

      {/* Quick Multi-Floor Teleport Rail */}
      <div className="flex flex-wrap items-center gap-1.5 px-1">
        {ROOM_TELEPORTS.map((spot) => (
          <button
            key={spot.id}
            type="button"
            onClick={() => teleportTo(spot.x, spot.z, spot.yaw, spot.floor)}
            className="px-2.5 py-1 rounded-full text-[11px] font-medium border border-white/10 bg-navy-900/75 hover:border-cyan-400/50 transition-colors flex items-center gap-1.5"
          >
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: spot.color }} />
            <span>{spot.shortLabel}</span>
            <span className="text-[9px] font-mono text-slate-400">F{spot.floor}</span>
          </button>
        ))}
      </div>

      {/* Main 3D Architectural Viewport */}
      <div className="relative rounded-3xl overflow-hidden border border-cyan-400/20 bg-navy-950 h-[76vh] min-h-[540px] shadow-2xl">
        <div ref={mountRef} className="w-full h-full cursor-crosshair" />

        {/* Entrance Immersion Banner (first arrival, non-blocking after dismiss) */}
        {showWelcomeBanner && !selectedPayload && (
          <div className="absolute top-4 left-4 right-4 sm:right-auto sm:max-w-md rounded-2xl bg-navy-950/88 backdrop-blur-xl border border-gold-400/30 p-4 space-y-2.5 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-gold-300">
                  MEMORA / HUMANITY 2046 • 3D ARCHITECTURE
                </p>
                <h1 className="font-display text-lg font-bold text-white mt-0.5">
                  You Are Inside the 2046 Museum
                </h1>
              </div>
              <button
                type="button"
                onClick={() => setShowWelcomeBanner(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-slate-400"
                aria-label="Dismiss welcome banner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Walk freely across <strong>Floor 1</strong> (Entrance Rotunda, Digital Galleries, IMPACT AI Lab,
              Human or AI? Lab, Break the Barriers Lab, Smart Sport Lab) and climb the{' '}
              <strong>Grand Staircase</strong> or take the <strong>Glass Sky-Elevator</strong> to{' '}
              <strong>Floor 2</strong> (Horizon 2046 City & Future Passport Hall).
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={requestWalkLock}
                className="btn-gold px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                Enter First-Person Walk
              </button>
              <button
                type="button"
                onClick={() => setBookGuideOpen(true)}
                className="btn-outline px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Open Book Guide
              </button>
            </div>
          </div>
        )}

        {/* Center Reticle */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div
            className={`w-3.5 h-3.5 rounded-full border-2 transition-all duration-150 ${
              hoveredInteractable
                ? 'scale-150 border-gold-300 bg-gold-300/35'
                : 'border-cyan-300/60 bg-transparent'
            }`}
          />
        </div>

        {/* Look-at Interaction Prompt */}
        {hoveredInteractable && !selectedPayload && (
          <div className="pointer-events-none absolute bottom-20 left-1/2 -translate-x-1/2 px-4 py-2.5 rounded-2xl bg-navy-950/92 border border-gold-400/40 backdrop-blur-md text-center shadow-2xl max-w-sm">
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-gold-300">
              {hoveredInteractable.kind === 'innovation'
                ? 'Artifact • Click or [E] to Inspect 3D'
                : '3D Laboratory • Click or [E] to Activate'}
            </p>
            <p className="text-sm font-semibold text-white">{hoveredInteractable.title}</p>
            <p className="text-[11px] text-slate-400">{hoveredInteractable.subtitle}</p>
          </div>
        )}

        {/* Dual-Floor Architectural Mini-Map Radar */}
        <div className="hidden md:block absolute top-4 right-4 w-52 rounded-2xl bg-navy-950/88 border border-white/15 backdrop-blur-md p-2.5 shadow-xl">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-300 mb-1.5">
            <span>Floor {mapFloor} Plan</span>
            <div className="flex gap-1">
              {([1, 2] as const).map((fl) => (
                <button
                  key={fl}
                  type="button"
                  onClick={() => setMapFloor(fl)}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                    mapFloor === fl ? 'bg-cyan-500 text-navy-950' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  F{fl}
                </button>
              ))}
            </div>
          </div>
          <div className="relative w-full h-36 rounded-lg bg-navy-900/95 border border-white/10 overflow-hidden">
            {miniMapZones.zones.map((z) => {
              const left = ((z.minX - miniMapZones.minX) / (miniMapZones.maxX - miniMapZones.minX)) * 100
              const top = ((z.minZ - miniMapZones.minZ) / (miniMapZones.maxZ - miniMapZones.minZ)) * 100
              const width = ((z.maxX - z.minX) / (miniMapZones.maxX - miniMapZones.minX)) * 100
              const height = ((z.maxZ - z.minZ) / (miniMapZones.maxZ - miniMapZones.minZ)) * 100
              return (
                <div
                  key={z.id}
                  style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}
                  className="absolute bg-cyan-400/15 border border-cyan-400/35"
                />
              )
            })}
            {miniMapZones.teleports.map((spot) => {
              const pos = miniMapZones.toPx(spot.x, spot.z)
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => teleportTo(spot.x, spot.z, spot.yaw, spot.floor)}
                  style={{ left: pos.left, top: pos.top, backgroundColor: spot.color }}
                  title={`Teleport: ${spot.label}`}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full hover:scale-150 transition-transform"
                />
              )
            })}
            {playerRadar.floor === mapFloor && (
              <div
                style={{
                  ...miniMapZones.toPx(playerRadar.x, playerRadar.z),
                  transform: `translate(-50%, -50%) rotate(${-playerRadar.yaw}rad)`,
                }}
                className="absolute w-3.5 h-3.5"
              >
                <div className="w-0 h-0 mx-auto border-l-[5px] border-r-[5px] border-b-[11px] border-l-transparent border-r-transparent border-b-gold-300" />
              </div>
            )}
          </div>
          <p className="text-[10px] text-slate-400 mt-1.5 text-center">Click dots on F1/F2 to teleport</p>
        </div>

        {/* Touch & Mobile Virtual Walk Pad */}
        <div className="md:hidden absolute bottom-4 left-4 grid grid-cols-3 gap-1.5 w-32 select-none">
          <div />
          <button
            type="button"
            onTouchStart={() => {
              virtualMoveRef.current.forward = 1
            }}
            onTouchEnd={() => {
              virtualMoveRef.current.forward = 0
            }}
            className="h-10 rounded-xl bg-navy-900/90 border border-white/20 text-white text-xs font-bold"
          >
            ▲
          </button>
          <div />
          <button
            type="button"
            onTouchStart={() => {
              virtualMoveRef.current.strafe = -1
            }}
            onTouchEnd={() => {
              virtualMoveRef.current.strafe = 0
            }}
            className="h-10 rounded-xl bg-navy-900/90 border border-white/20 text-white text-xs font-bold"
          >
            ◀
          </button>
          <button
            type="button"
            onTouchStart={() => {
              virtualMoveRef.current.forward = -1
            }}
            onTouchEnd={() => {
              virtualMoveRef.current.forward = 0
            }}
            className="h-10 rounded-xl bg-navy-900/90 border border-white/20 text-white text-xs font-bold"
          >
            ▼
          </button>
          <button
            type="button"
            onTouchStart={() => {
              virtualMoveRef.current.strafe = 1
            }}
            onTouchEnd={() => {
              virtualMoveRef.current.strafe = 0
            }}
            className="h-10 rounded-xl bg-navy-900/90 border border-white/20 text-white text-xs font-bold"
          >
            ▶
          </button>
        </div>

        {/* Bottom HUD Controls Guide */}
        <div className="hidden sm:flex absolute bottom-3 left-3 px-3 py-1.5 rounded-xl bg-navy-950/80 border border-white/10 text-[11px] text-slate-300 items-center gap-3 backdrop-blur-md">
          <span>
            <strong className="text-cyan-300">WASD / Space</strong> Walk &amp; Jump
          </span>
          <span>
            <strong className="text-cyan-300">Drag / Lock</strong> Look
          </span>
          <span>
            <strong className="text-gold-300">Stairs / Elevator</strong> Floor 2
          </span>
          <span>
            <strong className="text-emerald-300">Click / E</strong> Interact
          </span>
          <span className="font-mono text-emerald-300">{fpsDisplay} FPS</span>
          <button
            type="button"
            onClick={() => setPauseMenuOpen(true)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white"
            title="Pause & Settings (ESC)"
          >
            <SlidersHorizontal className="w-3 h-3" /> Menu
          </button>
        </div>

        {/* ESC Pause & Lab Portal Directory Modal */}
        {pauseMenuOpen && !selectedPayload && (
          <div className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-navy-950/85 backdrop-blur-xl">
            <div className="w-full max-w-2xl rounded-3xl border border-gold-400/35 bg-navy-900/95 p-6 shadow-2xl space-y-5 max-h-[86vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-gold-300">
                    MEMORA 2046 • PAUSE &amp; WING DIRECTORY
                  </span>
                  <h3 className="font-display text-xl font-bold text-white">Museum Controls &amp; Dedicated 3D Suites</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPauseMenuOpen(false)}
                  className="p-2 rounded-xl border border-white/10 text-slate-300 hover:text-white"
                  aria-label="Resume 3D Museum"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="font-mono text-slate-400 mb-1.5">Quality Preset ({fpsDisplay} FPS)</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['ultra', 'balanced', 'eco'] as QualityTier[]).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setQuality(q)}
                        className={`py-2 rounded-xl border font-semibold capitalize ${
                          quality === q ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200' : 'border-white/10 text-slate-300'
                        }`}
                      >
                        {q === 'ultra' ? 'High' : q === 'balanced' ? 'Balanced' : 'Eco'}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="block space-y-1.5">
                  <div className="flex justify-between">
                    <span className="font-mono text-slate-400">Look Sensitivity</span>
                    <span className="font-mono text-cyan-300">{sensitivity.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={sensitivity}
                    onChange={(e) => setSensitivity(Number(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <p className="font-mono text-[10px] uppercase text-emerald-300 font-bold">Enter Full 3D Laboratory Buildings</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  {[
                    { to: '/eco-lab', label: 'Eco Impact Lab 3D' },
                    { to: '/impact-ai', label: 'IMPACT AI Center' },
                    { to: '/detective', label: 'Human or AI? Lab' },
                    { to: '/barriers', label: 'Break the Barriers 3D' },
                    { to: '/sport-advisor', label: 'Smart Sport Lab 3D' },
                    { to: '/horizon-2046', label: 'Horizon 2046 3D City' },
                    { to: '/museum', label: 'Digital Galleries 3D' },
                    { to: '/future-twin', label: 'Future Twin Sim 3D' },
                    { to: '/time-capsule', label: 'Time Capsule Vault' },
                    { to: '/future-quest', label: 'Future Quest Rotunda' },
                    { to: '/constellation', label: 'Knowledge Constellation' },
                    { to: '/passport', label: 'Future Passport Hall' },
                  ].map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setPauseMenuOpen(false)}
                      className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 hover:border-cyan-400 text-slate-100 font-semibold text-center"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button type="button" onClick={() => setPauseMenuOpen(false)} className="btn-gold px-5 py-2 rounded-xl text-xs font-bold">
                  Resume Exploration
                </button>
                <Link to="/portal" className="btn-outline px-4 py-2 rounded-xl text-xs">
                  2D Accessible Alternative
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Interactive Lab Modal (all 7 museum laboratories playable inside 3D!) */}
        {selectedPayload && selectedPayload.kind === 'installation' && (
          <Museum3DLabsModal
            payload={selectedPayload}
            onClose={() => setSelectedPayload(null)}
            onRideElevator={() => rideElevator(activeFloor === 1 ? 2 : 1)}
          />
        )}

        {/* Interactive Artifact Modal with Live 360° 3D Rotatable Model + IMPACT AI */}
        {selectedPayload && selectedPayload.kind === 'innovation' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-md">
            <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border border-gold-400/35 bg-navy-900/95 p-6 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-cyan-300">
                    {selectedPayload.innovation.year_introduced}–{selectedPayload.innovation.year_horizon} •{' '}
                    {selectedPayload.innovation.category_name || 'Future Innovation'}
                  </span>
                  <h2 className="font-display text-2xl font-bold text-white mt-1">
                    {selectedPayload.innovation.title}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInspect3DMode((v) => !v)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 ${
                      inspect3DMode
                        ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200'
                        : 'border-white/15 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {inspect3DMode ? 'Hide 360° Model' : 'Inspect 3D Model'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPayload(null)}
                    className="p-2 rounded-xl border border-white/10 hover:bg-white/10 text-slate-300"
                    aria-label="Close exhibit panel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {inspect3DMode && (
                <Object3DInspector
                  preset={selectedPayload.modelPreset}
                  label={selectedPayload.innovation.title}
                />
              )}

              <p className="text-sm text-slate-200 leading-relaxed">
                {selectedPayload.innovation.summary}
              </p>

              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                  <p className="font-mono uppercase tracking-wider text-gold-300 mb-1">2046 Impact</p>
                  <p className="text-slate-300">{selectedPayload.innovation.impact_description}</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                  <p className="font-mono uppercase tracking-wider text-emerald-300 mb-1">
                    Ethical Safeguards
                  </p>
                  <p className="text-slate-300">{selectedPayload.innovation.ethical_considerations}</p>
                </div>
              </div>

              {aiExplain && (
                <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-400/25 space-y-2">
                  <p className="text-xs font-semibold text-cyan-200 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    IMPACT AI Curator Explanation ({aiExplain.model_used})
                  </p>
                  <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                    {aiExplain.simplified_summary || aiExplain.answer}
                  </p>
                  {aiExplain.sources.length > 0 && (
                    <p className="text-[11px] text-slate-400">
                      Sources: {aiExplain.sources.map((s) => s.title).join(' · ')}
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleAskAIForSelected('standard')}
                    disabled={aiLoading}
                    className="btn-gold px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {aiLoading ? 'Consulting IMPACT AI...' : 'Ask IMPACT AI'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAskAIForSelected('simplified')}
                    disabled={aiLoading}
                    className="btn-outline px-3 py-2 rounded-xl text-xs"
                  >
                    Simple Explanation
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      toggleSaveArtifact({
                        id: selectedPayload.innovation.slug,
                        title: selectedPayload.innovation.title,
                        category: selectedPayload.innovation.category_name || 'Innovation',
                        year: `${selectedPayload.innovation.year_introduced}–${selectedPayload.innovation.year_horizon}`,
                        artifactCode: selectedPayload.innovation.artifact_code,
                        image: '/images/gallery-exhibits.jpg',
                        summary: selectedPayload.innovation.summary,
                      })
                    }
                    className="btn-outline px-3 py-2 rounded-xl text-xs flex items-center gap-1"
                  >
                    <Award className="w-3.5 h-3.5 text-gold-300" />
                    {isArtifactSaved(selectedPayload.innovation.slug) ? 'Saved' : 'Save'}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPayload(null)
                    navigate('/museum')
                  }}
                  className="btn-outline px-3 py-2 rounded-xl text-xs flex items-center gap-1"
                >
                  <DoorOpen className="w-3.5 h-3.5" />
                  2D Gallery View
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
