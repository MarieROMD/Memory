import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import { ArrowRight, Headphones, Search } from 'lucide-react'
import { museumApi } from '../services/api'
import { MUSEUM_ROOMS, useMuseumExperience } from '../context/MuseumExperienceContext'
import { RoomNavigator } from '../components/RoomNavigator'
import {
  Lab3DViewport,
  type LabCorridorLink,
  type LabStationQuickJump,
} from '../components/Lab3DViewport'
import { makeTechFloorTexture } from '../three/labTextures'
import type { ConstellationGraph, ConstellationNode } from '../types/api'

interface Positioned3DNode extends ConstellationNode {
  x: number
  y: number
  z: number
  radius: number
}

type ActiveStation = 'node' | 'search' | null

const STATIONS: LabStationQuickJump[] = [
  { id: 'cluster-center', label: 'Starfield Core Observatory', x: 0, z: 10, yaw: 0, color: '#22D3EE' },
  { id: 'filter-terminal', label: 'Graph Filter Terminal', x: -12, z: 2, yaw: 0.75, color: '#D4AF63' },
]

const CORRIDORS: LabCorridorLink[] = [
  { id: 'door-galleries', label: 'Digital Galleries', route: '/museum', x: -21, z: 0, rotY: Math.PI / 2, colorHex: '#D4AF63' },
  { id: 'door-quest', label: 'Future Quest Lab', route: '/future-quest', x: 21, z: 0, rotY: -Math.PI / 2, colorHex: '#10B981' },
  { id: 'door-main', label: 'Main 3D Rotunda', route: '/', x: 0, z: 18, rotY: Math.PI, colorHex: '#22D3EE' },
]

export function ConstellationPage() {
  const { playAudio } = useMuseumExperience()
  const roomMeta = MUSEUM_ROOMS.find((r) => r.id === 'constellation')!

  const [mode2D, setMode2D] = useState(false)
  const [activeStation, setActiveStation] = useState<ActiveStation>(null)
  const [graph, setGraph] = useState<ConstellationGraph>({ nodes: [], edges: [] })
  const [search, setSearch] = useState('')
  const [kindFilter, setKindFilter] = useState<string>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  useEffect(() => {
    museumApi
      .getConstellation()
      .then((data) => {
        setGraph(data)
        const firstConcept = data.nodes.find((n) => n.kind === 'concept')
        if (firstConcept) setSelectedId(firstConcept.id)
      })
      .catch(() => setGraph({ nodes: [], edges: [] }))
  }, [])

  const nodes3D = useMemo<Positioned3DNode[]>(() => {
    const concepts = graph.nodes.filter((n) => n.kind === 'concept')
    const categories = graph.nodes.filter((n) => n.kind === 'category')
    const exhibitions = graph.nodes.filter((n) => n.kind === 'exhibition')
    const innovations = graph.nodes.filter((n) => n.kind === 'innovation')

    const placeRing = (
      items: ConstellationNode[],
      rx: number,
      yBase: number,
      size: number,
      phase = 0,
    ): Positioned3DNode[] =>
      items.map((node, idx) => {
        const angle = phase + (idx / Math.max(1, items.length)) * Math.PI * 2
        return {
          ...node,
          x: Math.cos(angle) * rx,
          y: yBase + Math.sin(idx * 1.3) * 0.7,
          z: Math.sin(angle) * rx - 2,
          radius: size,
        }
      })

    return [
      ...placeRing(concepts, 4.2, 3.6, 0.48, 0.2),
      ...placeRing(categories, 8.0, 3.2, 0.38, 0.6),
      ...placeRing(exhibitions, 11.8, 2.9, 0.34, 0.1),
      ...placeRing(innovations, 15.2, 2.5, 0.28, 0.35),
    ]
  }, [graph.nodes])

  const nodeMap = useMemo(() => new Map(nodes3D.map((n) => [n.id, n])), [nodes3D])

  const matchingIds = useMemo(() => {
    const q = search.trim().toLowerCase()
    return new Set(
      nodes3D
        .filter((n) => {
          const kindOk = kindFilter === 'all' || n.kind === kindFilter
          const textOk =
            !q ||
            n.label.toLowerCase().includes(q) ||
            n.subtitle.toLowerCase().includes(q) ||
            n.domain.toLowerCase().includes(q) ||
            (n.tags ?? []).some((t) => t.toLowerCase().includes(q))
          return kindOk && textOk
        })
        .map((n) => n.id),
    )
  }, [nodes3D, search, kindFilter])

  const selectedNode = selectedId ? nodeMap.get(selectedId) ?? null : null
  const connectedIds = useMemo(() => {
    const set = new Set<string>()
    if (!selectedId) return set
    set.add(selectedId)
    for (const edge of graph.edges) {
      if (edge.source === selectedId) set.add(edge.target)
      if (edge.target === selectedId) set.add(edge.source)
    }
    return set
  }, [graph.edges, selectedId])

  const connectedNodes = nodes3D.filter((n) => n.id !== selectedId && connectedIds.has(n.id))

  const renderInspectorPanel = () => (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3">
        <label className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter stars by concept, AI, solar, gravel, biodiversity..."
            className="fh-input w-full pl-9 pr-3 py-2 text-xs"
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'concept', label: 'Concepts' },
            { id: 'exhibition', label: 'Exhibitions' },
            { id: 'innovation', label: 'Innovations' },
          ].map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => setKindFilter(k.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                kindFilter === k.id ? 'bg-[#22D3EE] text-[#050811] border-[#22D3EE]' : 'border-white/15 text-slate-200'
              }`}
            >
              {k.label}
            </button>
          ))}
        </div>
      </div>

      {selectedNode && (
        <div className="fh-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase font-bold px-2.5 py-1 rounded bg-white/10 text-cyan-300">
              {selectedNode.kind}
            </span>
            {selectedNode.artifact_code && (
              <span className="font-mono text-xs text-gold-300">
                {selectedNode.artifact_code} • Horizon {selectedNode.year_horizon} • TRL {selectedNode.trl_level}/9
              </span>
            )}
          </div>
          <h3 className="font-display font-bold text-2xl text-white">{selectedNode.label}</h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{selectedNode.subtitle}</p>

          <div className="pt-3 border-t border-white/10 space-y-2">
            <p className="font-mono text-[11px] uppercase text-emerald-300 font-bold">
              Connected 3D Nodes ({connectedNodes.length})
            </p>
            <div className="grid sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
              {connectedNodes.map((cn) => (
                <button
                  key={cn.id}
                  type="button"
                  onClick={() => setSelectedId(cn.id)}
                  className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 hover:border-cyan-400 text-left flex items-center justify-between text-xs"
                >
                  <span className="font-semibold text-white truncate">{cn.label}</span>
                  <span className="font-mono text-[10px] uppercase text-slate-400">{cn.kind}</span>
                </button>
              ))}
            </div>
          </div>

          <Link
            to={selectedNode.route}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#D4AF63] text-[#050811] text-xs font-bold"
          >
            Enter Linked Wing <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </div>
  )

  if (mode2D) {
    return (
      <div className="space-y-8">
        <section className="museum-frame p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-[var(--fh-cyan)] font-bold">
              Signature Lab D • 2D Accessible Graph
            </span>
            <h1 className="text-3xl font-display font-bold text-[var(--fh-text)]">Knowledge Constellation</h1>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setMode2D(false)} className="btn-gold px-4 py-2 rounded-xl text-xs font-bold">
              Enter 3D Starfield Chamber
            </button>
            <button type="button" onClick={() => playAudio(roomMeta.audioTrack)} className="px-3.5 py-2 rounded-xl border border-[var(--fh-border)] text-xs font-semibold flex items-center gap-1.5">
              <Headphones className="w-4 h-4 text-[var(--fh-cyan)]" /> Synthesis Audio
            </button>
          </div>
        </section>
        <section className="museum-frame p-6 space-y-5">
          <div className="grid sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto">
            {nodes3D
              .filter((n) => matchingIds.has(n.id))
              .map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedId(n.id)}
                  className={`p-3 rounded-xl border text-left text-xs ${
                    n.id === selectedId ? 'border-cyan-400 bg-cyan-500/15' : 'border-white/10'
                  }`}
                >
                  <span className="block font-mono text-[10px]" style={{ color: n.color }}>{n.kind}</span>
                  <span className="font-semibold text-white">{n.label}</span>
                </button>
              ))}
          </div>
          {renderInspectorPanel()}
        </section>
        <RoomNavigator currentRoomId="constellation" />
      </div>
    )
  }

  return (
    <Lab3DViewport
      labCode="LAB D • 3D CONSTELLATION"
      labTitle="Knowledge Constellation Observatory"
      labSubtitle="Walk Beneath Floating 3D Knowledge Stars, Luminous Concept Edges & Click Any Star Node"
      accentColor="#22D3EE"
      audioTrack={roomMeta.audioTrack}
      spawnPos={[0, 1.7, 13.5]}
      spawnYaw={0}
      stations={STATIONS}
      corridorLinks={CORRIDORS}
      mapBounds={{ minX: -22, maxX: 22, minZ: -19, maxZ: 19 }}
      sceneDeps={[nodes3D.length, selectedId, kindFilter, search]}
      onSwitchTo2D={() => setMode2D(true)}
      activeStationTitle={
        activeStation === 'search' ? 'Search & Filter 3D Constellation Stars' : selectedNode?.label || 'Knowledge Constellation Node'
      }
      onCloseStation={() => setActiveStation(null)}
      buildScene={(h) => {
        h.setWalkBounds({ minX: -20.5, maxX: 20.5, minZ: -17.5, maxZ: 17.5 })

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(44, 38),
          new THREE.MeshStandardMaterial({
            map: makeTechFloorTexture('#22D3EE'),
            roughness: 0.16,
            metalness: 0.65,
          }),
        )
        floor.rotation.x = -Math.PI / 2
        h.scene.add(floor)

        // Obsidian star dome overhead
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(28, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
          new THREE.MeshBasicMaterial({ color: 0x030712, side: THREE.BackSide }),
        )
        h.scene.add(dome)

        const light = new THREE.PointLight(0x22d3ee, 2.8, 44, 1.1)
        light.position.set(0, 7.5, 0)
        h.scene.add(light)

        CORRIDORS.forEach((c) => {
          h.addCorridorDoor({
            id: c.id,
            wingTag: 'CONNECTED CHAMBER',
            title: c.label,
            route: c.route,
            x: c.x,
            z: c.z,
            rotY: c.rotY,
            colorHex: c.colorHex,
          })
        })

        // Glowing orbital rings inside the 3D starfield
        ;[4.2, 8.0, 11.8, 15.2].forEach((radius, idx) => {
          const r = new THREE.Mesh(
            new THREE.TorusGeometry(radius, 0.03, 8, 64),
            new THREE.MeshBasicMaterial({ color: 0x253659, transparent: true, opacity: 0.55 }),
          )
          r.rotation.x = Math.PI / 2
          r.position.set(0, 3.6 - idx * 0.35, -2)
          h.scene.add(r)
        })

        // 3D Edge Sightlines between connected Knowledge Nodes
        const edgePositions: number[] = []
        const activeEdgePositions: number[] = []
        graph.edges.forEach((e) => {
          const s = nodeMap.get(e.source)
          const t = nodeMap.get(e.target)
          if (!s || !t) return
          const isActive = selectedId && (e.source === selectedId || e.target === selectedId)
          const targetArr = isActive ? activeEdgePositions : edgePositions
          targetArr.push(s.x, s.y, s.z, t.x, t.y, t.z)
        })

        if (edgePositions.length > 0) {
          const geo = new THREE.BufferGeometry()
          geo.setAttribute('position', new THREE.Float32BufferAttribute(edgePositions, 3))
          h.scene.add(
            new THREE.LineSegments(
              geo,
              new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.45 }),
            ),
          )
        }
        if (activeEdgePositions.length > 0) {
          const geoActive = new THREE.BufferGeometry()
          geoActive.setAttribute('position', new THREE.Float32BufferAttribute(activeEdgePositions, 3))
          h.scene.add(new THREE.LineSegments(geoActive, new THREE.LineBasicMaterial({ color: 0x22d3ee })))
        }

        // Physical Interactive Floating 3D Star Nodes
        const starMeshes: { mesh: THREE.Mesh; baseY: number; phase: number }[] = []
        nodes3D.forEach((node, idx) => {
          const visible = matchingIds.has(node.id)
          const isSel = node.id === selectedId
          const starGroup = new THREE.Group()
          starGroup.position.set(node.x, node.y, node.z)

          const star = new THREE.Mesh(
            new THREE.SphereGeometry(isSel ? node.radius * 1.35 : node.radius, 18, 18),
            new THREE.MeshStandardMaterial({
              color: new THREE.Color(node.color),
              emissive: new THREE.Color(node.color),
              emissiveIntensity: visible ? (isSel ? 1.1 : 0.6) : 0.1,
              transparent: !visible,
              opacity: visible ? 1 : 0.25,
            }),
          )
          starGroup.add(star)
          h.scene.add(starGroup)
          starMeshes.push({ mesh: star, baseY: 0, phase: idx * 0.4 })

          h.addInteractable({
            id: `star-${node.id}`,
            title: node.label,
            subtitle: `${node.kind.toUpperCase()} • ${node.subtitle.slice(0, 56)}`,
            position: new THREE.Vector3(node.x, node.y, node.z),
            parent: starGroup,
            hitGeo: new THREE.SphereGeometry(node.radius * 1.9, 10, 10),
            hitY: 0,
            onActivate: () => {
              setSelectedId(node.id)
              setActiveStation('node')
            },
          })
        })

        // West Graph Filter Kiosk
        h.addMonitorScreen({
          id: 'constellation-filter-kiosk',
          title: 'Starfield Filter & Topic Terminal',
          subtitle: `Search ${nodes3D.length} Knowledge Nodes`,
          x: -13,
          y: 2.4,
          z: 2,
          rotY: Math.PI / 3,
          width: 3.8,
          height: 2.3,
          screenOpts: {
            badge: 'KNOWLEDGE CONSTELLATION GRAPH',
            title: `${nodes3D.length} Stars • ${graph.edges.length} Synapses`,
            subtitle: 'Click Kiosk to Filter & Explore Topics',
            accentHex: '#D4AF63',
          },
          onActivate: () => setActiveStation('search'),
        })

        h.onAnimate((now) => {
          starMeshes.forEach((s) => {
            s.mesh.position.y = s.baseY + Math.sin(now * 0.002 + s.phase) * 0.12
          })
        })
      }}
      stationModalContent={activeStation && renderInspectorPanel()}
    />
  )
}
