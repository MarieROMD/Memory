import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import {
  ArrowRight,
  Bike,
  CheckCircle2,
  Footprints,
  Headphones,
  Leaf,
  Recycle,
  Ruler,
  Scale,
  Wrench,
} from 'lucide-react'
import { museumApi } from '../services/api'
import { MUSEUM_ROOMS, useMuseumExperience } from '../context/MuseumExperienceContext'
import { usePassport } from '../context/PassportContext'
import { GRAVEL_BIKE_HOTSPOTS, SOCKS_HOTSPOTS } from '../data/exhibitVisuals'
import { HotspotImage } from '../components/HotspotImage'
import { RoomNavigator } from '../components/RoomNavigator'
import {
  Lab3DViewport,
  type LabCorridorLink,
  type LabStationQuickJump,
} from '../components/Lab3DViewport'
import { drawScreenCanvas, makeTechFloorTexture } from '../three/labTextures'
import type {
  SkillLevel,
  SportProduct,
  SportProductCategory,
  SportRecommendation,
} from '../types/api'

const USAGE_OPTIONS: Record<SportProductCategory, { value: string; label: string }[]> = {
  gravel_bicycle: [
    { value: 'bikepacking', label: 'Bikepacking & Touring' },
    { value: 'mixed_terrain', label: 'Mixed Terrain & Gravel' },
    { value: 'daily_commute', label: 'Daily Commuting' },
    { value: 'long_distance_trail', label: 'Long-Distance Endurance' },
  ],
  sports_socks: [
    { value: 'long_distance_trail', label: 'Long-Distance Trail' },
    { value: 'running', label: 'Road & Trail Running' },
    { value: 'gravel_cycling', label: 'Gravel Cycling' },
    { value: 'daily_commute', label: 'Daily Active & Gym' },
  ],
}

type ActiveStation = 'bike_showcase' | 'socks_showcase' | 'configurator' | null

const STATIONS: LabStationQuickJump[] = [
  { id: 'bike-stage', label: 'Gravel Bike Turntable', x: -7.5, z: 5.5, yaw: 0, color: '#10B981' },
  { id: 'socks-stage', label: 'Merino Textiles Turntable', x: 7.5, z: 5.5, yaw: 0, color: '#22D3EE' },
  { id: 'telemetry-wall', label: 'Advisor & Specs Wall', x: 0, z: -10.5, yaw: 0, color: '#D4AF63' },
]

const CORRIDORS: LabCorridorLink[] = [
  { id: 'door-eco', label: 'Eco Impact Lab', route: '/eco-lab', x: 21, z: 0, rotY: -Math.PI / 2, colorHex: '#10B981' },
  { id: 'door-barriers', label: 'Break the Barriers', route: '/barriers', x: -21, z: 0, rotY: Math.PI / 2, colorHex: '#D4AF63' },
  { id: 'door-main', label: 'Main 3D Rotunda', route: '/', x: 0, z: 18, rotY: Math.PI, colorHex: '#22D3EE' },
]

export function SportAdvisorPage() {
  const { visitorCode, refreshPassport } = usePassport()
  const { playAudio } = useMuseumExperience()
  const roomMeta = MUSEUM_ROOMS.find((r) => r.id === 'sport')!

  const [mode2D, setMode2D] = useState(false)
  const [activeStation, setActiveStation] = useState<ActiveStation>(null)

  const [category, setCategory] = useState<SportProductCategory>('gravel_bicycle')
  const [catalog, setCatalog] = useState<SportProduct[]>([])
  const [usage, setUsage] = useState('bikepacking')
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('intermediate')
  const [size, setSize] = useState('M')
  const [riderHeight, setRiderHeight] = useState(176)
  const [priority, setPriority] = useState<'durability' | 'repairability' | 'low_carbon'>('repairability')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [recommendations, setRecommendations] = useState<SportRecommendation[]>([])

  const wallScreenUpdateRef = useRef<((opts: Parameters<typeof drawScreenCanvas>[1]) => void) | null>(null)

  useEffect(() => {
    museumApi
      .getSportProducts(category)
      .then((res) => setCatalog(res.items))
      .catch(() => setCatalog([]))
  }, [category])

  useEffect(() => {
    const topRec = recommendations[0]
    wallScreenUpdateRef.current?.({
      badge: `SMART SPORT TECHNOLOGY LAB • ${category === 'gravel_bicycle' ? 'GRAVEL BIKES' : 'CIRCULAR SOCKS'}`,
      title: topRec
        ? `Recommended: ${topRec.product.name} (${topRec.match_score}% Match)`
        : 'Circular Repairability & Ergonomic Fit Analyzer',
      subtitle: topRec
        ? `Fit: ${topRec.recommended_size} • Repairability: ${topRec.product.repairability_score}/10 • ${topRec.product.carbon_footprint_kg} kg CO2e`
        : `${catalog.length} Verified Catalog Models • Click Wall to Launch Configurator`,
      accentHex: category === 'gravel_bicycle' ? '#10B981' : '#22D3EE',
      bars: catalog.slice(0, 4).map((p) => ({
        label: p.name,
        valueLabel: `${p.repairability_score}/10 Repair • ${p.carbon_footprint_kg}kg`,
        pct: p.repairability_score * 10,
        color: '#10B981',
      })),
    })
  }, [category, catalog, recommendations])

  const switchCategory = (next: SportProductCategory) => {
    setCategory(next)
    setRecommendations([])
    if (next === 'gravel_bicycle') {
      setUsage('bikepacking')
      setSize('M')
    } else {
      setUsage('long_distance_trail')
      setSize('39-42')
    }
  }

  const handleRecommend = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await museumApi.recommendSport({
        category,
        usage,
        skill_level: skillLevel,
        size,
        rider_height_cm: category === 'gravel_bicycle' ? riderHeight : null,
        priority,
        limit: 3,
        visitor_code: visitorCode,
      })
      setRecommendations(res.recommendations)
      if (visitorCode) void refreshPassport()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to compute circular recommendations.')
    } finally {
      setLoading(false)
    }
  }

  const renderConfiguratorAndComparison = () => (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => switchCategory('gravel_bicycle')}
          className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 ${
            category === 'gravel_bicycle'
              ? 'bg-emerald-500/15 border-emerald-400'
              : 'bg-white/[0.04] border-white/15 hover:border-gold-400'
          }`}
        >
          <Bike className="w-6 h-6 text-emerald-400 shrink-0" />
          <div>
            <p className="font-display font-bold text-base text-white">Showcase A: Chromoly Gravel Bikes</p>
            <p className="text-xs text-slate-300">Standardized frames, fit, repairability &amp; second life</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => switchCategory('sports_socks')}
          className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 ${
            category === 'sports_socks'
              ? 'bg-cyan-500/15 border-cyan-400'
              : 'bg-white/[0.04] border-white/15 hover:border-gold-400'
          }`}
        >
          <Footprints className="w-6 h-6 text-cyan-300 shrink-0" />
          <div>
            <p className="font-display font-bold text-base text-white">Showcase B: Circular Sports Socks</p>
            <p className="text-xs text-slate-300">Recycled merino, cold-wash care &amp; darning longevity</p>
          </div>
        </button>
      </div>

      <HotspotImage
        src={category === 'gravel_bicycle' ? '/images/artifact-gravel-bike.jpg' : '/images/artifact-sport-socks.jpg'}
        alt={category === 'gravel_bicycle' ? 'Chromoly Gravel Bike exhibit' : 'Circular Merino Socks exhibit'}
        caption="Click numbered markers to inspect eco-design architecture and repairable components."
        hotspots={category === 'gravel_bicycle' ? GRAVEL_BIKE_HOTSPOTS : SOCKS_HOTSPOTS}
      />

      {catalog.length > 0 && (
        <div className="space-y-3 pt-4 border-t border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Scale className="w-5 h-5 text-gold-300" /> Side-by-Side Product Comparison
            </h3>
            <Link to="/eco-lab" className="text-xs font-semibold text-cyan-300 hover:underline inline-flex items-center gap-1">
              Open 3D Eco Impact Lab <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {catalog.map((item) => (
              <div key={item.id} className="fh-card p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] uppercase text-cyan-300 font-bold">
                      {item.budget_tier} • {item.price_eur} €
                    </span>
                    <h4 className="font-display font-bold text-lg text-white">{item.name}</h4>
                  </div>
                  <span className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 font-mono text-xs font-bold text-emerald-300">
                    {item.repairability_score}/10 Repair
                  </span>
                </div>
                <p className="text-xs text-slate-300">{item.description}</p>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="p-2 rounded-lg bg-white/[0.04]">
                    <span className="block text-[10px] text-slate-400">Carbon Footprint</span>
                    <strong className="text-white">{item.carbon_footprint_kg} kg CO2e</strong>
                  </div>
                  <div className="p-2 rounded-lg bg-white/[0.04]">
                    <span className="block text-[10px] text-slate-400">Replaceable Parts</span>
                    <strong className="text-gold-300">{item.replaceable_parts.length} modules</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleRecommend} className="pt-4 border-t border-white/10 space-y-4">
        <h3 className="font-display font-bold text-xl text-white">Tailored Circular Recommendation Engine</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-white">Primary Usage</span>
            <select value={usage} onChange={(e) => setUsage(e.target.value)} className="fh-input w-full px-3 py-2 text-xs">
              {USAGE_OPTIONS[category].map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-white">Experience Level</span>
            <select
              value={skillLevel}
              onChange={(e) => setSkillLevel(e.target.value as SkillLevel)}
              className="fh-input w-full px-3 py-2 text-xs"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </label>
          {category === 'gravel_bicycle' ? (
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-white">
                Rider Height: <strong className="font-mono text-cyan-300">{riderHeight} cm</strong>
              </span>
              <input
                type="range"
                min={150}
                max={200}
                value={riderHeight}
                onChange={(e) => setRiderHeight(Number(e.target.value))}
                className="w-full accent-emerald-400 mt-2"
              />
            </label>
          ) : (
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-white">EU Shoe Size</span>
              <select value={size} onChange={(e) => setSize(e.target.value)} className="fh-input w-full px-3 py-2 text-xs">
                <option value="35-38">35-38</option>
                <option value="39-42">39-42</option>
                <option value="43-46">43-46</option>
                <option value="47-49">47-49</option>
              </select>
            </label>
          )}
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-white">Circular Priority</span>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as 'durability' | 'repairability' | 'low_carbon')}
              className="fh-input w-full px-3 py-2 text-xs"
            >
              <option value="repairability">Maximum Repairability</option>
              <option value="durability">Long-Term Durability</option>
              <option value="low_carbon">Lowest Embodied Carbon</option>
            </select>
          </label>
        </div>

        <button type="submit" disabled={loading} className="px-5 py-2.5 rounded-xl bg-[#10B981] text-[#050811] font-bold text-xs">
          {loading ? 'Calculating Fit & Circularity...' : 'Generate Advisory Card'}
        </button>
      </form>

      {error && (
        <div className="rounded-xl bg-rose-950/50 border border-rose-500/40 p-3 text-xs text-rose-200">{error}</div>
      )}

      {recommendations.length > 0 && (
        <div className="space-y-4">
          {recommendations.map((rec, index) => (
            <article key={rec.product.id} className="fh-card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                    #{index + 1} • Match {rec.match_score}%
                  </span>
                  <h4 className="text-xl font-display font-bold text-white mt-1">{rec.product.name}</h4>
                  <p className="text-xs text-slate-300">{rec.product.tagline}</p>
                </div>
                <div className="text-right px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35">
                  <p className="text-[10px] font-mono uppercase text-emerald-300">Repairability</p>
                  <p className="text-lg font-mono font-bold text-emerald-300">{rec.product.repairability_score}/10</p>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-400/30">
                  <p className="font-mono font-bold text-cyan-300 flex items-center gap-1 mb-1">
                    <Ruler className="w-3.5 h-3.5" /> Fit: {rec.recommended_size}
                  </p>
                  <p className="text-slate-200">{rec.size_guidance}</p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/30">
                  <p className="font-mono font-bold text-emerald-300 flex items-center gap-1 mb-1">
                    <Leaf className="w-3.5 h-3.5" /> Usage &amp; Fit
                  </p>
                  <p className="text-slate-200">{rec.usage_reasoning}</p>
                </div>
                <div className="p-3 rounded-xl bg-gold-500/10 border border-gold-400/30">
                  <p className="font-mono font-bold text-gold-300 flex items-center gap-1 mb-1">
                    <Wrench className="w-3.5 h-3.5" /> Repairability
                  </p>
                  <p className="text-slate-200">{rec.repairability_summary}</p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4 text-xs">
                <div>
                  <h5 className="font-display font-bold text-sm text-white mb-1.5">Recommended Maintenance</h5>
                  <ul className="space-y-1">
                    {rec.maintenance_advice.map((tip) => (
                      <li key={tip} className="flex items-start gap-1.5 text-slate-300">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h5 className="font-display font-bold text-sm text-white mb-1.5 flex items-center gap-1">
                    <Recycle className="w-3.5 h-3.5 text-cyan-300" /> Second-Life Pathways
                  </h5>
                  <ul className="space-y-1">
                    {rec.second_life_advice.map((opt) => (
                      <li key={opt} className="flex items-start gap-1.5 text-slate-300">
                        <Recycle className="w-3.5 h-3.5 text-cyan-300 shrink-0 mt-0.5" />
                        <span>{opt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          ))}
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
              Wing V • 2D Accessible View
            </span>
            <h1 className="text-3xl font-display font-bold text-[var(--fh-text)]">Smart Sport Advisor</h1>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setMode2D(false)} className="btn-gold px-4 py-2 rounded-xl text-xs font-bold">
              Return to 3D Sports Lab
            </button>
            <button type="button" onClick={() => playAudio(roomMeta.audioTrack)} className="px-3.5 py-2 rounded-xl border border-[var(--fh-border)] text-xs font-semibold flex items-center gap-1.5">
              <Headphones className="w-4 h-4 text-[var(--fh-cyan)]" /> Audio
            </button>
          </div>
        </section>
        <section className="museum-frame p-6 sm:p-8">{renderConfiguratorAndComparison()}</section>
        <RoomNavigator currentRoomId="sport" />
      </div>
    )
  }

  return (
    <Lab3DViewport
      labCode="WING V • SPORT TECH LAB"
      labTitle="Smart Sport Advisor Engineering Lab"
      labSubtitle="3D Chromoly Gravel Bike Turntable, Circular Merino Textiles & Fit/Repairability Analyzer"
      accentColor="#34D399"
      audioTrack={roomMeta.audioTrack}
      spawnPos={[0, 1.7, 13]}
      spawnYaw={0}
      stations={STATIONS}
      corridorLinks={CORRIDORS}
      mapBounds={{ minX: -22, maxX: 22, minZ: -19, maxZ: 19 }}
      sceneDeps={[catalog.length]}
      onSwitchTo2D={() => setMode2D(true)}
      activeStationTitle={
        activeStation === 'bike_showcase'
          ? 'Showcase A: Chromoly Gravel Bikes & Fit Engine'
          : activeStation === 'socks_showcase'
            ? 'Showcase B: Circular Merino Textiles & Sizing'
            : activeStation === 'configurator'
              ? 'Circular Sport Advisor & Side-by-Side Comparison'
              : null
      }
      onCloseStation={() => setActiveStation(null)}
      buildScene={(h) => {
        h.setWalkBounds({
          minX: -20.5,
          maxX: 20.5,
          minZ: -17.5,
          maxZ: 17.5,
          obstacles: [
            { minX: -9.8, maxX: -5.2, minZ: -4.2, maxZ: 0.2 },
            { minX: 5.2, maxX: 9.8, minZ: -4.2, maxZ: 0.2 },
          ],
        })

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(44, 38),
          new THREE.MeshStandardMaterial({
            map: makeTechFloorTexture('#34D399'),
            roughness: 0.24,
            metalness: 0.44,
          }),
        )
        floor.rotation.x = -Math.PI / 2
        h.scene.add(floor)

        const ceiling = new THREE.Mesh(
          new THREE.PlaneGeometry(44, 38),
          new THREE.MeshStandardMaterial({ color: 0x050b16, roughness: 0.85 }),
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

        const light = new THREE.PointLight(0x34d399, 3.0, 44, 1.2)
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

        // Showcase A: 3D Chromoly Gravel Bicycle on Illuminated Turntable
        const bikeStage = new THREE.Group()
        bikeStage.position.set(-7.5, 0, -2)
        const stageDiskA = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 0.65, 28), h.darkMetalMat)
        stageDiskA.position.y = 0.325
        const bikeModel = new THREE.Group()
        bikeModel.position.y = 1.05
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.7 })
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.85, roughness: 0.22 })
        const w1 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 12, 28), wheelMat)
        w1.position.set(-1.1, 0.62, 0)
        const w2 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 12, 28), wheelMat)
        w2.position.set(1.1, 0.62, 0)
        const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 10), frameMat)
        topTube.rotation.z = Math.PI / 2
        topTube.position.set(0, 1.15, 0)
        const seatTube = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.95, 10), frameMat)
        seatTube.position.set(-0.35, 0.85, 0)
        seatTube.rotation.z = 0.25
        const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.35, 10), frameMat)
        downTube.position.set(0.32, 0.85, 0)
        downTube.rotation.z = -0.82
        const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.95, 10), frameMat)
        fork.position.set(0.92, 0.9, 0)
        fork.rotation.z = 0.32
        const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.72), h.trimMat)
        handleBar.position.set(0.82, 1.36, 0)
        bikeModel.add(w1, w2, topTube, seatTube, downTube, fork, handleBar)
        bikeStage.add(stageDiskA, bikeModel)
        h.scene.add(bikeStage)

        h.addInteractable({
          id: 'sport-bike-stage',
          title: 'Chromoly Gravel Bike Turntable',
          subtitle: 'Inspect Standardized Frame Hotspots & Rider Fit Engine',
          position: new THREE.Vector3(-7.5, 1.7, -2),
          parent: bikeStage,
          hitGeo: new THREE.CylinderGeometry(2.5, 2.5, 3.2, 16),
          hitY: 1.6,
          onActivate: () => {
            switchCategory('gravel_bicycle')
            setActiveStation('bike_showcase')
          },
        })

        // Showcase B: 3D Circular Merino Textile & Care Loom on Turntable
        const socksStage = new THREE.Group()
        socksStage.position.set(7.5, 0, -2)
        const stageDiskB = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 0.65, 28), h.darkMetalMat)
        stageDiskB.position.y = 0.325
        const sockHelix = new THREE.Group()
        sockHelix.position.y = 1.6
        const knot = new THREE.Mesh(
          new THREE.TorusKnotGeometry(0.62, 0.16, 72, 16),
          new THREE.MeshStandardMaterial({
            color: 0x22d3ee,
            emissive: 0x0e7490,
            emissiveIntensity: 0.45,
            roughness: 0.3,
          }),
        )
        const careRing = new THREE.Mesh(
          new THREE.TorusGeometry(1.15, 0.05, 10, 32),
          new THREE.MeshBasicMaterial({ color: 0xd4af63 }),
        )
        careRing.rotation.x = Math.PI / 2.4
        sockHelix.add(knot, careRing)
        socksStage.add(stageDiskB, sockHelix)
        h.scene.add(socksStage)

        h.addInteractable({
          id: 'sport-socks-stage',
          title: 'Circular Merino Textile & Darning Turntable',
          subtitle: 'Inspect Cold-Wash Lifecycle & EU Size Matcher',
          position: new THREE.Vector3(7.5, 1.7, -2),
          parent: socksStage,
          hitGeo: new THREE.CylinderGeometry(2.5, 2.5, 3.2, 16),
          hitY: 1.6,
          onActivate: () => {
            switchCategory('sports_socks')
            setActiveStation('socks_showcase')
          },
        })

        // Curved North Comparison & Recommendation Wall
        const wallMon = h.addMonitorScreen({
          id: 'sport-wall-screen',
          title: 'Sport Advisor Telemetry & Product Matrix',
          subtitle: 'Open Side-by-Side Comparison & Fit Configurator',
          x: 0,
          y: 3.4,
          z: -16.8,
          width: 9.4,
          height: 4.8,
          screenOpts: {
            badge: 'SMART SPORT TECHNOLOGY LAB',
            title: 'Circular Repairability & Ergonomic Fit Analyzer',
            subtitle: 'Click Screen or Either Turntable to Configure Gear',
            accentHex: '#10B981',
          },
          onActivate: () => setActiveStation('configurator'),
        })
        wallScreenUpdateRef.current = wallMon.update

        h.onAnimate((_now, dt) => {
          bikeModel.rotation.y += dt * 0.45
          sockHelix.rotation.y -= dt * 0.55
        })
      }}
      stationModalContent={activeStation && renderConfiguratorAndComparison()}
    />
  )
}
