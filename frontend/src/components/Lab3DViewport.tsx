import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as THREE from 'three'
import {
  BookOpen,
  Compass,
  DoorOpen,
  Headphones,
  Layers,
  MapPin,
  Monitor,
  Music,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { useMuseumExperience, type AudioTrack } from '../context/MuseumExperienceContext'
import { MuseumAudioEngine } from '../utils/museumAudio'
import { createLiveScreenTexture, drawScreenCanvas } from '../three/labTextures'
import { makePlacardTexture } from '../three/museumTextures'
import { PlayerController } from '../three/systems/PlayerController'

export type LabQualityTier = 'ultra' | 'balanced' | 'eco'

export interface LabStationQuickJump {
  id: string
  label: string
  x: number
  z: number
  yaw: number
  color: string
}

export interface LabCorridorLink {
  id: string
  label: string
  route: string
  x: number
  z: number
  rotY: number
  colorHex: string
}

export interface WalkBoxObstacle {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

interface InternalInteractable {
  id: string
  title: string
  subtitle: string
  kind: 'station' | 'door'
  position: THREE.Vector3
  onActivate: () => void
}

interface InternalDoor {
  route: string
  center: THREE.Vector3
  rotY: number
  leftLeaf: THREE.Mesh
  rightLeaf: THREE.Mesh
  openAmount: number
}

export interface LabSceneBuilderHelpers {
  scene: THREE.Scene
  highQuality: boolean
  trimMat: THREE.MeshStandardMaterial
  wallMat: THREE.MeshStandardMaterial
  glassMat: THREE.MeshPhysicalMaterial
  darkMetalMat: THREE.MeshStandardMaterial
  setWalkBounds: (bounds: {
    minX: number
    maxX: number
    minZ: number
    maxZ: number
    obstacles?: WalkBoxObstacle[]
  }) => void
  addInteractable: (cfg: {
    id: string
    title: string
    subtitle: string
    kind?: 'station' | 'door'
    position: THREE.Vector3
    parent: THREE.Object3D
    hitGeo: THREE.BufferGeometry
    hitY?: number
    onActivate: () => void
  }) => void
  addMonitorScreen: (cfg: {
    id: string
    title: string
    subtitle: string
    x: number
    y: number
    z: number
    rotY?: number
    width?: number
    height?: number
    screenOpts: Parameters<typeof drawScreenCanvas>[1]
    onActivate?: () => void
  }) => {
    group: THREE.Group
    update: (next: Parameters<typeof drawScreenCanvas>[1]) => void
  }
  addCorridorDoor: (cfg: {
    id: string
    wingTag: string
    title: string
    route: string
    x: number
    z: number
    rotY?: number
    colorHex?: string
  }) => void
  onAnimate: (cb: (now: number, dt: number, playerPos: THREE.Vector3) => void) => void
}

export interface Lab3DViewportProps {
  labCode: string
  labTitle: string
  labSubtitle: string
  accentColor: string
  audioTrack?: AudioTrack
  spawnPos?: [number, number, number]
  spawnYaw?: number
  stations: LabStationQuickJump[]
  corridorLinks?: LabCorridorLink[]
  sceneDeps?: unknown[]
  buildScene: (helpers: LabSceneBuilderHelpers) => void
  activeStationTitle?: string | null
  onCloseStation?: () => void
  stationModalContent?: ReactNode
  onSwitchTo2D?: () => void
  mapBounds?: { minX: number; maxX: number; minZ: number; maxZ: number }
}

export function Lab3DViewport({
  labCode,
  labTitle,
  labSubtitle,
  accentColor,
  audioTrack,
  spawnPos = [0, 1.7, 13],
  spawnYaw = 0,
  stations,
  corridorLinks = [],
  sceneDeps = [],
  buildScene,
  activeStationTitle,
  onCloseStation,
  stationModalContent,
  onSwitchTo2D,
  mapBounds = { minX: -24, maxX: 24, minZ: -24, maxZ: 24 },
}: Lab3DViewportProps) {
  const navigate = useNavigate()
  const { setBookGuideOpen, setFloorPlanOpen, playAudio } = useMuseumExperience()

  const mountRef = useRef<HTMLDivElement | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const audioRef = useRef<MuseumAudioEngine | null>(null)

  const [quality, setQuality] = useState<LabQualityTier>('balanced')
  const [webglError, setWebglError] = useState<string | null>(null)
  const [isPointerLocked, setIsPointerLocked] = useState(false)
  const [showIntroHint, setShowIntroHint] = useState(true)
  const [ambientOn, setAmbientOn] = useState(false)
  const [musicOn, setMusicOn] = useState(false)
  const [pauseMenuOpen, setPauseMenuOpen] = useState(false)
  const [sensitivity, setSensitivity] = useState(1.0)
  const [fpsDisplay, setFpsDisplay] = useState(60)
  const [hovered, setHovered] = useState<{ title: string; subtitle: string; kind: 'station' | 'door' } | null>(
    null,
  )
  const [radar, setRadar] = useState<{ x: number; z: number; yaw: number }>({
    x: spawnPos[0],
    z: spawnPos[2],
    yaw: spawnYaw,
  })

  const modalOpenRef = useRef(false)
  modalOpenRef.current = Boolean(stationModalContent) || pauseMenuOpen

  const sensitivityRef = useRef(1.0)
  sensitivityRef.current = sensitivity

  const playerCtrlRef = useRef(new PlayerController(spawnPos, spawnYaw))
  const playerRef = playerCtrlRef

  const keysRef = useRef<Record<string, boolean>>({})
  const virtualMoveRef = useRef({ forward: 0, strafe: 0 })
  const draggingLookRef = useRef({ active: false, lastX: 0, lastY: 0 })

  const buildSceneRef = useRef(buildScene)
  buildSceneRef.current = buildScene

  const navigateRef = useRef(navigate)
  navigateRef.current = navigate

  useEffect(() => {
    const engine = new MuseumAudioEngine()
    audioRef.current = engine
    return () => engine.dispose()
  }, [])

  const teleportTo = useCallback((x: number, z: number, yaw = 0) => {
    playerRef.current.pos.set(x, 1.7, z)
    playerRef.current.yaw = yaw
    playerRef.current.pitch = 0
    setRadar({ x, z, yaw })
    setShowIntroHint(false)
    audioRef.current?.playChime(659.25)
  }, [])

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
      setWebglError('WebGL is unavailable on this browser. Switching to 2D Accessible Mode.')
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
    renderer.toneMappingExposure = 1.15
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#040916')
    scene.fog = new THREE.FogExp2('#050A18', quality === 'eco' ? 0.015 : 0.01)

    const camera = new THREE.PerspectiveCamera(
      68,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      200,
    )
    scene.add(camera)

    // PMREM metallic/glass environment reflection
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envScene = new THREE.Scene()
    envScene.background = new THREE.Color(0x0b152c)
    const e1 = new THREE.Mesh(
      new THREE.SphereGeometry(2, 12, 12),
      new THREE.MeshBasicMaterial({ color: accentColor }),
    )
    e1.position.set(12, 14, 8)
    const e2 = new THREE.Mesh(
      new THREE.SphereGeometry(2, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xd4af63 }),
    )
    e2.position.set(-12, 12, -8)
    envScene.add(e1, e2)
    scene.environment = pmrem.fromScene(envScene, 0.04).texture
    pmrem.dispose()

    scene.add(new THREE.AmbientLight(0xdbeafe, 0.62))
    scene.add(new THREE.HemisphereLight(0xf5f2ea, 0x070c18, 0.78))

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x0b1428, roughness: 0.62, metalness: 0.25 })
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x162238, roughness: 0.35, metalness: 0.78 })
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xd4af63, roughness: 0.26, metalness: 0.86 })
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.22,
      roughness: 0.1,
      metalness: 0.12,
    })

    let walkBounds = { minX: -20, maxX: 20, minZ: -20, maxZ: 20 }
    let obstacles: WalkBoxObstacle[] = []
    const interactables: InternalInteractable[] = []
    const clickableMeshes: THREE.Object3D[] = []
    const doors: InternalDoor[] = []
    const animCallbacks: ((now: number, dt: number, playerPos: THREE.Vector3) => void)[] = []

    const helpers: LabSceneBuilderHelpers = {
      scene,
      highQuality,
      trimMat,
      wallMat,
      glassMat,
      darkMetalMat,
      setWalkBounds: ({ minX, maxX, minZ, maxZ, obstacles: obs }) => {
        walkBounds = { minX, maxX, minZ, maxZ }
        obstacles = obs ?? []
      },
      addInteractable: ({
        id,
        title,
        subtitle,
        kind = 'station',
        position,
        parent,
        hitGeo,
        hitY = 1.4,
        onActivate,
      }) => {
        const hitbox = new THREE.Mesh(hitGeo, new THREE.MeshBasicMaterial({ visible: false }))
        hitbox.position.y = hitY
        hitbox.userData.labInteractIdx = interactables.length
        parent.add(hitbox)
        clickableMeshes.push(hitbox)
        interactables.push({
          id,
          title,
          subtitle,
          kind,
          position: position.clone(),
          onActivate,
        })
      },
      addMonitorScreen: ({
        id,
        title,
        subtitle,
        x,
        y,
        z,
        rotY = 0,
        width = 4.6,
        height = 2.9,
        screenOpts,
        onActivate,
      }) => {
        const group = new THREE.Group()
        group.position.set(x, y, z)
        group.rotation.y = rotY

        const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.24, height + 0.24, 0.16), darkMetalMat)
        const bezel = new THREE.Mesh(
          new THREE.BoxGeometry(width + 0.08, height + 0.08, 0.19),
          new THREE.MeshStandardMaterial({
            color: screenOpts.accentHex ?? accentColor,
            emissive: screenOpts.accentHex ?? accentColor,
            emissiveIntensity: 0.35,
          }),
        )
        const { texture, update } = createLiveScreenTexture(screenOpts)
        const screen = new THREE.Mesh(
          new THREE.PlaneGeometry(width, height),
          new THREE.MeshBasicMaterial({ map: texture }),
        )
        screen.position.z = 0.11

        // Stand / column support if mounted near floor
        if (y < 2.8) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, y, 0.28), darkMetalMat)
          leg.position.set(0, -y / 2, -0.05)
          group.add(leg)
        }

        group.add(frame, bezel, screen)
        scene.add(group)

        if (onActivate) {
          helpers.addInteractable({
            id,
            title,
            subtitle,
            kind: 'station',
            position: new THREE.Vector3(x, y, z),
            parent: group,
            hitGeo: new THREE.BoxGeometry(width + 0.4, height + 0.6, 1.2),
            hitY: 0,
            onActivate,
          })
        }

        return { group, update }
      },
      addCorridorDoor: ({ id, wingTag, title, route, x, z, rotY = 0, colorHex = '#22D3EE' }) => {
        const doorGroup = new THREE.Group()
        doorGroup.position.set(x, 0, z)
        doorGroup.rotation.y = rotY

        const frameMat = new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 0.45,
          roughness: 0.25,
        })
        const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 5.4, 0.6), darkMetalMat)
        leftPillar.position.set(-2.35, 2.7, 0)
        const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 5.4, 0.6), darkMetalMat)
        rightPillar.position.set(2.35, 2.7, 0)
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.45, 0.65), frameMat)
        lintel.position.set(0, 5.4, 0)

        const placard = new THREE.Mesh(
          new THREE.PlaneGeometry(4.2, 1.15),
          new THREE.MeshBasicMaterial({
            map: makePlacardTexture(wingTag, `→ ${title}`, colorHex),
            side: THREE.DoubleSide,
          }),
        )
        placard.position.set(0, 6.25, 0.1)

        const leafMat = new THREE.MeshPhysicalMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.36,
          roughness: 0.1,
          metalness: 0.25,
        })
        const leftLeaf = new THREE.Mesh(new THREE.BoxGeometry(2.15, 5.1, 0.14), leafMat)
        leftLeaf.position.set(-1.1, 2.55, 0)
        const rightLeaf = new THREE.Mesh(new THREE.BoxGeometry(2.15, 5.1, 0.14), leafMat)
        rightLeaf.position.set(1.1, 2.55, 0)

        doorGroup.add(leftPillar, rightPillar, lintel, placard, leftLeaf, rightLeaf)
        scene.add(doorGroup)

        doors.push({
          route,
          center: new THREE.Vector3(x, 0, z),
          rotY,
          leftLeaf,
          rightLeaf,
          openAmount: 0,
        })

        helpers.addInteractable({
          id,
          title: `Enter ${title}`,
          subtitle: `${wingTag} • Walk through door or press [E]`,
          kind: 'door',
          position: new THREE.Vector3(x, 2.2, z),
          parent: doorGroup,
          hitGeo: new THREE.BoxGeometry(4.6, 5.2, 1.6),
          hitY: 2.6,
          onActivate: () => {
            if (document.pointerLockElement) document.exitPointerLock()
            audioRef.current?.playChime(783.99)
            navigateRef.current(route)
          },
        })
      },
      onAnimate: (cb) => animCallbacks.push(cb),
    }

    buildSceneRef.current(helpers)

    const raycaster = new THREE.Raycaster()
    const centerNDC = new THREE.Vector2(0, 0)

    const handlePointerLockChange = () => {
      const locked = document.pointerLockElement === renderer.domElement
      setIsPointerLocked(locked)
      if (locked) setShowIntroHint(false)
    }

    const triggerCenterInteractable = () => {
      raycaster.setFromCamera(centerNDC, camera)
      const hits = raycaster.intersectObjects(clickableMeshes, false)
      const hit = hits.find((h) => h.distance <= 11.5)
      if (hit) {
        const idx = hit.object.userData.labInteractIdx as number | undefined
        const found = typeof idx === 'number' ? interactables[idx] : undefined
        if (found) {
          if (document.pointerLockElement) document.exitPointerLock()
          audioRef.current?.playChime(found.kind === 'door' ? 783.99 : 659.25)
          found.onActivate()
        }
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return
      const key = e.key.toLowerCase()
      keysRef.current[key] = true
      if (key === ' ' && !modalOpenRef.current) {
        e.preventDefault()
        playerRef.current.triggerJump()
      } else if (key === 'escape') {
        if (!stationModalContent) {
          setPauseMenuOpen((v) => !v)
        }
      } else if (key === 'e' && !modalOpenRef.current) {
        triggerCenterInteractable()
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (modalOpenRef.current) return
      if (document.pointerLockElement === renderer.domElement) {
        playerRef.current.lookDelta(e.movementX, e.movementY, 0.0022 * sensitivityRef.current)
      } else if (draggingLookRef.current.active) {
        const dx = e.clientX - draggingLookRef.current.lastX
        const dy = e.clientY - draggingLookRef.current.lastY
        draggingLookRef.current.lastX = e.clientX
        draggingLookRef.current.lastY = e.clientY
        playerRef.current.lookDelta(dx, dy, 0.0045 * sensitivityRef.current)
      }
    }

    const handleMouseDown = (e: MouseEvent) => {
      if (modalOpenRef.current) return
      setShowIntroHint(false)
      if (e.button === 0) {
        draggingLookRef.current = { active: true, lastX: e.clientX, lastY: e.clientY }
      }
    }

    const handleMouseUp = () => {
      draggingLookRef.current.active = false
    }

    const handleClick = (e: MouseEvent) => {
      if (modalOpenRef.current) return
      const rect = renderer.domElement.getBoundingClientRect()
      const mouseNDC =
        document.pointerLockElement === renderer.domElement
          ? centerNDC
          : new THREE.Vector2(
              ((e.clientX - rect.left) / rect.width) * 2 - 1,
              -((e.clientY - rect.top) / rect.height) * 2 + 1,
            )
      raycaster.setFromCamera(mouseNDC, camera)
      const hits = raycaster.intersectObjects(clickableMeshes, false)
      const hit = hits.find((h) => h.distance <= 16.0)
      if (hit) {
        const idx = hit.object.userData.labInteractIdx as number | undefined
        const found = typeof idx === 'number' ? interactables[idx] : undefined
        if (found) {
          if (document.pointerLockElement) document.exitPointerLock()
          audioRef.current?.playChime(found.kind === 'door' ? 783.99 : 659.25)
          found.onActivate()
        }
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
    let doorCooldown = 0

    const getGroundAt = (nx: number, nz: number): number | null => {
      if (nx < walkBounds.minX || nx > walkBounds.maxX || nz < walkBounds.minZ || nz > walkBounds.maxZ) {
        return null
      }
      for (const ob of obstacles) {
        if (nx >= ob.minX && nx <= ob.maxX && nz >= ob.minZ && nz <= ob.maxZ) {
          return null
        }
      }
      return 0
    }

    let frameCounter = 0
    let fpsAccumulator = 0

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate)
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      frameCounter++
      fpsAccumulator += dt
      if (fpsAccumulator >= 0.8) {
        setFpsDisplay(Math.round(frameCounter / fpsAccumulator))
        frameCounter = 0
        fpsAccumulator = 0
      }

      if (doorCooldown > 0) doorCooldown -= dt

      const p = playerRef.current
      animCallbacks.forEach((cb) => cb(now, dt, p.pos))

      // Proximity sliding corridor doors
      for (const door of doors) {
        const d = Math.hypot(p.pos.x - door.center.x, p.pos.z - door.center.z)
        const target = d < 5.2 ? 1.5 : 0
        door.openAmount += (target - door.openAmount) * Math.min(1, dt * 6.5)
        door.leftLeaf.position.x = -1.1 - door.openAmount
        door.rightLeaf.position.x = 1.1 + door.openAmount

        if (d < 1.15 && doorCooldown <= 0 && !modalOpenRef.current) {
          doorCooldown = 2.0
          if (document.pointerLockElement) document.exitPointerLock()
          navigateRef.current(door.route)
          return
        }
      }

      if (!modalOpenRef.current) {
        const keys = keysRef.current
        let forward = virtualMoveRef.current.forward
        let strafe = virtualMoveRef.current.strafe
        if (keys['w'] || keys['z'] || keys['arrowup']) forward += 1
        if (keys['s'] || keys['arrowdown']) forward -= 1
        if (keys['d'] || keys['arrowright']) strafe += 1
        if (keys['a'] || keys['q'] || keys['arrowleft']) strafe -= 1

        p.step(dt, { forward, strafe, sprint: Boolean(keys['shift']) }, getGroundAt)
      }

      p.applyToCamera(camera)

      if (now - hudTimer > 100) {
        hudTimer = now
        setRadar({ x: p.pos.x, z: p.pos.z, yaw: p.yaw })
        if (!modalOpenRef.current) {
          raycaster.setFromCamera(centerNDC, camera)
          const hits = raycaster.intersectObjects(clickableMeshes, false)
          const hit = hits.find((h) => h.distance <= 11.5)
          if (hit) {
            const idx = hit.object.userData.labInteractIdx as number | undefined
            const found = typeof idx === 'number' ? interactables[idx] : undefined
            if (found) {
              setHovered({ title: found.title, subtitle: found.subtitle, kind: found.kind })
            } else {
              setHovered(null)
            }
          } else {
            setHovered(null)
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
      rendererRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quality, accentColor, ...sceneDeps])

  const requestWalkLock = () => {
    setShowIntroHint(false)
    rendererRef.current?.domElement?.requestPointerLock?.()
  }

  const toRadarPx = (x: number, z: number) => ({
    left: `${Math.max(4, Math.min(96, ((x - mapBounds.minX) / (mapBounds.maxX - mapBounds.minX)) * 100))}%`,
    top: `${Math.max(4, Math.min(96, ((z - mapBounds.minZ) / (mapBounds.maxZ - mapBounds.minZ)) * 100))}%`,
  })

  if (webglError) {
    return (
      <div className="surface-card rounded-3xl p-8 max-w-2xl mx-auto text-center space-y-4">
        <h2 className="font-display text-2xl font-bold">{labTitle}</h2>
        <p className="text-sm text-[var(--fh-muted)]">{webglError}</p>
        {onSwitchTo2D && (
          <button type="button" onClick={onSwitchTo2D} className="btn-gold px-5 py-2.5 rounded-xl text-xs font-bold">
            Open Accessible 2D Mode
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Top 3D Lab HUD Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl border border-white/10 bg-navy-900/75 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className="px-2.5 py-1 rounded-lg text-[11px] font-mono uppercase tracking-[0.18em] font-bold border"
            style={{ color: accentColor, borderColor: `${accentColor}55`, backgroundColor: `${accentColor}15` }}
          >
            {labCode}
          </span>
          <div>
            <h1 className="font-display font-bold text-base sm:text-lg text-white leading-tight">{labTitle}</h1>
            <p className="text-[11px] text-slate-400 hidden sm:block">{labSubtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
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
            onClick={() => teleportTo(spawnPos[0], spawnPos[2], spawnYaw)}
            className="btn-outline px-2.5 py-1.5 rounded-xl text-xs flex items-center gap-1"
            title="Reset position inside laboratory"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] p-0.5 text-[11px]">
            {(['ultra', 'balanced', 'eco'] as LabQualityTier[]).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setQuality(q)}
                className={`px-2 py-1 rounded-lg capitalize ${
                  quality === q ? 'bg-cyan-500/25 text-cyan-200 font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {q === 'ultra' ? 'High' : q === 'balanced' ? 'Balanced' : 'Eco'}
              </button>
            ))}
          </div>

          {audioTrack && (
            <button
              type="button"
              onClick={() => playAudio(audioTrack)}
              className="btn-outline px-2.5 py-1.5 rounded-xl text-xs flex items-center gap-1.5 text-cyan-200"
            >
              <Headphones className="w-3.5 h-3.5" /> Narration
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              const next = !ambientOn
              setAmbientOn(next)
              audioRef.current?.toggleAmbient(next)
            }}
            className={`px-2 py-1.5 rounded-xl text-xs border ${
              ambientOn ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200' : 'border-white/10 text-slate-300'
            }`}
            title="Toggle lab ambient sound"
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
            className={`px-2 py-1.5 rounded-xl text-xs border ${
              musicOn ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200' : 'border-white/10 text-slate-300'
            }`}
            title="Toggle music"
          >
            <Music className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setBookGuideOpen(true)}
            className="btn-outline px-2.5 py-1.5 rounded-xl text-xs flex items-center gap-1 text-gold-200"
          >
            <BookOpen className="w-3.5 h-3.5" /> Guide
          </button>

          <button
            type="button"
            onClick={() => setFloorPlanOpen(true)}
            className="btn-outline px-2.5 py-1.5 rounded-xl text-xs flex items-center gap-1"
          >
            <Layers className="w-3.5 h-3.5" /> Map
          </button>

          <Link to="/" className="btn-outline px-2.5 py-1.5 rounded-xl text-xs flex items-center gap-1 text-cyan-200">
            <Compass className="w-3.5 h-3.5" /> Main Hall
          </Link>

          {onSwitchTo2D && (
            <button
              type="button"
              onClick={onSwitchTo2D}
              className="btn-outline px-2.5 py-1.5 rounded-xl text-xs flex items-center gap-1 text-emerald-200"
            >
              <Monitor className="w-3.5 h-3.5" /> 2D Accessible
            </button>
          )}
        </div>
      </div>

      {/* In-Lab Interactive Stations & Connected Wing Corridors Rail */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mr-1">Stations:</span>
          {stations.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => teleportTo(st.x, st.z, st.yaw)}
              className="px-2.5 py-1 rounded-full text-[11px] font-medium border border-white/10 bg-navy-900/75 hover:border-cyan-400/50 transition-colors flex items-center gap-1.5"
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: st.color }} />
              {st.label}
            </button>
          ))}
        </div>

        {corridorLinks.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mr-1">Corridors:</span>
            {corridorLinks.map((c) => (
              <Link
                key={c.id}
                to={c.route}
                className="px-2.5 py-1 rounded-full text-[11px] font-mono border border-white/15 bg-white/[0.04] hover:border-gold-400/60 text-gold-200 flex items-center gap-1"
              >
                <DoorOpen className="w-3 h-3" /> {c.label}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Main 3D Architectural Canvas Viewport */}
      <div className="relative rounded-3xl overflow-hidden border border-cyan-400/20 bg-navy-950 h-[76vh] min-h-[540px] shadow-2xl">
        <div ref={mountRef} className="w-full h-full cursor-crosshair" />

        {showIntroHint && !stationModalContent && (
          <div className="absolute top-4 left-4 right-4 sm:right-auto sm:max-w-md rounded-2xl bg-navy-950/90 backdrop-blur-xl border border-cyan-400/30 p-4 space-y-2 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.2em]" style={{ color: accentColor }}>
                  {labCode} • 3D ARCHITECTURE
                </p>
                <h2 className="font-display text-lg font-bold text-white">{labTitle}</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowIntroHint(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-slate-400"
                aria-label="Dismiss hint"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Walk freely with <strong>WASD / Arrows</strong> and drag or lock the mouse to explore all interactive 3D
              stations, screens, models, and sliding corridor doors.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={requestWalkLock}
                className="btn-gold px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" /> Start Exploring (First-Person)
              </button>
            </div>
          </div>
        )}

        {/* Reticle */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div
            className={`w-3.5 h-3.5 rounded-full border-2 transition-all duration-150 ${
              hovered ? 'scale-150 border-gold-300 bg-gold-300/35' : 'border-cyan-300/60 bg-transparent'
            }`}
          />
        </div>

        {/* Look-at Hover Prompt */}
        {hovered && !stationModalContent && (
          <div className="pointer-events-none absolute bottom-20 left-1/2 -translate-x-1/2 px-4 py-2.5 rounded-2xl bg-navy-950/92 border border-gold-400/40 backdrop-blur-md text-center shadow-2xl max-w-sm">
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-gold-300">
              {hovered.kind === 'door' ? 'Sliding Corridor • Click / [E] / Walk In' : '3D Console • Click or [E] to Interact'}
            </p>
            <p className="text-sm font-semibold text-white">{hovered.title}</p>
            <p className="text-[11px] text-slate-400">{hovered.subtitle}</p>
          </div>
        )}

        {/* Lab Radar Mini-Map */}
        <div className="hidden md:block absolute top-4 right-4 w-48 rounded-2xl bg-navy-950/88 border border-white/15 backdrop-blur-md p-2.5 shadow-xl">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-300 mb-1.5">
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3 text-cyan-400" /> Lab Radar
            </span>
            <span>{stations.length} Stations</span>
          </div>
          <div className="relative w-full h-32 rounded-lg bg-navy-900/95 border border-white/10 overflow-hidden">
            {stations.map((st) => {
              const p = toRadarPx(st.x, st.z)
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => teleportTo(st.x, st.z, st.yaw)}
                  style={{ left: p.left, top: p.top, backgroundColor: st.color }}
                  title={`Walk to: ${st.label}`}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full hover:scale-150 transition-transform"
                />
              )
            })}
            {corridorLinks.map((d) => {
              const p = toRadarPx(d.x, d.z)
              return (
                <div
                  key={d.id}
                  style={{ left: p.left, top: p.top, borderColor: d.colorHex }}
                  title={d.label}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-1.5 border bg-white/20"
                />
              )
            })}
            <div
              style={{
                ...toRadarPx(radar.x, radar.z),
                transform: `translate(-50%, -50%) rotate(${-radar.yaw}rad)`,
              }}
              className="absolute w-3.5 h-3.5 pointer-events-none"
            >
              <div className="w-0 h-0 mx-auto border-l-[5px] border-r-[5px] border-b-[11px] border-l-transparent border-r-transparent border-b-gold-300" />
            </div>
          </div>
          <p className="text-[10px] text-slate-400 mt-1 text-center">Click dots to move to station</p>
        </div>

        {/* Mobile Touch Controls */}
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
            <strong className="text-gold-300">Doors / ESC</strong> Switch Lab / Pause
          </span>
          <span className="font-mono text-emerald-300">{fpsDisplay} FPS</span>
          <button
            type="button"
            onClick={() => setPauseMenuOpen(true)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white"
            title="Open Pause & Quality Settings"
          >
            <SlidersHorizontal className="w-3 h-3" /> Settings
          </button>
        </div>

        {/* ESC Pause & Settings Menu */}
        {pauseMenuOpen && !stationModalContent && (
          <div className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-navy-950/85 backdrop-blur-xl">
            <div className="w-full max-w-md rounded-3xl border border-gold-400/35 bg-navy-900/95 p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-gold-300">
                    MEMORA 2046 • PAUSE MENU
                  </span>
                  <h3 className="font-display text-xl font-bold text-white">{labTitle}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPauseMenuOpen(false)}
                  className="p-2 rounded-xl border border-white/10 text-slate-300 hover:text-white"
                  aria-label="Resume 3D exploration"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <p className="font-mono text-slate-400 mb-1.5">Render Quality Tier ({fpsDisplay} FPS)</p>
                  <div className="grid grid-cols-3 gap-2">
                    {(['ultra', 'balanced', 'eco'] as LabQualityTier[]).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setQuality(q)}
                        className={`py-2 rounded-xl border font-semibold capitalize ${
                          quality === q
                            ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                            : 'border-white/10 text-slate-300'
                        }`}
                      >
                        {q === 'ultra' ? 'High' : q === 'balanced' ? 'Balanced' : 'Eco'}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block space-y-1">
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

              <div className="grid sm:grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setPauseMenuOpen(false)}
                  className="btn-gold py-2.5 rounded-xl text-xs font-bold"
                >
                  Resume 3D Walk
                </button>
                <Link
                  to="/"
                  onClick={() => setPauseMenuOpen(false)}
                  className="btn-outline py-2.5 rounded-xl text-xs font-semibold text-center"
                >
                  Main Museum Atrium
                </Link>
              </div>
              {onSwitchTo2D && (
                <button
                  type="button"
                  onClick={() => {
                    setPauseMenuOpen(false)
                    onSwitchTo2D()
                  }}
                  className="w-full py-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 text-xs font-semibold text-emerald-200"
                >
                  Switch to Accessible 2D Alternative
                </button>
              )}
            </div>
          </div>
        )}

        {/* Interactive Station Overlay Modal (launched directly inside the 3D scene!) */}
        {stationModalContent && (
          <div className="absolute inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-navy-950/80 backdrop-blur-md">
            <div className="w-full max-w-4xl max-h-[86vh] overflow-y-auto rounded-3xl border border-cyan-400/35 bg-navy-900/95 p-5 sm:p-7 shadow-2xl space-y-5">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-[0.2em]" style={{ color: accentColor }}>
                    {labCode} • Interactive Holographic Workstation
                  </span>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                    {activeStationTitle || labTitle}
                  </h2>
                </div>
                {onCloseStation && (
                  <button
                    type="button"
                    onClick={onCloseStation}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/10 text-xs font-semibold text-white"
                  >
                    <X className="w-4 h-4" /> Resume 3D Walk
                  </button>
                )}
              </div>
              {stationModalContent}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
