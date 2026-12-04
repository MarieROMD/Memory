"""Repository interface for IMPACT AI knowledge base articles."""

from abc import ABC, abstractmethod

from app.domain.entities.impact_ai import KnowledgeArticle


class KnowledgeRepository(ABC):
    """Port for retrieving museum knowledge articles."""

    @abstractmethod
    def list_articles(
        self,
        *,
        topic: str | None = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[KnowledgeArticle], int]:
        """Return paginated knowledge base articles."""

    @abstractmethod
    def search_relevant_articles(
        self,
        query: str,
        *,
        topic: str | None = None,
        limit: int = 4,
    ) -> list[tuple[KnowledgeArticle, float]]:
        """Return candidate articles paired with relevance scores in [0.0, 1.0]."""
