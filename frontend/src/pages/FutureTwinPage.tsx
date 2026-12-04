import { useEffect, useRef, useState, type FormEvent } from 'react'
import * as THREE from 'three'
import {
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  Cpu,
  GitCompare,
  Headphones,
  Info,
  Sliders,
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
import type { SavedTwinScenario, TwinMetrics, TwinParameters, TwinPreset } from '../types/api'

const PARAMETER_CONTROLS: {
  key: keyof TwinParameters
  label: string
  unit: string
  hint: string
}[] = [
  { key: 'renewable_energy_pct', label: 'Renewable Energy Adoption', unit: '%', hint: 'Cooperative solar, wind & thermal microgrids.' },
  { key: 'water_circularity_pct', label: 'Water Management & Reuse', unit: '%', hint: 'Greywater recovery, sponge retention & watershed restoration.' },
  { key: 'urban_green_pct', label: 'Urban Green Spaces & Canopy', unit: '%', hint: 'Permeable streets, tree canopies & urban wetlands.' },
  { key: 'sustainable_mobility_pct', label: 'Sustainable Active Mobility', unit: '%', hint: 'Rail, walking, and modular cycling corridors.' },
  { key: 'circular_economy_pct', label: 'Circular Economy & Repair', unit: '%', hint: 'Right-to-repair, modular gear & material loops.' },
]

type ActiveStation = 'simulator' | 'telemetry' | 'saved' | null

const STATIONS: LabStationQuickJump[] = [
  { id: 'twin-holo', label: 'Morphing Biosphere Hologram', x: 0, z: 6, yaw: 0, color: '#22D3EE' },
  { id: 'metrics-wall', label: 'Projections & Comparison Wall', x: 0, z: -10.5, yaw: 0, color: '#10B981' },
  { id: 'presets-row', label: 'Scenario Preset Pylons', x: -12, z: -2, yaw: 0.85, color: '#D4AF63' },
]

const CORRIDORS: LabCorridorLink[] = [
  { id: 'door-horizon', label: 'Horizon 2046 City', route: '/horizon-2046', x: -21, z: 0, rotY: Math.PI / 2, colorHex: '#D4AF63' },
  { id: 'door-capsule', label: 'Time Capsule Vault', route: '/time-capsule', x: 21, z: 0, rotY: -Math.PI / 2, colorHex: '#10B981' },
  { id: 'door-main', label: 'Main 3D Rotunda', route: '/', x: 0, z: 18, rotY: Math.PI, colorHex: '#22D3EE' },
]

export function FutureTwinPage() {
  const { visitorCode } = usePassport()
  const { playAudio, pushNotification } = useMuseumExperience()
  const roomMeta = MUSEUM_ROOMS.find((r) => r.id === 'future-twin')!

  const [mode2D, setMode2D] = useState(false)
  const [activeStation, setActiveStation] = useState<ActiveStation>(null)

  const [params, setParams] = useState<TwinParameters>({
    renewable_energy_pct: 68,
    water_circularity_pct: 62,
    urban_green_pct: 58,
    sustainable_mobility_pct: 70,
    circular_economy_pct: 64,
  })
  const [metrics, setMetrics] = useState<TwinMetrics | null>(null)
  const [presets, setPresets] = useState<TwinPreset[]>([])
  const [compareSlug, setCompareSlug] = useState<string>('baseline-2026')
  const [savedScenarios, setSavedScenarios] = useState<SavedTwinScenario[]>([])
  const [scenarioName, setScenarioName] = useState('')
  const [saving, setSaving] = useState(false)

  const wallUpdateRef = useRef<((opts: Parameters<typeof drawScreenCanvas>[1]) => void) | null>(null)
  const morphHoloRef = useRef<((p: TwinParameters, m: TwinMetrics | null) => void) | null>(null)

  useEffect(() => {
    Promise.all([museumApi.getTwinPresets(), museumApi.listTwinScenarios(visitorCode)])
      .then(([pRes, sRes]) => {
        setPresets(pRes.presets)
        setSavedScenarios(sRes)
      })
      .catch(() => {
        // Non-blocking
      })
  }, [visitorCode])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      museumApi
        .simulateTwin(params)
        .then((res) => setMetrics(res.metrics))
        .catch(() => {
          // Non-blocking
        })
    }, 120)
    return () => window.clearTimeout(timer)
  }, [params])

  const comparePreset = presets.find((p) => p.slug === compareSlug) ?? presets[0] ?? null

  useEffect(() => {
    morphHoloRef.current?.(params, metrics)
    if (!metrics) return
    wallUpdateRef.current?.({
      badge: 'FUTURE TWIN 2046 • SIMULATION ENGINE',
      title: `Projected Resilience: ${metrics.social_indicators.horizon_2046_resilience_score}/100`,
      subtitle: `Heat Δ: ${metrics.environmental_indicators.urban_heat_delta_c}°C • CO2 Cut: -${metrics.environmental_indicators.co2_reduction_pct}%`,
      accentHex: '#22D3EE',
      lines: [metrics.epistemic_notice.validated_science_anchor],
      bars: [
        { label: 'CO2 Reduction', valueLabel: `-${metrics.environmental_indicators.co2_reduction_pct}%`, pct: metrics.environmental_indicators.co2_reduction_pct, color: '#10B981' },
        { label: 'Biodiversity Index', valueLabel: `${metrics.environmental_indicators.biodiversity_index}/100`, pct: metrics.environmental_indicators.biodiversity_index, color: '#34D399' },
        { label: 'Social Equity', valueLabel: `${metrics.social_indicators.social_equity_score}/100`, pct: metrics.social_indicators.social_equity_score, color: '#22D3EE' },
        { label: 'Green Jobs Transition', valueLabel: `${metrics.social_indicators.jobs_transition_index}/100`, pct: metrics.social_indicators.jobs_transition_index, color: '#D4AF63' },
      ],
    })
  }, [params, metrics])

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (scenarioName.trim().length < 3) return
    setSaving(true)
    try {
      const saved = await museumApi.saveTwinScenario({
        name: scenarioName.trim(),
        parameters: params,
        visitor_code: visitorCode,
      })
      setSavedScenarios((prev) => [saved, ...prev])
      setScenarioName('')
      pushNotification({ title: 'Scenario Saved', detail: saved.name, tone: 'cyan' })
    } finally {
      setSaving(false)
    }
  }

  const indicatorBars = metrics
    ? [
        { label: 'CO2 Reduction', current: metrics.environmental_indicators.co2_reduction_pct, compare: comparePreset?.metrics.environmental_indicators.co2_reduction_pct ?? 0, unit: '%' },
        { label: 'Biodiversity Index', current: metrics.environmental_indicators.biodiversity_index, compare: comparePreset?.metrics.environmental_indicators.biodiversity_index ?? 0, unit: '/100' },
        { label: 'Social Equity', current: metrics.social_indicators.social_equity_score, compare: comparePreset?.metrics.social_indicators.social_equity_score ?? 0, unit: '/100' },
        { label: 'Resilience 2046', current: metrics.social_indicators.horizon_2046_resilience_score, compare: comparePreset?.metrics.social_indicators.horizon_2046_resilience_score ?? 0, unit: '/100' },
      ]
    : []

  const renderSimulatorWorkspace = () => (
    <div className="space-y-6">
      {presets.length > 0 && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {presets.map((preset) => (
            <button
              key={preset.slug}
              type="button"
              onClick={() => setParams(preset.parameters)}
              className="fh-card p-3.5 text-left space-y-1 hover:border-cyan-400"
            >
              <span className="font-mono text-[10px] uppercase font-bold text-gold-300">{preset.badge}</span>
              <p className="font-display font-bold text-sm text-white">{preset.name}</p>
            </button>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 fh-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-300" /> System Parameters
            </h3>
            <span className="font-mono text-xs text-slate-400">Morphs 3D Twin Live</span>
          </div>
          {PARAMETER_CONTROLS.map((ctrl) => (
            <label key={ctrl.key} className="block space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-white">{ctrl.label}</span>
                <span className="font-mono font-bold text-cyan-300">{params[ctrl.key]}{ctrl.unit}</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={params[ctrl.key]}
                onChange={(e) => setParams((prev) => ({ ...prev, [ctrl.key]: Number(e.target.value) }))}
                className="w-full accent-cyan-400"
              />
              <p className="text-[11px] text-slate-400">{ctrl.hint}</p>
            </label>
          ))}

          <form onSubmit={handleSave} className="pt-3 border-t border-white/10 space-y-2">
            <label className="block text-xs font-semibold text-white">Save Custom Scenario</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={scenarioName}
                onChange={(e) => setScenarioName(e.target.value)}
                placeholder="e.g., Alpine Bioregion"
                className="fh-input flex-1 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={saving || scenarioName.trim().length < 3}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#D4AF63] text-[#050811] text-xs font-bold disabled:opacity-40"
              >
                <BookmarkPlus className="w-3.5 h-3.5" /> Save
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-7 fh-card p-5 space-y-5">
          {metrics && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <span className="font-mono text-[10px] uppercase text-emerald-300 font-bold">2046 Outcome</span>
                  <h3 className="font-display font-bold text-xl text-white">
                    Resilience: <span className="font-mono text-cyan-300">{metrics.social_indicators.horizon_2046_resilience_score}/100</span>
                  </h3>
                </div>
                {presets.length > 0 && (
                  <label className="flex items-center gap-1.5 text-xs">
                    <GitCompare className="w-4 h-4 text-gold-300" />
                    <select value={compareSlug} onChange={(e) => setCompareSlug(e.target.value)} className="fh-input px-2.5 py-1.5 text-xs">
                      {presets.map((p) => (
                        <option key={p.slug} value={p.slug}>{p.name}</option>
                      ))}
                    </select>
                  </label>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-white/[0.04]"><span className="block text-[10px] text-slate-400">CO2 Cut</span><strong className="font-mono text-base text-emerald-300">-{metrics.environmental_indicators.co2_reduction_pct}%</strong></div>
                <div className="p-3 rounded-xl bg-white/[0.04]"><span className="block text-[10px] text-slate-400">Cooling</span><strong className="font-mono text-base text-cyan-300">{metrics.environmental_indicators.urban_heat_delta_c}°C</strong></div>
                <div className="p-3 rounded-xl bg-white/[0.04]"><span className="block text-[10px] text-slate-400">Water Stress</span><strong className="font-mono text-base text-gold-300">{metrics.environmental_indicators.water_stress_index}/100</strong></div>
                <div className="p-3 rounded-xl bg-white/[0.04]"><span className="block text-[10px] text-slate-400">Biodiversity</span><strong className="font-mono text-base text-emerald-300">{metrics.environmental_indicators.biodiversity_index}/100</strong></div>
                <div className="p-3 rounded-xl bg-white/[0.04]"><span className="block text-[10px] text-slate-400">Social Equity</span><strong className="font-mono text-base text-cyan-300">{metrics.social_indicators.social_equity_score}/100</strong></div>
                <div className="p-3 rounded-xl bg-white/[0.04]"><span className="block text-[10px] text-slate-400">Green Jobs</span><strong className="font-mono text-base text-gold-300">{metrics.social_indicators.jobs_transition_index}/100</strong></div>
              </div>

              <div className="space-y-2.5">
                {indicatorBars.map((bar) => (
                  <div key={bar.label} className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-white">{bar.label}</span>
                      <span className="font-mono text-slate-300">
                        <strong className="text-cyan-300">{bar.current}</strong> vs <span className="text-gold-300">{bar.compare}</span> {bar.unit}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-[#22D3EE]" style={{ width: `${Math.min(100, bar.current)}%` }} /></div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-[#D4AF63]/80" style={{ width: `${Math.min(100, bar.compare)}%` }} /></div>
                  </div>
                ))}
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
                {metrics.consequences.map((c) => (
                  <div
                    key={c.title}
                    className={`p-3 rounded-xl border ${
                      c.type === 'trade_off' || c.type === 'risk'
                        ? 'bg-gold-500/10 border-gold-400/35'
                        : 'bg-emerald-500/10 border-emerald-400/35'
                    }`}
                  >
                    <p className="font-bold text-white flex items-center gap-1">
                      {c.type === 'trade_off' || c.type === 'risk' ? <AlertTriangle className="w-3.5 h-3.5 text-gold-300" /> : <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />}
                      {c.title}
                    </p>
                    <p className="text-slate-300 mt-0.5">{c.detail}</p>
                  </div>
                ))}
              </div>

              <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-400/30 text-xs space-y-1">
                <p className="font-mono font-bold uppercase text-cyan-300 flex items-center gap-1"><Info className="w-3.5 h-3.5" /> Scientific Anchor vs Simulation</p>
                <p className="text-slate-200">{metrics.epistemic_notice.validated_science_anchor}</p>
                <p className="text-slate-400">{metrics.epistemic_notice.simulation_caveat}</p>
              </div>
            </>
          )}
        </div>
      </div>

      {savedScenarios.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-white/10">
          <h4 className="font-display font-bold text-base text-white flex items-center gap-1.5">
            <Cpu className="w-4 h-4 text-gold-300" /> Saved Visitor Scenarios
          </h4>
          <div className="grid sm:grid-cols-4 gap-2.5">
            {savedScenarios.map((sc) => (
              <button key={sc.id} type="button" onClick={() => setParams(sc.parameters)} className="fh-card p-3 text-left text-xs">
                <p className="font-semibold text-white">{sc.name}</p>
                <p className="font-mono text-emerald-300">Resilience {sc.metrics.social_indicators.horizon_2046_resilience_score}/100</p>
              </button>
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
            <span className="font-mono text-xs uppercase tracking-widest text-[var(--fh-cyan)] font-bold">Signature Lab A • 2D Accessible View</span>
            <h1 className="text-3xl font-display font-bold text-[var(--fh-text)]">Future Twin — 2046 Simulator</h1>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setMode2D(false)} className="btn-gold px-4 py-2 rounded-xl text-xs font-bold">
              Enter 3D Simulation Room
            </button>
            <button type="button" onClick={() => playAudio(roomMeta.audioTrack)} className="px-3.5 py-2 rounded-xl border border-[var(--fh-border)] text-xs font-semibold flex items-center gap-1.5">
              <Headphones className="w-4 h-4 text-[var(--fh-cyan)]" /> Lab Audio
            </button>
          </div>
        </section>
        <section className="museum-frame p-6">{renderSimulatorWorkspace()}</section>
        <RoomNavigator currentRoomId="future-twin" />
      </div>
    )
  }

  return (
    <Lab3DViewport
      labCode="LAB A • FUTURE TWIN 3D"
      labTitle="Future Twin — 3D Planetary Simulation Chamber"
      labSubtitle="Morphing 3D Biosphere-City Hologram, Preset Parameter Pylons & Comparative Scenarios"
      accentColor="#22D3EE"
      audioTrack={roomMeta.audioTrack}
      spawnPos={[0, 1.7, 13]}
      spawnYaw={0}
      stations={STATIONS}
      corridorLinks={CORRIDORS}
      mapBounds={{ minX: -22, maxX: 22, minZ: -19, maxZ: 19 }}
      sceneDeps={[presets.length]}
      onSwitchTo2D={() => setMode2D(true)}
      activeStationTitle="Future Twin 2046 — Systemic Simulation & Scenario Console"
      onCloseStation={() => setActiveStation(null)}
      buildScene={(h) => {
        h.setWalkBounds({
          minX: -20.5,
          maxX: 20.5,
          minZ: -17.5,
          maxZ: 17.5,
          obstacles: [{ minX: -3.5, maxX: 3.5, minZ: -3.5, maxZ: 3.5 }],
        })

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(44, 38),
          new THREE.MeshStandardMaterial({ map: makeTechFloorTexture('#22D3EE'), roughness: 0.22, metalness: 0.48 }),
        )
        floor.rotation.x = -Math.PI / 2
        h.scene.add(floor)

        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(25, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
          h.glassMat,
        )
        dome.position.y = 3.5
        h.scene.add(dome)

        const light = new THREE.PointLight(0x22d3ee, 3.2, 44, 1.2)
        light.position.set(0, 7.2, 0)
        h.scene.add(light)

        CORRIDORS.forEach((c) => {
          h.addCorridorDoor({
            id: c.id,
            wingTag: 'CONNECTED SIMULATION',
            title: c.label,
            route: c.route,
            x: c.x,
            z: c.z,
            rotY: c.rotY,
            colorHex: c.colorHex,
          })
        })

        // Centerpiece Morphing 3D Biosphere-City Hologram Table
        const simTable = new THREE.Group()
        const dais = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 0.9, 28), h.darkMetalMat)
        dais.position.y = 0.45
        const canalRing = new THREE.Mesh(
          new THREE.TorusGeometry(2.6, 0.22, 12, 36),
          new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.55 }),
        )
        canalRing.rotation.x = Math.PI / 2
        canalRing.position.y = 1.05

        const solarTowers: THREE.Mesh[] = []
        const canopySpheres: THREE.Mesh[] = []
        ;[
          [-1.3, -1.2],
          [1.3, -1.2],
          [-1.3, 1.2],
          [1.3, 1.2],
        ].forEach(([tx, tz], i) => {
          const tower = new THREE.Mesh(
            new THREE.BoxGeometry(0.55, 1.8, 0.55),
            new THREE.MeshStandardMaterial({ color: 0xd4af63, emissive: 0x854d0e, emissiveIntensity: 0.4 }),
          )
          tower.position.set(tx, 1.8, tz)
          solarTowers.push(tower)
          simTable.add(tower)

          const tree = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.5, 1),
            new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x064e3b, emissiveIntensity: 0.45 }),
          )
          tree.position.set(tx * 0.45, 1.5, tz + (i % 2 === 0 ? 0.5 : -0.5))
          canopySpheres.push(tree)
          simTable.add(tree)
        })

        const orbitTransitRing = new THREE.Mesh(
          new THREE.TorusGeometry(2.2, 0.05, 10, 40),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
        )
        orbitTransitRing.position.y = 2.4
        simTable.add(dais, canalRing, orbitTransitRing)
        h.scene.add(simTable)

        morphHoloRef.current = (p) => {
          const towerScale = 0.4 + (p.renewable_energy_pct / 100) * 1.4
          solarTowers.forEach((t) => {
            t.scale.y = towerScale
            t.position.y = 0.95 + (1.8 * towerScale) / 2
          })
          const greenScale = 0.4 + (p.urban_green_pct / 100) * 1.25
          canopySpheres.forEach((c) => {
            c.scale.setScalar(greenScale)
          })
          ;(canalRing.material as THREE.MeshStandardMaterial).emissiveIntensity =
            0.15 + (p.water_circularity_pct / 100) * 0.9
        }

        h.addInteractable({
          id: 'twin-morph-table',
          title: 'Future Twin Morphing City Hologram',
          subtitle: 'Adjust Sliders & Watch Solar Spires, Canopy & Water Morph Live',
          position: new THREE.Vector3(0, 1.8, 0),
          parent: simTable,
          hitGeo: new THREE.CylinderGeometry(3.6, 3.6, 3.8, 18),
          hitY: 1.9,
          onActivate: () => setActiveStation('simulator'),
        })

        // North Outcomes Wall
        const wallMon = h.addMonitorScreen({
          id: 'twin-outcomes-wall',
          title: 'Projected 2046 Outcomes & Scenarios Wall',
          subtitle: 'Open Parameter Controls & Baseline Comparison',
          x: 0,
          y: 3.4,
          z: -16.8,
          width: 9.4,
          height: 4.8,
          screenOpts: {
            badge: 'FUTURE TWIN SIMULATOR',
            title: '2046 Projected Environmental & Social Telemetry',
            subtitle: 'Click Hologram Table or Wall to Tune Levers',
            accentHex: '#22D3EE',
          },
          onActivate: () => setActiveStation('telemetry'),
        })
        wallUpdateRef.current = wallMon.update

        // West Preset Pylons
        presets.slice(0, 4).forEach((preset, idx) => {
          const px = -14
          const pz = -9 + idx * 5.2
          const pylon = new THREE.Group()
          pylon.position.set(px, 0, pz)
          pylon.rotation.y = Math.PI / 2.6
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 1.2, 12), h.darkMetalMat)
          base.position.y = 0.6
          const sign = new THREE.Mesh(
            new THREE.PlaneGeometry(2.2, 0.9),
            new THREE.MeshBasicMaterial({ map: makePlacardTexture(preset.badge, preset.name, '#D4AF63'), side: THREE.DoubleSide }),
          )
          sign.position.set(0, 1.9, 0)
          pylon.add(base, sign)
          h.scene.add(pylon)
          h.addInteractable({
            id: `twin-preset-${preset.slug}`,
            title: `Load Preset: ${preset.name}`,
            subtitle: `${preset.badge} — Applies Instant Simulation onto 3D Hologram`,
            position: new THREE.Vector3(px, 1.6, pz),
            parent: pylon,
            hitGeo: new THREE.CylinderGeometry(1.1, 1.1, 2.8, 10),
            hitY: 1.4,
            onActivate: () => {
              setParams(preset.parameters)
              pushNotification({ title: 'Scenario Applied to 3D Twin', detail: preset.name, tone: 'cyan' })
            },
          })
        })

        h.onAnimate((_now, dt) => {
          orbitTransitRing.rotation.x += dt * 0.4
          orbitTransitRing.rotation.y += dt * 0.6
        })
      }}
      stationModalContent={activeStation && renderSimulatorWorkspace()}
    />
  )
}
