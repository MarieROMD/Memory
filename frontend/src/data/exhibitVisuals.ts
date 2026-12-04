export interface ImageHotspot {
  id: string
  xPercent: number
  yPercent: number
  title: string
  detail: string
}

export interface CategoryVisualConfig {
  image: string
  caption: string
  hotspots: ImageHotspot[]
}

export const CATEGORY_VISUALS: Record<string, CategoryVisualConfig> = {
  'ecological-transition': {
    image: '/images/horizon-2046-dome.jpg',
    caption: 'Maquette architecturale de transition écologique & boucles locales (2026–2046)',
    hotspots: [
      {
        id: 'eco-1',
        xPercent: 28,
        yPercent: 48,
        title: 'Corridors perméables & pistes Gravel',
        detail: 'Revêtements minéraux drainants qui abaissent la chaleur urbaine estivale de 4,5 °C.',
      },
      {
        id: 'eco-2',
        xPercent: 66,
        yPercent: 40,
        title: 'Toitures végétalisées & solaire coopératif',
        detail: 'Micro-réseaux thermiques de quartier partagés démocratiquement (1 foyer = 1 voix).',
      },
    ],
  },
  'responsible-ai': {
    image: '/images/artifact-archive-press.jpg',
    caption: 'Cabinet de provenance documentaire & d’audit frugal de l’information',
    hotspots: [
      {
        id: 'ai-1',
        xPercent: 44,
        yPercent: 56,
        title: 'Loupe de vérification des sources primaires',
        detail: 'Tracer chaque affirmation jusqu’au jeu de données original plutôt qu’à un score opaque.',
      },
      {
        id: 'ai-2',
        xPercent: 72,
        yPercent: 48,
        title: 'Registre de provenance cryptographique (C2PA)',
        detail: 'Authentifie la chaîne de signature et l’historique d’édition des documents publics.',
      },
    ],
  },
  'circular-mobility': {
    image: '/images/artifact-gravel-bike.jpg',
    caption: 'Prototype Gravel 2046 en acier chromoly — standard ouvert & réparabilité 9,4/10',
    hotspots: [
      {
        id: 'mob-1',
        xPercent: 52,
        yPercent: 64,
        title: 'Boîtier fileté BSA & transmission mécanique',
        detail: 'Pièces universelles démontables dans n’importe quel atelier vélo de quartier.',
      },
      {
        id: 'mob-2',
        xPercent: 25,
        yPercent: 58,
        title: 'Freins à disque mécaniques 160 mm',
        detail: 'Câbles externes faciles à purger et remplacer sans outillage propriétaire.',
      },
    ],
  },
  'inclusive-society': {
    image: '/images/museum-rotunda.jpg',
    caption: 'Architecture universelle sans barrières physiques, sensorielles ou numériques',
    hotspots: [
      {
        id: 'inc-1',
        xPercent: 34,
        yPercent: 66,
        title: 'Cheminement continu de plain-pied',
        detail: 'Signalétique tactile au sol et acoustique passive respectant la vie privée.',
      },
      {
        id: 'inc-2',
        xPercent: 56,
        yPercent: 32,
        title: 'Éclairage naturel diffus sans éblouissement',
        detail: 'Conçu pour le confort visuel et neurodivergent de tous les publics.',
      },
    ],
  },
  'resilient-health': {
    image: '/images/artifact-sport-socks.jpg',
    caption: 'Textiles techniques biosourcés, soins préventifs & matières réparables',
    hotspots: [
      {
        id: 'hlth-1',
        xPercent: 36,
        yPercent: 52,
        title: 'Fibres mérinos recyclées sans microplastiques',
        detail: 'Tricotage renforcé au talon et aux orteils réduisant les ampoules et l’usure.',
      },
      {
        id: 'hlth-2',
        xPercent: 68,
        yPercent: 58,
        title: 'Champignon de reprisage en bois tourné',
        detail: 'Un geste simple de réparation textile multiplie par 3 la durée de vie de la paire.',
      },
    ],
  },
}

export const GRAVEL_BIKE_HOTSPOTS: ImageHotspot[] = [
  {
    id: 'gb-frame',
    xPercent: 48,
    yPercent: 44,
    title: 'Cadre Acier 4130 Chromoly Recyclé',
    detail: 'Réparable par soudure, garanti des décennies et 100 % recyclable en fin de vie.',
  },
  {
    id: 'gb-drivetrain',
    xPercent: 54,
    yPercent: 68,
    title: 'Boîtier BSA & Patte UDH Standardisée',
    detail: 'Aucune pièce captive : les roulements et la patte de dérailleur sont universels.',
  },
  {
    id: 'gb-cockpit',
    xPercent: 69,
    yPercent: 32,
    title: 'Guidoline Liège Naturel & Routage Externe',
    detail: 'Changement de câbles rapide en voyage ou en atelier participatif.',
  },
  {
    id: 'gb-wheel',
    xPercent: 24,
    yPercent: 64,
    title: 'Roues 32 rayons & Pneus Gravel 45 mm',
    detail: 'Tension de rayons facile à dévoiler ; confort sur chemins mixtes et bitume.',
  },
]

export const SOCKS_HOTSPOTS: ImageHotspot[] = [
  {
    id: 'sk-heel',
    xPercent: 35,
    yPercent: 55,
    title: 'Talon & Pointe Reprisables',
    detail: 'Tissage contrasté livré avec fil de réparation pour prolonger la durée de vie de 2+ saisons.',
  },
  {
    id: 'sk-fiber',
    xPercent: 60,
    yPercent: 45,
    title: 'Laine Mérinos Recyclée + Polyamide Biosourcé',
    detail: 'Thermorégulation de -5 °C à 24 °C sans relargage de microfibres vierges.',
  },
  {
    id: 'sk-darn',
    xPercent: 72,
    yPercent: 62,
    title: 'Outil de Reprisage & Seconde Vie',
    detail: 'Réparation domestique puis collecte en filière d’isolant textile recyclé.',
  },
]

export function getVisualForInnovation(slug: string, categoryName?: string | null): CategoryVisualConfig {
  const s = slug.toLowerCase()
  const c = (categoryName || '').toLowerCase()
  if (s.includes('gravel') || c.includes('mobility')) return CATEGORY_VISUALS['circular-mobility']
  if (s.includes('textile') || s.includes('bionic') || c.includes('health')) return CATEGORY_VISUALS['resilient-health']
  if (s.includes('provenance') || s.includes('copilot') || c.includes('responsible')) return CATEGORY_VISUALS['responsible-ai']
  if (s.includes('tactile') || c.includes('inclusive')) return CATEGORY_VISUALS['inclusive-society']
  if (s.includes('repair') || s.includes('thermal') || s.includes('sponge')) return CATEGORY_VISUALS['ecological-transition']
  return {
    image: '/images/gallery-exhibits.jpg',
    caption: 'Vitrine d’exposition — Collection permanente HUMANITY 2046',
    hotspots: CATEGORY_VISUALS['responsible-ai'].hotspots,
  }
}
