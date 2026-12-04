"""DTOs for Digital Museum use cases."""

from dataclasses import dataclass

from app.domain.entities.museum import Exhibition, Innovation


@dataclass(slots=True)
class ExhibitionFilterDTO:
    """Query criteria for listing exhibitions."""

    featured: bool | None = None
    search: str | None = None
    page: int = 1
    page_size: int = 20


@dataclass(slots=True)
class InnovationFilterDTO:
    """Query criteria for listing innovations."""

    category_id: int | None = None
    category_slug: str | None = None
    exhibition_id: int | None = None
    min_year: int | None = None
    max_year: int | None = None
    trl_min: int | None = None
    search: str | None = None
    page: int = 1
    page_size: int = 20


@dataclass(slots=True)
class ExhibitionDetailDTO:
    """Exhibition paired with its showcased innovations."""

    exhibition: Exhibition
    innovations: list[Innovation]


@dataclass(slots=True)
class TimelineEraDTO:
    """Chronological grouping of innovations on the 2026-2046 museum timeline."""

    era_label: str
    year_start: int
    year_end: int
    innovations: list[Innovation]
