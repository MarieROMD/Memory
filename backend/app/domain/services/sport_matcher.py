"""Pure domain matcher for Smart Sport Advisor (sports socks and Gravel bicycles)."""

from app.domain.entities.sport_advisor import (
    SkillLevel,
    SportProduct,
    SportProductCategory,
    SportRecommendation,
)


class SportMatcher:
    """Scores and explains circular sports gear recommendations."""

    @staticmethod
    def recommend(
        products: list[SportProduct],
        *,
        category: SportProductCategory,
        usage: str,
        skill_level: SkillLevel,
        size_input: str,
        rider_height_cm: int | None = None,
        budget_tier: str | None = None,
        priority: str = "durability",
        limit: int = 3,
    ) -> list[SportRecommendation]:
        """Rank products for the requested category and build complete lifecycle advice."""
        candidates = [p for p in products if p.category == category]
        if not candidates:
            return []

        scored: list[tuple[float, SportProduct]] = []
        usage_norm = usage.strip().lower()
        skill_norm = skill_level.value.lower()
        budget_norm = budget_tier.strip().lower() if budget_tier else None
        priority_norm = priority.strip().lower()

        for product in candidates:
            score = 40.0
            if usage_norm in [u.lower() for u in product.target_usages]:
                score += 25.0
            elif any(usage_norm in u.lower() or u.lower() in usage_norm for u in product.target_usages):
                score += 15.0

            if skill_norm in [s.lower() for s in product.supported_skill_levels]:
                score += 15.0

            if budget_norm and product.budget_tier.lower() == budget_norm:
                score += 10.0

            if priority_norm == "repairability":
                score += product.repairability_score * 1.5
            elif priority_norm == "durability":
                score += product.repairability_score * 1.1
            elif priority_norm == "low_carbon":
                score += max(0.0, 15.0 - (product.carbon_footprint_kg / 20.0))
            else:
                score += product.repairability_score * 0.8

            scored.append((round(min(score, 100.0), 1), product))

        scored.sort(key=lambda item: (-item[0], -item[1].repairability_score, item[1].price_eur))

        recommendations: list[SportRecommendation] = []
        for match_score, product in scored[:limit]:
            rec_size, size_guidance = SportMatcher._resolve_size(
                product=product,
                size_input=size_input,
                rider_height_cm=rider_height_cm,
            )
            usage_reason = SportMatcher._build_usage_reasoning(product, usage_norm)
            skill_fit = SportMatcher._build_skill_fit(product, skill_level)
            repair_summary = (
                f"Repairability index {product.repairability_score}/10. "
                f"{product.repairability_notes} Replaceable components: "
                f"{', '.join(product.replaceable_parts)}."
            )
            recommendations.append(
                SportRecommendation(
                    product=product,
                    match_score=match_score,
                    recommended_size=rec_size,
                    size_guidance=size_guidance,
                    usage_reasoning=usage_reason,
                    skill_level_fit=skill_fit,
                    maintenance_advice=list(product.maintenance_guide),
                    repairability_summary=repair_summary,
                    second_life_advice=list(product.second_life_options),
                )
            )
        return recommendations

    @staticmethod
    def _resolve_size(
        *,
        product: SportProduct,
        size_input: str,
        rider_height_cm: int | None,
    ) -> tuple[str, str]:
        cleaned = size_input.strip().upper()
        if product.category == SportProductCategory.GRAVEL_BICYCLE and rider_height_cm is not None:
            if rider_height_cm < 165:
                inferred = "XS"
            elif rider_height_cm < 173:
                inferred = "S"
            elif rider_height_cm < 181:
                inferred = "M"
            elif rider_height_cm < 189:
                inferred = "L"
            else:
                inferred = "XL"
            target = inferred if inferred in product.available_sizes else product.available_sizes[0]
            guide_note = product.size_guide.get(target, "Standard gravel endurance geometry.")
            return (
                target,
                f"Based on rider height {rider_height_cm} cm (requested '{size_input}'), frame size {target} is recommended: {guide_note}",
            )

        for available in product.available_sizes:
            if available.upper() == cleaned or cleaned in available.upper():
                guide_note = product.size_guide.get(available, "Confirmed in available range.")
                return available, f"Matched size {available}: {guide_note}"

        fallback = product.available_sizes[min(1, len(product.available_sizes) - 1)]
        guide_note = product.size_guide.get(fallback, "Closest standard fit.")
        return (
            fallback,
            f"Requested size '{size_input}' did not match an exact tag; closest standard option is {fallback} ({guide_note}).",
        )

    @staticmethod
    def _build_usage_reasoning(product: SportProduct, usage_norm: str) -> str:
        usages_display = ", ".join(product.target_usages)
        if usage_norm in [u.lower() for u in product.target_usages]:
            return (
                f"{product.name} is purpose-built for '{usage_norm}' (supported profiles: {usages_display}) "
                f"with an estimated lifecycle footprint of {product.carbon_footprint_kg} kg CO2e."
            )
        return (
            f"{product.name} primarily targets {usages_display}; it can adapt to '{usage_norm}' "
            f"with appropriate setup and maintenance."
        )

    @staticmethod
    def _build_skill_fit(product: SportProduct, skill_level: SkillLevel) -> str:
        if skill_level.value in [s.lower() for s in product.supported_skill_levels]:
            return (
                f"Well suited for {skill_level.value} athletes: ergonomic geometry and "
                f"serviceable components match your progression without premature replacement."
            )
        return (
            f"Primarily tuned for {', '.join(product.supported_skill_levels)} users; "
            f"{skill_level.value} riders should review setup guidance before purchase."
        )
