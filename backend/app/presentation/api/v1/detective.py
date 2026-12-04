"""Human or AI? REST endpoints for interactive 5–8 question verification sessions."""

from fastapi import APIRouter, Depends, status

from app.application.dto.detective import (
    StartDetectiveSessionDTO,
    SubmitDetectiveAnswerDTO,
)
from app.application.use_cases.detective import DetectiveUseCases
from app.domain.entities.detective import DetectiveEvaluation, DetectiveQuestion
from app.presentation.dependencies import get_detective_use_cases
from app.presentation.schemas.detective import (
    DetectiveAnswerOutcomeResponse,
    DetectiveAnswerRecordSchema,
    DetectiveEvaluationSchema,
    DetectiveOptionPublicSchema,
    DetectiveQuestionPublicSchema,
    DetectiveSessionDetailResponse,
    StartDetectiveSessionRequest,
    StartedDetectiveSessionResponse,
    SubmitDetectiveAnswerRequest,
)

router = APIRouter(prefix="/detective", tags=["Human or AI?"])


def _to_public_question(question: DetectiveQuestion) -> DetectiveQuestionPublicSchema:
    return DetectiveQuestionPublicSchema(
        id=question.id or 0,
        slug=question.slug,
        title=question.title,
        scenario_type=question.scenario_type,
        difficulty=question.difficulty,
        category=question.category,
        prompt_context=question.prompt_context,
        media_excerpt=question.media_excerpt,
        question_text=question.question_text,
        options=[
            DetectiveOptionPublicSchema(option_id=opt.option_id, label=opt.label)
            for opt in question.options
        ],
    )


def _to_evaluation_schema(evaluation: DetectiveEvaluation | None) -> DetectiveEvaluationSchema | None:
    if evaluation is None:
        return None
    return DetectiveEvaluationSchema(
        total_score=evaluation.total_score,
        max_score=evaluation.max_score,
        accuracy_percentage=evaluation.accuracy_percentage,
        critical_thinking_profile=evaluation.critical_thinking_profile,
        dimension_scores=evaluation.dimension_scores,
        reasoned_summary=evaluation.reasoned_summary,
        recommended_practices=evaluation.recommended_practices,
        limitations_notice=evaluation.limitations_notice,
    )


@router.get(
    "/questions",
    response_model=list[DetectiveQuestionPublicSchema],
    summary="List available Human or AI? verification scenarios (without answer keys)",
)
def list_questions(
    use_cases: DetectiveUseCases = Depends(get_detective_use_cases),
) -> list[DetectiveQuestionPublicSchema]:
    return [_to_public_question(q) for q in use_cases.list_questions_preview()]


@router.get(
    "/stats",
    summary="Get aggregated Human or AI? educational verification statistics",
)
def get_detective_stats(
    use_cases: DetectiveUseCases = Depends(get_detective_use_cases),
) -> dict:
    return use_cases.get_educational_stats()


@router.post(
    "/sessions",
    response_model=StartedDetectiveSessionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Start a 5–8 question Human or AI? critical-thinking session",
)
def start_session(
    payload: StartDetectiveSessionRequest,
    use_cases: DetectiveUseCases = Depends(get_detective_use_cases),
) -> StartedDetectiveSessionResponse:
    started = use_cases.start_session(
        StartDetectiveSessionDTO(
            question_count=payload.question_count,
            visitor_code=payload.visitor_code,
            difficulty=payload.difficulty,
            category=payload.category,
        )
    )
    return StartedDetectiveSessionResponse(
        session_id=started.session.id,
        status=started.session.status.value,
        question_count=len(started.questions),
        questions=[_to_public_question(q) for q in started.questions],
        created_at=started.session.created_at,
    )


@router.get(
    "/sessions/{session_id}",
    response_model=DetectiveSessionDetailResponse,
    summary="Inspect a detective session, submitted answers, and final evaluation",
)
def get_session(
    session_id: str,
    use_cases: DetectiveUseCases = Depends(get_detective_use_cases),
) -> DetectiveSessionDetailResponse:
    session, questions = use_cases.get_session(session_id)
    return DetectiveSessionDetailResponse(
        session_id=session.id,
        visitor_code=session.visitor_code,
        status=session.status.value,
        question_ids=session.question_ids,
        questions=[_to_public_question(q) for q in questions],
        answers=[
            DetectiveAnswerRecordSchema(
                question_id=a.question_id,
                selected_option_id=a.selected_option_id,
                points_earned=a.points_earned,
                max_points=a.max_points,
                dimension=a.dimension,
                is_optimal_practice=a.is_optimal_practice,
                feedback=a.feedback,
                answered_at=a.answered_at,
            )
            for a in session.answers
        ],
        evaluation=_to_evaluation_schema(session.evaluation),
        created_at=session.created_at,
        completed_at=session.completed_at,
    )


@router.post(
    "/sessions/{session_id}/answers",
    response_model=DetectiveAnswerOutcomeResponse,
    summary="Submit an answer for a question in an active session",
)
def submit_answer(
    session_id: str,
    payload: SubmitDetectiveAnswerRequest,
    use_cases: DetectiveUseCases = Depends(get_detective_use_cases),
) -> DetectiveAnswerOutcomeResponse:
    outcome = use_cases.submit_answer(
        SubmitDetectiveAnswerDTO(
            session_id=session_id,
            question_id=payload.question_id,
            selected_option_id=payload.selected_option_id,
        )
    )
    rec = outcome.answer_record
    return DetectiveAnswerOutcomeResponse(
        session_id=outcome.session_id,
        answer_record=DetectiveAnswerRecordSchema(
            question_id=rec.question_id,
            selected_option_id=rec.selected_option_id,
            points_earned=rec.points_earned,
            max_points=rec.max_points,
            dimension=rec.dimension,
            is_optimal_practice=rec.is_optimal_practice,
            feedback=rec.feedback,
            answered_at=rec.answered_at,
        ),
        pedagogical_explanation=outcome.pedagogical_explanation,
        verification_takeaway=outcome.verification_takeaway,
        answered_count=outcome.answered_count,
        total_questions=outcome.total_questions,
        session_completed=outcome.session_completed,
        evaluation=_to_evaluation_schema(outcome.evaluation),
    )
