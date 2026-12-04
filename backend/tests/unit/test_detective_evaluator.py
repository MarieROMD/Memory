"""Unit tests for DetectiveEvaluator critical-thinking domain rules."""

import pytest

from app.domain.entities.detective import DetectiveOption, DetectiveQuestion
from app.domain.services.detective_evaluator import (
    MANDATORY_LIMITATIONS_NOTICE,
    DetectiveEvaluator,
)


def _sample_question(qid: int) -> DetectiveQuestion:
    return DetectiveQuestion(
        id=qid,
        slug=f"q-{qid}",
        title=f"Scenario {qid}",
        scenario_type="source_check",
        prompt_context="Context",
        media_excerpt="Excerpt",
        question_text="Question?",
        options=[
            DetectiveOption("a", "Trust detector", "detector", 1, "overreliance_avoidance", "Weak"),
            DetectiveOption("b", "Check primary source", "primary", 3, "source_verification", "Good"),
            DetectiveOption("c", "Guess by feel", "intuition", 0, "skepticism_calibration", "Risky"),
        ],
        best_option_id="b",
        pedagogical_explanation="Explain",
        verification_takeaway="Verify",
    )


def test_validate_question_count_bounds() -> None:
    DetectiveEvaluator.validate_question_count(5)
    DetectiveEvaluator.validate_question_count(8)
    with pytest.raises(ValueError):
        DetectiveEvaluator.validate_question_count(4)
    with pytest.raises(ValueError):
        DetectiveEvaluator.validate_question_count(9)


def test_evaluate_session_includes_limitations_and_profile() -> None:
    questions = [_sample_question(i) for i in range(1, 6)]
    answers = [DetectiveEvaluator.score_answer(q, "b") for q in questions]

    evaluation = DetectiveEvaluator.evaluate_session(questions, answers)

    assert evaluation.total_score == 15
    assert evaluation.max_score == 15
    assert evaluation.accuracy_percentage == 100.0
    assert evaluation.critical_thinking_profile == "Rigorous Provenance Verifier"
    assert evaluation.limitations_notice == MANDATORY_LIMITATIONS_NOTICE
    assert "reliably identify" in evaluation.limitations_notice.lower()


def test_score_answer_rejects_unknown_option() -> None:
    q = _sample_question(1)
    with pytest.raises(ValueError):
        DetectiveEvaluator.score_answer(q, "z")
