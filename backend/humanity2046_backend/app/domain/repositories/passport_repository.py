"""Repository interface for Future Passport anonymous visitors and progress."""

from abc import ABC, abstractmethod

from app.domain.entities.passport import (
    Commitment,
    CommitmentStatus,
    PassportActivity,
    Visitor,
    VisitorAchievement,
)


class PassportRepository(ABC):
    """Port for managing anonymous visitors, activities, achievements, and commitments."""

    @abstractmethod
    def create_visitor(self, visitor: Visitor) -> Visitor:
        """Create a new anonymous visitor passport."""

    @abstractmethod
    def get_visitor_by_code(self, visitor_code: str) -> Visitor | None:
        """Retrieve a full visitor passport by anonymous visitor_code."""

    @abstractmethod
    def update_visitor_totals(
        self,
        visitor_id: int,
        *,
        total_points: int,
        rank_title: str,
    ) -> Visitor:
        """Update visitor aggregate points, rank, and activity timestamp."""

    @abstractmethod
    def add_activity(self, activity: PassportActivity) -> PassportActivity:
        """Record a completed activity for a visitor."""

    @abstractmethod
    def has_activity(
        self,
        visitor_id: int,
        *,
        activity_type: str,
        reference_id: str | None,
    ) -> bool:
        """Check whether an identical unique activity has already been credited."""

    @abstractmethod
    def unlock_achievement(
        self,
        visitor_id: int,
        achievement_code: str,
    ) -> VisitorAchievement | None:
        """Unlock an achievement for a visitor if not already unlocked."""

    @abstractmethod
    def add_commitment(self, commitment: Commitment) -> Commitment:
        """Persist a real-world commitment."""

    @abstractmethod
    def get_commitment(self, visitor_id: int, commitment_id: int) -> Commitment | None:
        """Fetch a specific commitment belonging to a visitor."""

    @abstractmethod
    def update_commitment_status(
        self,
        commitment_id: int,
        status: CommitmentStatus,
    ) -> Commitment:
        """Update commitment status."""
