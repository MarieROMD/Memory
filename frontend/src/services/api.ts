import type {
  AIStatus,
  AchievementDefinition,
  ApiErrorDetail,
  Category,
  CommitmentStatus,
  CommitmentTemplate,
  ConstellationGraph,
  DetectiveAnswerOutcome,
  DetectiveQuestionPublic,
  DetectiveStats,
  EcoLabDataset,
  Exhibition,
  ExhibitionDetail,
  GameScore,
  GlobalSearchResult,
  ImpactAIResponse,
  Innovation,
  KnowledgeArticle,
  PaginatedResponse,
  QuestMission,
  SavedTwinScenario,
  SkillLevel,
  SportProduct,
  SportProductCategory,
  SportRecommendationResponse,
  StartedDetectiveSession,
  SubmitGameScoreResponse,
  TimeCapsule,
  TimelineEra,
  TwinMetrics,
  TwinParameters,
  TwinPreset,
  UnlockedAchievement,
  VisitorPassport,
} from '../types/api'

const API_BASE =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || 'http://127.0.0.1:8000/api/v1'

export class ApiClientError extends Error {
  status: number
  errorCode: string

  constructor(message: string, status: number, errorCode = 'api_error') {
    super(message)
    this.name = 'ApiClientError'
    this.status = status
    this.errorCode = errorCode
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  })

  if (!response.ok) {
    let message = `HTTP ${response.status}`
    let code = 'http_error'
    try {
      const errBody = (await response.json()) as ApiErrorDetail
      if (errBody.message) message = errBody.message
      if (errBody.error_code) code = errBody.error_code
    } catch {
      // ignore non-JSON body
    }
    throw new ApiClientError(message, response.status, code)
  }

  return (await response.json()) as T
}

export const museumApi = {
  health: () => request<{ status: string; database: string; version: string }>('/health'),

  // Digital Museum
  getCategories: () => request<Category[]>('/museum/categories'),
  getExhibitions: (params?: { featured?: boolean; search?: string; page?: number; page_size?: number }) => {
    const qs = new URLSearchParams()
    if (params?.featured !== undefined) qs.set('featured', String(params.featured))
    if (params?.search) qs.set('search', params.search)
    if (params?.page) qs.set('page', String(params.page))
    if (params?.page_size) qs.set('page_size', String(params.page_size))
    const query = qs.toString()
    return request<PaginatedResponse<Exhibition>>(`/museum/exhibitions${query ? `?${query}` : ''}`)
  },
  getExhibitionDetail: (id: number) => request<ExhibitionDetail>(`/museum/exhibitions/${id}`),
  getInnovations: (params?: {
    category_slug?: string
    exhibition_id?: number
    min_year?: number
    max_year?: number
    trl_min?: number
    search?: string
    page?: number
    page_size?: number
  }) => {
    const qs = new URLSearchParams()
    if (params?.category_slug) qs.set('category_slug', params.category_slug)
    if (params?.exhibition_id) qs.set('exhibition_id', String(params.exhibition_id))
    if (params?.min_year) qs.set('min_year', String(params.min_year))
    if (params?.max_year) qs.set('max_year', String(params.max_year))
    if (params?.trl_min) qs.set('trl_min', String(params.trl_min))
    if (params?.search) qs.set('search', params.search)
    if (params?.page) qs.set('page', String(params.page))
    if (params?.page_size) qs.set('page_size', String(params.page_size))
    const query = qs.toString()
    return request<PaginatedResponse<Innovation>>(`/museum/innovations${query ? `?${query}` : ''}`)
  },
  getTimeline: (params?: { category_slug?: string; exhibition_id?: number }) => {
    const qs = new URLSearchParams()
    if (params?.category_slug) qs.set('category_slug', params.category_slug)
    if (params?.exhibition_id) qs.set('exhibition_id', String(params.exhibition_id))
    const query = qs.toString()
    return request<TimelineEra[]>(`/museum/timeline${query ? `?${query}` : ''}`)
  },

  // IMPACT AI
  getAIStatus: () => request<AIStatus>('/impact-ai/status'),
  getKnowledgeBase: (topic?: string) => {
    const qs = topic ? `?topic=${encodeURIComponent(topic)}` : ''
    return request<PaginatedResponse<KnowledgeArticle>>(`/impact-ai/knowledge-base${qs}`)
  },
  askImpactAI: (payload: {
    question: string
    topic_filter?: string
    visitor_code?: string | null
    mode?: 'standard' | 'simplified' | 'comparison'
    compare_topic?: string
    conversation_history?: { role: 'user' | 'assistant'; content: string }[]
  }) =>
    request<ImpactAIResponse>('/impact-ai/ask', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Global Search, Constellation & Eco Lab
  globalSearch: (q: string) =>
    request<GlobalSearchResult>(`/museum/search?q=${encodeURIComponent(q)}`),
  getConstellation: () => request<ConstellationGraph>('/museum/constellation'),
  getEcoLab: () => request<EcoLabDataset>('/museum/eco-lab'),

  // Human or AI?
  listDetectiveQuestions: () => request<DetectiveQuestionPublic[]>('/detective/questions'),
  getDetectiveStats: () => request<DetectiveStats>('/detective/stats'),
  startDetectiveSession: (payload: {
    question_count: number
    visitor_code?: string | null
    difficulty?: string | null
    category?: string | null
  }) =>
    request<StartedDetectiveSession>('/detective/sessions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  submitDetectiveAnswer: (
    sessionId: string,
    payload: { question_id: number; selected_option_id: string },
  ) =>
    request<DetectiveAnswerOutcome>(`/detective/sessions/${sessionId}/answers`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Break the Barriers
  submitBarriersScore: (payload: {
    player_alias: string
    game_mode: string
    score: number
    barriers_broken: number
    duration_seconds: number
    accuracy_rate: number
    visitor_code?: string | null
  }) =>
    request<SubmitGameScoreResponse>('/barriers/scores', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getLeaderboard: (params?: { game_mode?: string; page?: number; page_size?: number }) => {
    const qs = new URLSearchParams()
    if (params?.game_mode) qs.set('game_mode', params.game_mode)
    if (params?.page) qs.set('page', String(params.page))
    if (params?.page_size) qs.set('page_size', String(params.page_size))
    const query = qs.toString()
    return request<PaginatedResponse<GameScore>>(`/barriers/leaderboard${query ? `?${query}` : ''}`)
  },
  getAchievements: () => request<AchievementDefinition[]>('/barriers/achievements'),

  // Smart Sport Advisor
  getSportProducts: (category?: SportProductCategory) => {
    const qs = category ? `?category=${encodeURIComponent(category)}` : ''
    return request<PaginatedResponse<SportProduct>>(`/sport-advisor/products${qs}`)
  },
  recommendSport: (payload: {
    category: SportProductCategory
    usage: string
    skill_level: SkillLevel
    size: string
    rider_height_cm?: number | null
    budget_tier?: 'accessible' | 'mid_range' | 'performance' | null
    priority: 'durability' | 'repairability' | 'low_carbon'
    limit?: number
    visitor_code?: string | null
  }) =>
    request<SportRecommendationResponse>('/sport-advisor/recommendations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Future Passport
  getCommitmentTemplates: () => request<CommitmentTemplate[]>('/passport/commitments/templates'),
  createVisitor: (alias: string) =>
    request<VisitorPassport>('/passport/visitors', {
      method: 'POST',
      body: JSON.stringify({ alias }),
    }),
  getVisitor: (visitorCode: string) => request<VisitorPassport>(`/passport/visitors/${visitorCode}`),
  recordActivity: (
    visitorCode: string,
    payload: {
      activity_type: string
      module: string
      title: string
      reference_id?: string | null
      points_earned?: number
    },
  ) =>
    request<{ passport: VisitorPassport; newly_unlocked_achievements: UnlockedAchievement[] }>(
      `/passport/visitors/${visitorCode}/activities`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),
  createCommitment: (
    visitorCode: string,
    payload: {
      category: string
      title: string
      description: string
      target_horizon: string
      impact_points?: number
    },
  ) =>
    request<{ passport: VisitorPassport; newly_unlocked_achievements: UnlockedAchievement[] }>(
      `/passport/visitors/${visitorCode}/commitments`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),
  updateCommitmentStatus: (visitorCode: string, commitmentId: number, status: CommitmentStatus) =>
    request<{ passport: VisitorPassport; newly_unlocked_achievements: UnlockedAchievement[] }>(
      `/passport/visitors/${visitorCode}/commitments/${commitmentId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
    ),

  // Future Twin Simulator
  getTwinPresets: () => request<{ presets: TwinPreset[] }>('/future-twin/presets'),
  simulateTwin: (params: TwinParameters) =>
    request<{ parameters: TwinParameters; metrics: TwinMetrics }>('/future-twin/simulate', {
      method: 'POST',
      body: JSON.stringify(params),
    }),
  listTwinScenarios: (visitorCode?: string | null) => {
    const qs = visitorCode ? `?visitor_code=${encodeURIComponent(visitorCode)}` : ''
    return request<SavedTwinScenario[]>(`/future-twin/scenarios${qs}`)
  },
  saveTwinScenario: (payload: { name: string; parameters: TwinParameters; visitor_code?: string | null }) =>
    request<SavedTwinScenario>('/future-twin/scenarios', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Time Capsule 2046
  getPublicCapsules: (params?: { category?: string; page?: number; page_size?: number }) => {
    const qs = new URLSearchParams()
    if (params?.category) qs.set('category', params.category)
    if (params?.page) qs.set('page', String(params.page))
    if (params?.page_size) qs.set('page_size', String(params.page_size))
    const query = qs.toString()
    return request<PaginatedResponse<TimeCapsule>>(`/time-capsules/public${query ? `?${query}` : ''}`)
  },
  getMyCapsules: (visitorCode: string) =>
    request<TimeCapsule[]>(`/time-capsules/mine?visitor_code=${encodeURIComponent(visitorCode)}`),
  createTimeCapsule: (payload: {
    title: string
    message: string
    category: string
    author_alias: string
    is_public: boolean
    consent_public_share: boolean
    visitor_code?: string | null
  }) =>
    request<TimeCapsule>('/time-capsules', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  resonateCapsule: (capsuleId: number) =>
    request<TimeCapsule>(`/time-capsules/${capsuleId}/resonate`, { method: 'POST' }),
  deleteCapsule: (capsuleId: number, visitorCode: string) =>
    request<{ deleted: boolean; id: number }>(
      `/time-capsules/${capsuleId}?visitor_code=${encodeURIComponent(visitorCode)}`,
      { method: 'DELETE' },
    ),

  // Future Quest
  getQuestMissions: (visitorCode?: string | null) => {
    const qs = visitorCode ? `?visitor_code=${encodeURIComponent(visitorCode)}` : ''
    return request<{ missions: QuestMission[]; total_quest_xp: number }>(`/quests/missions${qs}`)
  },
  updateQuestProgress: (
    missionSlug: string,
    payload: { visitor_code: string; complete_step_id?: string; puzzle_option_id?: string },
  ) =>
    request<{
      mission_slug: string
      completed_step_ids: string[]
      puzzle_solved: boolean
      puzzle_correct: boolean | null
      puzzle_feedback: string | null
      xp_earned: number
      xp_delta: number
      completed: boolean
    }>(`/quests/missions/${missionSlug}/progress`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
}
