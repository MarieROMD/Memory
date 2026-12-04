"""Human or AI? domain entities evaluating critical-thinking and verification habits."""

from dataclasses import dataclass, field
from datetime import datetime
from enum import StrEnum


class SessionStatus(StrEnum):
    """Lifecycle status of an interactive verification session."""

    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


@dataclass(slots=True)
class DetectiveOption:
    """Single answer option representing a verification strategy or reaction."""

    option_id: str
    label: str
    verification_habit: str
    points: int
    dimension: str
    feedback: str


@dataclass(slots=True)
class DetectiveQuestion:
    """Interactive scenario testing critical thinking and verification practices."""

    id: int | None
    slug: str
    title: str
    scenario_type: str
    prompt_context: str
    media_excerpt: str
    question_text: str
    options: list[DetectiveOption]
    best_option_id: str
    pedagogical_explanation: str
    verification_takeaway: str
    difficulty: str = "intermediate"
    category: str = "media_provenance"


@dataclass(slots=True)
class DetectiveAnswerRecord:
    """Recorded visitor answer for one question inside a session."""

    question_id: int
    selected_option_id: str
    points_earned: int
    max_points: int
    dimension: str
    is_optimal_practice: bool
    feedback: str
    answered_at: datetime | None = None


@dataclass(slots=True)
class DetectiveEvaluation:
    """Reasoned assessment of critical-thinking habits (never claims AI detection)."""

    total_score: int
    max_score: int
    accuracy_percentage: float
    critical_thinking_profile: str
    dimension_scores: dict[str, dict[str, int]]
    reasoned_summary: str
    recommended_practices: list[str]
    limitations_notice: str


@dataclass(slots=True)
class DetectiveSession:
    """Interactive 5-8 question critical-thinking session."""

    id: str
    visitor_code: str | None
    question_ids: list[int]
    status: SessionStatus = SessionStatus.IN_PROGRESS
    answers: list[DetectiveAnswerRecord] = field(default_factory=list)
    evaluation: DetectiveEvaluation | None = None
    created_at: datetime | None = None
    completed_at: datetime | None = None
