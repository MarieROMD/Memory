"""SQLAlchemy repository for Smart Sport Advisor products."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.domain.entities.sport_advisor import SportProduct, SportProductCategory
from app.domain.repositories.sport_repository import SportRepository
from app.infrastructure.database.models import SportProductModel


class SQLAlchemySportRepository(SportRepository):
    """Queries dynamic circular sport equipment from SQLAlchemy."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def list_products(
        self,
        *,
        category: SportProductCategory | None = None,
        skill_level: str | None = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[SportProduct], int]:
        stmt = select(SportProductModel)
        if category is not None:
            stmt = stmt.where(SportProductModel.category == category.value)

        rows = self._session.scalars(stmt.order_by(SportProductModel.id)).all()
        entities = [self._to_entity(row) for row in rows]
        if skill_level and skill_level.strip():
            s = skill_level.strip().lower()
            entities = [
                p for p in entities if s in [lvl.lower() for lvl in p.supported_skill_levels]
            ]

        total = len(entities)
        return entities[offset : offset + limit], total

    def get_product_by_id(self, product_id: int) -> SportProduct | None:
        row = self._session.get(SportProductModel, product_id)
        return self._to_entity(row) if row else None

    @staticmethod
    def _to_entity(row: SportProductModel) -> SportProduct:
        return SportProduct(
            id=row.id,
            slug=row.slug,
            name=row.name,
            category=SportProductCategory(row.category),
            tagline=row.tagline,
            description=row.description,
            target_usages=list(row.target_usages or []),
            supported_skill_levels=list(row.supported_skill_levels or []),
            available_sizes=list(row.available_sizes or []),
            size_guide=dict(row.size_guide or {}),
            materials=list(row.materials or []),
            price_eur=row.price_eur,
            budget_tier=row.budget_tier,
            repairability_score=row.repairability_score,
            repairability_notes=row.repairability_notes,
            replaceable_parts=list(row.replaceable_parts or []),
            maintenance_guide=list(row.maintenance_guide or []),
            second_life_options=list(row.second_life_options or []),
            carbon_footprint_kg=row.carbon_footprint_kg,
            specs=dict(row.specs or {}),
        )
