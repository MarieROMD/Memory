"""Use cases for Break the Barriers scores, leaderboards, and achievements."""

from app.application.dto.barriers import GameScoreSubmissionResultDTO, SubmitGameScoreDTO
from app.application.dto.common import PaginatedResult, PaginationParams
from app.application.dto.passport import RecordActivityDTO
from app.application.use_cases.passport import PassportUseCases
from app.core.exceptions import ValidationError
from app.domain.entities.barriers import AchievementDefinition, GameScore
from app.domain.entities.passport import VisitorAchievement
from app.domain.repositories.barriers_repository import BarriersRepository


class BarriersUseCases:
    """Handles Break the Barriers game scores, leaderboard ranking, and achievements."""

    def __init__(
        self,
        barriers_repo: BarriersRepository,
        passport_use_cases: PassportUseCases | None = None,
    ) -> None:
        self._barriers_repo = barriers_repo
        self._passport_use_cases = passport_use_cases

    def submit_score(self, dto: SubmitGameScoreDTO) -> GameScoreSubmissionResultDTO:
        """Record a Break the Barriers score and optionally update Future Passport."""
        alias = dto.player_alias.strip()
        if not alias:
            raise ValidationError("player_alias must not be blank.")

        try:
            entity = GameScore(
                id=None,
                player_alias=alias[:60],
                visitor_code=dto.visitor_code.strip() if dto.visitor_code else None,
                game_mode=dto.game_mode.strip(),
                score=dto.score,
                barriers_broken=dto.barriers_broken,
                duration_seconds=dto.duration_seconds,
                accuracy_rate=dto.accuracy_rate,
            )
        except ValueError as exc:
            raise ValidationError(str(exc)) from exc

        saved_score = self._barriers_repo.create_score(entity)

        passport_points = 0
        unlocked: list[VisitorAchievement] = []
        if saved_score.visitor_code and self._passport_use_cases is not None:
            passport_points = max(15, min(60, saved_score.score // 50 + saved_score.barriers_broken * 2))
            _, unlocked = self._passport_use_cases.record_activity(
                RecordActivityDTO(
                    visitor_code=saved_score.visitor_code,
                    activity_type="barriers_game",
                    module="barriers",
                    reference_id=f"barriers-{saved_score.id}",
                    title=f"Break the Barriers ({saved_score.game_mode})",
                    points_earned=passport_points,
                    metadata={
                        "score": saved_score.score,
                        "barriers_broken": saved_score.barriers_broken,
                    },
                ),
                allow_duplicate=True,
                latest_game_score=saved_score.score,
                latest_barriers_broken=saved_score.barriers_broken,
            )

        return GameScoreSubmissionResultDTO(
            game_score=saved_score,
            passport_points_awarded=passport_points,
            newly_unlocked_achievements=unlocked,
        )

    def get_leaderboard(
        self,
        *,
        game_mode: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> PaginatedResult[GameScore]:
        """Return paginated leaderboard entries sorted by highest score."""
        pagination = PaginationParams(page=page, page_size=page_size)
        items, total = self._barriers_repo.list_leaderboard(
            game_mode=game_mode,
            offset=pagination.offset,
            limit=pagination.page_size,
        )
        return PaginatedResult(
            items=items,
            total=total,
            page=pagination.page,
            page_size=pagination.page_size,
        )

    def list_achievements(self, *, module: str | None = None) -> list[AchievementDefinition]:
        """List achievement definitions."""
        return self._barriers_repo.list_achievements(module=module)
