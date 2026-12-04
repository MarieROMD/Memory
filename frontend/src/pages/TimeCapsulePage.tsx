import { useCallback, useEffect, useState, type FormEvent } from 'react'
import * as THREE from 'three'
import {
  Globe2,
  Headphones,
  Heart,
  Lock,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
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
import { makeTechFloorTexture } from '../three/labTextures'
import { makePlacardTexture } from '../three/museumTextures'
import type { TimeCapsule } from '../types/api'

const CAPSULE_CATEGORIES = [
  { id: 'ecological_hope', label: 'Ecological Hope' },
  { id: 'letter_to_future_self', label: 'Letter to 2046 Self' },
  { id: 'technology_ethics', label: 'Technology & AI Ethics' },
  { id: 'community_promise', label: 'Community Promise' },
  { id: 'accessibility_vision', label: 'Universal Accessibility' },
]

type ActiveStation = 'composer' | 'vault' | null

const STATIONS: LabStationQuickJump[] = [
  { id: 'sealing-anvil', label: 'Capsule Sealing Anvil', x: 0, z: 5.5, yaw: 0, color: '#D4AF63' },
  { id: 'public-ring', label: '2046 Memory Cylinder Ring', x: 0, z: -9, yaw: 0, color: '#22D3EE' },
]

const CORRIDORS: LabCorridorLink[] = [
  { id: 'door-twin', label: 'Future Twin Lab', route: '/future-twin', x: -21, z: 0, rotY: Math.PI / 2, colorHex: '#22D3EE' },
  { id: 'door-passport', label: 'Future Passport Hall', route: '/passport', x: 21, z: 0, rotY: -Math.PI / 2, colorHex: '#D4AF63' },
  { id: 'door-main', label: 'Main 3D Rotunda', route: '/', x: 0, z: 18, rotY: Math.PI, colorHex: '#10B981' },
]

export function TimeCapsulePage() {
  const { visitorCode, passport, createPassport, refreshPassport } = usePassport()
  const { playAudio, pushNotification } = useMuseumExperience()
  const roomMeta = MUSEUM_ROOMS.find((r) => r.id === 'time-capsule')!

  const [mode2D, setMode2D] = useState(false)
  const [activeStation, setActiveStation] = useState<ActiveStation>(null)

  const [publicCapsules, setPublicCapsules] = useState<TimeCapsule[]>([])
  const [myCapsules, setMyCapsules] = useState<TimeCapsule[]>([])
  const [categoryFilter, setCategoryFilter] = useState('')
  const [tab, setTab] = useState<'public' | 'mine'>('public')

  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [category, setCategory] = useState('ecological_hope')
  const [authorAlias, setAuthorAlias] = useState(passport?.alias || 'Visitor 2026')
  const [isPublic, setIsPublic] = useState(false)
  const [consentPublic, setConsentPublic] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadCapsules = useCallback(() => {
    museumApi
      .getPublicCapsules({ category: categoryFilter || undefined, page_size: 12 })
      .then((res) => setPublicCapsules(res.items))
      .catch(() => setPublicCapsules([]))

    if (visitorCode) {
      museumApi
        .getMyCapsules(visitorCode)
        .then(setMyCapsules)
        .catch(() => setMyCapsules([]))
    }
  }, [categoryFilter, visitorCode])

  useEffect(() => {
    loadCapsules()
  }, [loadCapsules])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (isPublic && !consentPublic) {
      setError('Please confirm explicit consent before sharing your capsule publicly.')
      return
    }
    setSubmitting(true)
    try {
      let code = visitorCode
      if (!code) {
        const created = await createPassport(authorAlias.trim() || 'Visitor 2026')
        code = created?.visitor_code ?? null
      }
      const createdCapsule = await museumApi.createTimeCapsule({
        title: title.trim(),
        message: message.trim(),
        category,
        author_alias: authorAlias.trim() || 'Anonymous 2026 Visitor',
        is_public: isPublic,
        consent_public_share: isPublic && consentPublic,
        visitor_code: code,
      })
      setTitle('')
      setMessage('')
      setConsentPublic(false)
      pushNotification({
        title: createdCapsule.is_public ? 'Public Capsule Sealed' : 'Private Vault Sealed',
        detail: createdCapsule.title,
        tone: 'gold',
      })
      loadCapsules()
      if (code) void refreshPassport()
      setTab(createdCapsule.is_public ? 'public' : 'mine')
      setActiveStation('vault')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to seal time capsule.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleResonate = async (id: number) => {
    try {
      const updated = await museumApi.resonateCapsule(id)
      setPublicCapsules((prev) => prev.map((c) => (c.id === id ? updated : c)))
    } catch {
      // Non-blocking
    }
  }

  const handleDelete = async (id: number) => {
    if (!visitorCode) return
    try {
      await museumApi.deleteCapsule(id, visitorCode)
      setMyCapsules((prev) => prev.filter((c) => c.id !== id))
      setPublicCapsules((prev) => prev.filter((c) => c.id !== id))
    } catch {
      // Non-blocking
    }
  }

  const renderVaultWorkspace = () => (
    <div className="grid lg:grid-cols-12 gap-5">
      <div className="lg:col-span-5 fh-card p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-2.5">
          <Mail className="w-4 h-4 text-gold-300" />
          <h3 className="font-display font-bold text-xl text-white">Seal a 2046 Capsule</h3>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            required
            minLength={3}
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Capsule title (e.g., To the stewards of 2046...)"
            className="fh-input w-full px-3.5 py-2 text-xs"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="fh-input px-3 py-2 text-xs">
              {CAPSULE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
            <input
              type="text"
              maxLength={60}
              value={authorAlias}
              onChange={(e) => setAuthorAlias(e.target.value)}
              placeholder="Alias"
              className="fh-input px-3 py-2 text-xs"
            />
          </div>
          <textarea
            required
            minLength={10}
            maxLength={2000}
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="What hope, commitment, or caution do you want preserved until 2046?"
            className="fh-input w-full px-3.5 py-2 text-xs"
          />

          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-2.5">
            <p className="font-mono text-[10px] uppercase text-cyan-300 font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Privacy &amp; Consent
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsPublic(false)
                  setConsentPublic(false)
                }}
                className={`p-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1 ${
                  !isPublic ? 'bg-gold-500/20 border-gold-400 text-gold-300' : 'border-white/10 text-slate-300'
                }`}
              >
                <Lock className="w-3.5 h-3.5" /> Private Vault
              </button>
              <button
                type="button"
                onClick={() => setIsPublic(true)}
                className={`p-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1 ${
                  isPublic ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300' : 'border-white/10 text-slate-300'
                }`}
              >
                <Globe2 className="w-3.5 h-3.5" /> Share Publicly
              </button>
            </div>
            {isPublic && (
              <label className="flex items-start gap-2 text-[11px] text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentPublic}
                  onChange={(e) => setConsentPublic(e.target.checked)}
                  className="mt-0.5 accent-emerald-400"
                />
                <span>I consent to display this message publicly in the 2046 archive (no personal identifiers stored).</span>
              </label>
            )}
          </div>

          {error && <p className="text-xs text-rose-300">{error}</p>}

          <button
            type="submit"
            disabled={submitting || title.trim().length < 3 || message.trim().length < 10}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#B89042] to-[#D4AF63] text-[#050811] text-xs font-bold disabled:opacity-45"
          >
            <Send className="w-3.5 h-3.5" />
            {submitting ? 'Sealing...' : 'Seal Time Capsule (+25 pts)'}
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('public')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                tab === 'public' ? 'bg-[#22D3EE] text-[#050811] border-[#22D3EE]' : 'border-white/15 text-white'
              }`}
            >
              Public Archive ({publicCapsules.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('mine')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                tab === 'mine' ? 'bg-[#D4AF63] text-[#050811] border-[#D4AF63]' : 'border-white/15 text-white'
              }`}
            >
              My Vault ({myCapsules.length})
            </button>
          </div>
          {tab === 'public' && (
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="fh-input px-2.5 py-1.5 text-xs">
              <option value="">All Categories</option>
              {CAPSULE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          )}
        </div>

        {tab === 'public' ? (
          <div className="grid sm:grid-cols-2 gap-3 max-h-[55vh] overflow-y-auto pr-1">
            {publicCapsules.map((cap) => (
              <article key={cap.id} className="fh-card p-4 flex flex-col justify-between space-y-3">
                <div className="space-y-1">
                  <span className="font-mono text-[10px] text-cyan-300 uppercase">TARGET {cap.target_year}</span>
                  <h4 className="font-display font-bold text-base text-white">{cap.title}</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">{cap.message}</p>
                </div>
                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-400">— {cap.author_alias}</span>
                  <button
                    type="button"
                    onClick={() => void handleResonate(cap.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-white font-mono"
                  >
                    <Heart className="w-3 h-3 text-rose-400" /> {cap.resonances_count}
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : myCapsules.length === 0 ? (
          <div className="fh-card p-6 text-center space-y-2">
            <Sparkles className="w-6 h-6 text-gold-300 mx-auto" />
            <p className="text-sm font-bold text-white">Your private vault awaits its first letter to 2046.</p>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[55vh] overflow-y-auto pr-1">
            {myCapsules.map((cap) => (
              <article key={cap.id} className="fh-card p-4 space-y-2">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-gold-300">{cap.is_public ? 'Voluntarily Public' : 'Private Vault Only'}</span>
                  <button type="button" onClick={() => void handleDelete(cap.id)} className="text-rose-400 inline-flex items-center gap-1">
                    <Trash2 className="w-3 h-3" /> Delete
                  </button>
                </div>
                <h4 className="font-display font-bold text-base text-white">{cap.title}</h4>
                <p className="text-xs text-slate-300">{cap.message}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )

  if (mode2D) {
    return (
      <div className="space-y-8">
        <section className="museum-frame p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-[var(--fh-gold)] font-bold">Signature Lab B • 2D Accessible View</span>
            <h1 className="text-3xl font-display font-bold text-[var(--fh-text)]">Time Capsule 2046</h1>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setMode2D(false)} className="btn-gold px-4 py-2 rounded-xl text-xs font-bold">
              Enter 3D Memory Vault
            </button>
            <button type="button" onClick={() => playAudio(roomMeta.audioTrack)} className="px-3.5 py-2 rounded-xl border border-[var(--fh-border)] text-xs font-semibold flex items-center gap-1.5">
              <Headphones className="w-4 h-4 text-[var(--fh-cyan)]" /> Vault Audio
            </button>
          </div>
        </section>
        {renderVaultWorkspace()}
        <RoomNavigator currentRoomId="time-capsule" />
      </div>
    )
  }

  return (
    <Lab3DViewport
      labCode="LAB B • TIME CAPSULE 2046"
      labTitle="Time Capsule 2046 Memory Vault"
      labSubtitle="Walk Among Illuminated 2046 Memory Cylinders, Seal Private Vaults & Explore Public Letters"
      accentColor="#D4AF63"
      audioTrack={roomMeta.audioTrack}
      spawnPos={[0, 1.7, 13]}
      spawnYaw={0}
      stations={STATIONS}
      corridorLinks={CORRIDORS}
      mapBounds={{ minX: -22, maxX: 22, minZ: -19, maxZ: 19 }}
      sceneDeps={[publicCapsules.length, myCapsules.length]}
      onSwitchTo2D={() => setMode2D(true)}
      activeStationTitle="Time Capsule 2046 — Composer & Digital Vault Archive"
      onCloseStation={() => setActiveStation(null)}
      buildScene={(h) => {
        h.setWalkBounds({
          minX: -20.5,
          maxX: 20.5,
          minZ: -17.5,
          maxZ: 17.5,
          obstacles: [{ minX: -2.2, maxX: 2.2, minZ: -2.2, maxZ: 2.2 }],
        })

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(44, 38),
          new THREE.MeshStandardMaterial({ map: makeTechFloorTexture('#D4AF63'), roughness: 0.2, metalness: 0.5 }),
        )
        floor.rotation.x = -Math.PI / 2
        h.scene.add(floor)

        const vaultDome = new THREE.Mesh(
          new THREE.SphereGeometry(24, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.48),
          new THREE.MeshStandardMaterial({ color: 0x050914, side: THREE.BackSide }),
        )
        h.scene.add(vaultDome)

        const light = new THREE.PointLight(0xd4af63, 3.2, 44, 1.2)
        light.position.set(0, 7.0, 0)
        h.scene.add(light)

        CORRIDORS.forEach((c) => {
          h.addCorridorDoor({
            id: c.id,
            wingTag: 'CONNECTED VAULT',
            title: c.label,
            route: c.route,
            x: c.x,
            z: c.z,
            rotY: c.rotY,
            colorHex: c.colorHex,
          })
        })

        // Central Capsule Sealing Anvil
        const anvil = new THREE.Group()
        const base = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.1, 1.2, 24), h.darkMetalMat)
        base.position.y = 0.6
        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.65, 0),
          new THREE.MeshStandardMaterial({ color: 0xd4af63, emissive: 0xb45309, emissiveIntensity: 0.65 }),
        )
        crystal.position.y = 2.1
        anvil.add(base, crystal)
        h.scene.add(anvil)
        h.addInteractable({
          id: 'capsule-sealing-anvil',
          title: 'Seal a New 2046 Time Capsule',
          subtitle: 'Compose Private Letter or Public Archive Submission (+25 pts)',
          position: new THREE.Vector3(0, 1.6, 0),
          parent: anvil,
          hitGeo: new THREE.CylinderGeometry(2.2, 2.2, 3.4, 14),
          hitY: 1.7,
          onActivate: () => setActiveStation('composer'),
        })

        // Radial Physical 2046 Memory Cylinder Columns
        const capsulesToShow = [...myCapsules.slice(0, 2), ...publicCapsules].slice(0, 8)
        const cylinders: THREE.Mesh[] = []
        capsulesToShow.forEach((cap, idx) => {
          const angle = -Math.PI * 0.85 + (idx / Math.max(1, capsulesToShow.length - 1)) * Math.PI * 0.7
          const radius = 11.5
          const cx = Math.cos(angle) * radius
          const cz = Math.sin(angle) * radius - 3

          const col = new THREE.Group()
          col.position.set(cx, 0, cz)
          col.lookAt(0, 0, 0)
          const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 1.1, 14), h.darkMetalMat)
          ped.position.y = 0.55
          const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.9, 14), h.glassMat)
          glass.position.y = 2.05
          const core = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.22, 1.3, 12),
            new THREE.MeshStandardMaterial({
              color: cap.is_public ? 0x22d3ee : 0xd4af63,
              emissive: cap.is_public ? 0x0e7490 : 0x92400e,
              emissiveIntensity: 0.6,
            }),
          )
          core.position.y = 2.05
          cylinders.push(core)

          const placard = new THREE.Mesh(
            new THREE.PlaneGeometry(1.9, 0.75),
            new THREE.MeshBasicMaterial({
              map: makePlacardTexture(`BY ${cap.author_alias.slice(0, 14)}`, cap.title, cap.is_public ? '#22D3EE' : '#D4AF63'),
              side: THREE.DoubleSide,
            }),
          )
          placard.position.set(0, 1.1, 0.88)
          placard.rotation.x = -0.35
          col.add(ped, glass, core, placard)
          h.scene.add(col)

          h.addInteractable({
            id: `cap-cyl-${cap.id}`,
            title: cap.title,
            subtitle: `${cap.is_public ? 'Public' : 'Private'} Vault • ♥ ${cap.resonances_count}`,
            position: new THREE.Vector3(cx, 1.8, cz),
            parent: col,
            hitGeo: new THREE.CylinderGeometry(1.0, 1.0, 3.2, 10),
            hitY: 1.6,
            onActivate: () => {
              setTab(cap.is_public ? 'public' : 'mine')
              setActiveStation('vault')
            },
          })
        })

        h.onAnimate((now, dt) => {
          crystal.rotation.y += dt * 0.75
          crystal.position.y = 2.1 + Math.sin(now * 0.0022) * 0.1
          cylinders.forEach((c, i) => {
            c.rotation.y += dt * (0.4 + i * 0.05)
          })
        })
      }}
      stationModalContent={activeStation && renderVaultWorkspace()}
    />
  )
}
