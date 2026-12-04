"""Deterministic local fallback AI provider grounded in the museum knowledge base."""

from app.application.interfaces.ai_provider import AIProvider, AIProviderResult
from app.domain.entities.impact_ai import (
    KnowledgeArticle,
    SourceReference,
    UncertaintyLevel,
)


class LocalFallbackAIProvider(AIProvider):
    """Offline, zero-key IMPACT AI provider synthesizing answers from curated KB entries."""

    @property
    def mode_name(self) -> str:
        return "local_fallback"

    @property
    def model_name(self) -> str:
        return "humanity2046-kb-retriever-v1"

    def generate_response(
        self,
        question: str,
        ranked_articles: list[tuple[KnowledgeArticle, float]],
    ) -> AIProviderResult:
        if not ranked_articles:
            return AIProviderResult(
                answer=(
                    f"No curated HUMANITY 2046 knowledge-base record directly covers '{question}'. "
                    "To avoid fabricating unverified claims, IMPACT AI cannot provide a factual synthesis "
                    "beyond the museum's verified sources. Please explore our Digital Museum exhibitions, "
                    "Smart Sport Advisor, or Human or AI? critical-thinking scenarios for related topics."
                ),
                provider_mode=self.mode_name,
                model_used=self.model_name,
                uncertainty_level=UncertaintyLevel.HIGH,
                uncertainty_explanation=(
                    "High uncertainty: 0 knowledge-base entries matched the query above the relevance threshold."
                ),
                limitations=[
                    "Running in deterministic local fallback mode without generative external LLM synthesis.",
                    "Coverage is strictly bounded by the curated HUMANITY 2046 museum knowledge base.",
                ],
                sources=[],
                actionable_recommendations=[
                    "Rephrase your question with museum keywords (e.g., climate, AI ethics, gravel bike, accessibility, verification).",
                    "Browse GET /api/v1/museum/innovations or GET /api/v1/impact-ai/knowledge-base to inspect available topics.",
                ],
            )

        top_article, top_score = ranked_articles[0]
        sources = [
            SourceReference(
                title=article.title,
                source_name=article.source_name,
                source_reference=article.source_reference,
                source_url=article.source_url,
                relevance_score=score,
            )
            for article, score in ranked_articles
        ]

        if top_score >= 0.45:
            uncertainty_level = UncertaintyLevel.LOW
            uncertainty_explanation = (
                f"Low uncertainty within museum scope: strong alignment with '{top_article.title}' "
                f"(relevance {top_score:.2f}). {top_article.confidence_note}"
            )
        else:
            uncertainty_level = UncertaintyLevel.MEDIUM
            uncertainty_explanation = (
                f"Moderate uncertainty: partial match with '{top_article.title}' "
                f"(relevance {top_score:.2f}). {top_article.confidence_note}"
            )

        lead_paragraphs = [top_article.content]
        if len(ranked_articles) > 1:
            secondary_titles = ", ".join(a.title for a, _ in ranked_articles[1:3])
            lead_paragraphs.append(
                f"Related museum evidence from {secondary_titles}: {ranked_articles[1][0].content}"
            )

        recommendations: list[str] = []
        for article, _ in ranked_articles:
            for rec in article.recommendations:
                if rec not in recommendations:
                    recommendations.append(rec)
            if len(recommendations) >= 4:
                break

        if not recommendations:
            recommendations = [
                "Inspect the primary references cited below before making decisions.",
                "Record a concrete real-world commitment in your Future Passport.",
            ]

        limitations = [
            "Local fallback mode retrieves and synthesizes curated museum articles without external generative inference.",
            "2046 projections represent evidence-informed scenarios rather than guaranteed forecasts.",
        ]

        return AIProviderResult(
            answer="\n\n".join(lead_paragraphs),
            provider_mode=self.mode_name,
            model_used=self.model_name,
            uncertainty_level=uncertainty_level,
            uncertainty_explanation=uncertainty_explanation,
            limitations=limitations,
            sources=sources,
            actionable_recommendations=recommendations[:4],
        )
