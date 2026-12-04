"""Repository interface for Break the Barriers scores and achievements."""

from abc import ABC, abstractmethod

from app.domain.entities.barriers import AchievementDefinition, GameScore


class BarriersRepository(ABC):
    """Port for Break the Barriers scores, leaderboards, and achievement definitions."""

    @abstractmethod
    def create_score(self, game_score: GameScore) -> GameScore:
        """Persist a new gameplay score."""

    @abstractmethod
    def list_leaderboard(
        self,
        *,
        game_mode: str | None = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[GameScore], int]:
        """Return scores sorted descending by score, then accuracy, then duration."""

    @abstractmethod
    def list_achievements(self, *, module: str | None = None) -> list[AchievementDefinition]:
        """Return achievement definitions, optionally filtered by module."""

    @abstractmethod
    def get_achievement_by_code(self, code: str) -> AchievementDefinition | None:
        """Fetch an achievement definition by unique code."""
