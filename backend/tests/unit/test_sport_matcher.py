"""Unit tests for Smart Sport Advisor domain matching rules."""

from app.domain.entities.sport_advisor import (
    SkillLevel,
    SportProduct,
    SportProductCategory,
)
from app.domain.services.sport_matcher import SportMatcher


def _gravel_bike() -> SportProduct:
    return SportProduct(
        id=1,
        slug="gravel-steel",
        name="Steel Gravel",
        category=SportProductCategory.GRAVEL_BICYCLE,
        tagline="Repairable gravel bike",
        description="Steel frame",
        target_usages=["bikepacking", "mixed_terrain"],
        supported_skill_levels=["beginner", "intermediate", "advanced"],
        available_sizes=["XS", "S", "M", "L", "XL"],
        size_guide={"M": "173-180 cm", "L": "181-188 cm"},
        materials=["4130 Steel"],
        price_eur=1450.0,
        budget_tier="mid_range",
        repairability_score=9.4,
        repairability_notes="Standard BSA bottom bracket",
        replaceable_parts=["UDH hanger", "BSA BB"],
        maintenance_guide=["Check tire pressure weekly"],
        second_life_options=["Refurbish drivetrain"],
        carbon_footprint_kg=98.0,
    )


def _socks() -> SportProduct:
    return SportProduct(
        id=2,
        slug="merino-socks",
        name="Merino Socks",
        category=SportProductCategory.SPORTS_SOCKS,
        tagline="Trail socks",
        description="Recycled merino",
        target_usages=["running", "long_distance_trail"],
        supported_skill_levels=["beginner", "intermediate"],
        available_sizes=["35-38", "39-42", "43-46"],
        size_guide={"39-42": "EU 39-42"},
        materials=["Recycled Merino"],
        price_eur=22.0,
        budget_tier="mid_range",
        repairability_score=8.5,
        repairability_notes="Darnable heel and toe",
        replaceable_parts=["Heel zone"],
        maintenance_guide=["Wash at 30C"],
        second_life_options=["Darn or textile recycle"],
        carbon_footprint_kg=1.4,
    )


def test_gravel_bike_height_resolution_and_repairability() -> None:
    recs = SportMatcher.recommend(
        [_gravel_bike(), _socks()],
        category=SportProductCategory.GRAVEL_BICYCLE,
        usage="bikepacking",
        skill_level=SkillLevel.INTERMEDIATE,
        size_input="M",
        rider_height_cm=184,
        priority="repairability",
    )

    assert len(recs) == 1
    assert recs[0].recommended_size == "L"
    assert "9.4/10" in recs[0].repairability_summary
    assert recs[0].maintenance_advice
    assert recs[0].second_life_advice


def test_sports_socks_exact_size_match() -> None:
    recs = SportMatcher.recommend(
        [_gravel_bike(), _socks()],
        category=SportProductCategory.SPORTS_SOCKS,
        usage="running",
        skill_level=SkillLevel.BEGINNER,
        size_input="39-42",
    )

    assert len(recs) == 1
    assert recs[0].recommended_size == "39-42"
    assert "EU 39-42" in recs[0].size_guidance
