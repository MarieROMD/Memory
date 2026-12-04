"""DTOs for Human or AI? detective session use cases."""

from dataclasses import dataclass

from app.domain.entities.detective import (
    DetectiveAnswerRecord,
    DetectiveEvaluation,
    DetectiveQuestion,
    DetectiveSession,
)


@dataclass(slots=True)
class StartDetectiveSessionDTO:
    """Request to launch an interactive 5-8 question critical-thinking session."""

    question_count: int = 6
    visitor_code: str | None = None
    difficulty: str | None = None
    category: str | None = None


@dataclass(slots=True)
class StartedDetectiveSessionDTO:
    """Newly created session paired with its ordered questions."""

    session: DetectiveSession
    questions: list[DetectiveQuestion]


@dataclass(slots=True)
class SubmitDetectiveAnswerDTO:
    """Single answer submission for a question in an active session."""

    session_id: str
    question_id: int
    selected_option_id: str


@dataclass(slots=True)
class DetectiveAnswerOutcomeDTO:
    """Immediate pedagogical feedback after answering one question."""

    session_id: str
    answer_record: DetectiveAnswerRecord
    pedagogical_explanation: str
    verification_takeaway: str
    answered_count: int
    total_questions: int
    session_completed: bool
    evaluation: DetectiveEvaluation | None = None
