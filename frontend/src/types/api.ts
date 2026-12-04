export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface ApiErrorDetail {
  error_code: string
  message: string
  details?: unknown
  path?: string
}

export interface Category {
  id: number
  slug: string
  name: string
  description: string
  accent_color: string
}

export interface Exhibition {
  id: number
  slug: string
  title: string
  subtitle: string
  description: string
  curator_note: string
  location_wing: string
  year_start: number
  year_end: number
  sustainability_focus: string
  is_featured: boolean
  created_at?: string | null
}

export interface Innovation {
  id: number
  slug: string
  title: string
  summary: string
  impact_description: string
  ethical_considerations: string
  year_introduced: number
  year_horizon: number
  trl_level: number
  origin_region: string
  artifact_code: string
  exhibition_id: number
  category_id: number
  tags: string[]
  category_name?: string | null
  exhibition_title?: string | null
  created_at?: string | null
}

export interface ExhibitionDetail {
  exhibition: Exhibition
  innovations: Innovation[]
}

export interface TimelineEra {
  era_label: string
  year_start: number
  year_end: number
  innovations: Innovation[]
}

export interface SourceReference {
  title: string
  source_name: string
  source_reference: string
  source_url?: string | null
  relevance_score: number
}

export interface ImpactAIResponse {
  answer: string
  provider_mode: string
  model_used: string
  uncertainty_level: 'low' | 'medium' | 'high'
  uncertainty_explanation: string
  limitations: string[]
  sources: SourceReference[]
  actionable_recommendations: string[]
  simplified_summary?: string | null
  related_innovations?: {
    id: number
    slug: string
    title: string
    artifact_code: string
    category_name?: string | null
    year_horizon: number
  }[]
  recommended_exhibitions?: {
    id: number
    slug: string
    title: string
    subtitle: string
    location_wing: string
  }[]
}

export interface KnowledgeArticle {
  id: number
  slug: string
  title: string
  topic: string
  content: string
  source_name: string
  source_reference: string
  source_url?: string | null
  confidence_note: string
  keywords: string[]
  recommendations: string[]
}

export interface AIStatus {
  provider_mode: string
  model_name: string
  external_api_key_configured: boolean
  fallback_on_error: boolean
  knowledge_base_count: number
}

export interface DetectiveOptionPublic {
  option_id: string
  label: string
}

export interface DetectiveQuestionPublic {
  id: number
  slug: string
  title: string
  scenario_type: string
  difficulty?: string
  category?: string
  prompt_context: string
  media_excerpt: string
  question_text: string
  options: DetectiveOptionPublic[]
}

export interface DetectiveStats {
  total_sessions_completed: number
  average_accuracy_percentage: number
  dimension_averages: Record<string, number>
}

export interface StartedDetectiveSession {
  session_id: string
  status: string
  question_count: number
  questions: DetectiveQuestionPublic[]
  created_at?: string | null
}

export interface DetectiveAnswerRecord {
  question_id: number
  selected_option_id: string
  points_earned: number
  max_points: number
  dimension: string
  is_optimal_practice: boolean
  feedback: string
  answered_at?: string | null
}

export interface DetectiveEvaluation {
  total_score: number
  max_score: number
  accuracy_percentage: number
  critical_thinking_profile: string
  dimension_scores: Record<string, { earned: number; max: number }>
  reasoned_summary: string
  recommended_practices: string[]
  limitations_notice: string
}

export interface DetectiveAnswerOutcome {
  session_id: string
  answer_record: DetectiveAnswerRecord
  pedagogical_explanation: string
  verification_takeaway: string
  answered_count: number
  total_questions: number
  session_completed: boolean
  evaluation?: DetectiveEvaluation | null
}

export interface GameScore {
  id: number
  player_alias: string
  visitor_code?: string | null
  game_mode: string
  score: number
  barriers_broken: number
  duration_seconds: number
  accuracy_rate: number
  created_at?: string | null
}

export interface AchievementDefinition {
  id: number
  code: string
  title: string
  description: string
  module: string
  points_reward: number
  criteria_type: string
  criteria_threshold: number
  badge_icon: string
}

export interface UnlockedAchievement {
  achievement_code: string
  title: string
  description: string
  module: string
  points_reward: number
  badge_icon: string
  unlocked_at?: string | null
}

export interface SubmitGameScoreResponse {
  game_score: GameScore
  passport_points_awarded: number
  newly_unlocked_achievements: UnlockedAchievement[]
}

export type SportProductCategory = 'sports_socks' | 'gravel_bicycle'
export type SkillLevel = 'beginner' | 'intermediate' | 'advanced'

export interface SportProduct {
  id: number
  slug: string
  name: string
  category: SportProductCategory
  tagline: string
  description: string
  target_usages: string[]
  supported_skill_levels: string[]
  available_sizes: string[]
  size_guide: Record<string, string>
  materials: string[]
  price_eur: number
  budget_tier: string
  repairability_score: number
  repairability_notes: string
  replaceable_parts: string[]
  maintenance_guide: string[]
  second_life_options: string[]
  carbon_footprint_kg: number
  specs: Record<string, string>
}

export interface SportRecommendation {
  product: SportProduct
  match_score: number
  recommended_size: string
  size_guidance: string
  usage_reasoning: string
  skill_level_fit: string
  maintenance_advice: string[]
  repairability_summary: string
  second_life_advice: string[]
}

export interface SportRecommendationResponse {
  category: SportProductCategory
  recommendations: SportRecommendation[]
}

export type CommitmentStatus = 'pledged' | 'in_progress' | 'completed'

export interface PassportActivity {
  id: number
  activity_type: string
  module: string
  reference_id?: string | null
  title: string
  points_earned: number
  metadata: Record<string, string | number | boolean>
  completed_at?: string | null
}

export interface Commitment {
  id: number
  category: string
  title: string
  description: string
  target_horizon: string
  status: CommitmentStatus
  impact_points: number
  created_at?: string | null
  updated_at?: string | null
}

export interface VisitorPassport {
  visitor_code: string
  alias: string
  total_points: number
  rank_title: string
  progress_percentage: number
  modules_completed: string[]
  next_rank_title?: string | null
  points_to_next_rank: number
  created_at?: string | null
  last_active_at?: string | null
  activities: PassportActivity[]
  achievements: UnlockedAchievement[]
  commitments: Commitment[]
}

export interface CommitmentTemplate {
  code: string
  category: string
  title: string
  description: string
  suggested_horizon: string
  impact_points: number
}

export interface GlobalSearchResult {
  query: string
  exhibitions: Exhibition[]
  innovations: Innovation[]
  knowledge_articles: {
    id: number
    slug: string
    title: string
    topic: string
    source_reference: string
    relevance_score: number
  }[]
  sport_products: {
    id: number
    slug: string
    name: string
    category: string
    tagline: string
    repairability_score: number
  }[]
}

export interface ConstellationNode {
  id: string
  kind: 'category' | 'concept' | 'exhibition' | 'innovation'
  label: string
  subtitle: string
  domain: string
  color: string
  route: string
  year_horizon?: number
  trl_level?: number
  artifact_code?: string
  tags?: string[]
}

export interface ConstellationEdge {
  source: string
  target: string
  relation: string
}

export interface ConstellationGraph {
  nodes: ConstellationNode[]
  edges: ConstellationEdge[]
}

export interface EcoLabDataset {
  methodology_disclaimer: string
  products: {
    id: number
    slug: string
    name: string
    category: SportProductCategory
    verified_metrics: {
      carbon_footprint_kg: number
      repairability_score: number
      price_eur: number
      materials: string[]
      replaceable_parts_count: number
      data_quality: string
    }
    illustrative_lca_stages: {
      stage: string
      share_pct: number
      kg_co2e: number
      data_quality: string
    }[]
    repairability_notes: string
    second_life_options: string[]
    trade_offs: string
  }[]
  innovations: {
    id: number
    slug: string
    title: string
    artifact_code: string
    trl_level: number
    year_introduced: number
    year_horizon: number
    impact_description: string
    ethical_considerations: string
    category_name?: string | null
  }[]
}

export interface TwinParameters {
  renewable_energy_pct: number
  water_circularity_pct: number
  urban_green_pct: number
  sustainable_mobility_pct: number
  circular_economy_pct: number
}

export interface TwinMetrics {
  environmental_indicators: {
    co2_reduction_pct: number
    urban_heat_delta_c: number
    water_stress_index: number
    biodiversity_index: number
  }
  social_indicators: {
    social_equity_score: number
    jobs_transition_index: number
    horizon_2046_resilience_score: number
  }
  consequences: {
    type: string
    title: string
    detail: string
  }[]
  epistemic_notice: {
    classification: string
    validated_science_anchor: string
    simulation_caveat: string
  }
}

export interface TwinPreset {
  slug: string
  name: string
  badge: string
  description: string
  parameters: TwinParameters
  metrics: TwinMetrics
}

export interface SavedTwinScenario {
  id: number
  name: string
  parameters: TwinParameters
  metrics: TwinMetrics
  created_at: string
}

export interface TimeCapsule {
  id: number
  author_alias: string
  category: string
  title: string
  message: string
  target_year: number
  is_public: boolean
  resonances_count: number
  created_at: string
  is_owner?: boolean
}

export interface QuestMission {
  slug: string
  title: string
  theme: string
  difficulty: string
  xp_reward: number
  badge_title: string
  summary: string
  steps: {
    id: string
    title: string
    module_route: string
    hint: string
  }[]
  puzzle: {
    prompt: string
    options: { id: string; label: string }[]
  }
  progress: {
    completed_step_ids: string[]
    puzzle_solved: boolean
    xp_earned: number
    completed: boolean
    completed_at?: string | null
  }
}
