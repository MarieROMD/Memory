"""Pure domain rules for Future Passport progression, ranks, and achievement unlocks."""

from app.domain.entities.barriers import AchievementDefinition
from app.domain.entities.passport import Visitor

RANK_TIERS: list[tuple[int, str]] = [
    (0, "Curious Explorer"),
    (60, "Critical Observer"),
    (150, "Circular Navigator"),
    (280, "Resilience Architect"),
    (450, "2046 Steward"),
]

CORE_MUSEUM_MODULES = {
    "museum",
    "impact_ai",
    "detective",
    "barriers",
    "sport_advisor",
    "passport",
}


class PassportRules:
    """Computes visitor rank, module completion, and eligible achievements."""

    @staticmethod
    def compute_rank(total_points: int) -> str:
        """Return the highest rank tier earned for the given point balance."""
        rank = RANK_TIERS[0][1]
        for threshold, title in RANK_TIERS:
            if total_points >= threshold:
                rank = title
        return rank

    @staticmethod
    def compute_progress_percentage(visitor: Visitor) -> float:
        """Return percentage (0-100) of distinct core museum modules engaged."""
        touched_modules = {act.module for act in visitor.activities if act.module in CORE_MUSEUM_MODULES}
        if visitor.commitments:
            touched_modules.add("passport")
        return round((len(touched_modules) / len(CORE_MUSEUM_MODULES)) * 100.0, 1)

    @staticmethod
    def evaluate_unlockable_achievements(
        visitor: Visitor,
        all_achievements: list[AchievementDefinition],
        *,
        latest_game_score: int | None = None,
        latest_barriers_broken: int | None = None,
        latest_detective_accuracy: float | None = None,
    ) -> list[AchievementDefinition]:
        """Return achievements whose criteria are now satisfied and not yet unlocked."""
        already_unlocked = {ach.achievement_code for ach in visitor.achievements}
        activity_count = len(visitor.activities)
        touched_modules = {act.module for act in visitor.activities}
        commitment_count = len(visitor.commitments)
        completed_commitments = sum(
            1 for c in visitor.commitments if c.status.value == "completed"
        )

        unlockable: list[AchievementDefinition] = []
        for definition in all_achievements:
            if definition.code in already_unlocked:
                continue

            ctype = definition.criteria_type
            threshold = definition.criteria_threshold
            met = False

            if ctype == "total_points":
                met = visitor.total_points >= threshold
            elif ctype == "activity_count":
                met = activity_count >= threshold
            elif ctype == "modules_visited":
                met = len(touched_modules) >= threshold
            elif ctype == "commitment_count":
                met = commitment_count >= threshold
            elif ctype == "completed_commitments":
                met = completed_commitments >= threshold
            elif ctype == "barriers_score" and latest_game_score is not None:
                met = latest_game_score >= threshold
            elif ctype == "barriers_broken" and latest_barriers_broken is not None:
                met = latest_barriers_broken >= threshold
            elif ctype == "detective_accuracy" and latest_detective_accuracy is not None:
                met = latest_detective_accuracy >= float(threshold)

            if met:
                unlockable.append(definition)

        return unlockable
