"""SQLAlchemy repository for Digital Museum categories, exhibitions, and innovations."""

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.domain.entities.museum import Category, Exhibition, Innovation
from app.domain.repositories.museum_repository import MuseumRepository
from app.infrastructure.database.models import (
    CategoryModel,
    ExhibitionModel,
    InnovationModel,
)


class SQLAlchemyMuseumRepository(MuseumRepository):
    """Persists and queries museum collections via SQLAlchemy 2."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def list_categories(self) -> list[Category]:
        rows = self._session.scalars(select(CategoryModel).order_by(CategoryModel.id)).all()
        return [
            Category(
                id=row.id,
                slug=row.slug,
                name=row.name,
                description=row.description,
                accent_color=row.accent_color,
            )
            for row in rows
        ]

    def list_exhibitions(
        self,
        *,
        featured: bool | None = None,
        search: str | None = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[Exhibition], int]:
        stmt = select(ExhibitionModel)
        count_stmt = select(func.count(ExhibitionModel.id))

        if featured is not None:
            stmt = stmt.where(ExhibitionModel.is_featured == featured)
            count_stmt = count_stmt.where(ExhibitionModel.is_featured == featured)

        if search and search.strip():
            pattern = f"%{search.strip()}%"
            cond = or_(
                ExhibitionModel.title.ilike(pattern),
                ExhibitionModel.subtitle.ilike(pattern),
                ExhibitionModel.description.ilike(pattern),
                ExhibitionModel.sustainability_focus.ilike(pattern),
            )
            stmt = stmt.where(cond)
            count_stmt = count_stmt.where(cond)

        total = int(self._session.scalar(count_stmt) or 0)
        rows = self._session.scalars(
            stmt.order_by(ExhibitionModel.is_featured.desc(), ExhibitionModel.id).offset(offset).limit(limit)
        ).all()
        return [self._to_exhibition_entity(row) for row in rows], total

    def get_exhibition_by_id(self, exhibition_id: int) -> Exhibition | None:
        row = self._session.get(ExhibitionModel, exhibition_id)
        return self._to_exhibition_entity(row) if row else None

    def list_innovations(
        self,
        *,
        category_id: int | None = None,
        category_slug: str | None = None,
        exhibition_id: int | None = None,
        min_year: int | None = None,
        max_year: int | None = None,
        trl_min: int | None = None,
        search: str | None = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[Innovation], int]:
        stmt = select(InnovationModel).options(
            joinedload(InnovationModel.category),
            joinedload(InnovationModel.exhibition),
        )
        count_stmt = select(func.count(InnovationModel.id))

        if category_id is not None:
            stmt = stmt.where(InnovationModel.category_id == category_id)
            count_stmt = count_stmt.where(InnovationModel.category_id == category_id)

        if category_slug:
            stmt = stmt.join(CategoryModel).where(CategoryModel.slug == category_slug)
            count_stmt = count_stmt.join(CategoryModel).where(CategoryModel.slug == category_slug)

        if exhibition_id is not None:
            stmt = stmt.where(InnovationModel.exhibition_id == exhibition_id)
            count_stmt = count_stmt.where(InnovationModel.exhibition_id == exhibition_id)

        if min_year is not None:
            stmt = stmt.where(InnovationModel.year_horizon >= min_year)
            count_stmt = count_stmt.where(InnovationModel.year_horizon >= min_year)

        if max_year is not None:
            stmt = stmt.where(InnovationModel.year_horizon <= max_year)
            count_stmt = count_stmt.where(InnovationModel.year_horizon <= max_year)

        if trl_min is not None:
            stmt = stmt.where(InnovationModel.trl_level >= trl_min)
            count_stmt = count_stmt.where(InnovationModel.trl_level >= trl_min)

        if search and search.strip():
            pattern = f"%{search.strip()}%"
            cond = or_(
                InnovationModel.title.ilike(pattern),
                InnovationModel.summary.ilike(pattern),
                InnovationModel.impact_description.ilike(pattern),
                InnovationModel.origin_region.ilike(pattern),
            )
            stmt = stmt.where(cond)
            count_stmt = count_stmt.where(cond)

        total = int(self._session.scalar(count_stmt) or 0)
        rows = self._session.scalars(
            stmt.order_by(InnovationModel.year_horizon, InnovationModel.id)
            .offset(offset)
            .limit(limit)
        ).all()
        return [self._to_innovation_entity(row) for row in rows], total

    def get_innovation_by_id(self, innovation_id: int) -> Innovation | None:
        stmt = (
            select(InnovationModel)
            .options(
                joinedload(InnovationModel.category),
                joinedload(InnovationModel.exhibition),
            )
            .where(InnovationModel.id == innovation_id)
        )
        row = self._session.scalar(stmt)
        return self._to_innovation_entity(row) if row else None

    def list_timeline_innovations(
        self,
        *,
        category_slug: str | None = None,
        exhibition_id: int | None = None,
    ) -> list[Innovation]:
        items, _ = self.list_innovations(
            category_slug=category_slug,
            exhibition_id=exhibition_id,
            offset=0,
            limit=200,
        )
        return sorted(items, key=lambda i: (i.year_horizon, i.year_introduced, i.id or 0))

    @staticmethod
    def _to_exhibition_entity(row: ExhibitionModel) -> Exhibition:
        return Exhibition(
            id=row.id,
            slug=row.slug,
            title=row.title,
            subtitle=row.subtitle,
            description=row.description,
            curator_note=row.curator_note,
            location_wing=row.location_wing,
            year_start=row.year_start,
            year_end=row.year_end,
            sustainability_focus=row.sustainability_focus,
            is_featured=row.is_featured,
            created_at=row.created_at,
        )

    @staticmethod
    def _to_innovation_entity(row: InnovationModel) -> Innovation:
        return Innovation(
            id=row.id,
            slug=row.slug,
            title=row.title,
            summary=row.summary,
            impact_description=row.impact_description,
            ethical_considerations=row.ethical_considerations,
            year_introduced=row.year_introduced,
            year_horizon=row.year_horizon,
            trl_level=row.trl_level,
            origin_region=row.origin_region,
            artifact_code=row.artifact_code,
            exhibition_id=row.exhibition_id,
            category_id=row.category_id,
            tags=list(row.tags or []),
            category_name=row.category.name if row.category else None,
            exhibition_title=row.exhibition.title if row.exhibition else None,
            created_at=row.created_at,
        )
