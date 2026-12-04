"""Future Passport domain entities: anonymous visitor progress and real-world commitments."""

from dataclasses import dataclass, field
from datetime import datetime
from enum import StrEnum


class CommitmentStatus(StrEnum):
    """Progress state of a visitor's real-world commitment."""

    PLEDGED = "pledged"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


@dataclass(slots=True)
class PassportActivity:
    """Completed museum module activity recorded on a Future Passport."""

    id: int | None
    visitor_id: int
    activity_type: str
    module: str
    reference_id: str | None
    title: str
    points_earned: int
    metadata: dict[str, str | int | float | bool] = field(default_factory=dict)
    completed_at: datetime | None = None


@dataclass(slots=True)
class VisitorAchievement:
    """Achievement unlocked by a specific anonymous visitor."""

    achievement_code: str
    title: str
    description: str
    module: str
    points_reward: int
    badge_icon: str
    unlocked_at: datetime | None = None


@dataclass(slots=True)
class Commitment:
    """Real-world ecological or civic commitment pledged by an anonymous visitor."""

    id: int | None
    visitor_id: int
    category: str
    title: str
    description: str
    target_horizon: str
    status: CommitmentStatus = CommitmentStatus.PLEDGED
    impact_points: int = 30
    created_at: datetime | None = None
    updated_at: datetime | None = None


@dataclass(slots=True)
class Visitor:
    """Anonymous Future Passport holder (no personal identifying data stored)."""

    id: int | None
    visitor_code: str
    alias: str
    total_points: int = 0
    rank_title: str = "Curious Explorer"
    created_at: datetime | None = None
    last_active_at: datetime | None = None
    activities: list[PassportActivity] = field(default_factory=list)
    achievements: list[VisitorAchievement] = field(default_factory=list)
    commitments: list[Commitment] = field(default_factory=list)
