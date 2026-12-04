"""DTOs for Smart Sport Advisor use cases."""

from dataclasses import dataclass

from app.domain.entities.sport_advisor import SkillLevel, SportProductCategory


@dataclass(slots=True)
class SportRecommendationRequestDTO:
    """Criteria supplied by a visitor for tailored sport equipment advice."""

    category: SportProductCategory
    usage: str
    skill_level: SkillLevel
    size: str
    rider_height_cm: int | None = None
    budget_tier: str | None = None
    priority: str = "durability"
    limit: int = 3
    visitor_code: str | None = None
