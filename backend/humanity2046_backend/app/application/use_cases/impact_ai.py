"""Use cases for IMPACT AI responsible museum copilot."""

from app.application.dto.common import PaginatedResult, PaginationParams
from app.application.dto.impact_ai import AIStatusDTO, AskImpactAIDTO
from app.application.dto.passport import RecordActivityDTO
from app.application.interfaces.ai_provider import AIProvider
from app.application.use_cases.passport import PassportUseCases
from app.core.exceptions import ValidationError
from app.domain.entities.impact_ai import ImpactAIResponse, KnowledgeArticle
from app.domain.repositories.knowledge_repository import KnowledgeRepository


class ImpactAIUseCases:
    """Coordinates knowledge-base retrieval and responsible AI synthesis."""

    def __init__(
        self,
        knowledge_repo: KnowledgeRepository,
        ai_provider: AIProvider,
        *,
        external_api_key_configured: bool,
        fallback_on_error: bool,
        passport_use_cases: PassportUseCases | None = None,
    ) -> None:
        self._knowledge_repo = knowledge_repo
        self._ai_provider = ai_provider
        self._external_api_key_configured = external_api_key_configured
        self._fallback_on_error = fallback_on_error
        self._passport_use_cases = passport_use_cases

    def ask(self, dto: AskImpactAIDTO) -> ImpactAIResponse:
        """Answer a visitor question using KB context, citations, and uncertainty notes."""
        question = dto.question.strip()
        if len(question) < 3:
            raise ValidationError("Question must contain at least 3 characters.")

        ranked_articles = self._knowledge_repo.search_relevant_articles(
            question,
            topic=dto.topic_filter,
            limit=4,
        )
        provider_result = self._ai_provider.generate_response(question, ranked_articles)

        if dto.visitor_code and self._passport_use_cases is not None:
            self._passport_use_cases.record_activity(
                RecordActivityDTO(
                    visitor_code=dto.visitor_code,
                    activity_type="impact_ai_inquiry",
                    module="impact_ai",
                    reference_id="impact-ai-inquiry",
                    title="Consulted IMPACT AI Copilot",
                    points_earned=15,
                    metadata={"provider_mode": provider_result.provider_mode},
                ),
                allow_duplicate=False,
            )

        return ImpactAIResponse(
            answer=provider_result.answer,
            provider_mode=provider_result.provider_mode,
            model_used=provider_result.model_used,
            uncertainty_level=provider_result.uncertainty_level,
            uncertainty_explanation=provider_result.uncertainty_explanation,
            limitations=provider_result.limitations,
            sources=provider_result.sources,
            actionable_recommendations=provider_result.actionable_recommendations,
        )

    def list_knowledge_base(
        self,
        *,
        topic: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> PaginatedResult[KnowledgeArticle]:
        """List curated knowledge articles powering IMPACT AI."""
        pagination = PaginationParams(page=page, page_size=page_size)
        items, total = self._knowledge_repo.list_articles(
            topic=topic,
            offset=pagination.offset,
            limit=pagination.page_size,
        )
        return PaginatedResult(
            items=items,
            total=total,
            page=pagination.page,
            page_size=pagination.page_size,
        )

    def get_status(self) -> AIStatusDTO:
        """Return transparent non-secret configuration status for IMPACT AI."""
        _, total = self._knowledge_repo.list_articles(offset=0, limit=1)
        return AIStatusDTO(
            provider_mode=self._ai_provider.mode_name,
            model_name=self._ai_provider.model_name,
            external_api_key_configured=self._external_api_key_configured,
            fallback_on_error=self._fallback_on_error,
            knowledge_base_count=total,
        )
