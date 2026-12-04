"""Unit tests for Future Passport progression and achievement rules."""

from app.domain.entities.barriers import AchievementDefinition
from app.domain.entities.passport import Commitment, CommitmentStatus, PassportActivity, Visitor
from app.domain.services.passport_rules import PassportRules


def test_rank_progression_tiers() -> None:
    assert PassportRules.compute_rank(0) == "Curious Explorer"
    assert PassportRules.compute_rank(60) == "Critical Observer"
    assert PassportRules.compute_rank(150) == "Circular Navigator"
    assert PassportRules.compute_rank(450) == "2046 Steward"


def test_evaluate_unlockable_achievements() -> None:
    visitor = Visitor(
        id=1,
        visitor_code="H46-TEST-0001",
        alias="Tester",
        total_points=210,
        activities=[
            PassportActivity(
                id=1,
                visitor_id=1,
                activity_type="barriers_game",
                module="barriers",
                reference_id="1",
                title="Game",
                points_earned=40,
            )
        ],
        commitments=[
            Commitment(
                id=1,
                visitor_id=1,
                category="ecological_transition",
                title="Bike",
                description="Ride bike",
                target_horizon="1 month",
                status=CommitmentStatus.COMPLETED,
                impact_points=45,
            )
        ],
    )
    defs = [
        AchievementDefinition(1, "first_step", "First", "desc", "passport", 20, "activity_count", 1),
        AchievementDefinition(2, "score_1000", "Champ", "desc", "barriers", 40, "barriers_score", 1000),
        AchievementDefinition(3, "promise", "Kept", "desc", "passport", 45, "completed_commitments", 1),
        AchievementDefinition(4, "points_500", "Max", "desc", "passport", 50, "total_points", 500),
    ]

    unlocked = PassportRules.evaluate_unlockable_achievements(
        visitor, defs, latest_game_score=1200
    )
    codes = {a.code for a in unlocked}
    assert codes == {"first_step", "score_1000", "promise"}
