"""SQLAlchemy repository for Human or AI? questions and interactive sessions."""

from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.domain.entities.detective import (
    DetectiveAnswerRecord,
    DetectiveEvaluation,
    DetectiveOption,
    DetectiveQuestion,
    DetectiveSession,
    SessionStatus,
)
from app.domain.repositories.detective_repository import DetectiveRepository
from app.infrastructure.database.models import (
    DetectiveQuestionModel,
    DetectiveSessionModel,
)


class SQLAlchemyDetectiveRepository(DetectiveRepository):
    """Persists and queries detective scenarios and active sessions."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def list_questions(self) -> list[DetectiveQuestion]:
        rows = self._session.scalars(
            select(DetectiveQuestionModel).order_by(DetectiveQuestionModel.id)
        ).all()
        return [self._to_question_entity(row) for row in rows]

    def get_questions_by_ids(self, question_ids: list[int]) -> list[DetectiveQuestion]:
        if not question_ids:
            return []
        rows = self._session.scalars(
            select(DetectiveQuestionModel).where(DetectiveQuestionModel.id.in_(question_ids))
        ).all()
        by_id = {row.id: self._to_question_entity(row) for row in rows}
        return [by_id[qid] for qid in question_ids if qid in by_id]

    def create_session(self, session: DetectiveSession) -> DetectiveSession:
        model = DetectiveSessionModel(
            id=session.id,
            visitor_code=session.visitor_code,
            question_ids=list(session.question_ids),
            status=session.status.value,
            answers_json=[],
            evaluation_json=None,
        )
        self._session.add(model)
        self._session.commit()
        self._session.refresh(model)
        return self._to_session_entity(model)

    def get_session(self, session_id: str) -> DetectiveSession | None:
        row = self._session.get(DetectiveSessionModel, session_id)
        return self._to_session_entity(row) if row else None

    def save_session(self, session: DetectiveSession) -> DetectiveSession:
        row = self._session.get(DetectiveSessionModel, session.id)
        if row is None:
            raise KeyError(f"DetectiveSession {session.id} missing.")
        row.status = session.status.value
        row.answers_json = [
            {
                "question_id": a.question_id,
                "selected_option_id": a.selected_option_id,
                "points_earned": a.points_earned,
                "max_points": a.max_points,
                "dimension": a.dimension,
                "is_optimal_practice": a.is_optimal_practice,
                "feedback": a.feedback,
                "answered_at": a.answered_at.isoformat() if a.answered_at else None,
            }
            for a in session.answers
        ]
        if session.evaluation is not None:
            row.evaluation_json = {
                "total_score": session.evaluation.total_score,
                "max_score": session.evaluation.max_score,
                "accuracy_percentage": session.evaluation.accuracy_percentage,
                "critical_thinking_profile": session.evaluation.critical_thinking_profile,
                "dimension_scores": session.evaluation.dimension_scores,
                "reasoned_summary": session.evaluation.reasoned_summary,
                "recommended_practices": session.evaluation.recommended_practices,
                "limitations_notice": session.evaluation.limitations_notice,
            }
        row.completed_at = session.completed_at
        self._session.commit()
        self._session.refresh(row)
        return self._to_session_entity(row)

    def get_educational_stats(self) -> dict:
        completed_rows = self._session.scalars(
            select(DetectiveSessionModel).where(DetectiveSessionModel.status == SessionStatus.COMPLETED.value)
        ).all()
        total_completed = len(completed_rows)
        if total_completed == 0:
            return {
                "total_sessions_completed": 0,
                "average_accuracy_percentage": 0.0,
                "dimension_averages": {},
            }
        acc_sum = 0.0
        dim_earned: dict[str, int] = {}
        dim_max: dict[str, int] = {}
        for row in completed_rows:
            ev = row.evaluation_json or {}
            acc_sum += float(ev.get("accuracy_percentage", 0.0))
            for dim, vals in (ev.get("dimension_scores") or {}).items():
                dim_earned[dim] = dim_earned.get(dim, 0) + int(vals.get("earned", 0))
                dim_max[dim] = dim_max.get(dim, 0) + int(vals.get("max", 0))
        dimension_averages = {
            dim: round((dim_earned[dim] / dim_max[dim]) * 100.0, 1) if dim_max[dim] > 0 else 0.0
            for dim in dim_earned
        }
        return {
            "total_sessions_completed": total_completed,
            "average_accuracy_percentage": round(acc_sum / total_completed, 1),
            "dimension_averages": dimension_averages,
        }

    @staticmethod
    def _to_question_entity(row: DetectiveQuestionModel) -> DetectiveQuestion:
        options = [
            DetectiveOption(
                option_id=opt["option_id"],
                label=opt["label"],
                verification_habit=opt["verification_habit"],
                points=int(opt["points"]),
                dimension=opt["dimension"],
                feedback=opt["feedback"],
            )
            for opt in (row.options_json or [])
        ]
        return DetectiveQuestion(
            id=row.id,
            slug=row.slug,
            title=row.title,
            scenario_type=row.scenario_type,
            prompt_context=row.prompt_context,
            media_excerpt=row.media_excerpt,
            question_text=row.question_text,
            options=options,
            best_option_id=row.best_option_id,
            pedagogical_explanation=row.pedagogical_explanation,
            verification_takeaway=row.verification_takeaway,
            difficulty=getattr(row, "difficulty", "intermediate") or "intermediate",
            category=getattr(row, "category", "media_provenance") or "media_provenance",
        )

    @staticmethod
    def _to_session_entity(row: DetectiveSessionModel) -> DetectiveSession:
        answers = [
            DetectiveAnswerRecord(
                question_id=int(a["question_id"]),
                selected_option_id=a["selected_option_id"],
                points_earned=int(a["points_earned"]),
                max_points=int(a["max_points"]),
                dimension=a["dimension"],
                is_optimal_practice=bool(a["is_optimal_practice"]),
                feedback=a["feedback"],
                answered_at=(
                    datetime.fromisoformat(a["answered_at"]) if a.get("answered_at") else None
                ),
            )
            for a in (row.answers_json or [])
        ]
        evaluation = None
        if row.evaluation_json:
            ev = row.evaluation_json
            evaluation = DetectiveEvaluation(
                total_score=int(ev["total_score"]),
                max_score=int(ev["max_score"]),
                accuracy_percentage=float(ev["accuracy_percentage"]),
                critical_thinking_profile=ev["critical_thinking_profile"],
                dimension_scores=ev["dimension_scores"],
                reasoned_summary=ev["reasoned_summary"],
                recommended_practices=list(ev["recommended_practices"]),
                limitations_notice=ev["limitations_notice"],
            )
        return DetectiveSession(
            id=row.id,
            visitor_code=row.visitor_code,
            question_ids=[int(qid) for qid in (row.question_ids or [])],
            status=SessionStatus(row.status),
            answers=answers,
            evaluation=evaluation,
            created_at=row.created_at,
            completed_at=row.completed_at,
        )
