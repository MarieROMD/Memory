"""Smart Sport Advisor REST endpoints for sports socks and Gravel bicycles."""

from fastapi import APIRouter, Depends, Query

from app.application.dto.sport_advisor import SportRecommendationRequestDTO
from app.application.use_cases.sport_advisor import SportAdvisorUseCases
from app.domain.entities.sport_advisor import SkillLevel, SportProductCategory
from app.presentation.dependencies import get_sport_advisor_use_cases
from app.presentation.schemas.common import PaginatedResponse
from app.presentation.schemas.sport_advisor import (
    SportProductSchema,
    SportRecommendationRequest,
    SportRecommendationResponse,
    SportRecommendationSchema,
)

router = APIRouter(prefix="/sport-advisor", tags=["Smart Sport Advisor"])


@router.get(
    "/products",
    response_model=PaginatedResponse[SportProductSchema],
    summary="List circular sport products (sports socks and Gravel bicycles)",
)
def list_products(
    category: SportProductCategory | None = Query(default=None),
    skill_level: SkillLevel | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    use_cases: SportAdvisorUseCases = Depends(get_sport_advisor_use_cases),
) -> PaginatedResponse[SportProductSchema]:
    result = use_cases.list_products(
        category=category,
        skill_level=skill_level.value if skill_level else None,
        page=page,
        page_size=page_size,
    )
    return PaginatedResponse(
        items=[SportProductSchema.model_validate(item) for item in result.items],
        total=result.total,
        page=result.page,
        page_size=result.page_size,
        total_pages=result.total_pages,
    )


@router.get(
    "/products/{product_id}",
    response_model=SportProductSchema,
    summary="Get full product specs, maintenance, repairability, and second-life details",
)
def get_product(
    product_id: int,
    use_cases: SportAdvisorUseCases = Depends(get_sport_advisor_use_cases),
) -> SportProductSchema:
    return SportProductSchema.model_validate(use_cases.get_product(product_id))


@router.post(
    "/recommendations",
    response_model=SportRecommendationResponse,
    summary="Generate tailored equipment, sizing, maintenance, and second-life advice",
)
def recommend_sport_equipment(
    payload: SportRecommendationRequest,
    use_cases: SportAdvisorUseCases = Depends(get_sport_advisor_use_cases),
) -> SportRecommendationResponse:
    recs = use_cases.recommend(
        SportRecommendationRequestDTO(
            category=payload.category,
            usage=payload.usage,
            skill_level=payload.skill_level,
            size=payload.size,
            rider_height_cm=payload.rider_height_cm,
            budget_tier=payload.budget_tier,
            priority=payload.priority,
            limit=payload.limit,
            visitor_code=payload.visitor_code,
        )
    )
    return SportRecommendationResponse(
        category=payload.category,
        recommendations=[
            SportRecommendationSchema(
                product=SportProductSchema.model_validate(r.product),
                match_score=r.match_score,
                recommended_size=r.recommended_size,
                size_guidance=r.size_guidance,
                usage_reasoning=r.usage_reasoning,
                skill_level_fit=r.skill_level_fit,
                maintenance_advice=r.maintenance_advice,
                repairability_summary=r.repairability_summary,
                second_life_advice=r.second_life_advice,
            )
            for r in recs
        ],
    )
