import * as THREE from 'three'
import type { Innovation } from '../types/api'
import {
  makeDigitalScreenTexture,
  makeMarbleFloorTexture,
  makePlacardTexture,
} from './museumTextures'

export interface WalkableZone {
  id: string
  label: string
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export const WALKABLE_ZONES: WalkableZone[] = [
  { id: 'welcome', label: 'Welcome Hall & Rotunda', minX: -12.6, maxX: 12.6, minZ: -12.6, maxZ: 12.6 },
  { id: 'north_corridor', label: 'North Corridor → IMPACT AI', minX: -3.2, maxX: 3.2, minZ: -22.5, maxZ: -12.2 },
  { id: 'impact_ai', label: 'IMPACT AI Neural Chamber', minX: -10.4, maxX: 10.4, minZ: -41.4, maxZ: -21.8 },
  { id: 'west_corridor', label: 'West Corridor → Digital Galleries', minX: -21.5, maxX: -12.2, minZ: -3.2, maxZ: 3.2 },
  { id: 'digital_museum', label: 'Digital Museum Galleries', minX: -45.4, maxX: -20.8, minZ: -13.4, maxZ: 13.4 },
  { id: 'sw_corridor', label: 'Atelier Corridor → Sport Lab', minX: -36.5, maxX: -29.5, minZ: 13.0, maxZ: 20.5 },
  { id: 'sport_advisor', label: 'Smart Sport Advisor Atelier', minX: -43.4, maxX: -22.4, minZ: 19.8, maxZ: 39.4 },
  { id: 'east_corridor', label: 'East Corridor → Labs Hub', minX: 12.2, maxX: 21.5, minZ: -3.2, maxZ: 3.2 },
  { id: 'east_hub', label: 'East Laboratories Atrium', minX: 20.8, maxX: 41.4, minZ: -11.4, maxZ: 11.4 },
  { id: 'ne_corridor', label: 'Evidence Corridor → Human or AI?', minX: 27.5, maxX: 34.5, minZ: -16.5, maxZ: -11.0 },
  { id: 'detective_lab', label: 'Human or AI? Evidence Lab', minX: 21.4, maxX: 42.4, minZ: -33.4, maxZ: -15.8 },
  { id: 'se_corridor', label: 'Inclusion Corridor → Barriers Lab', minX: 27.5, maxX: 34.5, minZ: 11.0, maxZ: 16.5 },
  { id: 'barriers_lab', label: 'Break the Barriers Pavilion', minX: 21.4, maxX: 42.4, minZ: 15.8, maxZ: 33.4 },
  { id: 'south_corridor', label: 'South Corridor → Horizon 2046', minX: -3.2, maxX: 3.2, minZ: 12.2, maxZ: 22.5 },
  { id: 'horizon_dome', label: 'Horizon 2046 Panoramic Dome', minX: -13.4, maxX: 13.4, minZ: 21.8, maxZ: 45.4 },
]

export const ROOM_TELEPORTS: {
  id: string
  label: string
  shortLabel: string
  x: number
  z: number
  yaw: number
  color: string
}[] = [
  { id: 'welcome', label: 'Welcome Hall', shortLabel: 'Rotunda', x: 0, z: 8.5, yaw: 0, color: '#D4AF63' },
  { id: 'digital_museum', label: 'Digital Museum', shortLabel: 'Galleries', x: -23.5, z: 0, yaw: Math.PI / 2, color: '#22D3EE' },
  { id: 'impact_ai', label: 'IMPACT AI Chamber', shortLabel: 'IMPACT AI', x: 0, z: -24.5, yaw: 0, color: '#22D3EE' },
  { id: 'detective_lab', label: 'Human or AI? Lab', shortLabel: 'Human/AI', x: 31, z: -18, yaw: 0, color: '#38BDF8' },
  { id: 'barriers_lab', label: 'Break the Barriers', shortLabel: 'Barriers', x: 31, z: 18, yaw: Math.PI, color: '#10B981' },
  { id: 'sport_advisor', label: 'Smart Sport Atelier', shortLabel: 'Sport Lab', x: -33, z: 22.5, yaw: Math.PI, color: '#34D399' },
  { id: 'horizon_dome', label: 'Horizon 2046 Dome', shortLabel: 'Horizon', x: 0, z: 25, yaw: Math.PI, color: '#D4AF63' },
]

export function isPointWalkable(x: number, z: number): boolean {
  return WALKABLE_ZONES.some(
    (zone) => x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ,
  )
}

export function getRoomLabelAt(x: number, z: number): string {
  const match = WALKABLE_ZONES.find(
    (zone) => x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ,
  )
  return match?.label ?? 'MEMORA Museum'
}

export type InteractablePayload =
  | { kind: 'innovation'; innovation: Innovation }
  | {
      kind: 'installation'
      moduleId:
        | 'welcome_2046'
        | 'impact_ai'
        | 'detective'
        | 'barriers'
        | 'sport_advisor'
        | 'horizon_2046'
        | 'future_twin'
        | 'time_capsule'
        | 'constellation'
        | 'eco_lab'
      title: string
      subtitle: string
      route: string
      description: string
      highlights: string[]
      accentColor: string
    }

export interface SceneInteractable {
  id: string
  position: THREE.Vector3
  payload: InteractablePayload
  animatedObject?: THREE.Object3D
  secondaryObject?: THREE.Object3D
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
    const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.3, 0.08, 64, 12), matPrimary)
    group.add(knot)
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

  // Two wheels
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

  // Diamond Frame tubes
  const addTube = (p1: [number, number, number], p2: [number, number, number], r = 0.035) => {
    const v1 = new THREE.Vector3(...p1)
    const v2 = new THREE.Vector3(...p2)
    const dist = v1.distanceTo(v2)
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dist, 10), frameMat)
    tube.position.copy(v1).add(v2).multiplyScalar(0.5)
    tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v2.clone().sub(v1).normalize())
    bike.add(tube)
  }

  addTube([-1.05, 0.62, 0], [-0.15, 0.56, 0], 0.028) // chainstay
  addTube([-1.05, 0.62, 0], [-0.3, 1.32, 0], 0.025) // seatstay
  addTube([-0.15, 0.56, 0], [-0.35, 1.48, 0], 0.036) // seat tube
  addTube([-0.15, 0.56, 0], [0.68, 1.28, 0], 0.04) // down tube
  addTube([-0.3, 1.32, 0], [0.68, 1.36, 0], 0.036) // top tube
  addTube([0.65, 1.44, 0], [1.05, 0.62, 0], 0.035) // fork

  // Saddle & Drop Handlebar
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.14), rimMat)
  saddle.position.set(-0.38, 1.54, 0)
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 12), rimMat)
  bar.rotation.x = Math.PI / 2
  bar.position.set(0.68, 1.52, 0)
  bike.add(saddle, bar)

  return bike
}

function createHorizonCityModel(): THREE.Group {
  const city = new THREE.Group()
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.4, 0.45, 48),
    new THREE.MeshStandardMaterial({ color: 0x0b1325, metalness: 0.5, roughness: 0.35 }),
  )
  base.position.y = 0.22
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(4.25, 0.06, 12, 64),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
  )
  ring.rotation.x = Math.PI / 2
  ring.position.y = 0.45
  city.add(base, ring)

  // Sponge-city glowing river strip
  const river = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.06, 0.7),
    new THREE.MeshBasicMaterial({ color: 0x10b981 }),
  )
  river.position.set(0, 0.46, 0)
  river.rotation.y = 0.35
  city.add(river)

  // Eco-buildings & solar spires
  const buildings: [number, number, number, number][] = [
    [-2.2, -1.6, 0.7, 1.8],
    [-1.1, -2.0, 0.6, 2.5],
    [1.4, -1.8, 0.8, 2.1],
    [2.5, -0.7, 0.65, 1.5],
    [-2.4, 1.5, 0.75, 2.0],
    [-0.9, 2.1, 0.7, 2.8],
    [1.5, 1.8, 0.8, 1.7],
    [0.1, 0.2, 0.9, 3.2],
  ]
  buildings.forEach(([bx, bz, bw, bh], i) => {
    const color = i % 2 === 0 ? 0x22d3ee : 0xd4af63
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bw),
      new THREE.MeshStandardMaterial({
        color: 0x15223d,
        emissive: color,
        emissiveIntensity: 0.22,
        metalness: 0.6,
        roughness: 0.25,
      }),
    )
    b.position.set(bx, 0.45 + bh / 2, bz)
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.06, 0.08, bw + 0.06),
      new THREE.MeshBasicMaterial({ color }),
    )
    roof.position.set(bx, 0.45 + bh + 0.04, bz)
    city.add(b, roof)
  })

  // Green canopy clusters
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2
    const rad = 3.25
    const tree = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.65, 8),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x065f46, emissiveIntensity: 0.35 }),
    )
    tree.position.set(Math.cos(angle) * rad, 0.78, Math.sin(angle) * rad)
    city.add(tree)
  }

  return city
}

export interface BuiltMuseumWorld {
  interactables: SceneInteractable[]
  clickableMeshes: THREE.Object3D[]
  animatedUpdate: (now: number, dt: number) => void
}

export function buildMuseumWorld(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  innovations: Innovation[],
): BuiltMuseumWorld {
  const interactables: SceneInteractable[] = []
  const clickableMeshes: THREE.Object3D[] = []

  // Environment reflections via PMREMGenerator
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envScene = new THREE.Scene()
  envScene.background = new THREE.Color(0x0b152b)
  const envLight1 = new THREE.Mesh(
    new THREE.SphereGeometry(2, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xd4af63 }),
  )
  envLight1.position.set(8, 12, 8)
  const envLight2 = new THREE.Mesh(
    new THREE.SphereGeometry(2, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
  )
  envLight2.position.set(-10, 10, -8)
  envScene.add(envLight1, envLight2)
  scene.environment = pmrem.fromScene(envScene, 0.04).texture
  pmrem.dispose()

  // Global Atmospheric Lighting
  scene.add(new THREE.AmbientLight(0xdbeafe, 0.55))
  scene.add(new THREE.HemisphereLight(0xf5f2ea, 0x070c18, 0.7))

  const roomLights: [number, number, number, number, number][] = [
    [0, 9.2, 0, 0xd4af63, 2.6], // Welcome Hall
    [-33, 7.8, 0, 0x22d3ee, 2.2], // Digital Gallery
    [0, 7.8, -32, 0x22d3ee, 2.4], // IMPACT AI
    [32, 7.8, -25, 0x38bdf8, 2.2], // Human or AI
    [32, 7.8, 25, 0x10b981, 2.2], // Barriers
    [-33, 7.8, 30, 0x34d399, 2.2], // Sport Atelier
    [0, 10.5, 34, 0xd4af63, 2.6], // Horizon Dome
  ]
  roomLights.forEach(([lx, ly, lz, color, intensity]) => {
    const pt = new THREE.PointLight(color, intensity, 40, 1.35)
    pt.position.set(lx, ly, lz)
    scene.add(pt)
  })

  // Main Marble Floor spanning whole museum footprint
  const floorTex = makeMarbleFloorTexture()
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.22,
    metalness: 0.45,
    envMapIntensity: 0.9,
  })
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), floorMat)
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)

  // Shared Architectural Materials
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x0b1325,
    roughness: 0.65,
    metalness: 0.2,
  })
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xd4af63,
    roughness: 0.25,
    metalness: 0.88,
  })
  const cyanLedMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee })
  const goldLedMat = new THREE.MeshBasicMaterial({ color: 0xd4af63 })
  const emeraldLedMat = new THREE.MeshBasicMaterial({ color: 0x10b981 })

  const addWall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat)
    wall.position.set(x, y, z)
    scene.add(wall)
    const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.22, d + 0.04), trimMat)
    baseTrim.position.set(x, 0.11, z)
    scene.add(baseTrim)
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

  // --- WALLS WITH CORRIDOR DOORWAYS ---
  // Welcome Hall (x:-13.5..13.5, z:-13.5..13.5) with 7m doorways on N/S/E/W
  addWall(10, 10, 0.6, -8.5, 5, -13.5)
  addWall(10, 10, 0.6, 8.5, 5, -13.5)
  addWall(10, 10, 0.6, -8.5, 5, 13.5)
  addWall(10, 10, 0.6, 8.5, 5, 13.5)
  addWall(0.6, 10, 10, -13.5, 5, -8.5)
  addWall(0.6, 10, 10, -13.5, 5, 8.5)
  addWall(0.6, 10, 10, 13.5, 5, -8.5)
  addWall(0.6, 10, 10, 13.5, 5, 8.5)

  // North Corridor & IMPACT AI Chamber (x:-11..11, z:-42..-21.5)
  addWall(0.6, 8, 8.5, -3.6, 4, -17.75)
  addWall(0.6, 8, 8.5, 3.6, 4, -17.75)
  addWall(7.5, 8, 0.6, -7.25, 4, -21.5)
  addWall(7.5, 8, 0.6, 7.25, 4, -21.5)
  addWall(22.6, 8, 0.6, 0, 4, -42)
  addWall(0.6, 8, 21, -11, 4, -31.75)
  addWall(0.6, 8, 21, 11, 4, -31.75)
  addCeiling(22.5, 21, 0, 8, -31.75)

  // West Corridor & Digital Museum Gallery (x:-46..-20.5, z:-14..14)
  addWall(7.5, 8, 0.6, -17.25, 4, -3.6)
  addWall(7.5, 8, 0.6, -17.25, 4, 3.6)
  addWall(0.6, 8, 10.6, -20.5, 4, -8.9)
  addWall(0.6, 8, 10.6, -20.5, 4, 8.9)
  addWall(26, 8, 0.6, -33.25, 4, -14)
  addWall(0.6, 8, 28.6, -46, 4, 0)
  // South wall of Gallery has doorway at x:-37..-29 to Sport Atelier
  addWall(9, 8, 0.6, -41.5, 4, 14)
  addWall(9, 8, 0.6, -24.5, 4, 14)
  addCeiling(26, 28.5, -33.25, 8, 0)

  // SW Corridor & Smart Sport Advisor Atelier (x:-44..-22, z:19.5..40)
  addWall(0.6, 8, 6.2, -37.2, 4, 17)
  addWall(0.6, 8, 6.2, -28.8, 4, 17)
  addWall(7, 8, 0.6, -40.5, 4, 19.5)
  addWall(7, 8, 0.6, -25.5, 4, 19.5)
  addWall(22.6, 8, 0.6, -33, 4, 40)
  addWall(0.6, 8, 21, -44, 4, 29.75)
  addWall(0.6, 8, 21, -22, 4, 29.75)
  addCeiling(22.5, 21, -33, 8, 29.75)

  // East Corridor & East Labs Hub (x:20.5..42, z:-12..12)
  addWall(7.5, 8, 0.6, 17.25, 4, -3.6)
  addWall(7.5, 8, 0.6, 17.25, 4, 3.6)
  addWall(0.6, 8, 8.6, 20.5, 4, -7.9)
  addWall(0.6, 8, 8.6, 20.5, 4, 7.9)
  addWall(0.6, 8, 24.6, 42, 4, 0)
  // East Hub N/S doorways at x:27..35
  addWall(6.8, 8, 0.6, 23.9, 4, -12)
  addWall(7.4, 8, 0.6, 38.5, 4, -12)
  addWall(6.8, 8, 0.6, 23.9, 4, 12)
  addWall(7.4, 8, 0.6, 38.5, 4, 12)
  addCeiling(22, 24.5, 31.25, 8, 0)

  // NE Corridor & Human or AI? Lab (x:21..43, z:-34..-15.5)
  addWall(0.6, 8, 4.2, 27.2, 4, -13.75)
  addWall(0.6, 8, 4.2, 34.8, 4, -13.75)
  addWall(6.5, 8, 0.6, 24.1, 4, -15.5)
  addWall(8.5, 8, 0.6, 38.9, 4, -15.5)
  addWall(22.6, 8, 0.6, 32, 4, -34)
  addWall(0.6, 8, 19, 21, 4, -24.75)
  addWall(0.6, 8, 19, 43, 4, -24.75)
  addCeiling(22.5, 19, 32, 8, -24.75)

  // SE Corridor & Break the Barriers Pavilion (x:21..43, z:15.5..34)
  addWall(0.6, 8, 4.2, 27.2, 4, 13.75)
  addWall(0.6, 8, 4.2, 34.8, 4, 13.75)
  addWall(6.5, 8, 0.6, 24.1, 4, 15.5)
  addWall(8.5, 8, 0.6, 38.9, 4, 15.5)
  addWall(22.6, 8, 0.6, 32, 4, 34)
  addWall(0.6, 8, 19, 21, 4, 24.75)
  addWall(0.6, 8, 19, 43, 4, 24.75)
  addCeiling(22.5, 19, 32, 8, 24.75)

  // South Corridor & Horizon 2046 Dome (x:-14..14, z:21.5..46)
  addWall(0.6, 8, 8.5, -3.6, 4, 17.75)
  addWall(0.6, 8, 8.5, 3.6, 4, 17.75)
  addWall(10.5, 8, 0.6, -8.75, 4, 21.5)
  addWall(10.5, 8, 0.6, 8.75, 4, 21.5)
  addWall(28.6, 8, 0.6, 0, 4, 46)
  addWall(0.6, 8, 25, -14, 4, 33.75)
  addWall(0.6, 8, 25, 14, 4, 33.75)

  // Glowing Corridor Floor Guides
  const addCorridorStrip = (w: number, d: number, x: number, z: number, mat: THREE.Material) => {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat)
    strip.rotation.x = -Math.PI / 2
    strip.position.set(x, 0.02, z)
    scene.add(strip)
  }
  addCorridorStrip(0.22, 16, 0, -20, cyanLedMat)
  addCorridorStrip(16, 0.22, -20, 0, cyanLedMat)
  addCorridorStrip(16, 0.22, 20, 0, emeraldLedMat)
  addCorridorStrip(0.22, 16, 0, 20, goldLedMat)
  addCorridorStrip(0.22, 8, -33, 17, emeraldLedMat)
  addCorridorStrip(0.22, 8, 31, -14, cyanLedMat)
  addCorridorStrip(0.22, 8, 31, 14, emeraldLedMat)

  // Overhead Corridor Wayfinding Signs
  const corridorSigns: [string, string, number, number, number, string][] = [
    ['NORTH CORRIDOR', '↑ IMPACT AI CHAMBER', 0, -13.2, 0, '#22D3EE'],
    ['WEST CORRIDOR', '← DIGITAL MUSEUM GALLERIES', -13.2, 0, Math.PI / 2, '#22D3EE'],
    ['EAST CORRIDOR', '→ EVIDENCE & BARRIERS LABS', 13.2, 0, -Math.PI / 2, '#10B981'],
    ['SOUTH CORRIDOR', '↓ HORIZON 2046 DOME', 0, 13.2, Math.PI, '#D4AF63'],
    ['ATELIER PASSAGE', '↓ SMART SPORT ADVISOR', -33, 13.8, Math.PI, '#34D399'],
  ]
  corridorSigns.forEach(([top, title, sx, sz, ry, col]) => {
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 1.25),
      new THREE.MeshBasicMaterial({ map: makePlacardTexture(top, title, col), side: THREE.DoubleSide }),
    )
    sign.position.set(sx, 5.2, sz)
    sign.rotation.y = ry
    scene.add(sign)
  })

  // Rotunda Columns & Skylight Stars
  const colGeo = new THREE.CylinderGeometry(0.45, 0.55, 10, 20)
  const colPositions: [number, number][] = [
    [-11, -11],
    [11, -11],
    [-11, 11],
    [11, 11],
  ]
  colPositions.forEach(([cx, cz]) => {
    const col = new THREE.Mesh(colGeo, wallMat)
    col.position.set(cx, 5, cz)
    scene.add(col)
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.5, 0.35, 20), trimMat)
    cap.position.set(cx, 9.8, cz)
    scene.add(cap)
  })

  // Atmospheric Floating Dust Motes in Welcome Hall & Horizon Dome
  const moteCount = 350
  const motePositions = new Float32Array(moteCount * 3)
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (Math.random() - 0.5) * 60
    motePositions[i * 3 + 1] = 0.8 + Math.random() * 8.5
    motePositions[i * 3 + 2] = (Math.random() - 0.5) * 75
  }
  const moteGeo = new THREE.BufferGeometry()
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3))
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({ color: 0xd4af63, size: 0.08, transparent: true, opacity: 0.55 }),
  )
  scene.add(motes)

  // Helper to attach clickable hitbox
  const registerInteractable = (
    id: string,
    pos: THREE.Vector3,
    hitboxGeo: THREE.BufferGeometry,
    hitboxY: number,
    parent: THREE.Object3D,
    payload: InteractablePayload,
    animatedObject?: THREE.Object3D,
    secondaryObject?: THREE.Object3D,
  ) => {
    const hitbox = new THREE.Mesh(hitboxGeo, new THREE.MeshBasicMaterial({ visible: false }))
    hitbox.position.y = hitboxY
    hitbox.userData.interactableIndex = interactables.length
    parent.add(hitbox)
    clickableMeshes.push(hitbox)
    interactables.push({ id, position: pos, payload, animatedObject, secondaryObject })
  }

  // --- ROOM 1: CENTRAL 2046 WELCOME INSTALLATION ---
  const welcomeCenter = new THREE.Group()
  welcomeCenter.position.set(0, 0, 0)
  const centerPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.6, 0.65, 36), wallMat)
  centerPlinth.position.y = 0.325
  const centerTrim = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.05, 12, 48), trimMat)
  centerTrim.rotation.x = Math.PI / 2
  centerTrim.position.y = 0.66
  const earthGlobe = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.15, 2),
    new THREE.MeshStandardMaterial({
      color: 0x0e7490,
      emissive: 0x10b981,
      emissiveIntensity: 0.25,
      wireframe: true,
    }),
  )
  earthGlobe.position.y = 2.4
  const astroRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(1.9, 0.045, 16, 64),
    new THREE.MeshBasicMaterial({ color: 0xd4af63 }),
  )
  astroRing1.position.y = 2.4
  const astroRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.035, 16, 64),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
  )
  astroRing2.position.y = 2.4
  astroRing2.rotation.x = Math.PI / 3
  welcomeCenter.add(centerPlinth, centerTrim, earthGlobe, astroRing1, astroRing2)
  scene.add(welcomeCenter)
  registerInteractable(
    'welcome-2046',
    new THREE.Vector3(0, 0, 0),
    new THREE.CylinderGeometry(2.6, 2.6, 4, 16),
    2,
    welcomeCenter,
    {
      kind: 'installation',
      moduleId: 'welcome_2046',
      title: '2046 Planetary Heritage Astrolabe',
      subtitle: 'Welcome Hall Central Installation',
      route: '/hall',
      description:
        'At the crossroads of four museum wings, this living holographic globe anchors twenty years of ecological transition, verifiable AI, and universal design.',
      highlights: [
        'North → IMPACT AI Neural Chamber',
        'West → Digital Museum Galleries & Sport Atelier',
        'East → Human or AI? & Break the Barriers Labs',
        'South → Horizon 2046 Panoramic City Dome',
      ],
      accentColor: '#D4AF63',
    },
    earthGlobe,
    astroRing1,
  )

  // Framed Photos on Welcome Hall Walls
  const texLoader = new THREE.TextureLoader()
  const addWallFrame = (url: string, x: number, y: number, z: number, ry: number) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.4, 0.14), trimMat)
    frame.position.set(x, y, z)
    frame.rotation.y = ry
    scene.add(frame)
    texLoader.load(url, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace
      const pic = new THREE.Mesh(
        new THREE.PlaneGeometry(5.2, 3.0),
        new THREE.MeshBasicMaterial({ map: tex }),
      )
      const fwd = new THREE.Vector3(0, 0, 0.09).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry)
      pic.position.set(x + fwd.x, y, z + fwd.z)
      pic.rotation.y = ry
      scene.add(pic)
    })
  }
  addWallFrame('/images/museum-entrance.jpg', -8.5, 3.4, -13.1, 0)
  addWallFrame('/images/museum-rotunda.jpg', 8.5, 3.4, -13.1, 0)
  addWallFrame('/images/gallery-exhibits.jpg', -45.5, 3.4, 0, Math.PI / 2)

  // --- ROOM 2: DIGITAL MUSEUM GALLERY PEDESTALS ---
  const displayInnovations = innovations.slice(0, 10)
  displayInnovations.forEach((inn, idx) => {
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
    const floorRing = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 1.2, 32),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }),
    )
    floorRing.rotation.x = -Math.PI / 2
    floorRing.position.y = 0.03

    const accentColors = [0x10b981, 0x22d3ee, 0xd4af63, 0x38bdf8, 0x34d399]
    const sculpture = createArtifactSculpture(idx, accentColors[idx % accentColors.length])
    sculpture.position.y = 1.95

    const placard = new THREE.Mesh(
      new THREE.PlaneGeometry(1.32, 0.5),
      new THREE.MeshBasicMaterial({ map: makePlacardTexture(inn.artifact_code, inn.title) }),
    )
    placard.position.set(0, 0.72, rowSide < 0 ? 0.73 : -0.73)
    placard.rotation.y = rowSide < 0 ? 0 : Math.PI

    ped.add(base, topTrim, floorRing, sculpture, placard)
    scene.add(ped)
    registerInteractable(
      inn.slug,
      new THREE.Vector3(px, 0, pz),
      new THREE.CylinderGeometry(1.15, 1.15, 2.8, 12),
      1.4,
      ped,
      { kind: 'innovation', innovation: inn },
      sculpture,
    )
  })

  // --- ROOM 3: IMPACT AI NEURAL CHAMBER ---
  const aiChamber = new THREE.Group()
  aiChamber.position.set(0, 0, -32)
  const aiPedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.1, 0.8, 24), wallMat)
  aiPedestal.position.y = 0.4
  const aiCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.1, 1),
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0e7490,
      emissiveIntensity: 0.6,
      metalness: 0.4,
      roughness: 0.15,
      wireframe: true,
    }),
  )
  aiCrystal.position.y = 2.4
  aiChamber.add(aiPedestal, aiCrystal)

  // 3 Digital Screens curved around IMPACT AI monolith
  const aiScreens: [string, string, string[], number, number, number][] = [
    ['EPISTEMIC AI', 'Source-Grounded Retrieval', ['Cites primary museum dossiers', 'Explicit LOW/MED/HIGH uncertainty', 'Zero fabricated facts'], -5.8, -34, Math.PI / 5],
    ['COPILOT TERMINAL', 'Ask IMPACT AI Live', ['Click screen to ask a question', 'Compare innovations side-by-side', 'Simplified & standard modes'], 0, -37.2, 0],
    ['FRUGAL COMPUTE', '90% Lower Energy Draw', ['Local deterministic fallback', 'Zero-key privacy architecture', 'Audited knowledge archive'], 5.8, -34, -Math.PI / 5],
  ]
  aiScreens.forEach(([badge, title, lines, sx, sz, ry], idx) => {
    const scrGroup = new THREE.Group()
    scrGroup.position.set(sx, 2.3, sz)
    scrGroup.rotation.y = ry
    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 0.16), wallMat)
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(3.9, 2.35),
      new THREE.MeshBasicMaterial({ map: makeDigitalScreenTexture(badge, title, lines, '#22D3EE') }),
    )
    screen.position.z = 0.1
    scrGroup.add(frame, screen)
    scene.add(scrGroup)
    registerInteractable(
      `ai-screen-${idx}`,
      new THREE.Vector3(sx, 0, sz),
      new THREE.BoxGeometry(4.3, 3.2, 1.0),
      0,
      scrGroup,
      {
        kind: 'installation',
        moduleId: 'impact_ai',
        title: 'IMPACT AI — Scientific Companion',
        subtitle: 'Citation-Grounded Museum Intelligence',
        route: '/impact-ai',
        description:
          'Interrogate the museum’s audited knowledge base with explicit epistemic uncertainty, citations, and local fallback safeguards.',
        highlights: [
          'Ask any question directly inside this 3D terminal',
          'Inspect uncertainty bands & system limitations',
          'Explore curated primary archive dossiers',
        ],
        accentColor: '#22D3EE',
      },
    )
  })
  scene.add(aiChamber)
  registerInteractable(
    'impact-ai-monolith',
    new THREE.Vector3(0, 0, -32),
    new THREE.CylinderGeometry(2.1, 2.1, 3.8, 12),
    1.9,
    aiChamber,
    {
      kind: 'installation',
      moduleId: 'impact_ai',
      title: 'IMPACT AI Neural Monolith',
      subtitle: 'Ask the Scientific Companion',
      route: '/impact-ai',
      description: 'Speak directly with the grounded museum guide from inside the 3D AI Chamber.',
      highlights: ['Live Backend Q&A', 'Verified Citations', 'Exhibition Recommendations'],
      accentColor: '#22D3EE',
    },
    aiCrystal,
  )

  // --- ROOM 4: HUMAN OR AI? EVIDENCE LAB ---
  const detGroup = new THREE.Group()
  detGroup.position.set(32, 0, -25)
  const detTable = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 2.2), wallMat)
  detTable.position.y = 0.525
  const detPrism = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.75, 0),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5 }),
  )
  detPrism.position.y = 2.0
  detGroup.add(detTable, detPrism)
  const detScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 2.5),
    new THREE.MeshBasicMaterial({
      map: makeDigitalScreenTexture(
        'EVIDENCE LAB',
        'Human or AI? Verification',
        ['5-8 investigative dossiers', 'Lateral reading & DOI checks', 'Detectors cannot prove authorship'],
        '#38BDF8',
      ),
    }),
  )
  detScreen.position.set(0, 2.6, -7.8)
  detGroup.add(detScreen)
  scene.add(detGroup)
  registerInteractable(
    'detective-station',
    new THREE.Vector3(32, 0, -25),
    new THREE.BoxGeometry(4.6, 3.4, 2.6),
    1.7,
    detGroup,
    {
      kind: 'installation',
      moduleId: 'detective',
      title: 'Human or AI? Evidence Lab',
      subtitle: 'Critical Verification & Provenance',
      route: '/detective',
      description:
        'Test your ability to verify viral graphics, synthetic audio, and hallucinated DOIs—without trusting flawed AI detectors.',
      highlights: [
        'Foundation, Intermediate & Expert tiers',
        'Live educational accuracy benchmarks',
        'Earn Rigorous Provenance Verifier badge',
      ],
      accentColor: '#38BDF8',
    },
    detPrism,
  )

  // --- ROOM 5: BREAK THE BARRIERS PAVILION ---
  const barGroup = new THREE.Group()
  barGroup.position.set(32, 0, 25)
  const barKiosk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 1.2), wallMat)
  barKiosk.position.y = 1.1
  const barScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 1.35),
    new THREE.MeshBasicMaterial({
      map: makeDigitalScreenTexture(
        'UNIVERSAL DESIGN',
        'Break the Barriers Lab',
        ['3D Arcade & WCAG Sprint', 'Keyboard-Only Navigation Maze', 'Live Contrast & Typography Lab'],
        '#10B981',
      ),
    }),
  )
  barScreen.position.set(0, 1.5, -0.62)
  barScreen.rotation.y = Math.PI
  const barRamp = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.25, 2.2), trimMat)
  barRamp.position.set(-4.5, 0.45, 0)
  barRamp.rotation.z = 0.14
  barGroup.add(barKiosk, barScreen, barRamp)
  scene.add(barGroup)
  registerInteractable(
    'barriers-kiosk',
    new THREE.Vector3(32, 0, 25),
    new THREE.BoxGeometry(3.2, 3.0, 2.0),
    1.5,
    barGroup,
    {
      kind: 'installation',
      moduleId: 'barriers',
      title: 'Break the Barriers Pavilion',
      subtitle: 'Universal Design & Accessibility Lab',
      route: '/barriers',
      description:
        'Dismantle physical and digital barriers through the Canvas Brick-Breaker, Keyboard Maze, WCAG Contrast Lab, and Screen-Reader Simulator.',
      highlights: [
        'Live Hall of Fame leaderboard',
        'Interactive WCAG AA/AAA contrast tester',
        'Keyboard-only focus verification',
      ],
      accentColor: '#10B981',
    },
  )

  // --- ROOM 6: SMART SPORT ADVISOR ATELIER ---
  const sportGroup = new THREE.Group()
  sportGroup.position.set(-33, 0, 30)
  const bikeStage = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.55, 36), wallMat)
  bikeStage.position.y = 0.275
  const bikeSculpture = createGravelBikeSculpture()
  bikeSculpture.position.y = 0.56
  sportGroup.add(bikeStage, bikeSculpture)
  const sportScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 2.5),
    new THREE.MeshBasicMaterial({
      map: makeDigitalScreenTexture(
        'CIRCULAR SPORT',
        'Smart Sport Advisor',
        ['4130 Chromoly Gravel Bike (9.4/10)', 'Recycled Merino Endurance Socks', 'Compare repairability & second life'],
        '#34D399',
      ),
    }),
  )
  sportScreen.position.set(0, 2.6, 8.8)
  sportScreen.rotation.y = Math.PI
  sportGroup.add(sportScreen)
  scene.add(sportGroup)
  registerInteractable(
    'sport-bike-stage',
    new THREE.Vector3(-33, 0, 30),
    new THREE.CylinderGeometry(2.6, 2.6, 3.0, 16),
    1.5,
    sportGroup,
    {
      kind: 'installation',
      moduleId: 'sport_advisor',
      title: 'Rhône 2046 Chromoly Gravel Atelier',
      subtitle: 'Smart Sport Advisor & Eco Impact Lab',
      route: '/sport-advisor',
      description:
        'Inspect the full-scale 3D modular gravel bicycle and configure circular equipment tailored to your height, usage, and repairability priorities.',
      highlights: [
        'Repairability index 9.4/10 with standard BSA parts',
        'Side-by-side product & lifecycle comparison',
        'Maintenance & second-life pathways',
      ],
      accentColor: '#34D399',
    },
    bikeSculpture,
  )

  // --- ROOM 7: HORIZON 2046 PANORAMIC DOME ---
  const horizonGroup = new THREE.Group()
  horizonGroup.position.set(0, 0, 34)
  const cityModel = createHorizonCityModel()
  horizonGroup.add(cityModel)
  const domeWire = new THREE.Mesh(
    new THREE.SphereGeometry(14, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true, transparent: true, opacity: 0.14 }),
  )
  domeWire.position.y = 4.5
  horizonGroup.add(domeWire)
  scene.add(horizonGroup)
  registerInteractable(
    'horizon-city-table',
    new THREE.Vector3(0, 0, 34),
    new THREE.CylinderGeometry(4.5, 4.5, 3.5, 16),
    1.7,
    horizonGroup,
    {
      kind: 'installation',
      moduleId: 'horizon_2046',
      title: 'Horizon 2046 — Miniature Future City',
      subtitle: 'Click Districts & Simulate Scenarios',
      route: '/horizon-2046',
      description:
        'Explore the 3D regenerative city model featuring sponge-city wetlands, thermal microgrids, tactile quarters, and alternative 2046 pathways.',
      highlights: [
        'Open 6-district interactive city map',
        'Test parameters in Future Twin Simulator',
        'Seal a message in Time Capsule 2046',
      ],
      accentColor: '#D4AF63',
    },
    cityModel,
  )

  // Signature Satellites inside Horizon Dome: Future Twin + Time Capsule + Constellation
  const satellites: {
    id: string
    moduleId: 'future_twin' | 'time_capsule' | 'constellation' | 'eco_lab'
    title: string
    subtitle: string
    route: string
    x: number
    z: number
    color: number
    hex: string
  }[] = [
    {
      id: 'sat-twin',
      moduleId: 'future_twin',
      title: 'Future Twin Simulator',
      subtitle: 'Compare 2046 Scenarios',
      route: '/future-twin',
      x: 8.5,
      z: 37.5,
      color: 0x22d3ee,
      hex: '#22D3EE',
    },
    {
      id: 'sat-capsule',
      moduleId: 'time_capsule',
      title: 'Time Capsule 2046',
      subtitle: 'Private & Public Letters',
      route: '/time-capsule',
      x: -8.5,
      z: 37.5,
      color: 0xd4af63,
      hex: '#D4AF63',
    },
  ]
  satellites.forEach((sat) => {
    const g = new THREE.Group()
    g.position.set(sat.x, 0, sat.z)
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 1.1, 18), wallMat)
    b.position.y = 0.55
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshStandardMaterial({ color: sat.color, emissive: sat.color, emissiveIntensity: 0.45 }),
    )
    orb.position.y = 1.8
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 0.55),
      new THREE.MeshBasicMaterial({ map: makePlacardTexture(sat.subtitle, sat.title, sat.hex) }),
    )
    sign.position.set(0, 0.72, -1.02)
    sign.rotation.y = Math.PI
    g.add(b, orb, sign)
    scene.add(g)
    registerInteractable(
      sat.id,
      new THREE.Vector3(sat.x, 0, sat.z),
      new THREE.CylinderGeometry(1.2, 1.2, 2.8, 12),
      1.4,
      g,
      {
        kind: 'installation',
        moduleId: sat.moduleId,
        title: sat.title,
        subtitle: sat.subtitle,
        route: sat.route,
        description: `Launch the interactive ${sat.title} laboratory directly from Horizon Dome.`,
        highlights: ['Interactive 2046 simulation & archive', 'Synced with Future Passport'],
        accentColor: sat.hex,
      },
      orb,
    )
  })

  const animatedUpdate = (now: number, dt: number) => {
    motes.rotation.y += dt * 0.02
    for (const item of interactables) {
      if (item.animatedObject) {
        if (item.id === 'horizon-city-table') {
          item.animatedObject.rotation.y += dt * 0.08
        } else if (item.id === 'sport-bike-stage') {
          item.animatedObject.rotation.y += dt * 0.35
        } else {
          item.animatedObject.rotation.y += dt * 0.7
          if (item.payload.kind === 'innovation') {
            item.animatedObject.position.y =
              1.92 + Math.sin(now * 0.002 + item.position.x) * 0.08
          }
        }
      }
      if (item.secondaryObject) {
        item.secondaryObject.rotation.z += dt * 0.35
        item.secondaryObject.rotation.x += dt * 0.15
      }
    }
  }

  return { interactables, clickableMeshes, animatedUpdate }
}
