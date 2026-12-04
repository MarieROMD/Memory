"""SQLAlchemy repository for Break the Barriers scores and achievements."""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.domain.entities.barriers import AchievementDefinition, GameScore
from app.domain.repositories.barriers_repository import BarriersRepository
from app.infrastructure.database.models import (
    AchievementDefinitionModel,
    GameScoreModel,
)


class SQLAlchemyBarriersRepository(BarriersRepository):
    """Persists Break the Barriers scores and reads achievement definitions."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def create_score(self, game_score: GameScore) -> GameScore:
        model = GameScoreModel(
            player_alias=game_score.player_alias,
            visitor_code=game_score.visitor_code,
            game_mode=game_score.game_mode,
            score=game_score.score,
            barriers_broken=game_score.barriers_broken,
            duration_seconds=game_score.duration_seconds,
            accuracy_rate=game_score.accuracy_rate,
        )
        self._session.add(model)
        self._session.commit()
        self._session.refresh(model)
        return self._to_score_entity(model)

    def list_leaderboard(
        self,
        *,
        game_mode: str | None = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[GameScore], int]:
        stmt = select(GameScoreModel)
        count_stmt = select(func.count(GameScoreModel.id))

        if game_mode and game_mode.strip():
            mode = game_mode.strip()
            stmt = stmt.where(GameScoreModel.game_mode == mode)
            count_stmt = count_stmt.where(GameScoreModel.game_mode == mode)

        total = int(self._session.scalar(count_stmt) or 0)
        rows = self._session.scalars(
            stmt.order_by(
                GameScoreModel.score.desc(),
                GameScoreModel.accuracy_rate.desc(),
                GameScoreModel.duration_seconds.asc(),
            )
            .offset(offset)
            .limit(limit)
        ).all()
        return [self._to_score_entity(row) for row in rows], total

    def list_achievements(self, *, module: str | None = None) -> list[AchievementDefinition]:
        stmt = select(AchievementDefinitionModel)
        if module and module.strip():
            stmt = stmt.where(AchievementDefinitionModel.module == module.strip())
        rows = self._session.scalars(stmt.order_by(AchievementDefinitionModel.id)).all()
        return [self._to_achievement_entity(row) for row in rows]

    def get_achievement_by_code(self, code: str) -> AchievementDefinition | None:
        row = self._session.scalar(
            select(AchievementDefinitionModel).where(AchievementDefinitionModel.code == code)
        )
        return self._to_achievement_entity(row) if row else None

    @staticmethod
    def _to_score_entity(row: GameScoreModel) -> GameScore:
        return GameScore(
            id=row.id,
            player_alias=row.player_alias,
            visitor_code=row.visitor_code,
            game_mode=row.game_mode,
            score=row.score,
            barriers_broken=row.barriers_broken,
            duration_seconds=row.duration_seconds,
            accuracy_rate=row.accuracy_rate,
            created_at=row.created_at,
        )

    @staticmethod
    def _to_achievement_entity(row: AchievementDefinitionModel) -> AchievementDefinition:
        return AchievementDefinition(
            id=row.id,
            code=row.code,
            title=row.title,
            description=row.description,
            module=row.module,
            points_reward=row.points_reward,
            criteria_type=row.criteria_type,
            criteria_threshold=row.criteria_threshold,
            badge_icon=row.badge_icon,
        )
