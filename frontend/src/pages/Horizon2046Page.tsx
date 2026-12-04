import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import {
  ArrowRight,
  Award,
  Bike,
  Building2,
  Headphones,
  MapPin,
  Sparkles,
  Sun,
  Trees,
  Zap,
} from 'lucide-react'
import { museumApi } from '../services/api'
import { MUSEUM_ROOMS, useMuseumExperience } from '../context/MuseumExperienceContext'
import { RoomNavigator } from '../components/RoomNavigator'
import {
  Lab3DViewport,
  type LabCorridorLink,
  type LabStationQuickJump,
} from '../components/Lab3DViewport'
import { drawScreenCanvas, makeTechFloorTexture } from '../three/labTextures'
import { makePlacardTexture, makeSkyCityPlazaTexture, makeSolarTowerTexture } from '../three/museumTextures'
import type { Innovation } from '../types/api'

interface CityDistrict {
  id: string
  code: string
  name: string
  theme: 'energy' | 'biodiversity' | 'mobility' | 'architecture' | 'health' | 'circular'
  x: number
  y: number
  worldX: number
  worldZ: number
  color: string
  summary: string
  architecture: string
  mobility: string
  energy: string
  biodiversity: string
  poiTitle: string
  poiDetail: string
  linkedRoute: string
}

const CITY_DISTRICTS: CityDistrict[] = [
  {
    id: 'solar-harbor',
    code: 'D-01',
    name: 'Solar Commons Harbor',
    theme: 'energy',
    x: 18,
    y: 28,
    worldX: -24,
    worldZ: -20,
    color: '#D4AF63',
    summary: 'Cooperative waterfront roofs and borehole thermal storage powering 6,400 homes.',
    architecture: 'Mass-timber modular housing with high-albedo ventilated facades.',
    mobility: 'Electric river shuttles paired with cargo-bike dockside hubs.',
    energy: '88% local solar + seasonal thermal microgrid (one household = one vote).',
    biodiversity: 'Floating reed-bed water filtration pontoons along the quay.',
    poiTitle: 'Harbor Thermal Exchange Station',
    poiDetail: 'Captures summer solar heat underground to slash winter heating bills by 62%.',
    linkedRoute: '/museum?category=ecological-transition',
  },
  {
    id: 'sponge-spine',
    code: 'D-02',
    name: 'Sponge-City Canopy Spine',
    theme: 'biodiversity',
    x: 50,
    y: 22,
    worldX: 0,
    worldZ: -22,
    color: '#10B981',
    summary: 'Continuous urban wetland and shaded gravel corridor cooling peak heat by 4.5°C.',
    architecture: 'Permeable mineral-biochar plazas replacing heat-trapping asphalt.',
    mobility: 'Protected dual-lane gravel & walking promenade linking outer suburbs.',
    energy: 'Passive shading reduces surrounding building cooling load by 34%.',
    biodiversity: 'Native pollinator meadows & 140% net tree canopy expansion.',
    poiTitle: 'Biochar Retention Promenade',
    poiDetail: 'Stores flash-flood stormwater in root-zone bioswales for dry summer weeks.',
    linkedRoute: '/future-twin',
  },
  {
    id: 'circular-hub',
    code: 'D-03',
    name: 'Circular Transit Hub',
    theme: 'mobility',
    x: 78,
    y: 34,
    worldX: 24,
    worldZ: -20,
    color: '#22D3EE',
    summary: 'Multimodal rail-to-gravel interchange with 24/7 community bike repair bays.',
    architecture: 'Reclaimed steel truss canopy harvesting rainwater for transit wash.',
    mobility: '84% modal share for rail, walking, and modular chromoly gravel bikes.',
    energy: 'Regenerative braking feeds station lighting and e-cargo lockers.',
    biodiversity: 'Green rail embankments acting as wildlife migration corridors.',
    poiTitle: 'Open-Standard Mobility Workshop',
    poiDetail: 'Stocks universal BSA brackets, UDH hangers, and open NFC repair guides.',
    linkedRoute: '/sport-advisor',
  },
  {
    id: 'tactile-quarter',
    code: 'D-04',
    name: 'Tactile Civic Quarter',
    theme: 'architecture',
    x: 26,
    y: 66,
    worldX: -24,
    worldZ: 18,
    color: '#22D3EE',
    summary: 'Step-free neighborhood engineered with acoustic cues and privacy-first beacons.',
    architecture: 'Zero-step thresholds, high-contrast signage, and quiet sensory sanctuaries.',
    mobility: 'Level boarding autonomous neighborhood shuttles and wide tactile sidewalks.',
    energy: 'Passive-house civic library and sunlit community assembly hall.',
    biodiversity: 'Fragrant sensory gardens designed for blind and neurodivergent visitors.',
    poiTitle: 'Passive Solar Wayfinding Beacon',
    poiDetail: 'Delivers bone-conduction audio cues with zero smartphone or biometric tracking.',
    linkedRoute: '/barriers',
  },
  {
    id: 'bio-observatory',
    code: 'D-05',
    name: 'Planetary Health Observatory',
    theme: 'health',
    x: 56,
    y: 60,
    worldX: 0,
    worldZ: 18,
    color: '#10B981',
    summary: 'Citizen environmental genomics lab and preventive climate-health clinic.',
    architecture: 'Bioclimatic cross-ventilated pavilion with living moss air filters.',
    mobility: 'Emergency e-cargo medical couriers and shaded ambulatory walkways.',
    energy: 'Frugal edge sensors running local open-weight air/water forecasts.',
    biodiversity: 'Urban seed library and medicinal botanical courtyard.',
    poiTitle: 'Open Pollen & Heat Alert Spire',
    poiDetail: 'Aggregates neighborhood ecological signals without tracking personal medical data.',
    linkedRoute: '/impact-ai',
  },
  {
    id: 'makers-belt',
    code: 'D-06',
    name: 'Repair & Makerspace Belt',
    theme: 'circular',
    x: 80,
    y: 72,
    worldX: 24,
    worldZ: 18,
    color: '#D4AF63',
    summary: 'District circular economy hub turning textile and hardware waste into longevity.',
    architecture: 'Adaptive-reuse industrial hall retrofitted with daylight clerestories.',
    mobility: 'Zero-emission neighborhood material loops via cargo trikes.',
    energy: 'Shared industrial heat-pump loop and rooftop solar arrays.',
    biodiversity: 'Soil-remediated pocket orchards bordering the workshops.',
    poiTitle: 'FabLab & Textile Darning Guild',
    poiDetail: '3D-knits adaptive sport prosthetics and repairs merino technical gear.',
    linkedRoute: '/eco-lab',
  },
]

const DEVELOPMENT_SCENARIOS = [
  {
    id: 'regenerative',
    label: 'Regenerative Commons',
    cooling: '-4.2 °C',
    cleanGrid: '92%',
    activeMobility: '81%',
    biodiversity: '+64%',
    note: 'Prioritizes permeable sponge corridors, cooperative energy, and universal street access.',
  },
  {
    id: 'transit',
    label: 'High-Density Transit Spine',
    cooling: '-2.8 °C',
    cleanGrid: '84%',
    activeMobility: '89%',
    biodiversity: '+41%',
    note: 'Concentrates growth around rail/gravel interchanges while preserving outer bioregions.',
  },
  {
    id: 'baseline',
    label: 'Incremental 2035 Path',
    cooling: '-1.1 °C',
    cleanGrid: '54%',
    activeMobility: '46%',
    biodiversity: '+18%',
    note: 'Partial retrofits leave southern heat-island corridors vulnerable during extreme summers.',
  },
]

const STATIONS: LabStationQuickJump[] = [
  { id: 'plaza-obelisk', label: 'Central Scenario Obelisk', x: 0, z: 10, yaw: 0, color: '#D4AF63' },
  ...CITY_DISTRICTS.map((d) => ({
    id: d.id,
    label: `${d.code} ${d.name.split(' ')[0]}`,
    x: d.worldX,
    z: d.worldZ + 6,
    yaw: 0,
    color: d.color,
  })),
]

const CORRIDORS: LabCorridorLink[] = [
  { id: 'door-eco', label: 'Eco Impact Lab', route: '/eco-lab', x: -36, z: 0, rotY: Math.PI / 2, colorHex: '#10B981' },
  { id: 'door-ai', label: 'IMPACT AI Center', route: '/impact-ai', x: 36, z: 0, rotY: -Math.PI / 2, colorHex: '#22D3EE' },
  { id: 'door-main', label: 'Main 3D Rotunda', route: '/', x: 0, z: 34, rotY: Math.PI, colorHex: '#D4AF63' },
]

type ActiveCityStation =
  | { kind: 'scenario' }
  | { kind: 'district'; district: CityDistrict }
  | { kind: 'exhibits' }
  | null

export function Horizon2046Page() {
  const { playAudio } = useMuseumExperience()
  const roomMeta = MUSEUM_ROOMS.find((r) => r.id === 'horizon')!

  const [mode2D, setMode2D] = useState(false)
  const [activeStation, setActiveStation] = useState<ActiveCityStation>(null)
  const [futureArtifacts, setFutureArtifacts] = useState<Innovation[]>([])
  const [selectedDistrict, setSelectedDistrict] = useState<CityDistrict>(CITY_DISTRICTS[1])
  const [scenarioId, setScenarioId] = useState('regenerative')
  const [poiOpen, setPoiOpen] = useState(true)

  const obeliskScreenUpdateRef = useRef<((opts: Parameters<typeof drawScreenCanvas>[1]) => void) | null>(null)

  useEffect(() => {
    museumApi
      .getInnovations({ min_year: 2039, max_year: 2046, page_size: 6 })
      .then((res) => setFutureArtifacts(res.items))
      .catch(() => setFutureArtifacts([]))
  }, [])

  const activeScenario = DEVELOPMENT_SCENARIOS.find((s) => s.id === scenarioId) ?? DEVELOPMENT_SCENARIOS[0]

  useEffect(() => {
    obeliskScreenUpdateRef.current?.({
      badge: 'HORIZON 2046 • URBAN TELEMETRY',
      title: `Scenario: ${activeScenario.label}`,
      subtitle: `${selectedDistrict.code} ${selectedDistrict.name} • Click Obelisk to Simulate`,
      accentHex: '#D4AF63',
      lines: [activeScenario.note],
      bars: [
        { label: 'Summer Cooling', valueLabel: activeScenario.cooling, pct: scenarioId === 'regenerative' ? 92 : scenarioId === 'transit' ? 68 : 30, color: '#22D3EE' },
        { label: 'Clean Microgrid', valueLabel: activeScenario.cleanGrid, pct: parseInt(activeScenario.cleanGrid, 10), color: '#D4AF63' },
        { label: 'Active Mobility', valueLabel: activeScenario.activeMobility, pct: parseInt(activeScenario.activeMobility, 10), color: '#10B981' },
      ],
    })
  }, [activeScenario, scenarioId, selectedDistrict])

  const renderDistrictAndScenarioPanel = (district: CityDistrict) => (
    <div className="space-y-5">
      {/* Scenario Switcher & Telemetry */}
      <div className="space-y-3 pb-4 border-b border-white/10">
        <div className="flex flex-wrap gap-2">
          {DEVELOPMENT_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => setScenarioId(sc.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border ${
                scenarioId === sc.id
                  ? 'bg-[#22D3EE] text-[#050811] border-[#22D3EE]'
                  : 'bg-white/[0.04] text-white border-white/15 hover:border-cyan-400'
              }`}
            >
              {sc.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
            <span className="block text-[10px] font-mono text-slate-400">Summer Cooling</span>
            <span className="font-mono text-sm font-bold text-cyan-300">{activeScenario.cooling}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
            <span className="block text-[10px] font-mono text-slate-400">Clean Grid</span>
            <span className="font-mono text-sm font-bold text-gold-300">{activeScenario.cleanGrid}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
            <span className="block text-[10px] font-mono text-slate-400">Active Mobility</span>
            <span className="font-mono text-sm font-bold text-emerald-300">{activeScenario.activeMobility}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
            <span className="block text-[10px] font-mono text-slate-400">Biodiversity</span>
            <span className="font-mono text-sm font-bold text-emerald-300">{activeScenario.biodiversity}</span>
          </div>
        </div>
        <p className="text-xs font-mono text-slate-400">{activeScenario.note}</p>
      </div>

      {/* District Switcher */}
      <div className="flex flex-wrap gap-1.5">
        {CITY_DISTRICTS.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setSelectedDistrict(d)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border ${
              selectedDistrict.id === d.id ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-white/10 text-slate-300'
            }`}
          >
            {d.code} • {d.name}
          </button>
        ))}
      </div>

      {/* Telemetry */}
      <div className="fh-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-white/10 text-gold-300">
            {district.code} • DISTRICT TELEMETRY
          </span>
          <button
            type="button"
            onClick={() => setPoiOpen((v) => !v)}
            className="text-xs font-mono text-cyan-300 hover:underline inline-flex items-center gap-1"
          >
            <MapPin className="w-3.5 h-3.5" /> {poiOpen ? 'Hide POI' : 'Inspect POI'}
          </button>
        </div>
        <h3 className="text-2xl font-display font-bold text-white">{district.name}</h3>
        <p className="text-sm text-slate-300 leading-relaxed">{district.summary}</p>

        {poiOpen && (
          <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-400/35 space-y-1">
            <p className="font-mono text-[10px] uppercase font-bold text-cyan-300">Point of Interest: {district.poiTitle}</p>
            <p className="text-xs text-slate-200">{district.poiDetail}</p>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-start gap-2">
            <Building2 className="w-4 h-4 text-gold-300 shrink-0 mt-0.5" />
            <div>
              <p className="font-mono text-[10px] uppercase text-gold-300">Architecture</p>
              <p className="text-slate-200">{district.architecture}</p>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-start gap-2">
            <Bike className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
            <div>
              <p className="font-mono text-[10px] uppercase text-cyan-300">Smart Mobility</p>
              <p className="text-slate-200">{district.mobility}</p>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-start gap-2">
            <Zap className="w-4 h-4 text-gold-300 shrink-0 mt-0.5" />
            <div>
              <p className="font-mono text-[10px] uppercase text-gold-300">Renewable Energy</p>
              <p className="text-slate-200">{district.energy}</p>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-start gap-2">
            <Trees className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
            <div>
              <p className="font-mono text-[10px] uppercase text-emerald-300">Urban Biodiversity</p>
              <p className="text-slate-200">{district.biodiversity}</p>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
          <Link to={district.linkedRoute} className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:underline">
            Explore Related Lab <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <div className="flex flex-wrap gap-2">
            <Link to="/future-twin" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#10B981] text-[#050811] text-xs font-bold">
              <Sun className="w-3.5 h-3.5" /> Future Twin
            </Link>
            <Link to="/passport" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D4AF63] text-[#050811] text-xs font-bold">
              <Award className="w-3.5 h-3.5" /> Passport
            </Link>
          </div>
        </div>
      </div>

      {futureArtifacts.length > 0 && (
        <div className="space-y-3 pt-2">
          <h4 className="font-display font-bold text-lg text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-gold-300" /> 2039–2046 Horizon Exhibits
          </h4>
          <div className="grid sm:grid-cols-3 gap-3">
            {futureArtifacts.map((art) => (
              <div key={art.id} className="fh-card p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between font-mono text-[10px]">
                  <span className="text-emerald-300 font-bold">Horizon {art.year_horizon}</span>
                  <span className="text-slate-400">{art.artifact_code}</span>
                </div>
                <p className="font-display font-bold text-sm text-white">{art.title}</p>
                <p className="text-slate-300 line-clamp-2">{art.summary}</p>
              </div>
            ))}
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
            <span className="font-mono text-xs uppercase tracking-widest text-[var(--fh-gold)] font-bold">
              Dome VI • 2D Accessible Map
            </span>
            <h1 className="text-3xl font-display font-bold text-[var(--fh-text)]">Horizon 2046 — Living City</h1>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setMode2D(false)} className="btn-gold px-4 py-2 rounded-xl text-xs font-bold">
              Walk Inside 3D Horizon City
            </button>
            <button
              type="button"
              onClick={() => playAudio(roomMeta.audioTrack)}
              className="px-3.5 py-2 rounded-xl border border-[var(--fh-border)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Headphones className="w-4 h-4 text-[var(--fh-cyan)]" /> Dome Audio
            </button>
          </div>
        </section>

        <section className="museum-frame p-6 space-y-6">
          <div className="relative rounded-2xl border border-[var(--fh-border)] overflow-hidden bg-[#050811] min-h-[320px]">
            <img src="/images/horizon-2046-dome.jpg" alt="Horizon 2046 City Panorama" className="absolute inset-0 w-full h-full object-cover opacity-35" />
            {CITY_DISTRICTS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedDistrict(d)}
                style={{ left: `${d.x}%`, top: `${d.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-xl bg-navy-950/90 border border-cyan-400/50 text-[10px] font-mono font-bold text-white"
              >
                {d.code} • {d.name}
              </button>
            ))}
          </div>
          {renderDistrictAndScenarioPanel(selectedDistrict)}
        </section>
        <RoomNavigator currentRoomId="horizon" />
      </div>
    )
  }

  return (
    <Lab3DViewport
      labCode="DOME VI • FUTURISTIC CITY"
      labTitle="Horizon 2046 — Explorable 3D City"
      labSubtitle="Walk Down Bio-Canals, Solar Towers, Wind Turbines, Transit Bridges & All 6 Interactive Districts"
      accentColor="#D4AF63"
      audioTrack={roomMeta.audioTrack}
      spawnPos={[0, 1.7, 26]}
      spawnYaw={0}
      stations={STATIONS}
      corridorLinks={CORRIDORS}
      mapBounds={{ minX: -40, maxX: 40, minZ: -38, maxZ: 38 }}
      sceneDeps={[futureArtifacts.length]}
      onSwitchTo2D={() => setMode2D(true)}
      activeStationTitle={
        activeStation?.kind === 'district'
          ? `${activeStation.district.code} • ${activeStation.district.name}`
          : activeStation?.kind === 'scenario'
            ? 'Horizon 2046 Scenario Simulation & Districts'
            : activeStation?.kind === 'exhibits'
              ? '2039–2046 Horizon Technological Exhibits'
              : null
      }
      onCloseStation={() => setActiveStation(null)}
      buildScene={(h) => {
        h.setWalkBounds({
          minX: -35,
          maxX: 35,
          minZ: -34,
          maxZ: 34,
        })

        // Open-air starlit/twilight horizon sky dome
        const sky = new THREE.Mesh(
          new THREE.SphereGeometry(95, 24, 16),
          new THREE.MeshBasicMaterial({ color: 0x061026, side: THREE.BackSide }),
        )
        h.scene.add(sky)

        const plazaFloor = new THREE.Mesh(
          new THREE.PlaneGeometry(82, 82),
          new THREE.MeshStandardMaterial({
            map: makeSkyCityPlazaTexture(),
            roughness: 0.35,
            metalness: 0.28,
          }),
        )
        plazaFloor.rotation.x = -Math.PI / 2
        h.scene.add(plazaFloor)

        // Central Flowing Sponge-City Bio-Canal & Bridge (z = 0)
        const canal = new THREE.Mesh(
          new THREE.PlaneGeometry(76, 6.2),
          new THREE.MeshStandardMaterial({
            map: makeTechFloorTexture('#22D3EE'),
            color: 0x0ea5e9,
            emissive: 0x0369a1,
            emissiveIntensity: 0.48,
            roughness: 0.12,
            metalness: 0.75,
          }),
        )
        canal.rotation.x = -Math.PI / 2
        canal.position.set(0, 0.03, 0)
        h.scene.add(canal)

        const bridge = new THREE.Mesh(new THREE.BoxGeometry(10, 0.25, 7.6), h.darkMetalMat)
        bridge.position.set(0, 0.14, 0)
        const bridgeRailL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.0, 7.6), h.trimMat)
        bridgeRailL.position.set(-4.9, 0.7, 0)
        const bridgeRailR = bridgeRailL.clone()
        bridgeRailR.position.x = 4.9
        h.scene.add(bridge, bridgeRailL, bridgeRailR)

        // Elevated Circular Transit Viaduct Spine (East-West beam)
        const viaduct = new THREE.Mesh(new THREE.BoxGeometry(74, 0.55, 1.8), h.darkMetalMat)
        viaduct.position.set(0, 6.5, -10)
        h.scene.add(viaduct)
        const transitPod = new THREE.Mesh(
          new THREE.BoxGeometry(4.2, 1.2, 1.4),
          new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0284c7, emissiveIntensity: 0.55 }),
        )
        transitPod.position.set(0, 7.35, -10)
        h.scene.add(transitPod)

        // Sun & Sky Illumination
        const sunLight = new THREE.DirectionalLight(0xfde68a, 1.65)
        sunLight.position.set(22, 34, 14)
        const cityGlow = new THREE.PointLight(0x10b981, 3.2, 70, 1.1)
        cityGlow.position.set(0, 14, 0)
        h.scene.add(sunLight, cityGlow)

        // Connected Lab Portal Arches at City Perimeter
        CORRIDORS.forEach((c) => {
          h.addCorridorDoor({
            id: c.id,
            wingTag: 'CITY TRANSIT PORTAL',
            title: c.label,
            route: c.route,
            x: c.x,
            z: c.z,
            rotY: c.rotY,
            colorHex: c.colorHex,
          })
        })

        // Realistic Solar Skyscrapers & Wind Turbines Ringing Horizon 2046
        const texCyan = makeSolarTowerTexture('#22D3EE')
        const texGold = makeSolarTowerTexture('#D4AF63')
        const rotorGroups: THREE.Group[] = []
        const towerCoords: [number, number, number, number, number][] = [
          [-32, -30, 6, 18, 0],
          [-12, -32, 5.5, 14, 1],
          [12, -32, 6, 16, 0],
          [32, -30, 6.5, 20, 1],
          [-32, 30, 6, 15, 1],
          [32, 30, 6.5, 19, 0],
        ]
        towerCoords.forEach(([tx, tz, bw, bh, style]) => {
          const b = new THREE.Mesh(
            new THREE.BoxGeometry(bw, bh, bw),
            new THREE.MeshStandardMaterial({ map: style === 0 ? texCyan : texGold, roughness: 0.22, metalness: 0.65 }),
          )
          b.position.set(tx, bh / 2, tz)
          h.scene.add(b)

          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 2.4, 8), h.trimMat)
          mast.position.set(tx, bh + 1.2, tz)
          h.scene.add(mast)

          const rotor = new THREE.Group()
          rotor.position.set(tx, bh + 2.3, tz + 0.18)
          for (let k = 0; k < 3; k++) {
            const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.8, 0.05), new THREE.MeshBasicMaterial({ color: 0xf5f2ea }))
            blade.position.y = 0.9
            const pivot = new THREE.Group()
            pivot.rotation.z = (k * Math.PI * 2) / 3
            pivot.add(blade)
            rotor.add(pivot)
          }
          h.scene.add(rotor)
          rotorGroups.push(rotor)
        })

        // Urban Bio-Sponge Canopy Trees lining avenues
        ;[
          [-12, -10],
          [-12, 10],
          [12, -10],
          [12, 10],
          [-18, -5],
          [18, -5],
          [-18, 6],
          [18, 6],
        ].forEach(([px, pz]) => {
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 3.2, 8), new THREE.MeshStandardMaterial({ color: 0x5c4033 }))
          trunk.position.set(px, 1.6, pz)
          const crown = new THREE.Mesh(
            new THREE.DodecahedronGeometry(1.4, 1),
            new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x064e3b, emissiveIntensity: 0.35 }),
          )
          crown.position.set(px, 3.8, pz)
          h.scene.add(trunk, crown)
        })

        // Central City Scenario Telemetry Obelisk
        const obeliskMon = h.addMonitorScreen({
          id: 'horizon-scenario-obelisk',
          title: 'Horizon 2046 City Scenario & Districts Console',
          subtitle: 'Switch Regenerative / Transit / 2035 Pathways',
          x: 0,
          y: 3.1,
          z: 5.5,
          rotY: 0,
          width: 6.4,
          height: 3.6,
          screenOpts: {
            badge: 'HORIZON 2046 • SCENARIO OBELISK',
            title: 'Regenerative Commons 2046',
            subtitle: 'Click Obelisk to Inspect All Scenarios & Districts',
            accentHex: '#D4AF63',
          },
          onActivate: () => setActiveStation({ kind: 'scenario' }),
        })
        obeliskScreenUpdateRef.current = obeliskMon.update

        // Six Explorable 3D Architectural District Landmarks
        const beaconMeshes: THREE.Object3D[] = []
        CITY_DISTRICTS.forEach((dist) => {
          const dGroup = new THREE.Group()
          dGroup.position.set(dist.worldX, 0, dist.worldZ)
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.45, 20), h.darkMetalMat)
          pad.position.y = 0.225
          const col = new THREE.Color(dist.color)
          const tower = new THREE.Mesh(
            new THREE.BoxGeometry(2.8, 5.2, 2.8),
            new THREE.MeshStandardMaterial({
              map: makeSolarTowerTexture(dist.color),
              roughness: 0.25,
              metalness: 0.5,
            }),
          )
          tower.position.y = 2.8
          const beacon = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.65, 0),
            new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.65 }),
          )
          beacon.position.y = 6.4
          beaconMeshes.push(beacon)

          const label = new THREE.Mesh(
            new THREE.PlaneGeometry(4.2, 1.15),
            new THREE.MeshBasicMaterial({
              map: makePlacardTexture(`${dist.code} • DISTRICT`, dist.name, dist.color),
              side: THREE.DoubleSide,
            }),
          )
          label.position.set(0, 2.1, 1.55)
          dGroup.add(pad, tower, beacon, label)
          h.scene.add(dGroup)

          h.addInteractable({
            id: `city-dist-${dist.id}`,
            title: `${dist.code} • ${dist.name}`,
            subtitle: `${dist.poiTitle} — Click to Inspect District Telemetry`,
            position: new THREE.Vector3(dist.worldX, 2.5, dist.worldZ),
            parent: dGroup,
            hitGeo: new THREE.CylinderGeometry(3.5, 3.5, 7.2, 16),
            hitY: 3.6,
            onActivate: () => {
              setSelectedDistrict(dist)
              setActiveStation({ kind: 'district', district: dist })
            },
          })
        })

        // Animate rooftop turbines, elevated autonomous transit pod, and district beacons
        h.onAnimate((now, dt) => {
          rotorGroups.forEach((r) => {
            r.rotation.z += dt * 2.1
          })
          transitPod.position.x = Math.sin(now * 0.0005) * 32
          beaconMeshes.forEach((b, i) => {
            b.rotation.y += dt * 0.9
            b.position.y = 6.4 + Math.sin(now * 0.002 + i) * 0.14
          })
        })
      }}
      stationModalContent={
        activeStation &&
        renderDistrictAndScenarioPanel(activeStation.kind === 'district' ? activeStation.district : selectedDistrict)
      }
    />
  )
}
