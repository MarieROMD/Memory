"""DTOs for Future Passport use cases."""

from dataclasses import dataclass, field

from app.domain.entities.passport import CommitmentStatus, Visitor


@dataclass(slots=True)
class CreateVisitorDTO:
    """Input for creating an anonymous Future Passport."""

    alias: str = "Anonymous Explorer"


@dataclass(slots=True)
class RecordActivityDTO:
    """Input for recording a completed museum activity."""

    visitor_code: str
    activity_type: str
    module: str
    title: str
    reference_id: str | None = None
    points_earned: int = 20
    metadata: dict[str, str | int | float | bool] = field(default_factory=dict)


@dataclass(slots=True)
class CreateCommitmentDTO:
    """Input for pledging a real-world commitment."""

    visitor_code: str
    category: str
    title: str
    description: str
    target_horizon: str
    impact_points: int = 35


@dataclass(slots=True)
class UpdateCommitmentStatusDTO:
    """Input for updating a visitor commitment's progress."""

    visitor_code: str
    commitment_id: int
    status: CommitmentStatus


@dataclass(slots=True)
class VisitorPassportSummaryDTO:
    """Complete Future Passport progress snapshot."""

    visitor: Visitor
    progress_percentage: float
    modules_completed: list[str]
    next_rank_title: str | None
    points_to_next_rank: int


@dataclass(slots=True)
class CommitmentTemplateDTO:
    """Curated template encouraging real-world ecological or civic action."""

    code: str
    category: str
    title: str
    description: str
    suggested_horizon: str
    impact_points: int
