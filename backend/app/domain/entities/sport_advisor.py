"""Smart Sport Advisor domain entities for circular sports socks and Gravel bicycles."""

from dataclasses import dataclass, field
from enum import StrEnum


class SportProductCategory(StrEnum):
    """Supported circular sports equipment categories."""

    SPORTS_SOCKS = "sports_socks"
    GRAVEL_BICYCLE = "gravel_bicycle"


class SkillLevel(StrEnum):
    """Visitor sport practice level."""

    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"


@dataclass(slots=True)
class SportProduct:
    """Dynamic circular sport product catalog entry."""

    id: int | None
    slug: str
    name: str
    category: SportProductCategory
    tagline: str
    description: str
    target_usages: list[str]
    supported_skill_levels: list[str]
    available_sizes: list[str]
    size_guide: dict[str, str]
    materials: list[str]
    price_eur: float
    budget_tier: str
    repairability_score: float
    repairability_notes: str
    replaceable_parts: list[str]
    maintenance_guide: list[str]
    second_life_options: list[str]
    carbon_footprint_kg: float
    specs: dict[str, str] = field(default_factory=dict)

    def __post_init__(self) -> None:
        if not 0.0 <= self.repairability_score <= 10.0:
            raise ValueError("repairability_score must be between 0 and 10.")


@dataclass(slots=True)
class SportRecommendation:
    """Tailored recommendation including fit, maintenance, repairability, and second-life."""

    product: SportProduct
    match_score: float
    recommended_size: str
    size_guidance: str
    usage_reasoning: str
    skill_level_fit: str
    maintenance_advice: list[str]
    repairability_summary: str
    second_life_advice: list[str]
