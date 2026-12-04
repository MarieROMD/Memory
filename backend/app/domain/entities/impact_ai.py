"""IMPACT AI domain entities for knowledge-grounded, transparent museum guidance."""

from dataclasses import dataclass, field
from enum import StrEnum


class UncertaintyLevel(StrEnum):
    """Explicit epistemic uncertainty band communicated to visitors."""

    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


@dataclass(slots=True)
class KnowledgeArticle:
    """Curated museum knowledge base entry used to ground IMPACT AI answers."""

    id: int | None
    slug: str
    title: str
    topic: str
    content: str
    source_name: str
    source_reference: str
    source_url: str | None
    confidence_note: str
    keywords: list[str] = field(default_factory=list)
    recommendations: list[str] = field(default_factory=list)


@dataclass(slots=True)
class SourceReference:
    """Citation returned alongside an IMPACT AI answer."""

    title: str
    source_name: str
    source_reference: str
    source_url: str | None
    relevance_score: float


@dataclass(slots=True)
class ImpactAIResponse:
    """Responsible AI response containing citations, uncertainty, and next steps."""

    answer: str
    provider_mode: str
    model_used: str
    uncertainty_level: UncertaintyLevel
    uncertainty_explanation: str
    limitations: list[str]
    sources: list[SourceReference]
    actionable_recommendations: list[str]
    simplified_summary: str | None = None
    related_innovations: list[dict] = field(default_factory=list)
    recommended_exhibitions: list[dict] = field(default_factory=list)
