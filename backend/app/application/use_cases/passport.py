"""Use cases for Future Passport: anonymous progress, achievements, and commitments."""

import secrets

from app.application.dto.passport import (
    CommitmentTemplateDTO,
    CreateCommitmentDTO,
    CreateVisitorDTO,
    RecordActivityDTO,
    UpdateCommitmentStatusDTO,
    VisitorPassportSummaryDTO,
)
from app.core.exceptions import NotFoundError, ValidationError
from app.domain.entities.passport import (
    Commitment,
    CommitmentStatus,
    PassportActivity,
    Visitor,
    VisitorAchievement,
)
from app.domain.repositories.barriers_repository import BarriersRepository
from app.domain.repositories.passport_repository import PassportRepository
from app.domain.services.passport_rules import RANK_TIERS, PassportRules

COMMITMENT_TEMPLATES: list[CommitmentTemplateDTO] = [
    CommitmentTemplateDTO(
        code="repair_before_replace",
        category="circular_economy",
        title="Repair Before Replace",
        description="Repair at least two worn clothing, footwear, or sport gear items before buying new ones over the next 6 months.",
        suggested_horizon="6 months",
        impact_points=40,
    ),
    CommitmentTemplateDTO(
        code="verify_before_sharing",
        category="media_literacy",
        title="Verify Provenance Before Sharing",
        description="Trace primary sources and check independent outlets before reposting viral scientific or civic claims.",
        suggested_horizon="3 months",
        impact_points=35,
    ),
    CommitmentTemplateDTO(
        code="low_carbon_mobility",
        category="ecological_transition",
        title="Gravel & Active Commute Week",
        description="Replace short solo car trips with cycling, walking, or public transit at least three days per week.",
        suggested_horizon="1 month",
        impact_points=45,
    ),
    CommitmentTemplateDTO(
        code="digital_accessibility_audit",
        category="inclusive_society",
        title="Champion Digital Accessibility",
        description="Add descriptive alt-text, keyboard navigation checks, and plain-language summaries to your next project.",
        suggested_horizon="2 months",
        impact_points=40,
    ),
    CommitmentTemplateDTO(
        code="digital_sobriety_cleanup",
        category="digital_sobriety",
        title="Practice Digital Sobriety",
        description="Extend device lifespan by at least 2 years and audit cloud storage redundancy quarterly.",
        suggested_horizon="12 months",
        impact_points=35,
    ),
]


class PassportUseCases:
    """Orchestrates anonymous visitor progression, achievements, and commitments."""

    def __init__(
        self,
        passport_repo: PassportRepository,
        barriers_repo: BarriersRepository,
    ) -> None:
        self._passport_repo = passport_repo
        self._barriers_repo = barriers_repo

    def create_visitor(self, dto: CreateVisitorDTO) -> VisitorPassportSummaryDTO:
        """Create an anonymous Future Passport with a generated non-identifying code."""
        alias = dto.alias.strip() or "Anonymous Explorer"
        visitor_code = f"H46-{secrets.token_hex(3).upper()}-{secrets.token_hex(3).upper()}"
        visitor = Visitor(
            id=None,
            visitor_code=visitor_code,
            alias=alias[:60],
            total_points=0,
            rank_title=PassportRules.compute_rank(0),
        )
        created = self._passport_repo.create_visitor(visitor)
        return self._build_summary(created)

    def get_passport_summary(self, visitor_code: str) -> VisitorPassportSummaryDTO:
        """Fetch full anonymous Future Passport progress."""
        visitor = self._require_visitor(visitor_code)
        return self._build_summary(visitor)

    def record_activity(
        self,
        dto: RecordActivityDTO,
        *,
        allow_duplicate: bool = False,
        latest_game_score: int | None = None,
        latest_barriers_broken: int | None = None,
        latest_detective_accuracy: float | None = None,
    ) -> tuple[VisitorPassportSummaryDTO, list[VisitorAchievement]]:
        """Record an activity, award points, and unlock eligible achievements."""
        visitor = self._require_visitor(dto.visitor_code)
        if dto.points_earned < 0:
            raise ValidationError("Activity points cannot be negative.")

        if not allow_duplicate and dto.reference_id is not None:
            already_done = self._passport_repo.has_activity(
                visitor.id,
                activity_type=dto.activity_type,
                reference_id=dto.reference_id,
            )
            if already_done:
                return self._build_summary(visitor), []

        activity = PassportActivity(
            id=None,
            visitor_id=visitor.id,
            activity_type=dto.activity_type,
            module=dto.module,
            reference_id=dto.reference_id,
            title=dto.title,
            points_earned=dto.points_earned,
            metadata=dto.metadata,
        )
        self._passport_repo.add_activity(activity)

        new_total = visitor.total_points + dto.points_earned
        new_rank = PassportRules.compute_rank(new_total)
        self._passport_repo.update_visitor_totals(
            visitor.id,
            total_points=new_total,
            rank_title=new_rank,
        )

        refreshed = self._require_visitor(dto.visitor_code)
        newly_unlocked = self._sync_achievements(
            refreshed,
            latest_game_score=latest_game_score,
            latest_barriers_broken=latest_barriers_broken,
            latest_detective_accuracy=latest_detective_accuracy,
        )
        if newly_unlocked:
            refreshed = self._require_visitor(dto.visitor_code)

        return self._build_summary(refreshed), newly_unlocked

    def create_commitment(
        self, dto: CreateCommitmentDTO
    ) -> tuple[Commitment, VisitorPassportSummaryDTO, list[VisitorAchievement]]:
        """Pledge a real-world commitment and credit initial engagement points."""
        visitor = self._require_visitor(dto.visitor_code)
        commitment = Commitment(
            id=None,
            visitor_id=visitor.id,
            category=dto.category.strip(),
            title=dto.title.strip(),
            description=dto.description.strip(),
            target_horizon=dto.target_horizon.strip(),
            status=CommitmentStatus.PLEDGED,
            impact_points=dto.impact_points,
        )
        created_commitment = self._passport_repo.add_commitment(commitment)

        pledge_bonus = 15
        new_total = visitor.total_points + pledge_bonus
        self._passport_repo.update_visitor_totals(
            visitor.id,
            total_points=new_total,
            rank_title=PassportRules.compute_rank(new_total),
        )
        refreshed = self._require_visitor(dto.visitor_code)
        unlocked = self._sync_achievements(refreshed)
        if unlocked:
            refreshed = self._require_visitor(dto.visitor_code)

        return created_commitment, self._build_summary(refreshed), unlocked

    def update_commitment_status(
        self, dto: UpdateCommitmentStatusDTO
    ) -> tuple[Commitment, VisitorPassportSummaryDTO, list[VisitorAchievement]]:
        """Update commitment status and award impact points when marked completed."""
        visitor = self._require_visitor(dto.visitor_code)
        commitment = self._passport_repo.get_commitment(visitor.id, dto.commitment_id)
        if commitment is None:
            raise NotFoundError(
                f"Commitment {dto.commitment_id} was not found for visitor '{dto.visitor_code}'."
            )

        was_completed = commitment.status == CommitmentStatus.COMPLETED
        updated = self._passport_repo.update_commitment_status(commitment.id, dto.status)

        if not was_completed and dto.status == CommitmentStatus.COMPLETED:
            new_total = visitor.total_points + commitment.impact_points
            self._passport_repo.update_visitor_totals(
                visitor.id,
                total_points=new_total,
                rank_title=PassportRules.compute_rank(new_total),
            )

        refreshed = self._require_visitor(dto.visitor_code)
        unlocked = self._sync_achievements(refreshed)
        if unlocked:
            refreshed = self._require_visitor(dto.visitor_code)

        return updated, self._build_summary(refreshed), unlocked

    @staticmethod
    def list_commitment_templates() -> list[CommitmentTemplateDTO]:
        """Return curated 2026-2046 real-world commitment templates."""
        return list(COMMITMENT_TEMPLATES)

    def _require_visitor(self, visitor_code: str) -> Visitor:
        visitor = self._passport_repo.get_visitor_by_code(visitor_code.strip())
        if visitor is None or visitor.id is None:
            raise NotFoundError(f"Future Passport '{visitor_code}' was not found.")
        return visitor

    def _sync_achievements(
        self,
        visitor: Visitor,
        *,
        latest_game_score: int | None = None,
        latest_barriers_broken: int | None = None,
        latest_detective_accuracy: float | None = None,
    ) -> list[VisitorAchievement]:
        all_defs = self._barriers_repo.list_achievements()
        candidates = PassportRules.evaluate_unlockable_achievements(
            visitor,
            all_defs,
            latest_game_score=latest_game_score,
            latest_barriers_broken=latest_barriers_broken,
            latest_detective_accuracy=latest_detective_accuracy,
        )
        unlocked_list: list[VisitorAchievement] = []
        bonus_points = 0
        for definition in candidates:
            unlocked = self._passport_repo.unlock_achievement(visitor.id, definition.code)
            if unlocked is not None:
                unlocked_list.append(unlocked)
                bonus_points += definition.points_reward

        if bonus_points > 0:
            new_total = visitor.total_points + bonus_points
            self._passport_repo.update_visitor_totals(
                visitor.id,
                total_points=new_total,
                rank_title=PassportRules.compute_rank(new_total),
            )
        return unlocked_list

    @staticmethod
    def _build_summary(visitor: Visitor) -> VisitorPassportSummaryDTO:
        next_rank_title: str | None = None
        points_to_next = 0
        for threshold, title in RANK_TIERS:
            if visitor.total_points < threshold:
                next_rank_title = title
                points_to_next = threshold - visitor.total_points
                break

        modules_completed = sorted({act.module for act in visitor.activities})
        if visitor.commitments and "passport" not in modules_completed:
            modules_completed = sorted([*modules_completed, "passport"])

        return VisitorPassportSummaryDTO(
            visitor=visitor,
            progress_percentage=PassportRules.compute_progress_percentage(visitor),
            modules_completed=modules_completed,
            next_rank_title=next_rank_title,
            points_to_next_rank=points_to_next,
        )
