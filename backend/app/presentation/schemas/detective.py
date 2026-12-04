"""Pydantic v2 schemas for Human or AI? critical-thinking sessions."""

from datetime import datetime

from pydantic import BaseModel, Field


class StartDetectiveSessionRequest(BaseModel):
    question_count: int = Field(default=6, ge=5, le=8)
    visitor_code: str | None = Field(default=None, max_length=40)
    difficulty: str | None = Field(default=None, max_length=30)
    category: str | None = Field(default=None, max_length=60)


class DetectiveOptionPublicSchema(BaseModel):
    option_id: str
    label: str


class DetectiveQuestionPublicSchema(BaseModel):
    id: int
    slug: str
    title: str
    scenario_type: str
    difficulty: str = "intermediate"
    category: str = "media_provenance"
    prompt_context: str
    media_excerpt: str
    question_text: str
    options: list[DetectiveOptionPublicSchema]


class StartedDetectiveSessionResponse(BaseModel):
    session_id: str
    status: str
    question_count: int
    questions: list[DetectiveQuestionPublicSchema]
    created_at: datetime | None = None


class SubmitDetectiveAnswerRequest(BaseModel):
    question_id: int = Field(ge=1)
    selected_option_id: str = Field(..., min_length=1, max_length=20)


class DetectiveAnswerRecordSchema(BaseModel):
    question_id: int
    selected_option_id: str
    points_earned: int
    max_points: int
    dimension: str
    is_optimal_practice: bool
    feedback: str
    answered_at: datetime | None = None


class DetectiveEvaluationSchema(BaseModel):
    total_score: int
    max_score: int
    accuracy_percentage: float
    critical_thinking_profile: str
    dimension_scores: dict[str, dict[str, int]]
    reasoned_summary: str
    recommended_practices: list[str]
    limitations_notice: str


class DetectiveAnswerOutcomeResponse(BaseModel):
    session_id: str
    answer_record: DetectiveAnswerRecordSchema
    pedagogical_explanation: str
    verification_takeaway: str
    answered_count: int
    total_questions: int
    session_completed: bool
    evaluation: DetectiveEvaluationSchema | None = None


class DetectiveSessionDetailResponse(BaseModel):
    session_id: str
    visitor_code: str | None = None
    status: str
    question_ids: list[int]
    questions: list[DetectiveQuestionPublicSchema]
    answers: list[DetectiveAnswerRecordSchema]
    evaluation: DetectiveEvaluationSchema | None = None
    created_at: datetime | None = None
    completed_at: datetime | None = None
