"""Break the Barriers domain entities: game scores and achievements."""

from dataclasses import dataclass
from datetime import datetime


@dataclass(slots=True)
class GameScore:
    """Recorded score from a Break the Barriers gameplay session."""

    id: int | None
    player_alias: str
    visitor_code: str | None
    game_mode: str
    score: int
    barriers_broken: int
    duration_seconds: int
    accuracy_rate: float
    created_at: datetime | None = None

    def __post_init__(self) -> None:
        if self.score < 0:
            raise ValueError("Score cannot be negative.")
        if self.barriers_broken < 0:
            raise ValueError("barriers_broken cannot be negative.")
        if self.duration_seconds <= 0:
            raise ValueError("duration_seconds must be positive.")
        if not 0.0 <= self.accuracy_rate <= 100.0:
            raise ValueError("accuracy_rate must be between 0 and 100.")


@dataclass(slots=True)
class AchievementDefinition:
    """Achievement badge earnable in Break the Barriers or across the museum."""

    id: int | None
    code: str
    title: str
    description: str
    module: str
    points_reward: int
    criteria_type: str
    criteria_threshold: int
    badge_icon: str = "trophy"
