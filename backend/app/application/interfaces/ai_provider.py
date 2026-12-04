"""Abstract AI Provider interface for IMPACT AI."""

from abc import ABC, abstractmethod
from dataclasses import dataclass

from app.domain.entities.impact_ai import (
    KnowledgeArticle,
    SourceReference,
    UncertaintyLevel,
)


@dataclass(slots=True)
class AIProviderResult:
    """Structured output returned by any IMPACT AI provider implementation."""

    answer: str
    provider_mode: str
    model_used: str
    uncertainty_level: UncertaintyLevel
    uncertainty_explanation: str
    limitations: list[str]
    sources: list[SourceReference]
    actionable_recommendations: list[str]


class AIProvider(ABC):
    """Port for generating grounded, responsible answers from knowledge base context."""

    @property
    @abstractmethod
    def mode_name(self) -> str:
        """Identifier of provider mode ('local_fallback' or 'external_llm')."""

    @property
    @abstractmethod
    def model_name(self) -> str:
        """Human-readable model identifier."""

    @abstractmethod
    def generate_response(
        self,
        question: str,
        ranked_articles: list[tuple[KnowledgeArticle, float]],
    ) -> AIProviderResult:
        """Synthesize a grounded answer with sources, uncertainty, and recommendations."""
