"""SQLAlchemy repository for Future Passport anonymous visitors and commitments."""

from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.domain.entities.passport import (
    Commitment,
    CommitmentStatus,
    PassportActivity,
    Visitor,
    VisitorAchievement,
)
from app.domain.repositories.passport_repository import PassportRepository
from app.infrastructure.database.models import (
    AchievementDefinitionModel,
    CommitmentModel,
    PassportActivityModel,
    VisitorAchievementModel,
    VisitorModel,
)


class SQLAlchemyPassportRepository(PassportRepository):
    """Persists anonymous visitors, activities, achievements, and commitments."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def create_visitor(self, visitor: Visitor) -> Visitor:
        model = VisitorModel(
            visitor_code=visitor.visitor_code,
            alias=visitor.alias,
            total_points=visitor.total_points,
            rank_title=visitor.rank_title,
        )
        self._session.add(model)
        self._session.commit()
        return self.get_visitor_by_code(visitor.visitor_code) or self._to_entity(model)

    def get_visitor_by_code(self, visitor_code: str) -> Visitor | None:
        stmt = (
            select(VisitorModel)
            .options(
                selectinload(VisitorModel.activities),
                selectinload(VisitorModel.unlocked_achievements).selectinload(
                    VisitorAchievementModel.achievement
                ),
                selectinload(VisitorModel.commitments),
            )
            .where(VisitorModel.visitor_code == visitor_code)
        )
        row = self._session.scalar(stmt)
        return self._to_entity(row) if row else None

    def update_visitor_totals(
        self,
        visitor_id: int,
        *,
        total_points: int,
        rank_title: str,
    ) -> Visitor:
        row = self._session.get(VisitorModel, visitor_id)
        if row is None:
            raise KeyError(f"Visitor {visitor_id} missing.")
        row.total_points = total_points
        row.rank_title = rank_title
        row.last_active_at = datetime.now(UTC)
        self._session.commit()
        return self.get_visitor_by_code(row.visitor_code) or self._to_entity(row)

    def add_activity(self, activity: PassportActivity) -> PassportActivity:
        model = PassportActivityModel(
            visitor_id=activity.visitor_id,
            activity_type=activity.activity_type,
            module=activity.module,
            reference_id=activity.reference_id,
            title=activity.title,
            points_earned=activity.points_earned,
            metadata_json=dict(activity.metadata),
        )
        self._session.add(model)
        self._session.commit()
        self._session.refresh(model)
        return PassportActivity(
            id=model.id,
            visitor_id=model.visitor_id,
            activity_type=model.activity_type,
            module=model.module,
            reference_id=model.reference_id,
            title=model.title,
            points_earned=model.points_earned,
            metadata=dict(model.metadata_json or {}),
            completed_at=model.completed_at,
        )

    def has_activity(
        self,
        visitor_id: int,
        *,
        activity_type: str,
        reference_id: str | None,
    ) -> bool:
        stmt = select(PassportActivityModel.id).where(
            PassportActivityModel.visitor_id == visitor_id,
            PassportActivityModel.activity_type == activity_type,
            PassportActivityModel.reference_id == reference_id,
        )
        return self._session.scalar(stmt) is not None

    def unlock_achievement(
        self,
        visitor_id: int,
        achievement_code: str,
    ) -> VisitorAchievement | None:
        definition = self._session.scalar(
            select(AchievementDefinitionModel).where(
                AchievementDefinitionModel.code == achievement_code
            )
        )
        if definition is None:
            return None

        existing = self._session.scalar(
            select(VisitorAchievementModel).where(
                VisitorAchievementModel.visitor_id == visitor_id,
                VisitorAchievementModel.achievement_id == definition.id,
            )
        )
        if existing is not None:
            return None

        link = VisitorAchievementModel(
            visitor_id=visitor_id,
            achievement_id=definition.id,
        )
        self._session.add(link)
        self._session.commit()
        self._session.refresh(link)
        return VisitorAchievement(
            achievement_code=definition.code,
            title=definition.title,
            description=definition.description,
            module=definition.module,
            points_reward=definition.points_reward,
            badge_icon=definition.badge_icon,
            unlocked_at=link.unlocked_at,
        )

    def add_commitment(self, commitment: Commitment) -> Commitment:
        model = CommitmentModel(
            visitor_id=commitment.visitor_id,
            category=commitment.category,
            title=commitment.title,
            description=commitment.description,
            target_horizon=commitment.target_horizon,
            status=commitment.status.value,
            impact_points=commitment.impact_points,
        )
        self._session.add(model)
        self._session.commit()
        self._session.refresh(model)
        return self._to_commitment_entity(model)

    def get_commitment(self, visitor_id: int, commitment_id: int) -> Commitment | None:
        row = self._session.scalar(
            select(CommitmentModel).where(
                CommitmentModel.id == commitment_id,
                CommitmentModel.visitor_id == visitor_id,
            )
        )
        return self._to_commitment_entity(row) if row else None

    def update_commitment_status(
        self,
        commitment_id: int,
        status: CommitmentStatus,
    ) -> Commitment:
        row = self._session.get(CommitmentModel, commitment_id)
        if row is None:
            raise KeyError(f"Commitment {commitment_id} missing.")
        row.status = status.value
        row.updated_at = datetime.now(UTC)
        self._session.commit()
        self._session.refresh(row)
        return self._to_commitment_entity(row)

    @classmethod
    def _to_entity(cls, row: VisitorModel) -> Visitor:
        activities = [
            PassportActivity(
                id=a.id,
                visitor_id=a.visitor_id,
                activity_type=a.activity_type,
                module=a.module,
                reference_id=a.reference_id,
                title=a.title,
                points_earned=a.points_earned,
                metadata=dict(a.metadata_json or {}),
                completed_at=a.completed_at,
            )
            for a in (row.activities or [])
        ]
        achievements = [
            VisitorAchievement(
                achievement_code=ua.achievement.code,
                title=ua.achievement.title,
                description=ua.achievement.description,
                module=ua.achievement.module,
                points_reward=ua.achievement.points_reward,
                badge_icon=ua.achievement.badge_icon,
                unlocked_at=ua.unlocked_at,
            )
            for ua in (row.unlocked_achievements or [])
            if ua.achievement is not None
        ]
        commitments = [cls._to_commitment_entity(c) for c in (row.commitments or [])]
        return Visitor(
            id=row.id,
            visitor_code=row.visitor_code,
            alias=row.alias,
            total_points=row.total_points,
            rank_title=row.rank_title,
            created_at=row.created_at,
            last_active_at=row.last_active_at,
            activities=activities,
            achievements=achievements,
            commitments=commitments,
        )

    @staticmethod
    def _to_commitment_entity(row: CommitmentModel) -> Commitment:
        return Commitment(
            id=row.id,
            visitor_id=row.visitor_id,
            category=row.category,
            title=row.title,
            description=row.description,
            target_horizon=row.target_horizon,
            status=CommitmentStatus(row.status),
            impact_points=row.impact_points,
            created_at=row.created_at,
            updated_at=row.updated_at,
        )
