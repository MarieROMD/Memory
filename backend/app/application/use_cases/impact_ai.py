"""Use cases for IMPACT AI responsible museum copilot."""

from app.application.dto.common import PaginatedResult, PaginationParams
from app.application.dto.impact_ai import AIStatusDTO, AskImpactAIDTO
from app.application.dto.passport import RecordActivityDTO
from app.application.interfaces.ai_provider import AIProvider
from app.application.use_cases.passport import PassportUseCases
from app.core.exceptions import ValidationError
from app.domain.entities.impact_ai import ImpactAIResponse, KnowledgeArticle, UncertaintyLevel
from app.domain.repositories.knowledge_repository import KnowledgeRepository
from app.domain.repositories.museum_repository import MuseumRepository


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
        museum_repo: MuseumRepository | None = None,
    ) -> None:
        self._knowledge_repo = knowledge_repo
        self._ai_provider = ai_provider
        self._external_api_key_configured = external_api_key_configured
        self._fallback_on_error = fallback_on_error
        self._passport_use_cases = passport_use_cases
        self._museum_repo = museum_repo

    def ask(self, dto: AskImpactAIDTO) -> ImpactAIResponse:
        """Answer a visitor question using KB context, citations, and uncertainty notes."""
        question = dto.question.strip()
        if len(question) < 3:
            raise ValidationError("Question must contain at least 3 characters.")

        search_query = question
        if dto.conversation_history:
            prior_user_msgs = [
                turn.get("content", "").strip()
                for turn in dto.conversation_history[-3:]
                if turn.get("role") == "user" and turn.get("content")
            ]
            if prior_user_msgs:
                search_query = f"{' '.join(prior_user_msgs)} {question}"

        if dto.mode == "comparison" and dto.compare_topic:
            search_query = f"{search_query} {dto.compare_topic.strip()}"

        ranked_articles = self._knowledge_repo.search_relevant_articles(
            search_query,
            topic=dto.topic_filter,
            limit=4,
        )
        effective_question = question
        if dto.mode == "comparison" and dto.compare_topic:
            effective_question = f"{question} (Compare with: {dto.compare_topic.strip()})"
        elif dto.mode == "simplified":
            effective_question = f"{question} (Plain-language accessible summary requested)"

        provider_result = self._ai_provider.generate_response(effective_question, ranked_articles)

        simplified_summary: str | None = None
        if ranked_articles and provider_result.uncertainty_level != UncertaintyLevel.HIGH:
            top_article = ranked_articles[0][0]
            first_sentence = top_article.content.split(".")[0].strip()
            rec_hint = top_article.recommendations[0] if top_article.recommendations else ""
            simplified_summary = (
                f"In simple terms: {first_sentence}. "
                + (f"Key action: {rec_hint}" if rec_hint else "")
            ).strip()

        related_innovations: list[dict] = []
        recommended_exhibitions: list[dict] = []
        if self._museum_repo is not None and ranked_articles:
            topics = {a.topic.replace("_", " ") for a, _ in ranked_articles}
            keywords = []
            for a, _ in ranked_articles[:2]:
                keywords.extend(a.keywords[:3])
            all_innovations, _ = self._museum_repo.list_innovations(offset=0, limit=50)
            scored_inns: list[tuple[int, dict]] = []
            search_terms = {t.lower() for t in keywords} | {
                word.lower() for word in question.split() if len(word) >= 4
            }
            for inn in all_innovations:
                haystack = f"{inn.title} {inn.summary} {' '.join(inn.tags)} {inn.category_name or ''}".lower()
                hits = sum(1 for term in search_terms if term in haystack)
                if hits > 0:
                    scored_inns.append(
                        (
                            hits,
                            {
                                "id": inn.id,
                                "slug": inn.slug,
                                "title": inn.title,
                                "artifact_code": inn.artifact_code,
                                "category_name": inn.category_name,
                                "year_horizon": inn.year_horizon,
                            },
                        )
                    )
            scored_inns.sort(key=lambda pair: pair[0], reverse=True)
            related_innovations = [item for _, item in scored_inns[:3]]

            all_exhibitions, _ = self._museum_repo.list_exhibitions(offset=0, limit=20)
            for ex in all_exhibitions:
                ex_text = f"{ex.title} {ex.subtitle} {ex.description} {ex.sustainability_focus}".lower()
                if any(term in ex_text for term in search_terms) or any(
                    t.split()[0] in ex_text for t in topics if t
                ):
                    recommended_exhibitions.append(
                        {
                            "id": ex.id,
                            "slug": ex.slug,
                            "title": ex.title,
                            "subtitle": ex.subtitle,
                            "location_wing": ex.location_wing,
                        }
                    )
            recommended_exhibitions = recommended_exhibitions[:2]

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
            simplified_summary=simplified_summary,
            related_innovations=related_innovations,
            recommended_exhibitions=recommended_exhibitions,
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
