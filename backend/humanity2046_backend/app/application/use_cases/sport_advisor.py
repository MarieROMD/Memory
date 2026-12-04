"""Use cases for Smart Sport Advisor (sports socks and Gravel bicycles)."""

from app.application.dto.common import PaginatedResult, PaginationParams
from app.application.dto.passport import RecordActivityDTO
from app.application.dto.sport_advisor import SportRecommendationRequestDTO
from app.application.use_cases.passport import PassportUseCases
from app.core.exceptions import NotFoundError
from app.domain.entities.sport_advisor import (
    SportProduct,
    SportProductCategory,
    SportRecommendation,
)
from app.domain.repositories.sport_repository import SportRepository
from app.domain.services.sport_matcher import SportMatcher


class SportAdvisorUseCases:
    """Provides circular sport product catalog queries and tailored recommendations."""

    def __init__(
        self,
        sport_repo: SportRepository,
        passport_use_cases: PassportUseCases | None = None,
    ) -> None:
        self._sport_repo = sport_repo
        self._passport_use_cases = passport_use_cases

    def list_products(
        self,
        *,
        category: SportProductCategory | None = None,
        skill_level: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> PaginatedResult[SportProduct]:
        """Return paginated circular sport products."""
        pagination = PaginationParams(page=page, page_size=page_size)
        items, total = self._sport_repo.list_products(
            category=category,
            skill_level=skill_level,
            offset=pagination.offset,
            limit=pagination.page_size,
        )
        return PaginatedResult(
            items=items,
            total=total,
            page=pagination.page,
            page_size=pagination.page_size,
        )

    def get_product(self, product_id: int) -> SportProduct:
        """Return full specifications, repairability, and second-life details."""
        product = self._sport_repo.get_product_by_id(product_id)
        if product is None:
            raise NotFoundError(f"Sport product {product_id} was not found.")
        return product

    def recommend(self, dto: SportRecommendationRequestDTO) -> list[SportRecommendation]:
        """Compute tailored recommendations for sports socks or Gravel bicycles."""
        products, _ = self._sport_repo.list_products(category=dto.category, offset=0, limit=50)
        if not products:
            raise NotFoundError(f"No sport products available for category '{dto.category.value}'.")

        recommendations = SportMatcher.recommend(
            products,
            category=dto.category,
            usage=dto.usage,
            skill_level=dto.skill_level,
            size_input=dto.size,
            rider_height_cm=dto.rider_height_cm,
            budget_tier=dto.budget_tier,
            priority=dto.priority,
            limit=dto.limit,
        )

        if dto.visitor_code and self._passport_use_cases is not None:
            self._passport_use_cases.record_activity(
                RecordActivityDTO(
                    visitor_code=dto.visitor_code,
                    activity_type="sport_advisor_consult",
                    module="sport_advisor",
                    reference_id=f"sport-{dto.category.value}",
                    title=f"Consulted Smart Sport Advisor ({dto.category.value})",
                    points_earned=15,
                    metadata={"usage": dto.usage, "skill_level": dto.skill_level.value},
                ),
                allow_duplicate=False,
            )

        return recommendations
