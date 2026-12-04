"""Use cases for Human or AI? critical-thinking and verification sessions."""

from datetime import UTC, datetime
import random
import uuid

from app.application.dto.detective import (
    DetectiveAnswerOutcomeDTO,
    StartDetectiveSessionDTO,
    StartedDetectiveSessionDTO,
    SubmitDetectiveAnswerDTO,
)
from app.application.dto.passport import RecordActivityDTO
from app.application.use_cases.passport import PassportUseCases
from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.domain.entities.detective import DetectiveQuestion, DetectiveSession, SessionStatus
from app.domain.repositories.detective_repository import DetectiveRepository
from app.domain.services.detective_evaluator import DetectiveEvaluator


class DetectiveUseCases:
    """Manages 5-8 question Human or AI? critical-thinking sessions."""

    def __init__(
        self,
        detective_repo: DetectiveRepository,
        passport_use_cases: PassportUseCases | None = None,
    ) -> None:
        self._detective_repo = detective_repo
        self._passport_use_cases = passport_use_cases

    def list_questions_preview(self) -> list[DetectiveQuestion]:
        """Return available detective scenarios (presentation layer strips answer keys)."""
        return self._detective_repo.list_questions()

    def get_educational_stats(self) -> dict:
        """Return aggregated educational statistics from completed sessions."""
        return self._detective_repo.get_educational_stats()

    def start_session(self, dto: StartDetectiveSessionDTO) -> StartedDetectiveSessionDTO:
        """Start an interactive 5-8 question verification session."""
        try:
            DetectiveEvaluator.validate_question_count(dto.question_count)
        except ValueError as exc:
            raise ValidationError(str(exc)) from exc

        if dto.visitor_code and self._passport_use_cases is not None:
            # Verify visitor exists up front for clear error feedback.
            self._passport_use_cases.get_passport_summary(dto.visitor_code)

        all_questions = self._detective_repo.list_questions()
        if len(all_questions) < dto.question_count:
            raise ValidationError(
                f"Not enough questions seeded ({len(all_questions)}) for requested count {dto.question_count}."
            )

        matching = [
            q
            for q in all_questions
            if (not dto.difficulty or q.difficulty == dto.difficulty)
            and (not dto.category or q.category == dto.category)
        ]
        if len(matching) >= dto.question_count:
            selected = random.sample(matching, k=dto.question_count)
        else:
            remaining_pool = [q for q in all_questions if q not in matching]
            needed = dto.question_count - len(matching)
            selected = list(matching) + random.sample(remaining_pool, k=needed)
            random.shuffle(selected)

        session = DetectiveSession(
            id=str(uuid.uuid4()),
            visitor_code=dto.visitor_code,
            question_ids=[q.id for q in selected if q.id is not None],
            status=SessionStatus.IN_PROGRESS,
            answers=[],
            evaluation=None,
            created_at=datetime.now(UTC),
        )
        created = self._detective_repo.create_session(session)
        return StartedDetectiveSessionDTO(session=created, questions=selected)

    def get_session(self, session_id: str) -> tuple[DetectiveSession, list[DetectiveQuestion]]:
        """Retrieve an existing session and its ordered questions."""
        session = self._detective_repo.get_session(session_id)
        if session is None:
            raise NotFoundError(f"Detective session '{session_id}' was not found.")
        questions = self._detective_repo.get_questions_by_ids(session.question_ids)
        return session, questions

    def submit_answer(self, dto: SubmitDetectiveAnswerDTO) -> DetectiveAnswerOutcomeDTO:
        """Record an answer, return immediate feedback, and finalize when complete."""
        session = self._detective_repo.get_session(dto.session_id)
        if session is None:
            raise NotFoundError(f"Detective session '{dto.session_id}' was not found.")
        if session.status == SessionStatus.COMPLETED:
            raise ConflictError("This detective session has already been completed.")
        if dto.question_id not in session.question_ids:
            raise ValidationError(
                f"Question {dto.question_id} does not belong to session '{dto.session_id}'."
            )
        if any(ans.question_id == dto.question_id for ans in session.answers):
            raise ConflictError(f"Question {dto.question_id} has already been answered in this session.")

        questions = self._detective_repo.get_questions_by_ids(session.question_ids)
        question_map = {q.id: q for q in questions}
        question = question_map.get(dto.question_id)
        if question is None:
            raise NotFoundError(f"Question {dto.question_id} was not found.")

        try:
            answer_record = DetectiveEvaluator.score_answer(question, dto.selected_option_id)
        except ValueError as exc:
            raise ValidationError(str(exc)) from exc

        answer_record.answered_at = datetime.now(UTC)
        session.answers.append(answer_record)

        completed = len(session.answers) == len(session.question_ids)
        if completed:
            ordered_answers = [
                next(a for a in session.answers if a.question_id == qid)
                for qid in session.question_ids
            ]
            session.evaluation = DetectiveEvaluator.evaluate_session(questions, ordered_answers)
            session.status = SessionStatus.COMPLETED
            session.completed_at = datetime.now(UTC)

        saved = self._detective_repo.save_session(session)

        if completed and saved.visitor_code and saved.evaluation and self._passport_use_cases is not None:
            points = 25 if saved.evaluation.accuracy_percentage < 80 else 40
            self._passport_use_cases.record_activity(
                RecordActivityDTO(
                    visitor_code=saved.visitor_code,
                    activity_type="detective_session",
                    module="detective",
                    reference_id=saved.id,
                    title=f"Completed Human or AI? ({saved.evaluation.critical_thinking_profile})",
                    points_earned=points,
                    metadata={
                        "accuracy_percentage": saved.evaluation.accuracy_percentage,
                        "questions_count": len(saved.question_ids),
                    },
                ),
                allow_duplicate=False,
                latest_detective_accuracy=saved.evaluation.accuracy_percentage,
            )

        return DetectiveAnswerOutcomeDTO(
            session_id=saved.id,
            answer_record=answer_record,
            pedagogical_explanation=question.pedagogical_explanation,
            verification_takeaway=question.verification_takeaway,
            answered_count=len(saved.answers),
            total_questions=len(saved.question_ids),
            session_completed=completed,
            evaluation=saved.evaluation,
        )
