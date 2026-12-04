import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

export interface SavedArtifact {
  id: string
  title: string
  category: string
  year: string
  artifactCode: string
  image: string
  summary: string
  savedAt: string
}

export interface AudioTrack {
  roomId: string
  title: string
  durationLabel: string
  narration: string
}

export interface MuseumRoomMeta {
  id: string
  code: string
  route: string
  title: string
  subtitle: string
  wing: string
  image: string
  group: 'core' | 'signature'
  audioTrack: AudioTrack
}

export interface MuseumNotification {
  id: string
  title: string
  detail: string
  tone?: 'cyan' | 'emerald' | 'gold'
}

export const MUSEUM_ROOMS: MuseumRoomMeta[] = [
  {
    id: 'museum-3d',
    code: '3D HALL',
    route: '/',
    title: 'Immersive 3D Museum Walk',
    subtitle: 'First-person walkable 2-floor museum, stair & sky-elevator',
    wing: 'Full 3D Architecture',
    image: '/images/museum-rotunda.jpg',
    group: 'core',
    audioTrack: {
      roomId: 'museum-3d',
      title: 'Walking Through the 3D Future Heritage Museum',
      durationLabel: '0:45',
      narration:
        'You are standing inside the 3D Entrance Hall of MEMORA HUMANITY 2046. Use W, A, S, D or arrow keys to walk across Floor 1 and climb the grand staircase or glass sky-elevator to Horizon 2046 and Future Passport on Floor 2.',
    },
  },
  {
    id: 'entrance',
    code: 'PORTAL 2D',
    route: '/portal',
    title: '2D Accessible Portal',
    subtitle: 'Editorial museum entrance & accessible directory',
    wing: 'Accessible View',
    image: '/images/museum-entrance.jpg',
    group: 'core',
    audioTrack: {
      roomId: 'entrance',
      title: 'Curator Welcome — Future Heritage',
      durationLabel: '0:40',
      narration:
        'Welcome to MEMORA: HUMANITY 2046. Twenty years after 2026, explore how circular engineering, universal accessibility, and verifiable intelligence shaped a resilient society.',
    },
  },
  {
    id: 'hall',
    code: 'ROTUNDA 01',
    route: '/hall',
    title: 'Grand Rotunda & Orientation',
    subtitle: 'Curated journeys, telemetry & wing directory',
    wing: 'Central Atrium',
    image: '/images/museum-rotunda.jpg',
    group: 'core',
    audioTrack: {
      roomId: 'hall',
      title: 'Orientation in the Central Rotunda',
      durationLabel: '0:42',
      narration:
        'From this central rotunda, radiate across the Digital Galleries, IMPACT AI Companion, Human or AI Evidence Lab, Horizon 2046 Future City, and our five interactive signature laboratories.',
    },
  },
  {
    id: 'galleries',
    code: 'WING I–II',
    route: '/museum',
    title: 'Digital Museum Galleries',
    subtitle: 'Curated exhibitions, interactive artifacts & 2046 timeline',
    wing: 'West Wing — Galleries A & B',
    image: '/images/gallery-exhibits.jpg',
    group: 'core',
    audioTrack: {
      roomId: 'galleries',
      title: 'Artifacts That Reshaped Everyday Life',
      durationLabel: '0:45',
      narration:
        'Inspect each display case in the West Wing. Filter by exhibition, technology readiness level, or timeline era, inspect visual hotspots, and save discoveries to your Future Passport.',
    },
  },
  {
    id: 'impact-ai',
    code: 'COMPANION',
    route: '/impact-ai',
    title: 'IMPACT AI — Scientific Companion',
    subtitle: 'Citation-grounded guidance with explicit uncertainty',
    wing: 'Rotunda — Mediation Desk',
    image: '/images/artifact-archive-press.jpg',
    group: 'core',
    audioTrack: {
      roomId: 'impact-ai',
      title: 'Frugal & Verifiable Intelligence',
      durationLabel: '0:38',
      narration:
        'IMPACT AI synthesizes answers exclusively from audited museum archives, communicates uncertainty transparently, and links directly to exhibitions and discoveries.',
    },
  },
  {
    id: 'detective',
    code: 'LAB III',
    route: '/detective',
    title: 'Human or AI? Intelligence Lab',
    subtitle: 'Critical verification dossiers across difficulty tiers',
    wing: 'North Wing — Evidence Archive',
    image: '/images/artifact-archive-press.jpg',
    group: 'core',
    audioTrack: {
      roomId: 'detective',
      title: 'Verification Without Illusions',
      durationLabel: '0:42',
      narration:
        'No automated tool detects AI content with certainty. Practice lateral reading, DOI checking, and provenance analysis across multi-level investigative dossiers.',
    },
  },
  {
    id: 'barriers',
    code: 'LAB IV',
    route: '/barriers',
    title: 'Break the Barriers — Universal Design',
    subtitle: 'Interactive accessibility experiments & arcade',
    wing: 'East Wing — Universal Design Pavillion',
    image: '/images/gallery-exhibits.jpg',
    group: 'core',
    audioTrack: {
      roomId: 'barriers',
      title: 'Dismantling Physical & Digital Barriers',
      durationLabel: '0:40',
      narration:
        'Experiment live with WCAG color contrast, keyboard-only navigation mazes, typography clarity, screen-reader semantics, and our brick-breaker accessibility installation.',
    },
  },
  {
    id: 'sport',
    code: 'WING V',
    route: '/sport-advisor',
    title: 'Smart Sport Advisor',
    subtitle: 'Circular gear comparison, repairability & lifecycle',
    wing: 'South Wing — Circular Engineering',
    image: '/images/artifact-gravel-bike.jpg',
    group: 'core',
    audioTrack: {
      roomId: 'sport',
      title: 'Engineered to Repair & Endure',
      durationLabel: '0:40',
      narration:
        'Compare chromoly gravel bikes and circular merino socks side by side, inspect repairability hotspots, and receive personalized maintenance and second-life guidance.',
    },
  },
  {
    id: 'horizon',
    code: 'DOME VI',
    route: '/horizon-2046',
    title: 'Horizon 2046 — Future City',
    subtitle: 'Clickable urban districts, biodiversity & scenarios',
    wing: 'Panoramic City Dome',
    image: '/images/horizon-2046-dome.jpg',
    group: 'core',
    audioTrack: {
      roomId: 'horizon',
      title: 'Exploring the 2046 Regenerative City',
      durationLabel: '0:45',
      narration:
        'Explore six interactive districts of Horizon 2046: solar commons, sponge-city canopies, circular mobility hubs, and tactile civic quarters across alternative scenarios.',
    },
  },
  {
    id: 'future-twin',
    code: 'SIG A',
    route: '/future-twin',
    title: 'Future Twin — Simulator',
    subtitle: 'Interactive parameters, trade-offs & 2046 projections',
    wing: 'Simulation Observatory',
    image: '/images/horizon-2046-dome.jpg',
    group: 'signature',
    audioTrack: {
      roomId: 'future-twin',
      title: 'Comparing Alternative Futures',
      durationLabel: '0:38',
      narration:
        'Adjust renewable adoption, water circularity, urban greening, and mobility sliders to inspect systemic trade-offs while distinguishing illustrative models from validated science.',
    },
  },
  {
    id: 'time-capsule',
    code: 'SIG B',
    route: '/time-capsule',
    title: 'Time Capsule 2046',
    subtitle: 'Private & voluntarily shared letters to 2046',
    wing: 'Memory Vault',
    image: '/images/museum-entrance.jpg',
    group: 'signature',
    audioTrack: {
      roomId: 'time-capsule',
      title: 'Messages Across Twenty Years',
      durationLabel: '0:35',
      narration:
        'Seal a personal letter to humanity in 2046 privately under your anonymous passport, or share it voluntarily in the public vault.',
    },
  },
  {
    id: 'future-quest',
    code: 'SIG C',
    route: '/future-quest',
    title: 'Future Quest',
    subtitle: 'Thematic missions, scientific puzzles & XP',
    wing: 'Expedition Hub',
    image: '/images/museum-rotunda.jpg',
    group: 'signature',
    audioTrack: {
      roomId: 'future-quest',
      title: 'Curated Museum Missions',
      durationLabel: '0:35',
      narration:
        'Embark on cross-wing quests such as building the sustainable city of 2046, solving scientific puzzles, and earning XP for your Future Passport.',
    },
  },
  {
    id: 'constellation',
    code: 'SIG D',
    route: '/constellation',
    title: 'Knowledge Constellation',
    subtitle: 'Interactive network of innovations & concepts',
    wing: 'Synthesis Chamber',
    image: '/images/artifact-archive-press.jpg',
    group: 'signature',
    audioTrack: {
      roomId: 'constellation',
      title: 'Connecting Ideas Across Disciplines',
      durationLabel: '0:36',
      narration:
        'Navigate the constellation linking artificial intelligence, renewable cities, circular industry, biodiversity, and universal accessibility.',
    },
  },
  {
    id: 'eco-lab',
    code: 'SIG E',
    route: '/eco-lab',
    title: 'Eco Impact Lab',
    subtitle: 'Lifecycle analysis, reuse & material trade-offs',
    wing: 'Materials Observatory',
    image: '/images/artifact-sport-socks.jpg',
    group: 'signature',
    audioTrack: {
      roomId: 'eco-lab',
      title: 'Transparent Lifecycle Analysis',
      durationLabel: '0:36',
      narration:
        'Compare verified carbon and repairability records alongside clearly labeled illustrative lifecycle stage breakdowns.',
    },
  },
  {
    id: 'passport',
    code: 'PASSPORT',
    route: '/passport',
    title: 'Future Passport',
    subtitle: 'Personal identity, badges, commitments & export',
    wing: 'Archive & Exit Souvenir',
    image: '/images/museum-rotunda.jpg',
    group: 'core',
    audioTrack: {
      roomId: 'passport',
      title: 'Your Anonymous Future Heritage Pass',
      durationLabel: '0:38',
      narration:
        'Review your discovery timeline, earned badges, commitments, and export your Future Passport as a digital souvenir without storing personal identity data.',
    },
  },
]

interface MuseumExperienceContextValue {
  visitedRoomIds: string[]
  markRoomVisited: (roomId: string) => void
  savedArtifacts: SavedArtifact[]
  toggleSaveArtifact: (artifact: Omit<SavedArtifact, 'savedAt'>) => void
  isArtifactSaved: (id: string) => boolean
  floorPlanOpen: boolean
  setFloorPlanOpen: (open: boolean) => void
  bookGuideOpen: boolean
  setBookGuideOpen: (open: boolean) => void
  teleportTarget: string | null
  requestTeleport3D: (targetId: string | null) => void
  searchOpen: boolean
  setSearchOpen: (open: boolean) => void
  activeAudio: AudioTrack | null
  isSpeaking: boolean
  playAudio: (track: AudioTrack) => void
  stopAudio: () => void
  activeTourId: string | null
  setActiveTourId: (tourId: string | null) => void
  notifications: MuseumNotification[]
  pushNotification: (note: Omit<MuseumNotification, 'id'>) => void
  dismissNotification: (id: string) => void
}

const VISITED_KEY = 'humanity2046_visited_rooms'
const COLLECTION_KEY = 'humanity2046_personal_collection'

const MuseumExperienceContext = createContext<MuseumExperienceContextValue | null>(null)

export function MuseumExperienceProvider({ children }: { children: ReactNode }) {
  const [visitedRoomIds, setVisitedRoomIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(VISITED_KEY)
      return raw ? (JSON.parse(raw) as string[]) : ['entrance']
    } catch {
      return ['entrance']
    }
  })

  const [savedArtifacts, setSavedArtifacts] = useState<SavedArtifact[]>(() => {
    try {
      const raw = localStorage.getItem(COLLECTION_KEY)
      return raw ? (JSON.parse(raw) as SavedArtifact[]) : []
    } catch {
      return []
    }
  })

  const [floorPlanOpen, setFloorPlanOpen] = useState(false)
  const [bookGuideOpen, setBookGuideOpen] = useState(false)
  const [teleportTarget, setTeleportTarget] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [activeAudio, setActiveAudio] = useState<AudioTrack | null>(null)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [activeTourId, setActiveTourId] = useState<string | null>(null)
  const [notifications, setNotifications] = useState<MuseumNotification[]>([])

  const pushNotification = useCallback((note: Omit<MuseumNotification, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setNotifications((prev) => [{ ...note, id }, ...prev].slice(0, 3))
    window.setTimeout(() => {
      setNotifications((prev) => prev.filter((item) => item.id !== id))
    }, 4500)
  }, [])

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const markRoomVisited = useCallback((roomId: string) => {
    setVisitedRoomIds((prev) => {
      if (prev.includes(roomId)) return prev
      const next = [...prev, roomId]
      localStorage.setItem(VISITED_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  const toggleSaveArtifact = useCallback(
    (artifact: Omit<SavedArtifact, 'savedAt'>) => {
      setSavedArtifacts((prev) => {
        const exists = prev.some((item) => item.id === artifact.id)
        const next = exists
          ? prev.filter((item) => item.id !== artifact.id)
          : [{ ...artifact, savedAt: new Date().toISOString() }, ...prev]
        localStorage.setItem(COLLECTION_KEY, JSON.stringify(next))
        pushNotification({
          title: exists ? 'Removed from Collection' : 'Saved to Collection',
          detail: artifact.title,
          tone: exists ? 'gold' : 'emerald',
        })
        return next
      })
    },
    [pushNotification],
  )

  const isArtifactSaved = useCallback(
    (id: string) => savedArtifacts.some((item) => item.id === id),
    [savedArtifacts],
  )

  const stopAudio = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setIsSpeaking(false)
    setActiveAudio(null)
  }, [])

  const playAudio = useCallback((track: AudioTrack) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(track.narration)
      utterance.lang = 'en-US'
      utterance.rate = 0.98
      utterance.onend = () => setIsSpeaking(false)
      utterance.onerror = () => setIsSpeaking(false)
      setActiveAudio(track)
      setIsSpeaking(true)
      window.speechSynthesis.speak(utterance)
    } else {
      setActiveAudio(track)
      setIsSpeaking(true)
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      } else if (!inInput && !e.metaKey && !e.ctrlKey && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        setBookGuideOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  return (
    <MuseumExperienceContext.Provider
      value={{
        visitedRoomIds,
        markRoomVisited,
        savedArtifacts,
        toggleSaveArtifact,
        isArtifactSaved,
        floorPlanOpen,
        setFloorPlanOpen,
        bookGuideOpen,
        setBookGuideOpen,
        teleportTarget,
        requestTeleport3D: setTeleportTarget,
        searchOpen,
        setSearchOpen,
        activeAudio,
        isSpeaking,
        playAudio,
        stopAudio,
        activeTourId,
        setActiveTourId,
        notifications,
        pushNotification,
        dismissNotification,
      }}
    >
      {children}
    </MuseumExperienceContext.Provider>
  )
}

export function useMuseumExperience() {
  const ctx = useContext(MuseumExperienceContext)
  if (!ctx) throw new Error('useMuseumExperience must be used inside MuseumExperienceProvider')
  return ctx
}
