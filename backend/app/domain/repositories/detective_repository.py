"""Repository interface for Human or AI? detective sessions and questions."""

from abc import ABC, abstractmethod

from app.domain.entities.detective import DetectiveQuestion, DetectiveSession


class DetectiveRepository(ABC):
    """Port for Human or AI? questions and interactive sessions."""

    @abstractmethod
    def list_questions(self) -> list[DetectiveQuestion]:
        """Return all curated verification questions."""

    @abstractmethod
    def get_questions_by_ids(self, question_ids: list[int]) -> list[DetectiveQuestion]:
        """Return questions matching the provided ordered IDs."""

    @abstractmethod
    def create_session(self, session: DetectiveSession) -> DetectiveSession:
        """Persist a new detective session."""

    @abstractmethod
    def get_session(self, session_id: str) -> DetectiveSession | None:
        """Fetch an existing session with recorded answers."""

    @abstractmethod
    def save_session(self, session: DetectiveSession) -> DetectiveSession:
        """Persist updated answers, status, and evaluation on a session."""

    @abstractmethod
    def get_educational_stats(self) -> dict:
        """Return aggregated educational statistics across completed sessions."""
