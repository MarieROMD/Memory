import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import * as THREE from 'three'
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Filter,
  Headphones,
  Layers,
  Orbit,
  Search,
} from 'lucide-react'
import { museumApi } from '../services/api'
import { MUSEUM_ROOMS, useMuseumExperience } from '../context/MuseumExperienceContext'
import { usePassport } from '../context/PassportContext'
import { CATEGORY_VISUALS, getVisualForInnovation } from '../data/exhibitVisuals'
import { HotspotImage } from '../components/HotspotImage'
import { Object3DInspector, type ModelPreset } from '../components/Object3DInspector'
import { RoomNavigator } from '../components/RoomNavigator'
import {
  Lab3DViewport,
  type LabCorridorLink,
  type LabStationQuickJump,
} from '../components/Lab3DViewport'
import { drawScreenCanvas, makeTechFloorTexture } from '../three/labTextures'
import { makePlacardTexture } from '../three/museumTextures'
import type { Category, Exhibition, ExhibitionDetail, Innovation, TimelineEra } from '../types/api'

type ActiveStation =
  | { kind: 'artifact'; item: Innovation; preset: ModelPreset }
  | { kind: 'filter' }
  | { kind: 'timeline' }
  | null

const PRESETS: ModelPreset[] = ['artifact_0', 'artifact_1', 'artifact_2', 'artifact_3', 'artifact_4']

const STATIONS: LabStationQuickJump[] = [
  { id: 'curatorial-desk', label: 'Search & Category Kiosk', x: 0, z: 5.5, yaw: 0, color: '#D4AF63' },
  { id: 'timeline-wall', label: 'Chronological Timeline Wall', x: 0, z: -10.5, yaw: 0, color: '#22D3EE' },
  { id: 'west-colonnade', label: 'West Vitrine Row', x: -12, z: -2, yaw: 0.9, color: '#10B981' },
  { id: 'east-colonnade', label: 'East Vitrine Row', x: 12, z: -2, yaw: -0.9, color: '#38BDF8' },
]

const CORRIDORS: LabCorridorLink[] = [
  { id: 'door-eco', label: 'Eco Impact Lab', route: '/eco-lab', x: -21, z: 0, rotY: Math.PI / 2, colorHex: '#10B981' },
  { id: 'door-constellation', label: 'Knowledge Constellation', route: '/constellation', x: 21, z: 0, rotY: -Math.PI / 2, colorHex: '#22D3EE' },
  { id: 'door-main', label: 'Main 3D Rotunda', route: '/', x: 0, z: 18, rotY: Math.PI, colorHex: '#D4AF63' },
]

export function MuseumPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { visitorCode, recordModuleActivity, createPassport } = usePassport()
  const { toggleSaveArtifact, isArtifactSaved, playAudio } = useMuseumExperience()

  const [mode2D, setMode2D] = useState(false)
  const [activeStation, setActiveStation] = useState<ActiveStation>(null)
  const [viewMode, setViewMode] = useState<'gallery' | 'timeline'>('gallery')

  const [categories, setCategories] = useState<Category[]>([])
  const [exhibitions, setExhibitions] = useState<Exhibition[]>([])
  const [exhibitionDetail, setExhibitionDetail] = useState<ExhibitionDetail | null>(null)
  const [innovations, setInnovations] = useState<Innovation[]>([])
  const [timeline, setTimeline] = useState<TimelineEra[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedCategory, setSelectedCategory] = useState<string>(searchParams.get('category') || '')
  const [selectedExhibition, setSelectedExhibition] = useState<string>(searchParams.get('exhibition') || '')
  const [searchText, setSearchText] = useState('')
  const [trlMin, setTrlMin] = useState<number>(1)
  const [visitedIds, setVisitedIds] = useState<Set<number>>(() => {
    try {
      const raw = localStorage.getItem('humanity2046_observed_innovations')
      return raw ? new Set(JSON.parse(raw) as number[]) : new Set()
    } catch {
      return new Set()
    }
  })

  const wallScreenUpdateRef = useRef<((opts: Parameters<typeof drawScreenCanvas>[1]) => void) | null>(null)

  useEffect(() => {
    Promise.all([museumApi.getCategories(), museumApi.getExhibitions({ page_size: 20 })])
      .then(([cats, exs]) => {
        setCategories(cats)
        setExhibitions(exs.items)
      })
      .catch(() => {
        setError('Unable to load museum wings and exhibitions.')
      })
  }, [])

  useEffect(() => {
    if (!selectedExhibition) {
      setExhibitionDetail(null)
      return
    }
    museumApi
      .getExhibitionDetail(Number(selectedExhibition))
      .then(setExhibitionDetail)
      .catch(() => setExhibitionDetail(null))
  }, [selectedExhibition])

  useEffect(() => {
    setLoading(true)
    setError(null)
    Promise.all([
      museumApi.getInnovations({
        category_slug: selectedCategory || undefined,
        exhibition_id: selectedExhibition ? Number(selectedExhibition) : undefined,
        trl_min: trlMin > 1 ? trlMin : undefined,
        search: searchText.trim() || undefined,
        page,
        page_size: 6,
      }),
      museumApi.getTimeline({
        category_slug: selectedCategory || undefined,
        exhibition_id: selectedExhibition ? Number(selectedExhibition) : undefined,
      }),
    ])
      .then(([innRes, eras]) => {
        setInnovations(innRes.items)
        setTotal(innRes.total)
        setTimeline(eras)
      })
      .catch(() => setError('Error loading gallery artifacts.'))
      .finally(() => setLoading(false))
  }, [selectedCategory, selectedExhibition, trlMin, searchText, page])

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory)
  const galleryAudio = MUSEUM_ROOMS.find((r) => r.id === 'galleries')!.audioTrack
  const totalPages = Math.max(1, Math.ceil(total / 6))

  useEffect(() => {
    wallScreenUpdateRef.current?.({
      badge: 'WEST WING • CHRONOLOGICAL TIMELINE (2006–2046)',
      title: exhibitionDetail
        ? exhibitionDetail.exhibition.title
        : activeCategoryObj
          ? activeCategoryObj.name
          : 'Digital Museum Permanent Collection',
      subtitle: `${total} Matching Exhibits • Observed: ${visitedIds.size} • Click Wall for Full Timeline`,
      accentHex: '#22D3EE',
      lines: timeline.slice(0, 3).map((era) => `${era.era_label} (${era.year_start}–${era.year_end}): ${era.innovations.length} exhibits`),
    })
  }, [exhibitionDetail, activeCategoryObj, total, visitedIds.size, timeline])

  const handleCategoryChange = (slug: string) => {
    setSelectedCategory(slug)
    setPage(1)
    const next = new URLSearchParams(searchParams)
    if (slug) next.set('category', slug)
    else next.delete('category')
    setSearchParams(next, { replace: true })
  }

  const handleExhibitionChange = (exId: string) => {
    setSelectedExhibition(exId)
    setPage(1)
    const next = new URLSearchParams(searchParams)
    if (exId) next.set('exhibition', exId)
    else next.delete('exhibition')
    setSearchParams(next, { replace: true })
  }

  const handleMarkVisited = async (innovation: Innovation) => {
    if (!visitorCode) {
      await createPassport('Explorer 2046')
    }
    await recordModuleActivity({
      activity_type: 'innovation_explored',
      module: 'museum',
      reference_id: innovation.slug,
      title: `Observed: ${innovation.title}`,
      points_earned: 20,
    })
    setVisitedIds((prev) => {
      const next = new Set(prev).add(innovation.id)
      localStorage.setItem('humanity2046_observed_innovations', JSON.stringify([...next]))
      return next
    })
  }

  const handleSaveToCollection = (inn: Innovation) => {
    const visual = getVisualForInnovation(inn.slug, inn.category_name)
    toggleSaveArtifact({
      id: `inn-${inn.id}`,
      title: inn.title,
      category: inn.category_name || 'Permanent Collection',
      year: `${inn.year_introduced} → ${inn.year_horizon}`,
      artifactCode: inn.artifact_code,
      image: visual.image,
      summary: inn.summary,
    })
  }

  const renderFilterAndExhibitsConsole = () => (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setViewMode('gallery')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ${
              viewMode === 'gallery' ? 'bg-[#D4AF63] text-[#050811]' : 'bg-white/[0.04] text-white border border-white/15'
            }`}
          >
            <Layers className="w-3.5 h-3.5" /> Catalog Exhibits ({total})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ${
              viewMode === 'timeline' ? 'bg-[#22D3EE] text-[#050811]' : 'bg-white/[0.04] text-white border border-white/15'
            }`}
          >
            <Clock className="w-3.5 h-3.5" /> Chronological Timeline
          </button>
        </div>

        <Link to="/constellation" className="text-xs font-semibold text-cyan-300 hover:underline inline-flex items-center gap-1">
          <Orbit className="w-3.5 h-3.5" /> Open 3D Constellation
        </Link>
      </div>

      {/* Filters */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className="relative block">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value)
              setPage(1)
            }}
            placeholder="Search exhibits..."
            className="fh-input w-full pl-9 pr-3 py-2 text-xs"
          />
        </label>

        <select value={selectedCategory} onChange={(e) => handleCategoryChange(e.target.value)} className="fh-input px-3 py-2 text-xs">
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>

        <select value={selectedExhibition} onChange={(e) => handleExhibitionChange(e.target.value)} className="fh-input px-3 py-2 text-xs">
          <option value="">All Exhibitions</option>
          {exhibitions.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {ex.title}
            </option>
          ))}
        </select>

        <select
          value={trlMin}
          onChange={(e) => {
            setTrlMin(Number(e.target.value))
            setPage(1)
          }}
          className="fh-input px-3 py-2 text-xs"
        >
          <option value={1}>All TRL Readiness</option>
          <option value={5}>TRL 5+ Pilot Tested</option>
          <option value={7}>TRL 7+ Operational</option>
          <option value={9}>TRL 9 Mature</option>
        </select>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-950/50 text-xs text-rose-200">{error}</div>}
      {loading && <p className="text-xs text-slate-400 font-mono">Loading curatorial database...</p>}

      {viewMode === 'gallery' ? (
        <>
          <div className="grid sm:grid-cols-2 gap-4">
            {innovations.map((inn, idx) => (
              <div key={inn.id} className="fh-card p-4 space-y-2.5 flex flex-col justify-between">
                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-[10px]">
                    <span className="text-gold-300 font-bold">{inn.artifact_code}</span>
                    <span className="text-cyan-300">
                      {inn.year_introduced}→{inn.year_horizon} • TRL {inn.trl_level}/9
                    </span>
                  </div>
                  <h4 className="font-display font-bold text-lg text-white">{inn.title}</h4>
                  <p className="text-xs text-slate-300 line-clamp-2">{inn.summary}</p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveStation({
                        kind: 'artifact',
                        item: inn,
                        preset: PRESETS[idx % PRESETS.length],
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#22D3EE] text-[#050811] text-xs font-bold"
                  >
                    Inspect 3D Case
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveToCollection(inn)}
                    className="px-2.5 py-1.5 rounded-lg border border-white/15 text-xs text-slate-200 flex items-center gap-1"
                  >
                    <Bookmark className="w-3.5 h-3.5 text-gold-300" />
                    {isArtifactSaved(`inn-${inn.id}`) ? 'Saved' : 'Save'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="btn-outline px-3 py-1.5 rounded-xl text-xs disabled:opacity-40"
              >
                ← Prev Page
              </button>
              <span className="font-mono text-xs text-slate-400">
                Page {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="btn-outline px-3 py-1.5 rounded-xl text-xs disabled:opacity-40"
              >
                Next Page →
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-4">
          {timeline.map((era) => (
            <div key={era.era_label} className="fh-card p-4 space-y-2.5">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <h4 className="font-display font-bold text-lg text-gold-300">{era.era_label}</h4>
                <span className="font-mono text-xs text-cyan-300">
                  {era.year_start}–{era.year_end}
                </span>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {era.innovations.map((inn, i) => (
                  <button
                    key={inn.id}
                    type="button"
                    onClick={() => setActiveStation({ kind: 'artifact', item: inn, preset: PRESETS[i % PRESETS.length] })}
                    className="p-3 rounded-xl bg-white/[0.04] border border-white/10 hover:border-cyan-400 text-left space-y-1"
                  >
                    <p className="font-mono text-[10px] text-emerald-300">{inn.artifact_code}</p>
                    <p className="font-semibold text-sm text-white">{inn.title}</p>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )

  if (mode2D) {
    const visual = CATEGORY_VISUALS[selectedCategory] ?? {
      image: '/images/gallery-exhibits.jpg',
      caption: 'West Wing Display Cases',
      hotspots: [],
    }
    return (
      <div className="space-y-8">
        <section className="museum-frame p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-gold-300 font-bold">
              West Wing • 2D Accessible View
            </span>
            <h1 className="text-3xl font-display font-bold text-[var(--fh-text)]">Digital Museum Galleries (2006–2046)</h1>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setMode2D(false)} className="btn-gold px-4 py-2 rounded-xl text-xs font-bold">
              Enter 3D Exhibition Galleries
            </button>
            <button type="button" onClick={() => playAudio(galleryAudio)} className="px-3.5 py-2 rounded-xl border border-[var(--fh-border)] text-xs font-semibold flex items-center gap-1.5">
              <Headphones className="w-4 h-4 text-[var(--fh-cyan)]" /> Room Audio
            </button>
          </div>
        </section>
        <HotspotImage src={visual.image} alt="Exhibition Hall" caption={visual.caption} hotspots={visual.hotspots} />
        <section className="museum-frame p-6 sm:p-8">{renderFilterAndExhibitsConsole()}</section>
        <RoomNavigator currentRoomId="galleries" />
      </div>
    )
  }

  return (
    <Lab3DViewport
      labCode="WEST WING • DIGITAL GALLERIES"
      labTitle="Digital Museum Exhibition Hall (2006–2046)"
      labSubtitle="Walkable Vitrine Colonnades, Curatorial Filter Kiosk, 360° 3D Object Inspector & Chronological Timeline Wall"
      accentColor="#D4AF63"
      audioTrack={galleryAudio}
      spawnPos={[0, 1.7, 13]}
      spawnYaw={0}
      stations={STATIONS}
      corridorLinks={CORRIDORS}
      mapBounds={{ minX: -22, maxX: 22, minZ: -19, maxZ: 19 }}
      sceneDeps={[innovations.map((i) => i.id).join(',')]}
      onSwitchTo2D={() => setMode2D(true)}
      activeStationTitle={
        activeStation?.kind === 'artifact'
          ? activeStation.item.title
          : activeStation?.kind === 'timeline'
            ? 'Historical & Future Timeline (2006–2046)'
            : activeStation?.kind === 'filter'
              ? 'Exhibition Search & Category Filter Terminal'
              : null
      }
      onCloseStation={() => setActiveStation(null)}
      buildScene={(h) => {
        h.setWalkBounds({
          minX: -20.5,
          maxX: 20.5,
          minZ: -17.5,
          maxZ: 17.5,
          obstacles: [{ minX: -2.2, maxX: 2.2, minZ: -1.6, maxZ: 1.6 }],
        })

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(44, 38),
          new THREE.MeshStandardMaterial({
            map: makeTechFloorTexture('#D4AF63'),
            roughness: 0.22,
            metalness: 0.45,
          }),
        )
        floor.rotation.x = -Math.PI / 2
        h.scene.add(floor)

        const skylight = new THREE.Mesh(
          new THREE.SphereGeometry(24, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.42),
          h.glassMat,
        )
        skylight.position.set(0, 3.8, 0)
        h.scene.add(skylight)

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

        const goldLight = new THREE.PointLight(0xd4af63, 3.2, 44, 1.2)
        goldLight.position.set(0, 7.2, 0)
        h.scene.add(goldLight)

        CORRIDORS.forEach((c) => {
          h.addCorridorDoor({
            id: c.id,
            wingTag: 'CONNECTED GALLERY',
            title: c.label,
            route: c.route,
            x: c.x,
            z: c.z,
            rotY: c.rotY,
            colorHex: c.colorHex,
          })
        })

        // Central Curatorial Search & Filter Desk
        const deskGroup = new THREE.Group()
        const dBase = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.05, 2.4), h.darkMetalMat)
        dBase.position.y = 0.525
        const dScreen = new THREE.Mesh(
          new THREE.PlaneGeometry(3.4, 1.2),
          new THREE.MeshBasicMaterial({
            map: makePlacardTexture('CURATORIAL DIRECTORY', `${total} Exhibits • Search & Filter`, '#D4AF63'),
            side: THREE.DoubleSide,
          }),
        )
        dScreen.position.set(0, 2.0, 0)
        deskGroup.add(dBase, dScreen)
        h.scene.add(deskGroup)

        h.addInteractable({
          id: 'museum-filter-kiosk',
          title: 'Exhibition Search & Filter Desk',
          subtitle: 'Filter by Category, TRL Readiness, Exhibition & Timeline',
          position: new THREE.Vector3(0, 1.6, 0),
          parent: deskGroup,
          hitGeo: new THREE.BoxGeometry(4.2, 2.8, 2.6),
          hitY: 1.4,
          onActivate: () => {
            setViewMode('gallery')
            setActiveStation({ kind: 'filter' })
          },
        })

        // North Chronological Timeline Screen
        const wallMon = h.addMonitorScreen({
          id: 'museum-timeline-wall',
          title: 'Chronological Innovation Timeline Wall',
          subtitle: 'Trace Progress from 2006 to 2046',
          x: 0,
          y: 3.4,
          z: -16.8,
          width: 9.6,
          height: 4.8,
          screenOpts: {
            badge: 'HISTORICAL & FUTURE TIMELINE',
            title: '2006 → 2046 Curatorial Progression',
            subtitle: 'Click Wall to Browse Eras & Switch Pages',
            accentHex: '#22D3EE',
          },
          onActivate: () => {
            setViewMode('timeline')
            setActiveStation({ kind: 'timeline' })
          },
        })
        wallScreenUpdateRef.current = wallMon.update

        // 6 Physical Glass Display Vitrines for Loaded Gallery Innovations
        const vitrineSpots: [number, number, number][] = [
          [-14, -10, 0.55],
          [-14, -3, 0.55],
          [-14, 5, 0.55],
          [14, -10, -0.55],
          [14, -3, -0.55],
          [14, 5, -0.55],
        ]
        const rotatingArtifacts: THREE.Object3D[] = []

        innovations.slice(0, 6).forEach((inn, idx) => {
          const [vx, vz, rotY] = vitrineSpots[idx]
          const ped = new THREE.Group()
          ped.position.set(vx, 0, vz)
          ped.rotation.y = rotY

          const base = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.2, 1.25, 16), h.darkMetalMat)
          base.position.y = 0.625
          const vitrineCase = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 1.6), h.glassMat)
          vitrineCase.position.y = 2.15
          const shape = new THREE.Mesh(
            idx % 2 === 0 ? new THREE.TorusKnotGeometry(0.42, 0.13, 64, 12) : new THREE.OctahedronGeometry(0.55, 0),
            new THREE.MeshStandardMaterial({
              color: idx % 2 === 0 ? 0xd4af63 : 0x22d3ee,
              emissive: idx % 2 === 0 ? 0x92400e : 0x0e7490,
              emissiveIntensity: 0.55,
              metalness: 0.7,
              roughness: 0.2,
            }),
          )
          shape.position.y = 2.15
          rotatingArtifacts.push(shape)

          const placard = new THREE.Mesh(
            new THREE.PlaneGeometry(2.0, 0.8),
            new THREE.MeshBasicMaterial({
              map: makePlacardTexture(`${inn.artifact_code} • ${inn.year_introduced}`, inn.title, '#D4AF63'),
              side: THREE.DoubleSide,
            }),
          )
          placard.position.set(0, 1.0, 1.22)
          placard.rotation.x = -0.35

          ped.add(base, vitrineCase, shape, placard)
          h.scene.add(ped)

          h.addInteractable({
            id: `vitrine-${inn.id}`,
            title: inn.title,
            subtitle: `${inn.artifact_code} • TRL ${inn.trl_level}/9 • Inspect 3D Exhibit`,
            position: new THREE.Vector3(vx, 2.0, vz),
            parent: ped,
            hitGeo: new THREE.BoxGeometry(2.2, 3.4, 2.2),
            hitY: 1.7,
            onActivate: () =>
              setActiveStation({ kind: 'artifact', item: inn, preset: PRESETS[idx % PRESETS.length] }),
          })
        })

        h.onAnimate((now, dt) => {
          rotatingArtifacts.forEach((art, i) => {
            art.rotation.y += dt * (0.65 + i * 0.08)
            art.position.y = 2.15 + Math.sin(now * 0.002 + i) * 0.08
          })
        })
      }}
      stationModalContent={
        activeStation && (
          <>
            {(activeStation.kind === 'filter' || activeStation.kind === 'timeline') && renderFilterAndExhibitsConsole()}

            {activeStation.kind === 'artifact' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <span className="px-2.5 py-1 rounded-lg bg-gold-500/15 text-gold-300 font-bold">
                    {activeStation.item.artifact_code} • {activeStation.item.origin_region}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 font-bold">
                    {activeStation.item.year_introduced} → Horizon {activeStation.item.year_horizon} • TRL{' '}
                    {activeStation.item.trl_level}/9
                  </span>
                </div>

                <Object3DInspector preset={activeStation.preset} label={activeStation.item.title} />

                <p className="text-sm text-slate-200 leading-relaxed">{activeStation.item.summary}</p>

                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/25">
                    <p className="font-mono uppercase text-emerald-300 font-bold mb-1">2046 Impact</p>
                    <p className="text-slate-200">{activeStation.item.impact_description}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-gold-500/10 border border-gold-400/25">
                    <p className="font-mono uppercase text-gold-300 font-bold mb-1">Ethical Safeguards</p>
                    <p className="text-slate-200">{activeStation.item.ethical_considerations}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleMarkVisited(activeStation.item)}
                      className="btn-gold px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {visitedIds.has(activeStation.item.id) ? 'Observed (+20 pts)' : 'Log Observation (+20 pts)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveToCollection(activeStation.item)}
                      className="btn-outline px-3 py-2 rounded-xl text-xs flex items-center gap-1"
                    >
                      <Bookmark className="w-3.5 h-3.5 text-gold-300" />
                      {isArtifactSaved(`inn-${activeStation.item.id}`) ? 'Saved in Passport' : 'Save Favorite'}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('gallery')
                      setActiveStation({ kind: 'filter' })
                    }}
                    className="btn-outline px-3 py-2 rounded-xl text-xs flex items-center gap-1"
                  >
                    <Filter className="w-3.5 h-3.5" /> Browse All ({total})
                  </button>
                </div>
              </div>
            )}
          </>
        )
      }
    />
  )
}
