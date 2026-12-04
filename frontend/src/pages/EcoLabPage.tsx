import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import {
  ArrowRight,
  CheckCircle2,
  Headphones,
  Info,
  Leaf,
  Recycle,
  Scale,
  Wrench,
} from 'lucide-react'
import { museumApi } from '../services/api'
import { MUSEUM_ROOMS, useMuseumExperience } from '../context/MuseumExperienceContext'
import { RoomNavigator } from '../components/RoomNavigator'
import {
  Lab3DViewport,
  type LabCorridorLink,
  type LabStationQuickJump,
} from '../components/Lab3DViewport'
import { makeTechFloorTexture } from '../three/labTextures'
import { makePlacardTexture } from '../three/museumTextures'
import type { EcoLabDataset } from '../types/api'

type ActiveStation =
  | { kind: 'comparison' }
  | { kind: 'methodology' }
  | { kind: 'innovation'; item: EcoLabDataset['innovations'][number] }
  | null

const STATIONS: LabStationQuickJump[] = [
  { id: 'holo-table', label: 'Comparison Hologram Table', x: 0, z: 5.5, yaw: 0, color: '#10B981' },
  { id: 'telemetry-wall', label: 'LCA Telemetry Wall', x: 0, z: -10.5, yaw: 0, color: '#22D3EE' },
  { id: 'west-bay', label: 'West Innovation Plinths', x: -12, z: -4, yaw: 0.9, color: '#D4AF63' },
  { id: 'east-bay', label: 'East Innovation Plinths', x: 12, z: -4, yaw: -0.9, color: '#D4AF63' },
]

const CORRIDORS: LabCorridorLink[] = [
  { id: 'door-sport', label: 'Sport Advisor Lab', route: '/sport-advisor', x: -21, z: 0, rotY: Math.PI / 2, colorHex: '#34D399' },
  { id: 'door-horizon', label: 'Horizon 2046 City', route: '/horizon-2046', x: 21, z: 0, rotY: -Math.PI / 2, colorHex: '#D4AF63' },
  { id: 'door-main', label: 'Main 3D Rotunda', route: '/', x: 0, z: 18, rotY: Math.PI, colorHex: '#22D3EE' },
]

export function EcoLabPage() {
  const { playAudio } = useMuseumExperience()
  const roomMeta = MUSEUM_ROOMS.find((r) => r.id === 'eco-lab')!

  const [mode2D, setMode2D] = useState(false)
  const [dataset, setDataset] = useState<EcoLabDataset | null>(null)
  const [leftSlug, setLeftSlug] = useState<string>('')
  const [rightSlug, setRightSlug] = useState<string>('')
  const [activeStation, setActiveStation] = useState<ActiveStation>(null)

  // Live 3D updater refs so Three.js monitors update instantaneously without rebuilding scene
  const tableScreenUpdateRef = useRef<((opts: Parameters<typeof makePlacardTexture> extends never ? never : any) => void) | null>(null)
  const wallScreenUpdateRef = useRef<((opts: any) => void) | null>(null)
  const barsUpdateRef = useRef<((lCarbon: number, rCarbon: number, lRep: number, rRep: number) => void) | null>(null)

  useEffect(() => {
    museumApi
      .getEcoLab()
      .then((data) => {
        setDataset(data)
        if (data.products.length >= 2) {
          setLeftSlug(data.products[0].slug)
          setRightSlug(data.products[2]?.slug || data.products[1].slug)
        }
      })
      .catch(() => setDataset(null))
  }, [])

  const leftProd = dataset?.products.find((p) => p.slug === leftSlug) ?? dataset?.products[0]
  const rightProd = dataset?.products.find((p) => p.slug === rightSlug) ?? dataset?.products[1]

  // Push live dataset / product selection updates onto the physical 3D screens & hologram bars
  useEffect(() => {
    if (!leftProd || !rightProd) return
    const lCo = leftProd.verified_metrics.carbon_footprint_kg
    const rCo = rightProd.verified_metrics.carbon_footprint_kg
    const lRep = leftProd.verified_metrics.repairability_score
    const rRep = rightProd.verified_metrics.repairability_score
    const maxCo = Math.max(10, lCo, rCo)

    tableScreenUpdateRef.current?.({
      badge: 'HOLOGRAPHIC COMPARISON TABLE',
      title: `${leftProd.name} vs ${rightProd.name}`,
      subtitle: 'Click table or press [E] to switch gear & inspect LCA stages',
      accentHex: '#10B981',
      bars: [
        { label: `${leftProd.name.slice(0, 18)} CO2e`, valueLabel: `${lCo} kg`, pct: (lCo / maxCo) * 100, color: '#22D3EE' },
        { label: `${rightProd.name.slice(0, 18)} CO2e`, valueLabel: `${rCo} kg`, pct: (rCo / maxCo) * 100, color: '#D4AF63' },
        { label: `${leftProd.name.slice(0, 18)} Repair`, valueLabel: `${lRep}/10`, pct: lRep * 10, color: '#10B981' },
        { label: `${rightProd.name.slice(0, 18)} Repair`, valueLabel: `${rRep}/10`, pct: rRep * 10, color: '#34D399' },
      ],
    })

    wallScreenUpdateRef.current?.({
      badge: 'VERIFIED LIFECYCLE OBSERVATORY',
      title: `Active Pair: ${leftProd.name} & ${rightProd.name}`,
      subtitle: `Carbon Delta: ${Math.abs(Math.round((lCo - rCo) * 10) / 10)} kg CO2e • Click for Methodology`,
      accentHex: '#22D3EE',
      lines: [
        dataset?.methodology_disclaimer || 'Separating verified records from illustrative LCA splits.',
        `${leftProd.name}: ${leftProd.trade_offs}`,
        `${rightProd.name}: ${rightProd.trade_offs}`,
      ],
      bars: leftProd.illustrative_lca_stages.slice(0, 3).map((s) => ({
        label: `L1 ${s.stage}`,
        valueLabel: `${s.kg_co2e} kg (${s.share_pct}%)`,
        pct: s.share_pct,
        color: '#22D3EE',
      })),
    })

    barsUpdateRef.current?.(lCo, rCo, lRep, rRep)
  }, [leftProd, rightProd, dataset])

  const renderComparisonPanel = () =>
    dataset && (
      <div className="space-y-6">
        <div className="p-3.5 rounded-2xl bg-[#22D3EE]/10 border border-[#22D3EE]/35 flex items-start gap-2.5 text-xs text-slate-200">
          <Info className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
          <p>{dataset.methodology_disclaimer}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display font-bold text-xl text-white flex items-center gap-2">
            <Scale className="w-5 h-5 text-gold-300" /> Side-by-Side Lifecycle Comparison
          </h3>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Select first item to compare"
              value={leftSlug}
              onChange={(e) => setLeftSlug(e.target.value)}
              className="fh-input px-3 py-2 text-xs"
            >
              {dataset.products.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </select>
            <span className="font-mono text-xs text-slate-400">vs</span>
            <select
              aria-label="Select second item to compare"
              value={rightSlug}
              onChange={(e) => setRightSlug(e.target.value)}
              className="fh-input px-3 py-2 text-xs"
            >
              {dataset.products.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {[leftProd, rightProd].map(
            (prod) =>
              prod && (
                <article key={prod.slug} className="fh-card p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                    <div>
                      <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-bold">
                        Verified Record
                      </span>
                      <h4 className="font-display font-bold text-xl text-white mt-1.5">{prod.name}</h4>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-lg font-bold text-cyan-300">
                        {prod.verified_metrics.carbon_footprint_kg} kg CO2e
                      </p>
                      <p className="font-mono text-xs text-gold-300">
                        Repairability {prod.verified_metrics.repairability_score}/10
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-slate-400 uppercase">Illustrative Lifecycle Breakdown</span>
                      <span className="px-2 py-0.5 rounded bg-gold-500/15 text-gold-300">Estimated Split</span>
                    </div>
                    {prod.illustrative_lca_stages.map((st) => (
                      <div key={st.stage} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-200">{st.stage}</span>
                          <span className="font-mono text-slate-400">
                            {st.kg_co2e} kg ({st.share_pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#22D3EE] to-[#10B981]"
                            style={{ width: `${st.share_pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
                    <p className="font-mono text-[10px] uppercase text-gold-300 font-bold flex items-center gap-1">
                      <Wrench className="w-3.5 h-3.5" /> Engineering Trade-Offs
                    </p>
                    <p className="text-xs text-slate-200">{prod.trade_offs}</p>
                  </div>

                  <div className="space-y-1.5">
                    <p className="font-mono text-[10px] uppercase text-emerald-300 font-bold flex items-center gap-1">
                      <Recycle className="w-3.5 h-3.5" /> Reuse &amp; Second-Life Options
                    </p>
                    <ul className="space-y-1">
                      {prod.second_life_options.map((opt) => (
                        <li key={opt} className="flex items-start gap-1.5 text-xs text-slate-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{opt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              ),
          )}
        </div>
      </div>
    )

  if (mode2D) {
    return (
      <div className="space-y-8">
        <section className="museum-frame p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-widest text-[var(--fh-emerald)] font-bold">
              Signature Lab E • 2D Accessible View
            </span>
            <h1 className="text-3xl sm:text-4xl font-display font-bold text-[var(--fh-text)]">Eco Impact Lab</h1>
            <p className="text-sm text-[var(--fh-muted)] leading-relaxed">
              Compare circular products and innovations across lifecycle stages, carbon footprint, repairability, and
              reuse.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setMode2D(false)}
              className="btn-gold px-4 py-2 rounded-xl text-xs font-bold"
            >
              Return to 3D Observatory
            </button>
            <button
              type="button"
              onClick={() => playAudio(roomMeta.audioTrack)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--fh-surface-alt)] border border-[var(--fh-border-subtle)] text-xs font-semibold"
            >
              <Headphones className="w-4 h-4 text-[var(--fh-cyan)]" /> Lab Audio
            </button>
          </div>
        </section>

        {dataset && (
          <>
            <section className="museum-frame p-6 sm:p-8">{renderComparisonPanel()}</section>
            <section className="fh-panel p-6 sm:p-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display font-bold text-2xl text-[var(--fh-text)] flex items-center gap-2">
                  <Leaf className="w-5 h-5 text-[var(--fh-emerald)]" /> Museum Innovations — Impact &amp; Ethics
                </h2>
                <Link
                  to="/sport-advisor"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--fh-cyan)] hover:underline"
                >
                  Configure Gear in Smart Sport Advisor <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {dataset.innovations.slice(0, 6).map((inn) => (
                  <div key={inn.id} className="fh-card p-4 space-y-2">
                    <div className="flex justify-between text-[11px] font-mono">
                      <span className="text-[var(--fh-gold)]">{inn.artifact_code}</span>
                      <span className="text-[var(--fh-cyan)]">TRL {inn.trl_level}/9</span>
                    </div>
                    <h3 className="font-display font-bold text-lg text-[var(--fh-text)]">{inn.title}</h3>
                    <p className="text-xs text-[var(--fh-emerald)]">{inn.impact_description}</p>
                    <p className="text-[11px] text-[var(--fh-muted)] pt-2 border-t border-[var(--fh-border-subtle)]">
                      <strong>Trade-off / Ethics:</strong> {inn.ethical_considerations}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
        <RoomNavigator currentRoomId="eco-lab" />
      </div>
    )
  }

  return (
    <Lab3DViewport
      labCode="LAB E • ECO OBSERVATORY"
      labTitle="Eco Impact Research Laboratory"
      labSubtitle="3D Holographic Lifecycle Comparison Table, Sustainability Monitors & Circular Exhibition Bays"
      accentColor="#10B981"
      audioTrack={roomMeta.audioTrack}
      spawnPos={[0, 1.7, 13]}
      spawnYaw={0}
      stations={STATIONS}
      corridorLinks={CORRIDORS}
      mapBounds={{ minX: -22, maxX: 22, minZ: -19, maxZ: 19 }}
      sceneDeps={[dataset?.innovations.length ?? 0]}
      onSwitchTo2D={() => setMode2D(true)}
      activeStationTitle={
        activeStation?.kind === 'comparison'
          ? 'Holographic Lifecycle & Carbon Comparison Table'
          : activeStation?.kind === 'methodology'
            ? 'Verified Metrics & LCA Methodology'
            : activeStation?.kind === 'innovation'
              ? activeStation.item.title
              : null
      }
      onCloseStation={() => setActiveStation(null)}
      buildScene={(h) => {
        // Walkable bounds + central holographic research table collision
        h.setWalkBounds({
          minX: -20.5,
          maxX: 20.5,
          minZ: -17.5,
          maxZ: 17.5,
          obstacles: [{ minX: -4.1, maxX: 4.1, minZ: -2.4, maxZ: 2.4 }],
        })

        // Floor & glass skylight dome ceiling
        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(44, 38),
          new THREE.MeshStandardMaterial({
            map: makeTechFloorTexture('#10B981'),
            roughness: 0.25,
            metalness: 0.42,
            envMapIntensity: 0.9,
          }),
        )
        floor.rotation.x = -Math.PI / 2
        h.scene.add(floor)

        const skylightDome = new THREE.Mesh(
          new THREE.SphereGeometry(24, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
          h.glassMat,
        )
        skylightDome.position.set(0, 3.5, 0)
        h.scene.add(skylightDome)

        // Structural walls (with doorways carved at West, East, and South)
        const addWall = (w: number, ht: number, d: number, x: number, y: number, z: number) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, ht, d), h.wallMat)
          m.position.set(x, y, z)
          h.scene.add(m)
          const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.18, d + 0.05), h.trimMat)
          trim.position.set(x, 0.09, z)
          h.scene.add(trim)
        }
        addWall(44, 8, 0.5, 0, 4, -18.5) // North wall
        addWall(19, 8, 0.5, -12, 4, 18.5) // South left
        addWall(19, 8, 0.5, 12, 4, 18.5) // South right
        addWall(0.5, 8, 15.5, -21.5, 4, -10.8) // West upper
        addWall(0.5, 8, 15.5, -21.5, 4, 10.8) // West lower
        addWall(0.5, 8, 15.5, 21.5, 4, -10.8) // East upper
        addWall(0.5, 8, 15.5, 21.5, 4, 10.8) // East lower

        // Biophilic greenhouse terrarium tubes in all 4 corners
        ;[
          [-18, -15],
          [18, -15],
          [-18, 15],
          [18, 15],
        ].forEach(([tx, tz]) => {
          const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 7.2, 20, 1, true), h.glassMat)
          tube.position.set(tx, 3.6, tz)
          const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.14, 0.2, 3.8, 10),
            new THREE.MeshStandardMaterial({ color: 0x5c4033 }),
          )
          trunk.position.set(tx, 1.9, tz)
          const canopy = new THREE.Mesh(
            new THREE.DodecahedronGeometry(1.05, 1),
            new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x064e3b, emissiveIntensity: 0.4 }),
          )
          canopy.position.set(tx, 4.3, tz)
          h.scene.add(tube, trunk, canopy)
        })

        // Lab lighting
        const mainLight = new THREE.PointLight(0x10b981, 3.2, 42, 1.2)
        mainLight.position.set(0, 7.5, 0)
        const northLight = new THREE.PointLight(0x22d3ee, 2.5, 34, 1.3)
        northLight.position.set(0, 6.5, -13)
        h.scene.add(mainLight, northLight)

        // Connected Lab Doors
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

        // 1. Centerpiece Holographic Comparison Table
        const holoTable = new THREE.Group()
        holoTable.position.set(0, 0, 0)
        const tableBase = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.05, 4.2), h.darkMetalMat)
        tableBase.position.y = 0.525
        const tableGlassTop = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.1, 4.4), h.glassMat)
        tableGlassTop.position.y = 1.1
        const ringGeo = new THREE.TorusGeometry(0.95, 0.04, 12, 32)
        const ringMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee })
        const leftRing = new THREE.Mesh(ringGeo, ringMat)
        leftRing.rotation.x = Math.PI / 2
        leftRing.position.set(-2.1, 1.17, 0)
        const rightRing = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xd4af63 }))
        rightRing.rotation.x = Math.PI / 2
        rightRing.position.set(2.1, 1.17, 0)

        // Holographic floating sculptures above both emitters
        const leftObj = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.55, 0),
          new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0e7490, emissiveIntensity: 0.55 }),
        )
        leftObj.position.set(-2.1, 2.1, 0)
        const rightObj = new THREE.Mesh(
          new THREE.TorusKnotGeometry(0.4, 0.12, 64, 12),
          new THREE.MeshStandardMaterial({ color: 0xd4af63, emissive: 0x854d0e, emissiveIntensity: 0.5 }),
        )
        rightObj.position.set(2.1, 2.1, 0)

        // Live 3D vertical hologram bar indicators in the middle of the table
        const barLeftCo = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 1, 0.32),
          new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 0.45 }),
        )
        const barRightCo = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 1, 0.32),
          new THREE.MeshStandardMaterial({ color: 0xd4af63, emissive: 0xd4af63, emissiveIntensity: 0.45 }),
        )
        const barLeftRep = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 1, 0.32),
          new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.45 }),
        )
        const barRightRep = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 1, 0.32),
          new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x34d399, emissiveIntensity: 0.45 }),
        )
        barLeftCo.position.set(-0.7, 1.65, -0.4)
        barRightCo.position.set(-0.2, 1.65, -0.4)
        barLeftRep.position.set(0.3, 1.65, -0.4)
        barRightRep.position.set(0.8, 1.65, -0.4)

        barsUpdateRef.current = (lCo, rCo, lRep, rRep) => {
          const maxCo = Math.max(10, lCo, rCo)
          const h1 = 0.25 + (lCo / maxCo) * 1.6
          const h2 = 0.25 + (rCo / maxCo) * 1.6
          const h3 = 0.25 + (lRep / 10) * 1.6
          const h4 = 0.25 + (rRep / 10) * 1.6
          barLeftCo.scale.y = h1
          barLeftCo.position.y = 1.15 + h1 / 2
          barRightCo.scale.y = h2
          barRightCo.position.y = 1.15 + h2 / 2
          barLeftRep.scale.y = h3
          barLeftRep.position.y = 1.15 + h3 / 2
          barRightRep.scale.y = h4
          barRightRep.position.y = 1.15 + h4 / 2
        }

        holoTable.add(
          tableBase,
          tableGlassTop,
          leftRing,
          rightRing,
          leftObj,
          rightObj,
          barLeftCo,
          barRightCo,
          barLeftRep,
          barRightRep,
        )
        h.scene.add(holoTable)

        h.addInteractable({
          id: 'eco-holo-table',
          title: 'Holographic Product Comparison Table',
          subtitle: 'Inspect Carbon Footprint, Repairability & LCA Stage Bars',
          position: new THREE.Vector3(0, 1.5, 0),
          parent: holoTable,
          hitGeo: new THREE.BoxGeometry(7.8, 3.2, 4.4),
          hitY: 1.6,
          onActivate: () => setActiveStation({ kind: 'comparison' }),
        })

        // Floating comparison readout panel above table
        const tableMonitor = h.addMonitorScreen({
          id: 'eco-table-hud',
          title: 'Open Lifecycle Comparison Engine',
          subtitle: 'Interactive Side-by-Side Table',
          x: 0,
          y: 3.85,
          z: -0.9,
          width: 4.8,
          height: 1.9,
          screenOpts: {
            badge: 'HOLOGRAPHIC COMPARISON TABLE',
            title: 'Circular Product Pair Comparator',
            subtitle: 'Click table to configure products',
            accentHex: '#10B981',
          },
          onActivate: () => setActiveStation({ kind: 'comparison' }),
        })
        tableScreenUpdateRef.current = tableMonitor.update

        // 2. North Curved Methodology & Telemetry Wall Console
        const wallMon = h.addMonitorScreen({
          id: 'eco-telemetry-wall',
          title: 'Verified LCA & Sustainability Observatory Wall',
          subtitle: 'Methodology Disclaimer & Live Metrics',
          x: 0,
          y: 3.4,
          z: -16.8,
          width: 9.2,
          height: 4.6,
          screenOpts: {
            badge: 'ECO IMPACT OBSERVATORY',
            title: 'Lifecycle Inventory & Trade-Offs',
            subtitle: 'Loading database metrics...',
            accentHex: '#22D3EE',
          },
          onActivate: () => setActiveStation({ kind: 'methodology' }),
        })
        wallScreenUpdateRef.current = wallMon.update

        // 3. Six Physical Innovation Exhibition Plinths (West & East research bays)
        const plinthPositions: [number, number, number][] = [
          [-15, -11, 0.55],
          [-15, -6, 0.45],
          [-15, 6, -0.45],
          [15, -11, -0.55],
          [15, -6, -0.45],
          [15, 6, 0.45],
        ]
        const spinningNodes: THREE.Object3D[] = []

        ;(dataset?.innovations.slice(0, 6) ?? []).forEach((inn, idx) => {
          const [px, pz, rotY] = plinthPositions[idx]
          const plinth = new THREE.Group()
          plinth.position.set(px, 0, pz)
          plinth.rotation.y = rotY

          const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 1.35, 16), h.darkMetalMat)
          ped.position.y = 0.675
          const colRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.85, 0.04, 10, 28),
            new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? 0x10b981 : 0xd4af63 }),
          )
          colRing.rotation.x = Math.PI / 2
          colRing.position.y = 1.38

          const gem = new THREE.Mesh(
            idx % 2 === 0 ? new THREE.IcosahedronGeometry(0.45, 0) : new THREE.OctahedronGeometry(0.48, 0),
            new THREE.MeshStandardMaterial({
              color: idx % 2 === 0 ? 0x10b981 : 0x22d3ee,
              emissive: idx % 2 === 0 ? 0x047857 : 0x0e7490,
              emissiveIntensity: 0.55,
              metalness: 0.5,
              roughness: 0.2,
            }),
          )
          gem.position.y = 2.25
          spinningNodes.push(gem)

          const placard = new THREE.Mesh(
            new THREE.PlaneGeometry(1.9, 0.8),
            new THREE.MeshBasicMaterial({
              map: makePlacardTexture(`${inn.artifact_code} • TRL ${inn.trl_level}/9`, inn.title, '#10B981'),
              side: THREE.DoubleSide,
            }),
          )
          placard.position.set(0, 1.1, 1.12)
          placard.rotation.x = -0.35

          plinth.add(ped, colRing, gem, placard)
          h.scene.add(plinth)

          h.addInteractable({
            id: `eco-inn-${inn.id}`,
            title: inn.title,
            subtitle: `${inn.artifact_code} • TRL ${inn.trl_level}/9 • Inspect Ethics & Impact`,
            position: new THREE.Vector3(px, 1.8, pz),
            parent: plinth,
            hitGeo: new THREE.CylinderGeometry(1.3, 1.3, 3.2, 12),
            hitY: 1.6,
            onActivate: () => setActiveStation({ kind: 'innovation', item: inn }),
          })
        })

        h.onAnimate((now, dt) => {
          leftObj.rotation.y += dt * 0.7
          rightObj.rotation.y -= dt * 0.6
          leftObj.position.y = 2.1 + Math.sin(now * 0.002) * 0.08
          rightObj.position.y = 2.1 + Math.cos(now * 0.002) * 0.08
          spinningNodes.forEach((n, i) => {
            n.rotation.y += dt * (0.6 + i * 0.08)
            n.position.y = 2.25 + Math.sin(now * 0.0022 + i) * 0.09
          })
        })
      }}
      stationModalContent={
        activeStation && (
          <>
            {(activeStation.kind === 'comparison' || activeStation.kind === 'methodology') && renderComparisonPanel()}

            {activeStation.kind === 'innovation' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <span className="px-2.5 py-1 rounded-lg bg-gold-500/15 text-gold-300 font-bold">
                    {activeStation.item.artifact_code}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 font-bold">
                    Technology Readiness: TRL {activeStation.item.trl_level}/9
                  </span>
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {activeStation.item.category_name || 'Sustainable Innovation'} ({activeStation.item.year_introduced}–
                  {activeStation.item.year_horizon})
                </p>
                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/25">
                    <p className="font-mono uppercase text-emerald-300 font-bold mb-1">Ecological &amp; Social Impact</p>
                    <p className="text-slate-200">{activeStation.item.impact_description}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-gold-500/10 border border-gold-400/25">
                    <p className="font-mono uppercase text-gold-300 font-bold mb-1">Trade-Offs &amp; Ethical Rigor</p>
                    <p className="text-slate-200">{activeStation.item.ethical_considerations}</p>
                  </div>
                </div>
              </div>
            )}
          </>
        )
      }
    />
  )
}
