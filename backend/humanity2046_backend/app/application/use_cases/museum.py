"""Use cases for the Digital Museum module."""

from app.application.dto.common import PaginatedResult, PaginationParams
from app.application.dto.museum import (
    ExhibitionDetailDTO,
    ExhibitionFilterDTO,
    InnovationFilterDTO,
    TimelineEraDTO,
)
from app.core.exceptions import NotFoundError, ValidationError
from app.domain.entities.museum import Category, Exhibition, Innovation
from app.domain.repositories.museum_repository import MuseumRepository

TIMELINE_ERAS: list[tuple[str, int, int]] = [
    ("Transition Foundations (2026–2030)", 2026, 2030),
    ("Systemic Scaling (2031–2038)", 2031, 2038),
    ("Regenerative Horizon (2039–2046)", 2039, 2046),
]


class MuseumUseCases:
    """Queries exhibitions, categories, innovations, search, and timeline."""

    def __init__(self, museum_repo: MuseumRepository) -> None:
        self._museum_repo = museum_repo

    def list_categories(self) -> list[Category]:
        """Return all museum categories."""
        return self._museum_repo.list_categories()

    def list_exhibitions(self, filters: ExhibitionFilterDTO) -> PaginatedResult[Exhibition]:
        """Return paginated exhibitions with optional featured and text filters."""
        pagination = PaginationParams(page=filters.page, page_size=filters.page_size)
        items, total = self._museum_repo.list_exhibitions(
            featured=filters.featured,
            search=filters.search,
            offset=pagination.offset,
            limit=pagination.page_size,
        )
        return PaginatedResult(
            items=items,
            total=total,
            page=pagination.page,
            page_size=pagination.page_size,
        )

    def get_exhibition_detail(self, exhibition_id: int) -> ExhibitionDetailDTO:
        """Return a single exhibition and its showcased innovations."""
        exhibition = self._museum_repo.get_exhibition_by_id(exhibition_id)
        if exhibition is None:
            raise NotFoundError(f"Exhibition {exhibition_id} was not found.")
        innovations, _ = self._museum_repo.list_innovations(
            exhibition_id=exhibition_id,
            offset=0,
            limit=100,
        )
        return ExhibitionDetailDTO(exhibition=exhibition, innovations=innovations)

    def list_innovations(self, filters: InnovationFilterDTO) -> PaginatedResult[Innovation]:
        """Return filtered, paginated innovations."""
        if (
            filters.min_year is not None
            and filters.max_year is not None
            and filters.min_year > filters.max_year
        ):
            raise ValidationError("min_year cannot be greater than max_year.")

        pagination = PaginationParams(page=filters.page, page_size=filters.page_size)
        items, total = self._museum_repo.list_innovations(
            category_id=filters.category_id,
            category_slug=filters.category_slug,
            exhibition_id=filters.exhibition_id,
            min_year=filters.min_year,
            max_year=filters.max_year,
            trl_min=filters.trl_min,
            search=filters.search,
            offset=pagination.offset,
            limit=pagination.page_size,
        )
        return PaginatedResult(
            items=items,
            total=total,
            page=pagination.page,
            page_size=pagination.page_size,
        )

    def get_innovation(self, innovation_id: int) -> Innovation:
        """Return a single innovation by ID."""
        innovation = self._museum_repo.get_innovation_by_id(innovation_id)
        if innovation is None:
            raise NotFoundError(f"Innovation {innovation_id} was not found.")
        return innovation

    def get_timeline(
        self,
        *,
        category_slug: str | None = None,
        exhibition_id: int | None = None,
    ) -> list[TimelineEraDTO]:
        """Group museum innovations into chronological 2026-2046 transition eras."""
        innovations = self._museum_repo.list_timeline_innovations(
            category_slug=category_slug,
            exhibition_id=exhibition_id,
        )
        eras: list[TimelineEraDTO] = []
        for label, start, end in TIMELINE_ERAS:
            matching = [inn for inn in innovations if start <= inn.year_horizon <= end]
            eras.append(
                TimelineEraDTO(
                    era_label=label,
                    year_start=start,
                    year_end=end,
                    innovations=matching,
                )
            )
        return eras
