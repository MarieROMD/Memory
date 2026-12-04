"""Pydantic v2 schemas for Smart Sport Advisor."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.domain.entities.sport_advisor import SkillLevel, SportProductCategory


class SportProductSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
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
    specs: dict[str, str]


class SportRecommendationRequest(BaseModel):
    category: SportProductCategory = Field(..., examples=["gravel_bicycle"])
    usage: str = Field(..., min_length=2, max_length=80, examples=["bikepacking"])
    skill_level: SkillLevel = Field(..., examples=["intermediate"])
    size: str = Field(..., min_length=1, max_length=20, examples=["M"])
    rider_height_cm: int | None = Field(default=None, ge=130, le=220)
    budget_tier: Literal["accessible", "mid_range", "performance"] | None = None
    priority: Literal["durability", "repairability", "low_carbon"] = "durability"
    limit: int = Field(default=3, ge=1, le=5)
    visitor_code: str | None = Field(default=None, max_length=40)


class SportRecommendationSchema(BaseModel):
    product: SportProductSchema
    match_score: float
    recommended_size: str
    size_guidance: str
    usage_reasoning: str
    skill_level_fit: str
    maintenance_advice: list[str]
    repairability_summary: str
    second_life_advice: list[str]


class SportRecommendationResponse(BaseModel):
    category: SportProductCategory
    recommendations: list[SportRecommendationSchema]
