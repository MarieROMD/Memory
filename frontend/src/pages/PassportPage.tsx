import { useEffect, useRef, useState, type FormEvent } from 'react'
import * as THREE from 'three'
import {
  Award,
  Bookmark,
  CheckCircle2,
  Compass,
  Download,
  FileJson,
  Leaf,
  Lock,
  Plus,
  Printer,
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
import { drawScreenCanvas, makeTechFloorTexture } from '../three/labTextures'
import { makePlacardTexture } from '../three/museumTextures'
import type { CommitmentStatus, CommitmentTemplate } from '../types/api'

function escapeXml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

type ActiveStation = 'identity' | 'commitments' | 'favorites' | null

const STATIONS: LabStationQuickJump[] = [
  { id: 'holo-card', label: '3D Holographic Passport Card', x: 0, z: 5.5, yaw: 0, color: '#D4AF63' },
  { id: 'badges-wall', label: 'Identity & Souvenir Export Wall', x: 0, z: -10.5, yaw: 0, color: '#22D3EE' },
  { id: 'pledge-bay', label: 'Commitments & Pledges Desk', x: -12, z: -2, yaw: 0.85, color: '#10B981' },
  { id: 'fav-bay', label: 'Saved Artifacts Vault', x: 12, z: -2, yaw: -0.85, color: '#D4AF63' },
]

const CORRIDORS: LabCorridorLink[] = [
  { id: 'door-capsule', label: 'Time Capsule Vault', route: '/time-capsule', x: -21, z: 0, rotY: Math.PI / 2, colorHex: '#D4AF63' },
  { id: 'door-quest', label: 'Future Quest Lab', route: '/future-quest', x: 21, z: 0, rotY: -Math.PI / 2, colorHex: '#10B981' },
  { id: 'door-main', label: 'Main 3D Rotunda', route: '/', x: 0, z: 18, rotY: Math.PI, colorHex: '#22D3EE' },
]

export function PassportPage() {
  const { passport, visitorCode, createPassport, refreshPassport, notifyUnlocked } = usePassport()
  const { savedArtifacts, toggleSaveArtifact, visitedRoomIds, pushNotification } = useMuseumExperience()
  const roomMeta = MUSEUM_ROOMS.find((r) => r.id === 'passport')!

  const [mode2D, setMode2D] = useState(false)
  const [activeStation, setActiveStation] = useState<ActiveStation>(null)

  const [alias, setAlias] = useState('Explorer 2046')
  const [templates, setTemplates] = useState<CommitmentTemplate[]>([])
  const [customTitle, setCustomTitle] = useState('')
  const [customDesc, setCustomDesc] = useState('')
  const [customCategory, setCustomCategory] = useState('circular_economy')
  const [customHorizon, setCustomHorizon] = useState('3 months')
  const [busy, setBusy] = useState(false)

  const wallUpdateRef = useRef<((opts: Parameters<typeof drawScreenCanvas>[1]) => void) | null>(null)

  useEffect(() => {
    museumApi.getCommitmentTemplates().then(setTemplates).catch(() => setTemplates([]))
  }, [])

  useEffect(() => {
    wallUpdateRef.current?.({
      badge: passport ? `PASS ${passport.visitor_code}` : 'UNISSUED VISITOR PASS',
      title: passport ? `${passport.alias} // ${passport.rank_title}` : 'Issue Your Anonymous 2046 Passport',
      subtitle: passport
        ? `${passport.total_points} PTS • ${passport.achievements.length} Badges • ${savedArtifacts.length} Saved`
        : 'Zero personal identifiers collected • Click Center Badge to Activate',
      accentHex: '#D4AF63',
      bars: [
        {
          label: 'Museum Wings Explored',
          valueLabel: `${visitedRoomIds.length}/${MUSEUM_ROOMS.length}`,
          pct: Math.round((visitedRoomIds.length / MUSEUM_ROOMS.length) * 100),
          color: '#22D3EE',
        },
        {
          label: 'Core Progression',
          valueLabel: `${passport?.progress_percentage ?? 0}%`,
          pct: passport?.progress_percentage ?? 0,
          color: '#10B981',
        },
      ],
    })
  }, [passport, savedArtifacts.length, visitedRoomIds.length])

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    await createPassport(alias.trim() || 'Explorer 2046')
    setBusy(false)
  }

  const pledgeTemplate = async (tpl: CommitmentTemplate) => {
    if (!visitorCode) return
    setBusy(true)
    try {
      const res = await museumApi.createCommitment(visitorCode, {
        category: tpl.category,
        title: tpl.title,
        description: tpl.description,
        target_horizon: tpl.suggested_horizon,
        impact_points: tpl.impact_points,
      })
      notifyUnlocked(res.newly_unlocked_achievements)
      await refreshPassport()
    } finally {
      setBusy(false)
    }
  }

  const handleCustomCommitment = async (e: FormEvent) => {
    e.preventDefault()
    if (!visitorCode || customTitle.trim().length < 3 || customDesc.trim().length < 5) return
    setBusy(true)
    try {
      const res = await museumApi.createCommitment(visitorCode, {
        category: customCategory,
        title: customTitle.trim(),
        description: customDesc.trim(),
        target_horizon: customHorizon,
        impact_points: 40,
      })
      notifyUnlocked(res.newly_unlocked_achievements)
      setCustomTitle('')
      setCustomDesc('')
      await refreshPassport()
    } finally {
      setBusy(false)
    }
  }

  const updateStatus = async (commitmentId: number, status: CommitmentStatus) => {
    if (!visitorCode) return
    setBusy(true)
    try {
      const res = await museumApi.updateCommitmentStatus(visitorCode, commitmentId, status)
      notifyUnlocked(res.newly_unlocked_achievements)
      await refreshPassport()
    } finally {
      setBusy(false)
    }
  }

  const exportPassportJson = () => {
    if (!passport) return
    const payload = {
      museum: 'MEMORA // HUMANITY 2046',
      exported_at: new Date().toISOString(),
      passport,
      visited_rooms: visitedRoomIds,
      saved_artifacts: savedArtifacts,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `future-passport-${passport.visitor_code}.json`
    a.click()
    URL.revokeObjectURL(url)
    pushNotification({ title: 'Passport Exported', detail: 'JSON souvenir saved.', tone: 'cyan' })
  }

  const exportPassportSouvenirSvg = () => {
    if (!passport) return
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="880" height="520" viewBox="0 0 880 520"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#050811"/><stop offset="55%" stop-color="#0B1325"/><stop offset="100%" stop-color="#111C33"/></linearGradient></defs><rect width="880" height="520" rx="28" fill="url(#bg)" stroke="#D4AF63" stroke-width="3"/><text x="56" y="78" fill="#D4AF63" font-family="monospace" font-size="14">MEMORA // HUMANITY 2046 — OFFICIAL DIGITAL SOUVENIR</text><text x="56" y="132" fill="#F5F2EA" font-family="Georgia, serif" font-size="42" font-weight="bold">${escapeXml(passport.alias)}</text><text x="56" y="170" fill="#22D3EE" font-family="monospace" font-size="18">PASS ${escapeXml(passport.visitor_code)} • ${escapeXml(passport.rank_title.toUpperCase())}</text><text x="56" y="295" fill="#D4AF63" font-family="monospace" font-size="34" font-weight="bold">${passport.total_points} PTS</text><text x="290" y="295" fill="#10B981" font-family="monospace" font-size="34" font-weight="bold">${visitedRoomIds.length}/${MUSEUM_ROOMS.length}</text><text x="540" y="295" fill="#22D3EE" font-family="monospace" font-size="34" font-weight="bold">${passport.achievements.length}</text></svg>`
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `memora-2046-souvenir-${passport.visitor_code}.svg`
    a.click()
    URL.revokeObjectURL(url)
    pushNotification({ title: 'Souvenir Downloaded', detail: 'Visual SVG pass saved.', tone: 'gold' })
  }

  const renderPassportFullConsole = () => (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-end gap-2 no-print">
        {passport && (
          <>
            <button type="button" onClick={exportPassportSouvenirSvg} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#B89042] to-[#D4AF63] text-[#050811] text-xs font-bold">
              <Download className="w-3.5 h-3.5" /> Export SVG Pass
            </button>
            <button type="button" onClick={exportPassportJson} className="btn-outline px-3 py-2 rounded-xl text-xs flex items-center gap-1">
              <FileJson className="w-3.5 h-3.5 text-cyan-300" /> JSON
            </button>
          </>
        )}
        <button type="button" onClick={() => window.print()} className="btn-outline px-3 py-2 rounded-xl text-xs flex items-center gap-1">
          <Printer className="w-3.5 h-3.5 text-gold-300" /> Print
        </button>
      </div>

      {!passport ? (
        <form onSubmit={handleCreate} className="fh-card p-6 max-w-lg mx-auto space-y-4">
          <div className="flex items-center gap-3">
            <Lock className="w-6 h-6 text-emerald-400" />
            <div>
              <h3 className="font-display font-bold text-xl text-white">Issue Anonymous Future Passport</h3>
              <p className="text-xs text-slate-300">Zero names, emails, or IP tracking—only an anonymous visitor code.</p>
            </div>
          </div>
          <input type="text" value={alias} onChange={(e) => setAlias(e.target.value)} maxLength={50} className="fh-input w-full px-3.5 py-2 text-sm" />
          <button type="submit" disabled={busy} className="btn-gold px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5">
            <Award className="w-4 h-4" /> {busy ? 'Issuing Pass...' : 'Create Future Passport'}
          </button>
        </form>
      ) : (
        <>
          <section className="rounded-2xl border border-gold-400/50 bg-gradient-to-br from-[#050811] via-[#0B1325] to-[#132140] p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold px-2.5 py-1 rounded-full bg-gold-500/15 border border-gold-400/40 text-gold-300">
                  <ShieldCheck className="w-3.5 h-3.5" /> PASS {passport.visitor_code}
                </span>
                <h3 className="text-2xl sm:text-3xl font-display font-bold text-white mt-2">
                  {passport.alias} <span className="text-cyan-300 text-lg font-mono">// {passport.rank_title}</span>
                </h3>
              </div>
              <div className="text-right">
                <p className="text-3xl font-mono font-bold text-gold-300">{passport.total_points} <span className="text-xs">PTS</span></p>
                {passport.next_rank_title && <p className="text-xs font-mono text-slate-300">{passport.points_to_next_rank} pts to {passport.next_rank_title}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10"><span className="text-[10px] font-mono text-slate-400">WINGS</span><p className="text-lg font-mono font-bold text-cyan-300">{visitedRoomIds.length}/{MUSEUM_ROOMS.length}</p></div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10"><span className="text-[10px] font-mono text-slate-400">BADGES</span><p className="text-lg font-mono font-bold text-gold-300">{passport.achievements.length}</p></div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10"><span className="text-[10px] font-mono text-slate-400">FAVORITES</span><p className="text-lg font-mono font-bold text-emerald-300">{savedArtifacts.length}</p></div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10"><span className="text-[10px] font-mono text-slate-400">PLEDGES</span><p className="text-lg font-mono font-bold text-white">{passport.commitments.length}</p></div>
            </div>
          </section>

          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 fh-card p-5 space-y-4">
              <h4 className="font-display font-bold text-lg text-white flex items-center gap-1.5">
                <Leaf className="w-4 h-4 text-emerald-400" /> Civic &amp; Ecological Commitments
              </h4>
              <div className="space-y-2.5">
                {passport.commitments.map((c) => (
                  <div key={c.id} className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-mono text-cyan-300 uppercase">{c.target_horizon}</span> • <strong className="text-white">{c.title}</strong>
                      <p className="text-slate-300 mt-0.5">{c.description}</p>
                    </div>
                    {c.status !== 'completed' ? (
                      <button type="button" disabled={busy} onClick={() => void updateStatus(c.id, 'completed')} className="px-2.5 py-1 rounded bg-emerald-400 text-[#050811] font-bold">
                        Complete
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-emerald-300 font-bold"><CheckCircle2 className="w-3.5 h-3.5" /> Done</span>
                    )}
                  </div>
                ))}
              </div>
              <form onSubmit={handleCustomCommitment} className="space-y-2 pt-2 border-t border-white/10">
                <div className="grid sm:grid-cols-2 gap-2">
                  <input type="text" value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} placeholder="Personal pledge title" className="fh-input px-3 py-1.5 text-xs" />
                  <div className="flex gap-2">
                    <select value={customCategory} onChange={(e) => setCustomCategory(e.target.value)} className="fh-input flex-1 px-2 py-1.5 text-xs">
                      <option value="circular_economy">Circular Economy</option>
                      <option value="ecological_transition">Ecological Transition</option>
                      <option value="media_literacy">Media Literacy</option>
                      <option value="inclusive_society">Inclusion</option>
                    </select>
                    <input type="text" value={customHorizon} onChange={(e) => setCustomHorizon(e.target.value)} className="fh-input w-24 px-2 py-1.5 text-xs" />
                  </div>
                </div>
                <textarea value={customDesc} onChange={(e) => setCustomDesc(e.target.value)} rows={2} placeholder="Describe concrete action..." className="fh-input w-full px-3 py-1.5 text-xs" />
                <button type="submit" disabled={busy || customTitle.trim().length < 3 || customDesc.trim().length < 5} className="btn-gold px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40">
                  <Plus className="w-3.5 h-3.5" /> Seal Pledge
                </button>
              </form>
            </div>

            <div className="lg:col-span-5 fh-card p-5 space-y-3">
              <h4 className="font-display font-bold text-lg text-white flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-gold-300" /> Pledge Templates</h4>
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {templates.map((tpl) => (
                  <div key={tpl.code} className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-1 text-xs">
                    <div className="flex justify-between font-mono text-[10px]">
                      <span className="text-emerald-300">{tpl.suggested_horizon}</span>
                      <span className="text-gold-300 font-bold">+{tpl.impact_points} pts</span>
                    </div>
                    <p className="font-bold text-white">{tpl.title}</p>
                    <button type="button" disabled={busy} onClick={() => void pledgeTemplate(tpl)} className="text-cyan-300 font-semibold hover:underline inline-flex items-center gap-1">
                      <Plus className="w-3 h-3" /> Adopt Pledge
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {savedArtifacts.length > 0 && (
            <div className="fh-card p-5 space-y-3">
              <h4 className="font-display font-bold text-lg text-white flex items-center gap-1.5">
                <Bookmark className="w-4 h-4 text-gold-300" /> Saved Museum Favorites ({savedArtifacts.length})
              </h4>
              <div className="grid sm:grid-cols-3 gap-3 text-xs">
                {savedArtifacts.map((item) => (
                  <div key={item.id} className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] text-gold-300">{item.artifactCode}</span>
                      <p className="font-bold text-white">{item.title}</p>
                    </div>
                    <button type="button" onClick={() => toggleSaveArtifact(item)} className="text-rose-400 inline-flex items-center gap-1 self-start">
                      <Trash2 className="w-3 h-3" /> Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-4 text-xs">
            <div className="fh-card p-4 space-y-2">
              <h4 className="font-display font-bold text-base text-white">Earned Badges ({passport.achievements.length})</h4>
              {passport.achievements.map((ach) => (
                <div key={ach.achievement_code} className="p-2.5 rounded-lg bg-gold-500/10 border border-gold-400/30 flex justify-between">
                  <span className="font-semibold text-white">{ach.title}</span>
                  <span className="font-mono text-gold-300">+{ach.points_reward} pts</span>
                </div>
              ))}
            </div>
            <div className="fh-card p-4 space-y-2">
              <h4 className="font-display font-bold text-base text-white flex items-center gap-1.5"><Compass className="w-3.5 h-3.5 text-cyan-300" /> Discovery Log ({passport.activities.length})</h4>
              <div className="max-h-48 overflow-y-auto space-y-1.5">
                {passport.activities.map((act) => (
                  <div key={act.id} className="p-2 rounded bg-white/[0.04] flex justify-between">
                    <span className="text-white">{act.title}</span>
                    <span className="font-mono text-emerald-300">+{act.points_earned}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )

  if (mode2D) {
    return (
      <div className="space-y-8">
        <section className="museum-frame p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-[var(--fh-gold)] font-bold">Archive Hall • 2D Accessible View</span>
            <h1 className="text-3xl font-display font-bold text-[var(--fh-text)]">Future Passport</h1>
          </div>
          <button type="button" onClick={() => setMode2D(false)} className="btn-gold px-4 py-2 rounded-xl text-xs font-bold">
            Return to 3D Passport Hall
          </button>
        </section>
        {renderPassportFullConsole()}
        <RoomNavigator currentRoomId="passport" />
      </div>
    )
  }

  return (
    <Lab3DViewport
      labCode="ARCHIVE • FUTURE PASSPORT"
      labTitle="Future Passport & Identity Exhibition Hall"
      labSubtitle="Levitating 3D Holographic Passport Badge, Trophy Pillars, Commitments Desk & Souvenir Export"
      accentColor="#D4AF63"
      audioTrack={roomMeta.audioTrack}
      spawnPos={[0, 1.7, 13]}
      spawnYaw={0}
      stations={STATIONS}
      corridorLinks={CORRIDORS}
      mapBounds={{ minX: -22, maxX: 22, minZ: -19, maxZ: 19 }}
      sceneDeps={[passport?.visitor_code ?? '', passport?.achievements.length ?? 0]}
      onSwitchTo2D={() => setMode2D(true)}
      activeStationTitle="Future Passport — Identity, Commitments & Souvenir Export"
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
          new THREE.MeshStandardMaterial({ map: makeTechFloorTexture('#D4AF63'), roughness: 0.2, metalness: 0.52 }),
        )
        floor.rotation.x = -Math.PI / 2
        h.scene.add(floor)

        const light = new THREE.PointLight(0xd4af63, 3.2, 44, 1.2)
        light.position.set(0, 7.2, 0)
        h.scene.add(light)

        CORRIDORS.forEach((c) => {
          h.addCorridorDoor({
            id: c.id,
            wingTag: 'CONNECTED HALL',
            title: c.label,
            route: c.route,
            x: c.x,
            z: c.z,
            rotY: c.rotY,
            colorHex: c.colorHex,
          })
        })

        // Central 3D Holographic Passport Badge Emblem
        const emblem = new THREE.Group()
        const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.4, 1.0, 24), h.darkMetalMat)
        dais.position.y = 0.5
        const badgePlate = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 0.14), h.trimMat)
        badgePlate.position.y = 2.35
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.55, 0.05, 10, 36),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
        )
        ring.position.y = 2.35
        emblem.add(dais, badgePlate, ring)
        h.scene.add(emblem)

        h.addInteractable({
          id: 'passport-holo-badge',
          title: passport ? `PASS ${passport.visitor_code} • ${passport.alias}` : 'Issue Anonymous Future Passport',
          subtitle: 'Inspect Rank, Earned Badges, Saved Favorites & Export SVG Pass',
          position: new THREE.Vector3(0, 1.8, 0),
          parent: emblem,
          hitGeo: new THREE.CylinderGeometry(2.4, 2.4, 3.6, 16),
          hitY: 1.8,
          onActivate: () => setActiveStation('identity'),
        })

        // North Identity Wall
        const wallMon = h.addMonitorScreen({
          id: 'passport-wall-screen',
          title: 'Identity Progression & Souvenir Terminal',
          subtitle: 'Export Pass SVG/JSON & Inspect Discovery History',
          x: 0,
          y: 3.4,
          z: -16.8,
          width: 9.2,
          height: 4.8,
          screenOpts: {
            badge: 'FUTURE PASSPORT EXHIBITION',
            title: 'Anonymous Personal Heritage Archive',
            subtitle: 'Click Central Emblem or Wall to Inspect Full Passport',
            accentHex: '#D4AF63',
          },
          onActivate: () => setActiveStation('identity'),
        })
        wallUpdateRef.current = wallMon.update

        // West Commitments Desk + East Favorites Display
        const addKiosk = (id: string, title: string, sub: string, x: number, z: number, ry: number, col: string, target: ActiveStation) => {
          const g = new THREE.Group()
          g.position.set(x, 0, z)
          g.rotation.y = ry
          const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 1.3), h.darkMetalMat)
          b.position.y = 0.6
          const s = new THREE.Mesh(
            new THREE.PlaneGeometry(2.6, 1.0),
            new THREE.MeshBasicMaterial({ map: makePlacardTexture('PASSPORT BAY', title, col), side: THREE.DoubleSide }),
          )
          s.position.set(0, 2.0, 0)
          g.add(b, s)
          h.scene.add(g)
          h.addInteractable({
            id,
            title,
            subtitle: sub,
            position: new THREE.Vector3(x, 1.6, z),
            parent: g,
            hitGeo: new THREE.BoxGeometry(2.8, 2.8, 1.8),
            hitY: 1.4,
            onActivate: () => setActiveStation(target),
          })
        }

        addKiosk('passport-pledges-bay', 'Commitments & Pledges Desk', 'Adopt real-world 2046 pledges', -13, -3, Math.PI / 3, '#10B981', 'commitments')
        addKiosk('passport-fav-bay', 'Saved Favorites Vault', `${savedArtifacts.length} curatorial artifacts saved`, 13, -3, -Math.PI / 3, '#D4AF63', 'favorites')

        h.onAnimate((now, dt) => {
          badgePlate.rotation.y += dt * 0.55
          badgePlate.position.y = 2.35 + Math.sin(now * 0.0022) * 0.1
          ring.rotation.y -= dt * 0.4
          ring.rotation.x += dt * 0.25
        })
      }}
      stationModalContent={activeStation && renderPassportFullConsole()}
    />
  )
}
