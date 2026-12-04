"""DTOs for Break the Barriers use cases."""

from dataclasses import dataclass

from app.domain.entities.barriers import GameScore
from app.domain.entities.passport import VisitorAchievement


@dataclass(slots=True)
class SubmitGameScoreDTO:
    """Input payload for submitting a Break the Barriers game score."""

    player_alias: str
    game_mode: str
    score: int
    barriers_broken: int
    duration_seconds: int
    accuracy_rate: float
    visitor_code: str | None = None


@dataclass(slots=True)
class GameScoreSubmissionResultDTO:
    """Persisted score along with any passport points and unlocked achievements."""

    game_score: GameScore
    passport_points_awarded: int
    newly_unlocked_achievements: list[VisitorAchievement]
