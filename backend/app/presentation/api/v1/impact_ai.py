"""IMPACT AI REST endpoints: grounded copilot, knowledge base, and provider status."""

from fastapi import APIRouter, Depends, Query

from app.application.dto.impact_ai import AskImpactAIDTO
from app.application.use_cases.impact_ai import ImpactAIUseCases
from app.presentation.dependencies import get_impact_ai_use_cases
from app.presentation.schemas.common import PaginatedResponse
from app.presentation.schemas.impact_ai import (
    AIStatusSchema,
    AskImpactAIRequest,
    ImpactAIResponseSchema,
    KnowledgeArticleSchema,
    SourceReferenceSchema,
)

router = APIRouter(prefix="/impact-ai", tags=["IMPACT AI"])


@router.post(
    "/ask",
    response_model=ImpactAIResponseSchema,
    summary="Ask IMPACT AI responsible museum copilot",
)
def ask_impact_ai(
    payload: AskImpactAIRequest,
    use_cases: ImpactAIUseCases = Depends(get_impact_ai_use_cases),
) -> ImpactAIResponseSchema:
    result = use_cases.ask(
        AskImpactAIDTO(
            question=payload.question,
            topic_filter=payload.topic_filter,
            visitor_code=payload.visitor_code,
            mode=payload.mode,
            compare_topic=payload.compare_topic,
            conversation_history=[
                {"role": turn.role, "content": turn.content}
                for turn in payload.conversation_history
            ],
        )
    )
    return ImpactAIResponseSchema(
        answer=result.answer,
        provider_mode=result.provider_mode,
        model_used=result.model_used,
        uncertainty_level=result.uncertainty_level.value,
        uncertainty_explanation=result.uncertainty_explanation,
        limitations=result.limitations,
        sources=[SourceReferenceSchema.model_validate(src) for src in result.sources],
        actionable_recommendations=result.actionable_recommendations,
        simplified_summary=result.simplified_summary,
        related_innovations=result.related_innovations,
        recommended_exhibitions=result.recommended_exhibitions,
    )


@router.get(
    "/knowledge-base",
    response_model=PaginatedResponse[KnowledgeArticleSchema],
    summary="Browse curated IMPACT AI knowledge base articles",
)
def list_knowledge_base(
    topic: str | None = Query(default=None, max_length=80),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    use_cases: ImpactAIUseCases = Depends(get_impact_ai_use_cases),
) -> PaginatedResponse[KnowledgeArticleSchema]:
    result = use_cases.list_knowledge_base(topic=topic, page=page, page_size=page_size)
    return PaginatedResponse(
        items=[KnowledgeArticleSchema.model_validate(item) for item in result.items],
        total=result.total,
        page=result.page,
        page_size=result.page_size,
        total_pages=result.total_pages,
    )


@router.get(
    "/status",
    response_model=AIStatusSchema,
    summary="Inspect active AI provider mode without exposing secrets",
)
def get_ai_status(
    use_cases: ImpactAIUseCases = Depends(get_impact_ai_use_cases),
) -> AIStatusSchema:
    status_dto = use_cases.get_status()
    return AIStatusSchema(
        provider_mode=status_dto.provider_mode,
        model_name=status_dto.model_name,
        external_api_key_configured=status_dto.external_api_key_configured,
        fallback_on_error=status_dto.fallback_on_error,
        knowledge_base_count=status_dto.knowledge_base_count,
    )
