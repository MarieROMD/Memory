import * as THREE from 'three'
import type { Innovation } from '../types/api'
import type { ModelPreset } from '../components/Object3DInspector'
import {
  makeDigitalScreenTexture,
  makeMarbleFloorTexture,
  makePlacardTexture,
  makeSkyCityPlazaTexture,
  makeSolarTowerTexture,
} from './museumTextures'

export interface WalkableZone {
  id: string
  floor: 1 | 2
  label: string
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export const FLOOR_HEIGHT = 8.0

export const WALKABLE_ZONES: WalkableZone[] = [
  // Floor 1 (y = 0)
  { id: 'welcome', floor: 1, label: 'Floor 1 • Entrance & Grand Rotunda', minX: -12.6, maxX: 12.6, minZ: -12.6, maxZ: 12.6 },
  { id: 'north_corridor', floor: 1, label: 'Floor 1 • North Corridor → IMPACT AI', minX: -3.2, maxX: 3.2, minZ: -22.5, maxZ: -12.2 },
  { id: 'impact_ai', floor: 1, label: 'Floor 1 • IMPACT AI Research Lab', minX: -10.4, maxX: 10.4, minZ: -41.4, maxZ: -21.8 },
  { id: 'west_corridor', floor: 1, label: 'Floor 1 • West Corridor → Digital Galleries', minX: -21.5, maxX: -12.2, minZ: -3.2, maxZ: 3.2 },
  { id: 'digital_museum', floor: 1, label: 'Floor 1 • Digital Museum Galleries', minX: -45.4, maxX: -20.8, minZ: -13.4, maxZ: 13.4 },
  { id: 'sw_corridor', floor: 1, label: 'Floor 1 • Atelier Corridor → Sport Lab', minX: -36.5, maxX: -29.5, minZ: 13.0, maxZ: 20.5 },
  { id: 'sport_advisor', floor: 1, label: 'Floor 1 • Smart Sport Advisor Lab', minX: -43.4, maxX: -22.4, minZ: 19.8, maxZ: 39.4 },
  { id: 'east_corridor', floor: 1, label: 'Floor 1 • East Corridor → Labs Atrium', minX: 12.2, maxX: 21.5, minZ: -3.2, maxZ: 3.2 },
  { id: 'east_hub', floor: 1, label: 'Floor 1 • East Laboratories Hub', minX: 20.8, maxX: 41.4, minZ: -11.4, maxZ: 11.4 },
  { id: 'ne_corridor', floor: 1, label: 'Floor 1 • Evidence Corridor → Human or AI?', minX: 27.5, maxX: 34.5, minZ: -16.5, maxZ: -11.0 },
  { id: 'detective_lab', floor: 1, label: 'Floor 1 • Human or AI? Investigation Lab', minX: 21.4, maxX: 42.4, minZ: -33.4, maxZ: -15.8 },
  { id: 'se_corridor', floor: 1, label: 'Floor 1 • Inclusion Corridor → Barriers Lab', minX: 27.5, maxX: 34.5, minZ: 11.0, maxZ: 16.5 },
  { id: 'barriers_lab', floor: 1, label: 'Floor 1 • Break the Barriers Lab', minX: 21.4, maxX: 42.4, minZ: 15.8, maxZ: 33.4 },

  // Floor 2 (y = 8.0)
  { id: 'upper_atrium', floor: 2, label: 'Floor 2 • Upper Sky-Bridge Atrium', minX: -12.6, maxX: 12.6, minZ: -12.6, maxZ: 14.5 },
  { id: 'passport_hall', floor: 2, label: 'Floor 2 • Future Passport & Vault Hall', minX: -17.4, maxX: 17.4, minZ: -33.4, maxZ: -11.8 },
  { id: 'horizon_city', floor: 2, label: 'Floor 2 • Horizon 2046 Futuristic City', minX: -29.2, maxX: 29.2, minZ: 13.5, maxZ: 53.2 },
]

export const ROOM_TELEPORTS: {
  id: string
  floor: 1 | 2
  label: string
  shortLabel: string
  x: number
  z: number
  yaw: number
  color: string
}[] = [
  { id: 'welcome', floor: 1, label: 'Entrance & Rotunda', shortLabel: 'Entrance', x: 0, z: 9.0, yaw: 0, color: '#D4AF63' },
  { id: 'digital_museum', floor: 1, label: 'Digital Museum', shortLabel: 'Galleries', x: -23.5, z: 0, yaw: Math.PI / 2, color: '#22D3EE' },
  { id: 'impact_ai', floor: 1, label: 'IMPACT AI Lab', shortLabel: 'IMPACT AI', x: 0, z: -24.5, yaw: 0, color: '#22D3EE' },
  { id: 'detective_lab', floor: 1, label: 'Human or AI? Lab', shortLabel: 'Human/AI', x: 31, z: -18, yaw: 0, color: '#38BDF8' },
  { id: 'barriers_lab', floor: 1, label: 'Break the Barriers', shortLabel: 'Barriers', x: 31, z: 18, yaw: Math.PI, color: '#10B981' },
  { id: 'sport_advisor', floor: 1, label: 'Smart Sport Lab', shortLabel: 'Sport Lab', x: -33, z: 22.5, yaw: Math.PI, color: '#34D399' },
  { id: 'horizon_city', floor: 2, label: 'Horizon 2046 City (F2)', shortLabel: 'Horizon 2046', x: 0, z: 18.5, yaw: Math.PI, color: '#D4AF63' },
  { id: 'passport_hall', floor: 2, label: 'Future Passport Hall (F2)', shortLabel: 'Passport', x: 0, z: -16.5, yaw: 0, color: '#10B981' },
]

export function isPointWalkableOnFloor(x: number, z: number, floor: 1 | 2): boolean {
  return WALKABLE_ZONES.some(
    (zone) => zone.floor === floor && x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ,
  )
}

export function isOnStaircase(x: number, z: number): boolean {
  return x >= -10.8 && x <= -6.2 && z >= -4.8 && z <= 10.6
}

export function getStaircaseElevation(z: number): number {
  const t = Math.max(0, Math.min(1, (10.0 - z) / 14.0))
  return t * FLOOR_HEIGHT
}

export function getRoomLabelAt(x: number, z: number, floor: 1 | 2): string {
  if (isOnStaircase(x, z)) return 'Grand Staircase (Floor 1 ↔ Floor 2)'
  const match = WALKABLE_ZONES.find(
    (zone) => zone.floor === floor && x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ,
  )
  return match?.label ?? `Floor ${floor} • MEMORA Museum`
}

export type LabModuleId =
  | 'welcome_2046'
  | 'impact_ai'
  | 'detective'
  | 'barriers'
  | 'sport_advisor'
  | 'horizon_2046'
  | 'future_twin'
  | 'passport'
  | 'time_capsule'
  | 'constellation'
  | 'eco_lab'
  | 'elevator'

export type InteractablePayload =
  | { kind: 'innovation'; innovation: Innovation; modelPreset: ModelPreset }
  | {
      kind: 'installation'
      moduleId: LabModuleId
      modelPreset: ModelPreset
      title: string
      subtitle: string
      route: string
      description: string
      highlights: string[]
      accentColor: string
    }

export interface SceneInteractable {
  id: string
  floor: 1 | 2
  position: THREE.Vector3
  payload: InteractablePayload
  animatedObject?: THREE.Object3D
  secondaryObject?: THREE.Object3D
}

interface SlidingDoor {
  floor: 1 | 2
  axis: 'x' | 'z'
  center: THREE.Vector3
  leftLeaf: THREE.Mesh
  rightLeaf: THREE.Mesh
  leftClosedPos: number
  rightClosedPos: number
  openAmount: number
}

function createArtifactSculpture(index: number, colorHex: number): THREE.Group {
  const group = new THREE.Group()
  const matPrimary = new THREE.MeshStandardMaterial({
    color: colorHex,
    metalness: 0.6,
    roughness: 0.22,
    emissive: colorHex,
    emissiveIntensity: 0.28,
  })
  const matGold = new THREE.MeshStandardMaterial({
    color: 0xd4af63,
    metalness: 0.85,
    roughness: 0.2,
  })

  const variant = index % 5
  if (variant === 0) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 16, 48), matPrimary)
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.22, 16), matGold)
    hub.rotation.x = Math.PI / 2
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 12, 32), matGold)
    group.add(wheel, hub, innerRing)
  } else if (variant === 1) {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), matPrimary)
    const cage = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.56, 0),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true, transparent: true, opacity: 0.55 }),
    )
    group.add(core, cage)
  } else if (variant === 2) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 0.65), matGold)
    base.position.y = -0.25
    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.55, 8), matPrimary)
    t1.position.set(-0.14, 0.05, 0)
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.72, 8), matPrimary)
    t2.position.set(0.16, 0.12, 0.1)
    group.add(base, t1, t2)
  } else if (variant === 3) {
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 16, 16),
        i % 2 === 0 ? matPrimary : matGold,
      )
      sphere.position.set(Math.cos(angle) * 0.34, (i - 2.5) * 0.13, Math.sin(angle) * 0.34)
      group.add(sphere)
    }
  } else {
    group.add(new THREE.Mesh(new THREE.TorusKnotGeometry(0.3, 0.08, 64, 12), matPrimary))
  }
  return group
}

function createGravelBikeSculpture(): THREE.Group {
  const bike = new THREE.Group()
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    metalness: 0.8,
    roughness: 0.25,
    emissive: 0x064e3b,
    emissiveIntensity: 0.3,
  })
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, metalness: 0.2 })
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd4af63, metalness: 0.85, roughness: 0.2 })

  ;[-1.05, 1.05].forEach((wx) => {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.07, 14, 42), wheelMat)
    tire.position.set(wx, 0.62, 0)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.025, 10, 42), rimMat)
    rim.position.set(wx, 0.62, 0)
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 12), rimMat)
    hub.rotation.x = Math.PI / 2
    hub.position.set(wx, 0.62, 0)
    bike.add(tire, rim, hub)
  })

  const addTube = (p1: [number, number, number], p2: [number, number, number], r = 0.035) => {
    const v1 = new THREE.Vector3(...p1)
    const v2 = new THREE.Vector3(...p2)
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(r, r, v1.distanceTo(v2), 10), frameMat)
    tube.position.copy(v1).add(v2).multiplyScalar(0.5)
    tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v2.clone().sub(v1).normalize())
    bike.add(tube)
  }

  addTube([-1.05, 0.62, 0], [-0.15, 0.56, 0], 0.028)
  addTube([-1.05, 0.62, 0], [-0.3, 1.32, 0], 0.025)
  addTube([-0.15, 0.56, 0], [-0.35, 1.48, 0], 0.036)
  addTube([-0.15, 0.56, 0], [0.68, 1.28, 0], 0.04)
  addTube([-0.3, 1.32, 0], [0.68, 1.36, 0], 0.036)
  addTube([0.65, 1.44, 0], [1.05, 0.62, 0], 0.035)

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.14), rimMat)
  saddle.position.set(-0.38, 1.54, 0)
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 12), rimMat)
  bar.rotation.x = Math.PI / 2
  bar.position.set(0.68, 1.52, 0)
  bike.add(saddle, bar)

  return bike
}

export interface BuiltMuseumWorld {
  interactables: SceneInteractable[]
  clickableMeshes: THREE.Object3D[]
  elevatorCab: THREE.Group
  animatedUpdate: (now: number, dt: number, playerPos: THREE.Vector3, playerFloor: 1 | 2) => void
}

export function buildMuseumWorld(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  innovations: Innovation[],
  highQuality: boolean,
): BuiltMuseumWorld {
  const interactables: SceneInteractable[] = []
  const clickableMeshes: THREE.Object3D[] = []
  const doors: SlidingDoor[] = []
  const turbineBlades: THREE.Object3D[] = []

  // Environment reflection map
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envScene = new THREE.Scene()
  envScene.background = new THREE.Color(0x0b152b)
  const envA = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 12), new THREE.MeshBasicMaterial({ color: 0xd4af63 }))
  envA.position.set(10, 14, 8)
  const envB = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 12), new THREE.MeshBasicMaterial({ color: 0x22d3ee }))
  envB.position.set(-10, 12, -8)
  envScene.add(envA, envB)
  scene.environment = pmrem.fromScene(envScene, 0.04).texture
  pmrem.dispose()

  scene.add(new THREE.AmbientLight(0xdbeafe, 0.58))
  scene.add(new THREE.HemisphereLight(0xf5f2ea, 0x070c18, 0.72))

  const pointLights: [number, number, number, number, number][] = [
    [0, 7.2, 0, 0xd4af63, 2.5], // Floor 1 Welcome Rotunda
    [-33, 6.8, 0, 0x22d3ee, 2.2], // Digital Galleries
    [0, 6.8, -32, 0x22d3ee, 2.4], // IMPACT AI Lab
    [32, 6.8, -25, 0x38bdf8, 2.1], // Human or AI Lab
    [32, 6.8, 25, 0x10b981, 2.1], // Barriers Lab
    [-33, 6.8, 30, 0x34d399, 2.1], // Sport Atelier
    [0, FLOOR_HEIGHT + 7.2, 0, 0x22d3ee, 2.0], // Floor 2 Atrium
    [0, FLOOR_HEIGHT + 7.0, -23, 0xd4af63, 2.2], // Floor 2 Passport Hall
    [0, FLOOR_HEIGHT + 13.0, 34, 0xd4af63, 3.0], // Floor 2 Horizon City Sky
  ]
  pointLights.forEach(([lx, ly, lz, color, intensity]) => {
    const pt = new THREE.PointLight(color, intensity, 44, 1.35)
    pt.position.set(lx, ly, lz)
    scene.add(pt)
  })

  // Floor 1 Marble Base
  const floorTex = makeMarbleFloorTexture()
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.22,
    metalness: 0.45,
    envMapIntensity: 0.9,
  })
  const floor1 = new THREE.Mesh(new THREE.PlaneGeometry(105, 100), floorMat)
  floor1.rotation.x = -Math.PI / 2
  scene.add(floor1)

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x0b1325, roughness: 0.65, metalness: 0.2 })
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd4af63, roughness: 0.25, metalness: 0.88 })
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.24,
    roughness: 0.1,
    metalness: 0.1,
  })

  const addWall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat)
    wall.position.set(x, y, z)
    scene.add(wall)
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.22, d + 0.04), trimMat)
    trim.position.set(x, y - h / 2 + 0.11, z)
    scene.add(trim)
  }

  const addCeiling = (w: number, d: number, x: number, y: number, z: number) => {
    const c = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({ color: 0x060b16, roughness: 0.85 }),
    )
    c.rotation.x = Math.PI / 2
    c.position.set(x, y, z)
    scene.add(c)
  }

  const addSlidingDoor = (floor: 1 | 2, axis: 'x' | 'z', x: number, z: number, color = 0x22d3ee) => {
    const baseY = floor === 1 ? 0 : FLOOR_HEIGHT
    const doorFrameMat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35 })
    const leafGeo = axis === 'z' ? new THREE.BoxGeometry(2.6, 5.2, 0.14) : new THREE.BoxGeometry(0.14, 5.2, 2.6)
    const leafMat = new THREE.MeshPhysicalMaterial({
      color,
      transparent: true,
      opacity: 0.35,
      roughness: 0.15,
      metalness: 0.2,
    })

    const leftLeaf = new THREE.Mesh(leafGeo, leafMat)
    const rightLeaf = new THREE.Mesh(leafGeo, leafMat)
    if (axis === 'z') {
      leftLeaf.position.set(x - 1.32, baseY + 2.6, z)
      rightLeaf.position.set(x + 1.32, baseY + 2.6, z)
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.3, 0.4), doorFrameMat)
      lintel.position.set(x, baseY + 5.35, z)
      scene.add(lintel)
    } else {
      leftLeaf.position.set(x, baseY + 2.6, z - 1.32)
      rightLeaf.position.set(x, baseY + 2.6, z + 1.32)
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 6.4), doorFrameMat)
      lintel.position.set(x, baseY + 5.35, z)
      scene.add(lintel)
    }
    scene.add(leftLeaf, rightLeaf)
    doors.push({
      floor,
      axis,
      center: new THREE.Vector3(x, baseY, z),
      leftLeaf,
      rightLeaf,
      leftClosedPos: axis === 'z' ? x - 1.32 : z - 1.32,
      rightClosedPos: axis === 'z' ? x + 1.32 : z + 1.32,
      openAmount: 0,
    })
  }

  // --- FLOOR 1 ARCHITECTURAL SHELL ---
  // Entrance Rotunda (x:-13.5..13.5, z:-13.5..13.5, h=8)
  addWall(10, 8, 0.6, -8.5, 4, -13.5)
  addWall(10, 8, 0.6, 8.5, 4, -13.5)
  addWall(28, 8, 0.6, 0, 4, 13.5) // South F1 wall (Horizon is up on Floor 2!)
  addWall(0.6, 8, 10, -13.5, 4, -8.5)
  addWall(0.6, 8, 10, -13.5, 4, 8.5)
  addWall(0.6, 8, 10, 13.5, 4, -8.5)
  addWall(0.6, 8, 10, 13.5, 4, 8.5)

  // North Corridor + IMPACT AI Lab
  addWall(0.6, 8, 8.5, -3.6, 4, -17.75)
  addWall(0.6, 8, 8.5, 3.6, 4, -17.75)
  addWall(7.5, 8, 0.6, -7.25, 4, -21.5)
  addWall(7.5, 8, 0.6, 7.25, 4, -21.5)
  addWall(22.6, 8, 0.6, 0, 4, -42)
  addWall(0.6, 8, 21, -11, 4, -31.75)
  addWall(0.6, 8, 21, 11, 4, -31.75)
  addCeiling(22.5, 21, 0, 8, -31.75)
  addSlidingDoor(1, 'z', 0, -13.5, 0x22d3ee)

  // West Corridor + Digital Museum Gallery
  addWall(7.5, 8, 0.6, -17.25, 4, -3.6)
  addWall(7.5, 8, 0.6, -17.25, 4, 3.6)
  addWall(0.6, 8, 10.6, -20.5, 4, -8.9)
  addWall(0.6, 8, 10.6, -20.5, 4, 8.9)
  addWall(26, 8, 0.6, -33.25, 4, -14)
  addWall(0.6, 8, 28.6, -46, 4, 0)
  addWall(9, 8, 0.6, -41.5, 4, 14)
  addWall(9, 8, 0.6, -24.5, 4, 14)
  addCeiling(26, 28.5, -33.25, 8, 0)
  addSlidingDoor(1, 'x', -13.5, 0, 0x22d3ee)

  // SW Corridor + Smart Sport Advisor
  addWall(0.6, 8, 6.2, -37.2, 4, 17)
  addWall(0.6, 8, 6.2, -28.8, 4, 17)
  addWall(7, 8, 0.6, -40.5, 4, 19.5)
  addWall(7, 8, 0.6, -25.5, 4, 19.5)
  addWall(22.6, 8, 0.6, -33, 4, 40)
  addWall(0.6, 8, 21, -44, 4, 29.75)
  addWall(0.6, 8, 21, -22, 4, 29.75)
  addCeiling(22.5, 21, -33, 8, 29.75)
  addSlidingDoor(1, 'z', -33, 14, 0x10b981)

  // East Corridor + East Hub + Detective & Barriers Labs
  addWall(7.5, 8, 0.6, 17.25, 4, -3.6)
  addWall(7.5, 8, 0.6, 17.25, 4, 3.6)
  addWall(0.6, 8, 8.6, 20.5, 4, -7.9)
  addWall(0.6, 8, 8.6, 20.5, 4, 7.9)
  addWall(0.6, 8, 24.6, 42, 4, 0)
  addWall(6.8, 8, 0.6, 23.9, 4, -12)
  addWall(7.4, 8, 0.6, 38.5, 4, -12)
  addWall(6.8, 8, 0.6, 23.9, 4, 12)
  addWall(7.4, 8, 0.6, 38.5, 4, 12)
  addCeiling(22, 24.5, 31.25, 8, 0)
  addSlidingDoor(1, 'x', 13.5, 0, 0x10b981)

  // NE Detective Lab
  addWall(0.6, 8, 4.2, 27.2, 4, -13.75)
  addWall(0.6, 8, 4.2, 34.8, 4, -13.75)
  addWall(6.5, 8, 0.6, 24.1, 4, -15.5)
  addWall(8.5, 8, 0.6, 38.9, 4, -15.5)
  addWall(22.6, 8, 0.6, 32, 4, -34)
  addWall(0.6, 8, 19, 21, 4, -24.75)
  addWall(0.6, 8, 19, 43, 4, -24.75)
  addCeiling(22.5, 19, 32, 8, -24.75)
  addSlidingDoor(1, 'z', 31, -12, 0x38bdf8)

  // SE Barriers Lab
  addWall(0.6, 8, 4.2, 27.2, 4, 13.75)
  addWall(0.6, 8, 4.2, 34.8, 4, 13.75)
  addWall(6.5, 8, 0.6, 24.1, 4, 15.5)
  addWall(8.5, 8, 0.6, 38.9, 4, 15.5)
  addWall(22.6, 8, 0.6, 32, 4, 34)
  addWall(0.6, 8, 19, 21, 4, 24.75)
  addWall(0.6, 8, 19, 43, 4, 24.75)
  addCeiling(22.5, 19, 32, 8, 24.75)
  addSlidingDoor(1, 'z', 31, 12, 0x10b981)

  // --- PHYSICAL 3D GRAND STAIRCASE (x:-10.5..-6.5, z:10 -> -4) ---
  for (let s = 0; s < 16; s++) {
    const t = s / 15
    const stepY = t * (FLOOR_HEIGHT - 0.5)
    const stepZ = 9.8 - t * 13.6
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 0.5, 1.0),
      s % 2 === 0 ? wallMat : trimMat,
    )
    step.position.set(-8.5, stepY + 0.25, stepZ)
    scene.add(step)
  }

  // --- INTERACTIVE 3D GLASS ELEVATOR (x:9.5, z:-9.5) ---
  const elevShaft = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, FLOOR_HEIGHT * 2 + 2, 3.8),
    new THREE.MeshPhysicalMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.14, wireframe: true }),
  )
  elevShaft.position.set(9.5, FLOOR_HEIGHT, -9.5)
  scene.add(elevShaft)

  const elevatorCab = new THREE.Group()
  elevatorCab.position.set(9.5, 0.1, -9.5)
  const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 3.4), trimMat)
  const cabFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 3.2, 3.4),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true }),
  )
  cabFrame.position.y = 1.6
  elevatorCab.add(cabFloor, cabFrame)
  scene.add(elevatorCab)

  // --- FLOOR 2 ARCHITECTURAL SHELL (y = 8.0) ---
  // Translucent sky-glass walkable atrium deck over Floor 1 Rotunda (with stair cutout)
  const atriumDeckRight = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.3, 27.5), glassMat)
  atriumDeckRight.position.set(3.5, FLOOR_HEIGHT - 0.15, 0.75)
  const atriumDeckLeft = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.3, 27.5), glassMat)
  atriumDeckLeft.position.set(-12.0, FLOOR_HEIGHT - 0.15, 0.75)
  const atriumDeckBack = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.3, 9.0), glassMat)
  atriumDeckBack.position.set(-8.5, FLOOR_HEIGHT - 0.15, -8.5)
  scene.add(atriumDeckRight, atriumDeckLeft, atriumDeckBack)

  // Floor 2 Atrium Walls & Doors to Passport Hall (North) and Horizon City (South)
  addWall(10, 7, 0.6, -8.5, FLOOR_HEIGHT + 3.5, -12.5)
  addWall(10, 7, 0.6, 8.5, FLOOR_HEIGHT + 3.5, -12.5)
  addWall(10, 7, 0.6, -8.5, FLOOR_HEIGHT + 3.5, 14.0)
  addWall(10, 7, 0.6, 8.5, FLOOR_HEIGHT + 3.5, 14.0)
  addWall(0.6, 7, 27, -13.5, FLOOR_HEIGHT + 3.5, 0.75)
  addWall(0.6, 7, 27, 13.5, FLOOR_HEIGHT + 3.5, 0.75)
  addSlidingDoor(2, 'z', 0, -12.5, 0x10b981)
  addSlidingDoor(2, 'z', 0, 14.0, 0xd4af63)

  // Floor 2 North: Future Passport & Achievement Exhibition Hall (x:-18..18, z:-34..-12.5)
  const passportFloor = new THREE.Mesh(new THREE.BoxGeometry(36, 0.3, 22), floorMat)
  passportFloor.position.set(0, FLOOR_HEIGHT - 0.15, -23.2)
  scene.add(passportFloor)
  addWall(36.6, 7, 0.6, 0, FLOOR_HEIGHT + 3.5, -34)
  addWall(0.6, 7, 22, -18, FLOOR_HEIGHT + 3.5, -23.2)
  addWall(0.6, 7, 22, 18, FLOOR_HEIGHT + 3.5, -23.2)
  addCeiling(36.5, 22, 0, FLOOR_HEIGHT + 7, -23.2)

  // Floor 2 South: EXPLORABLE HORIZON 2046 FUTURISTIC CITY (x:-30..30, z:14..54)
  const cityPlaza = new THREE.Mesh(
    new THREE.BoxGeometry(60, 0.4, 41),
    new THREE.MeshStandardMaterial({ map: makeSkyCityPlazaTexture(), roughness: 0.45, metalness: 0.2 }),
  )
  cityPlaza.position.set(0, FLOOR_HEIGHT - 0.2, 34.5)
  scene.add(cityPlaza)

  // Glowing perimeter safety rail & city canal
  const cityCanal = new THREE.Mesh(
    new THREE.BoxGeometry(54, 0.08, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x0e7490, emissive: 0x10b981, emissiveIntensity: 0.45, roughness: 0.15 }),
  )
  cityCanal.position.set(0, FLOOR_HEIGHT + 0.04, 34)
  scene.add(cityCanal)

  // Bridge across canal
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(8, 0.2, 4.4), trimMat)
  bridge.position.set(0, FLOOR_HEIGHT + 0.1, 34)
  scene.add(bridge)

  // Realistic 3D Solar Buildings & Wind Turbines in Horizon 2046 City
  const towerTexCyan = makeSolarTowerTexture('#22D3EE')
  const towerTexGold = makeSolarTowerTexture('#D4AF63')
  const cityBuildings: [number, number, number, number, number][] = [
    [-22, 22, 5, 13, 0],
    [-22, 45, 6, 16, 1],
    [22, 22, 5.5, 14, 1],
    [22, 45, 6, 18, 0],
    [-12, 47, 5, 12, 0],
    [12, 47, 5, 15, 1],
  ]
  cityBuildings.forEach(([bx, bz, bw, bh, kind]) => {
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bw),
      new THREE.MeshStandardMaterial({
        map: kind === 0 ? towerTexCyan : towerTexGold,
        roughness: 0.25,
        metalness: 0.65,
      }),
    )
    b.position.set(bx, FLOOR_HEIGHT + bh / 2, bz)
    scene.add(b)

    // Wind turbine on rooftop
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.2, 8), trimMat)
    mast.position.set(bx, FLOOR_HEIGHT + bh + 1.1, bz)
    scene.add(mast)
    const rotor = new THREE.Group()
    rotor.position.set(bx, FLOOR_HEIGHT + bh + 2.1, bz + 0.15)
    for (let k = 0; k < 3; k++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.4, 0.04), new THREE.MeshBasicMaterial({ color: 0xf5f2ea }))
      blade.position.y = 0.7
      const pivot = new THREE.Group()
      pivot.rotation.z = (k * Math.PI * 2) / 3
      pivot.add(blade)
      rotor.add(pivot)
    }
    scene.add(rotor)
    turbineBlades.push(rotor)
  })

  // Procedural 3D Urban Canopy Trees along Horizon 2046 Avenues
  for (let i = 0; i < 12; i++) {
    const tx = i % 2 === 0 ? -15 + (i % 3) * 4 : 15 - (i % 3) * 4
    const tz = 18 + Math.floor(i / 2) * 5.2
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.22, 1.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c4033 }),
    )
    trunk.position.set(tx, FLOOR_HEIGHT + 0.8, tz)
    const foliage = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.15, 0),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x064e3b, emissiveIntensity: 0.25 }),
    )
    foliage.position.set(tx, FLOOR_HEIGHT + 2.3, tz)
    scene.add(trunk, foliage)
  }

  // Glowing Corridor LED Guides
  const cyanLed = new THREE.MeshBasicMaterial({ color: 0x22d3ee })
  const goldLed = new THREE.MeshBasicMaterial({ color: 0xd4af63 })
  const emeraldLed = new THREE.MeshBasicMaterial({ color: 0x10b981 })
  const addStrip = (w: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat)
    s.rotation.x = -Math.PI / 2
    s.position.set(x, y, z)
    scene.add(s)
  }
  addStrip(0.24, 16, 0, 0.02, -20, cyanLed)
  addStrip(16, 0.24, -20, 0.02, 0, cyanLed)
  addStrip(16, 0.24, 20, 0.02, 0, emeraldLed)
  addStrip(0.24, 8, -33, 0.02, 17, emeraldLed)
  addStrip(0.24, 8, 31, 0.02, -14, cyanLed)
  addStrip(0.24, 8, 31, 0.02, 14, emeraldLed)
  addStrip(0.26, 20, 0, FLOOR_HEIGHT + 0.02, 24, goldLed)
  addStrip(0.26, 14, 0, FLOOR_HEIGHT + 0.02, -19, emeraldLed)

  // Overhead Signage
  const signs: [string, string, number, number, number, number, string][] = [
    ['NORTH CORRIDOR', '↑ IMPACT AI LAB', 0, 5.6, -13.1, 0, '#22D3EE'],
    ['WEST CORRIDOR', '← DIGITAL GALLERIES', -13.1, 5.6, 0, Math.PI / 2, '#22D3EE'],
    ['EAST CORRIDOR', '→ EVIDENCE & BARRIERS', 13.1, 5.6, 0, -Math.PI / 2, '#10B981'],
    ['STAIRS TO FLOOR 2', '↑ HORIZON CITY & PASSPORT', -8.5, 4.6, 10.2, Math.PI, '#D4AF63'],
    ['ELEVATOR LIFT', 'FLOOR 1 ↔ FLOOR 2', 9.5, 4.2, -7.2, 0, '#22D3EE'],
    ['FLOOR 2 NORTH', '↑ FUTURE PASSPORT HALL', 0, FLOOR_HEIGHT + 5.6, -12.1, 0, '#10B981'],
    ['FLOOR 2 SOUTH', '↓ HORIZON 2046 CITY', 0, FLOOR_HEIGHT + 5.6, 13.6, Math.PI, '#D4AF63'],
  ]
  signs.forEach(([top, title, sx, sy, sz, ry, col]) => {
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.2),
      new THREE.MeshBasicMaterial({ map: makePlacardTexture(top, title, col), side: THREE.DoubleSide }),
    )
    sign.position.set(sx, sy, sz)
    sign.rotation.y = ry
    scene.add(sign)
  })

  // Atmospheric Dust Motes
  const moteCount = highQuality ? 420 : 140
  const motePos = new Float32Array(moteCount * 3)
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 70
    motePos[i * 3 + 1] = 1 + Math.random() * 16
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 80
  }
  const moteGeo = new THREE.BufferGeometry()
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3))
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({ color: 0xd4af63, size: 0.09, transparent: true, opacity: 0.5 }),
  )
  scene.add(motes)

  // Helper for Clickable Objects
  const register = (
    id: string,
    floor: 1 | 2,
    pos: THREE.Vector3,
    geo: THREE.BufferGeometry,
    hitY: number,
    parent: THREE.Object3D,
    payload: InteractablePayload,
    animatedObject?: THREE.Object3D,
    secondaryObject?: THREE.Object3D,
  ) => {
    const hitbox = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ visible: false }))
    hitbox.position.y = hitY
    hitbox.userData.interactableIndex = interactables.length
    parent.add(hitbox)
    clickableMeshes.push(hitbox)
    interactables.push({ id, floor, position: pos, payload, animatedObject, secondaryObject })
  }

  // Elevator Console Interactable
  const elevConsole = new THREE.Group()
  elevConsole.position.set(9.5, 0, -7.2)
  const elevPost = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.3, 0.3), trimMat)
  elevPost.position.y = 0.65
  elevConsole.add(elevPost)
  scene.add(elevConsole)
  register(
    'elevator-btn-1',
    1,
    new THREE.Vector3(9.5, 0, -7.2),
    new THREE.BoxGeometry(1.6, 2.6, 1.6),
    1.3,
    elevConsole,
    {
      kind: 'installation',
      moduleId: 'elevator',
      modelPreset: 'ai_core',
      title: 'Glass Sky-Elevator (Level 1 → Level 2)',
      subtitle: 'Ascend to Horizon 2046 & Future Passport',
      route: '/',
      description: 'Ride directly up to Floor 2 to explore the Horizon 2046 City and Future Passport Hall.',
      highlights: ['Level 1: Galleries & Research Labs', 'Level 2: Horizon 2046 City & Passport Hall'],
      accentColor: '#22D3EE',
    },
  )

  const elevConsole2 = new THREE.Group()
  elevConsole2.position.set(9.5, FLOOR_HEIGHT, -7.2)
  const elevPost2 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.3, 0.3), trimMat)
  elevPost2.position.y = 0.65
  elevConsole2.add(elevPost2)
  scene.add(elevConsole2)
  register(
    'elevator-btn-2',
    2,
    new THREE.Vector3(9.5, FLOOR_HEIGHT, -7.2),
    new THREE.BoxGeometry(1.6, 2.6, 1.6),
    1.3,
    elevConsole2,
    {
      kind: 'installation',
      moduleId: 'elevator',
      modelPreset: 'ai_core',
      title: 'Glass Sky-Elevator (Level 2 → Level 1)',
      subtitle: 'Return to Concourse & Galleries',
      route: '/',
      description: 'Descend back to Floor 1 Welcome Rotunda, IMPACT AI, Detective, Barriers, and Sport Labs.',
      highlights: ['Level 1: Galleries & Research Labs', 'Level 2: Horizon 2046 City & Passport Hall'],
      accentColor: '#22D3EE',
    },
  )

  // 1. Welcome Astrolabe (Floor 1)
  const welcomeCenter = new THREE.Group()
  welcomeCenter.position.set(0, 0, 0)
  const cPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.6, 0.65, 36), wallMat)
  cPlinth.position.y = 0.325
  const earth = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.15, 2),
    new THREE.MeshStandardMaterial({ color: 0x0e7490, emissive: 0x10b981, emissiveIntensity: 0.28, wireframe: true }),
  )
  earth.position.y = 2.4
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.045, 16, 64), new THREE.MeshBasicMaterial({ color: 0xd4af63 }))
  ring1.position.y = 2.4
  welcomeCenter.add(cPlinth, earth, ring1)
  scene.add(welcomeCenter)
  register(
    'welcome-2046',
    1,
    new THREE.Vector3(0, 0, 0),
    new THREE.CylinderGeometry(2.6, 2.6, 4, 16),
    2,
    welcomeCenter,
    {
      kind: 'installation',
      moduleId: 'welcome_2046',
      modelPreset: 'city',
      title: '2046 Planetary Heritage Astrolabe',
      subtitle: 'Floor 1 Welcome Hall Installation',
      route: '/hall',
      description:
        'Welcome inside MEMORA // HUMANITY 2046. Walk any corridor on Floor 1 or climb the Grand Staircase / Elevator to Floor 2 Horizon City & Future Passport Hall.',
      highlights: [
        'North: IMPACT AI Chamber',
        'West: Digital Museum & Smart Sport Atelier',
        'East: Human or AI? & Break the Barriers Labs',
        'Floor 2: Horizon 2046 City & Future Passport Hall',
      ],
      accentColor: '#D4AF63',
    },
    earth,
    ring1,
  )

  // 2. Digital Museum Gallery Pedestals (Floor 1 West)
  const presets: ModelPreset[] = ['artifact_0', 'artifact_1', 'artifact_2', 'artifact_3', 'artifact_4']
  innovations.slice(0, 10).forEach((inn, idx) => {
    const colIdx = Math.floor(idx / 2)
    const rowSide = idx % 2 === 0 ? -1 : 1
    const px = -24.5 - colIdx * 4.5
    const pz = rowSide * 6.4

    const ped = new THREE.Group()
    ped.position.set(px, 0, pz)
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.15, 1.4), wallMat)
    base.position.y = 0.575
    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.08, 1.54), trimMat)
    topTrim.position.y = 1.17
    const accentColors = [0x10b981, 0x22d3ee, 0xd4af63, 0x38bdf8, 0x34d399]
    const sculpture = createArtifactSculpture(idx, accentColors[idx % accentColors.length])
    sculpture.position.y = 1.95
    const placard = new THREE.Mesh(
      new THREE.PlaneGeometry(1.32, 0.5),
      new THREE.MeshBasicMaterial({ map: makePlacardTexture(inn.artifact_code, inn.title) }),
    )
    placard.position.set(0, 0.72, rowSide < 0 ? 0.73 : -0.73)
    placard.rotation.y = rowSide < 0 ? 0 : Math.PI
    ped.add(base, topTrim, sculpture, placard)
    scene.add(ped)
    register(
      inn.slug,
      1,
      new THREE.Vector3(px, 0, pz),
      new THREE.CylinderGeometry(1.15, 1.15, 2.8, 12),
      1.4,
      ped,
      { kind: 'innovation', innovation: inn, modelPreset: presets[idx % 5] },
      sculpture,
    )
  })

  // 3. IMPACT AI Lab (Floor 1 North)
  const aiChamber = new THREE.Group()
  aiChamber.position.set(0, 0, -32)
  const aiPed = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.1, 0.8, 24), wallMat)
  aiPed.position.y = 0.4
  const aiCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.1, 1),
    new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0e7490, emissiveIntensity: 0.6, wireframe: true }),
  )
  aiCore.position.y = 2.4
  const aiScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 3.1),
    new THREE.MeshBasicMaterial({
      map: makeDigitalScreenTexture(
        'IMPACT AI LABORATORY',
        'Scientific Companion',
        ['Live grounded museum Q&A', 'Source citations & uncertainty', 'Simplified & comparison modes'],
        '#22D3EE',
      ),
    }),
  )
  aiScreen.position.set(0, 3.0, -9.2)
  aiChamber.add(aiPed, aiCore, aiScreen)
  scene.add(aiChamber)
  register(
    'impact-ai-monolith',
    1,
    new THREE.Vector3(0, 0, -32),
    new THREE.CylinderGeometry(2.3, 2.3, 4.0, 12),
    2.0,
    aiChamber,
    {
      kind: 'installation',
      moduleId: 'impact_ai',
      modelPreset: 'ai_core',
      title: 'IMPACT AI — Research Laboratory',
      subtitle: 'Holographic Scientific Companion',
      route: '/impact-ai',
      description: 'Interrogate the museum AI directly inside this 3D laboratory with real citations and explicit uncertainty.',
      highlights: ['Ask any museum question live', 'Inspect primary archive sources', 'Compare innovations side by side'],
      accentColor: '#22D3EE',
    },
    aiCore,
  )

  // 4. Human or AI? Lab (Floor 1 NE)
  const detGroup = new THREE.Group()
  detGroup.position.set(32, 0, -25)
  const detTable = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 2.2), wallMat)
  detTable.position.y = 0.525
  const detPrism = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.75, 0),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5 }),
  )
  detPrism.position.y = 2.0
  const detScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 2.7),
    new THREE.MeshBasicMaterial({
      map: makeDigitalScreenTexture(
        'INVESTIGATION LAB',
        'Human or AI? Verification',
        ['Play 5-8 forensic dossiers', 'Verify DOIs & C2PA provenance', 'Launch live session right here'],
        '#38BDF8',
      ),
    }),
  )
  detScreen.position.set(0, 2.8, -8.2)
  detGroup.add(detTable, detPrism, detScreen)
  scene.add(detGroup)
  register(
    'detective-station',
    1,
    new THREE.Vector3(32, 0, -25),
    new THREE.BoxGeometry(4.6, 3.4, 2.6),
    1.7,
    detGroup,
    {
      kind: 'installation',
      moduleId: 'detective',
      modelPreset: 'artifact_1',
      title: 'Human or AI? Investigation Lab',
      subtitle: 'Digital Evidence & Provenance',
      route: '/detective',
      description: 'Launch an interactive 5–8 question provenance investigation directly inside this 3D laboratory.',
      highlights: ['Playable right inside 3D', 'Real backend session scoring', 'Pedagogical takeaways per dossier'],
      accentColor: '#38BDF8',
    },
    detPrism,
  )

  // 5. Break the Barriers Lab (Floor 1 SE)
  const barGroup = new THREE.Group()
  barGroup.position.set(32, 0, 25)
  const barKiosk = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.4, 1.4), wallMat)
  barKiosk.position.y = 1.2
  const barScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 1.5),
    new THREE.MeshBasicMaterial({
      map: makeDigitalScreenTexture(
        'UNIVERSAL DESIGN',
        'Break the Barriers Lab',
        ['WCAG Contrast Simulator', 'Accessible Quiz Sprint', 'Brick-Breaker Hall of Fame'],
        '#10B981',
      ),
    }),
  )
  barScreen.position.set(0, 1.6, -0.72)
  barScreen.rotation.y = Math.PI
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.25, 2.2), trimMat)
  ramp.position.set(-4.8, 0.45, 0)
  ramp.rotation.z = 0.14
  barGroup.add(barKiosk, barScreen, ramp)
  scene.add(barGroup)
  register(
    'barriers-kiosk',
    1,
    new THREE.Vector3(32, 0, 25),
    new THREE.BoxGeometry(3.4, 3.0, 2.2),
    1.5,
    barGroup,
    {
      kind: 'installation',
      moduleId: 'barriers',
      modelPreset: 'artifact_4',
      title: 'Break the Barriers — Universal Design Lab',
      subtitle: 'Accessibility Simulation Terminal',
      route: '/barriers',
      description: 'Run live WCAG contrast tests and accessible sprint challenges directly inside the 3D Pavilion.',
      highlights: ['Live WCAG AA/AAA simulator', 'Accessible barrier sprint', 'Leaderboard & achievements'],
      accentColor: '#10B981',
    },
  )

  // 6. Smart Sport Advisor Atelier (Floor 1 SW)
  const sportGroup = new THREE.Group()
  sportGroup.position.set(-33, 0, 30)
  const bikeStage = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.55, 36), wallMat)
  bikeStage.position.y = 0.275
  const bikeSculpture = createGravelBikeSculpture()
  bikeSculpture.position.y = 0.56
  sportGroup.add(bikeStage, bikeSculpture)
  scene.add(sportGroup)
  register(
    'sport-bike-stage',
    1,
    new THREE.Vector3(-33, 0, 30),
    new THREE.CylinderGeometry(2.6, 2.6, 3.0, 16),
    1.5,
    sportGroup,
    {
      kind: 'installation',
      moduleId: 'sport_advisor',
      modelPreset: 'bike',
      title: 'Smart Sport Advisor — Chromoly Atelier',
      subtitle: '3D Circular Gear & Repairability Lab',
      route: '/sport-advisor',
      description: 'Rotate and zoom the 3D gravel bicycle and generate tailored circular equipment recommendations directly in 3D.',
      highlights: ['Interactive 3D Bike & Gear Configurator', 'Repairability 9.4/10 breakdown', 'Maintenance & second-life advice'],
      accentColor: '#34D399',
    },
    bikeSculpture,
  )

  // 7. Floor 2 Horizon 2046 City Interactive Beacons
  const cityBeacons: [string, string, number, number, string, LabModuleId][] = [
    ['horizon-center', 'Horizon 2046 City Core', 0, 28, '#D4AF63', 'horizon_2046'],
    ['horizon-twin', 'Future Twin City Console', 12, 38, '#22D3EE', 'future_twin'],
    ['horizon-eco', 'Sponge-City Eco Observatory', -12, 38, '#10B981', 'eco_lab'],
  ]
  cityBeacons.forEach(([bid, title, bx, bz, hex, modId]) => {
    const col = parseInt(hex.replace('#', ''), 16)
    const g = new THREE.Group()
    g.position.set(bx, FLOOR_HEIGHT, bz)
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 1.1, 20), wallMat)
    plinth.position.y = 0.55
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.55 }),
    )
    crystal.position.y = 1.9
    const placard = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 0.68),
      new THREE.MeshBasicMaterial({ map: makePlacardTexture('HORIZON 2046', title, hex), side: THREE.DoubleSide }),
    )
    placard.position.set(0, 2.85, 0)
    g.add(plinth, crystal, placard)
    scene.add(g)
    register(
      bid,
      2,
      new THREE.Vector3(bx, FLOOR_HEIGHT, bz),
      new THREE.CylinderGeometry(1.5, 1.5, 3.2, 12),
      1.6,
      g,
      {
        kind: 'installation',
        moduleId: modId,
        modelPreset: 'city',
        title,
        subtitle: 'Floor 2 • Horizon 2046 Futuristic City',
        route: modId === 'future_twin' ? '/future-twin' : modId === 'eco_lab' ? '/eco-lab' : '/horizon-2046',
        description:
          'Simulate renewable adoption, water circularity, and sponge-city cooling right inside the 3D Horizon City.',
        highlights: ['Interactive Future Twin sliders in 3D', 'Live environmental & equity metrics', 'City district telemetry'],
        accentColor: hex,
      },
      crystal,
    )
  })

  // 8. Floor 2 Future Passport & Time Capsule Monoliths
  const passGroup = new THREE.Group()
  passGroup.position.set(0, FLOOR_HEIGHT, -23)
  const passBase = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.0, 0.8, 24), wallMat)
  passBase.position.y = 0.4
  const badgeMedal = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.16, 32), trimMat)
  badgeMedal.rotation.x = Math.PI / 2
  badgeMedal.position.y = 2.2
  passGroup.add(passBase, badgeMedal)
  scene.add(passGroup)
  register(
    'passport-monolith',
    2,
    new THREE.Vector3(0, FLOOR_HEIGHT, -23),
    new THREE.CylinderGeometry(2.1, 2.1, 3.6, 12),
    1.8,
    passGroup,
    {
      kind: 'installation',
      moduleId: 'passport',
      modelPreset: 'passport_badge',
      title: 'Future Passport & Time Capsule Vault',
      subtitle: 'Floor 2 • Digital Identity Exhibition',
      route: '/passport',
      description: 'Inspect your earned badges, points, real-world pledges, and seal a 2046 Time Capsule directly inside 3D.',
      highlights: ['Anonymous Visitor Identity Pass', 'SVG Souvenir Export', 'Private & Public 2046 Time Capsules'],
      accentColor: '#D4AF63',
    },
    badgeMedal,
  )

  const capsulePod = new THREE.Group()
  capsulePod.position.set(-10, FLOOR_HEIGHT, -23)
  const podBase = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.2, 1.0, 20), wallMat)
  podBase.position.y = 0.5
  const podOrb = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.55, 0),
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.45 }),
  )
  podOrb.position.y = 1.85
  capsulePod.add(podBase, podOrb)
  scene.add(capsulePod)
  register(
    'time-capsule-pod',
    2,
    new THREE.Vector3(-10, FLOOR_HEIGHT, -23),
    new THREE.CylinderGeometry(1.4, 1.4, 3.0, 12),
    1.5,
    capsulePod,
    {
      kind: 'installation',
      moduleId: 'time_capsule',
      modelPreset: 'artifact_1',
      title: 'Time Capsule 2046 Vault',
      subtitle: 'Floor 2 • Messages to 2046',
      route: '/time-capsule',
      description: 'Write a private or voluntarily public message to humanity in 2046.',
      highlights: ['Private Visitor Vault', 'Voluntary Public Archive', 'Resonance & Consent Controls'],
      accentColor: '#10B981',
    },
    podOrb,
  )

  const animatedUpdate = (now: number, dt: number, playerPos: THREE.Vector3, playerFloor: 1 | 2) => {
    motes.rotation.y += dt * 0.015
    turbineBlades.forEach((r) => {
      r.rotation.z += dt * 1.8
    })

    // Smoothly open/close sliding doors based on player proximity
    for (const door of doors) {
      const sameFloor = door.floor === playerFloor || Math.abs(playerPos.y - door.center.y) < 3.5
      const flatDist = Math.hypot(playerPos.x - door.center.x, playerPos.z - door.center.z)
      const targetOpen = sameFloor && flatDist < 5.5 ? 1.75 : 0
      door.openAmount += (targetOpen - door.openAmount) * Math.min(1, dt * 6.5)

      if (door.axis === 'z') {
        door.leftLeaf.position.x = door.leftClosedPos - door.openAmount
        door.rightLeaf.position.x = door.rightClosedPos + door.openAmount
      } else {
        door.leftLeaf.position.z = door.leftClosedPos - door.openAmount
        door.rightLeaf.position.z = door.rightClosedPos + door.openAmount
      }
    }

    for (const item of interactables) {
      if (item.animatedObject) {
        if (item.id === 'sport-bike-stage') {
          item.animatedObject.rotation.y += dt * 0.35
        } else {
          item.animatedObject.rotation.y += dt * 0.7
          if (item.payload.kind === 'innovation') {
            item.animatedObject.position.y = 1.92 + Math.sin(now * 0.002 + item.position.x) * 0.08
          }
        }
      }
      if (item.secondaryObject) {
        item.secondaryObject.rotation.z += dt * 0.35
        item.secondaryObject.rotation.x += dt * 0.15
      }
    }
  }

  return { interactables, clickableMeshes, elevatorCab, animatedUpdate }
}
