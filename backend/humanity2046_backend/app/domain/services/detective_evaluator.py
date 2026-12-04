"""Pure domain logic for evaluating 'Human or AI?' critical-thinking sessions."""

from collections import defaultdict

from app.domain.entities.detective import (
    DetectiveAnswerRecord,
    DetectiveEvaluation,
    DetectiveQuestion,
)

MANDATORY_LIMITATIONS_NOTICE = (
    "Important limitation: Neither human intuition nor automated 'AI detector' tools can "
    "reliably identify AI-generated text, audio, or imagery with certainty. False positives "
    "and false negatives remain common. This exercise evaluates your verification methodology "
    "and critical-thinking habits—not an ability to infallibly detect synthetic media."
)

DIMENSION_LABELS = {
    "source_verification": "Primary Source Verification",
    "provenance_awareness": "Provenance & Context Checking",
    "skepticism_calibration": "Calibrated Skepticism",
    "overreliance_avoidance": "Avoiding Unreliable AI Detectors",
}

PRACTICE_RECOMMENDATIONS = {
    "source_verification": "Trace claims back to primary documents, datasets, or original institutional publications before accepting or sharing.",
    "provenance_awareness": "Inspect publication history, lateral coverage across independent outlets, and contextual metadata rather than surface polish.",
    "skepticism_calibration": "Pause when content triggers strong urgency or outrage, and separate verifiable facts from framing or synthetic polish.",
    "overreliance_avoidance": "Do not treat automated 'AI probability scores' as proof of truth or fabrication; rely on corroboration and editorial accountability.",
}


class DetectiveEvaluator:
    """Evaluates answers and produces a reasoned critical-thinking report."""

    MIN_QUESTIONS = 5
    MAX_QUESTIONS = 8

    @classmethod
    def validate_question_count(cls, count: int) -> None:
        """Enforce the 5 to 8 question session boundary."""
        if not cls.MIN_QUESTIONS <= count <= cls.MAX_QUESTIONS:
            raise ValueError(
                f"A Human or AI? session must contain between {cls.MIN_QUESTIONS} "
                f"and {cls.MAX_QUESTIONS} questions (got {count})."
            )

    @staticmethod
    def score_answer(
        question: DetectiveQuestion,
        selected_option_id: str,
    ) -> DetectiveAnswerRecord:
        """Score a single answer option against a question's verification rubric."""
        option_map = {opt.option_id: opt for opt in question.options}
        chosen = option_map.get(selected_option_id)
        if chosen is None:
            raise ValueError(
                f"Option '{selected_option_id}' is not valid for question {question.id}."
            )
        max_points = max(opt.points for opt in question.options)
        return DetectiveAnswerRecord(
            question_id=question.id if question.id is not None else 0,
            selected_option_id=chosen.option_id,
            points_earned=chosen.points,
            max_points=max_points,
            dimension=chosen.dimension,
            is_optimal_practice=(chosen.option_id == question.best_option_id),
            feedback=chosen.feedback,
        )

    @staticmethod
    def evaluate_session(
        questions: list[DetectiveQuestion],
        answers: list[DetectiveAnswerRecord],
    ) -> DetectiveEvaluation:
        """Aggregate answers into a reasoned critical-thinking assessment."""
        if not answers or len(answers) != len(questions):
            raise ValueError("All session questions must be answered before evaluation.")

        total_score = sum(ans.points_earned for ans in answers)
        max_score = sum(ans.max_points for ans in answers)
        accuracy_percentage = round((total_score / max_score) * 100.0, 1) if max_score > 0 else 0.0

        dim_totals: dict[str, dict[str, int]] = defaultdict(lambda: {"earned": 0, "max": 0})
        for ans in answers:
            dim_totals[ans.dimension]["earned"] += ans.points_earned
            dim_totals[ans.dimension]["max"] += ans.max_points

        if accuracy_percentage >= 85.0:
            profile = "Rigorous Provenance Verifier"
            opener = (
                "You consistently prioritized primary-source checking, lateral reading, and "
                "structural verification over surface impressions or automated detector scores."
            )
        elif accuracy_percentage >= 60.0:
            profile = "Balanced Critical Reader"
            opener = (
                "You applied solid skepticism on several scenarios, though a few cases showed "
                "room to strengthen provenance checks or avoid over-trusting heuristic cues."
            )
        else:
            profile = "Intuition-First Explorer"
            opener = (
                "You often relied on surface cues, visual polish, or single-tool heuristics. "
                "Building a repeatable verification checklist will sharply reduce manipulation risk."
            )

        strengths: list[str] = []
        growth_areas: list[str] = []
        recommended_practices: list[str] = []

        for dim_key, scores in dim_totals.items():
            label = DIMENSION_LABELS.get(dim_key, dim_key)
            ratio = scores["earned"] / scores["max"] if scores["max"] > 0 else 0.0
            if ratio >= 0.75:
                strengths.append(f"{label} ({scores['earned']}/{scores['max']})")
            else:
                growth_areas.append(f"{label} ({scores['earned']}/{scores['max']})")
                rec = PRACTICE_RECOMMENDATIONS.get(dim_key)
                if rec:
                    recommended_practices.append(rec)

        if not recommended_practices:
            recommended_practices.append(
                "Maintain your lateral-reading routine and teach peers why C2PA provenance and primary citations outperform 'AI detector' percentages."
            )

        summary_parts = [opener]
        if strengths:
            summary_parts.append(f"Key strengths: {', '.join(strengths)}.")
        if growth_areas:
            summary_parts.append(f"Areas to reinforce: {', '.join(growth_areas)}.")

        return DetectiveEvaluation(
            total_score=total_score,
            max_score=max_score,
            accuracy_percentage=accuracy_percentage,
            critical_thinking_profile=profile,
            dimension_scores={k: dict(v) for k, v in dim_totals.items()},
            reasoned_summary=" ".join(summary_parts),
            recommended_practices=recommended_practices,
            limitations_notice=MANDATORY_LIMITATIONS_NOTICE,
        )
