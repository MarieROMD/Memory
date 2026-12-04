"""Digital Museum domain entities: categories, exhibitions, and innovations."""

from dataclasses import dataclass, field
from datetime import datetime


@dataclass(slots=True)
class Category:
    """Thematic pillar of the HUMANITY 2046 digital museum."""

    id: int | None
    slug: str
    name: str
    description: str
    accent_color: str = "#00A896"


@dataclass(slots=True)
class Exhibition:
    """Curated museum exhibition spanning a thematic transition to 2046."""

    id: int | None
    slug: str
    title: str
    subtitle: str
    description: str
    curator_note: str
    location_wing: str
    year_start: int
    year_end: int
    sustainability_focus: str
    is_featured: bool = False
    created_at: datetime | None = None


@dataclass(slots=True)
class Innovation:
    """Individual innovation artifact showcased in an exhibition."""

    id: int | None
    slug: str
    title: str
    summary: str
    impact_description: str
    ethical_considerations: str
    year_introduced: int
    year_horizon: int
    trl_level: int
    origin_region: str
    artifact_code: str
    exhibition_id: int
    category_id: int
    tags: list[str] = field(default_factory=list)
    category_name: str | None = None
    exhibition_title: str | None = None
    created_at: datetime | None = None

    def __post_init__(self) -> None:
        if not 1 <= self.trl_level <= 9:
            raise ValueError("Technology Readiness Level (trl_level) must be between 1 and 9.")
        if self.year_horizon < self.year_introduced:
            raise ValueError("year_horizon cannot precede year_introduced.")
