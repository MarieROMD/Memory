"""Future Twin interactive sustainability & resilience simulation endpoints."""

from fastapi import APIRouter, Depends, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.infrastructure.database.models import TwinScenarioModel, VisitorModel
from app.infrastructure.database.session import get_db_session

router = APIRouter(prefix="/future-twin", tags=["Future Twin"])


class TwinParametersSchema(BaseModel):
    renewable_energy_pct: int = Field(default=55, ge=0, le=100)
    water_circularity_pct: int = Field(default=45, ge=0, le=100)
    urban_green_pct: int = Field(default=40, ge=0, le=100)
    sustainable_mobility_pct: int = Field(default=50, ge=0, le=100)
    circular_economy_pct: int = Field(default=48, ge=0, le=100)


class SaveTwinScenarioRequest(BaseModel):
    name: str = Field(..., min_length=3, max_length=120)
    parameters: TwinParametersSchema
    visitor_code: str | None = Field(default=None, max_length=40)


PRESET_SCENARIOS = [
    {
        "slug": "baseline-2026",
        "name": "2026 Trajectory (Current Inertia)",
        "badge": "Reference Baseline",
        "description": "Modest decarbonization and partial urban adaptation reflecting mid-2020s trends.",
        "parameters": {
            "renewable_energy_pct": 32,
            "water_circularity_pct": 24,
            "urban_green_pct": 22,
            "sustainable_mobility_pct": 28,
            "circular_economy_pct": 20,
        },
    },
    {
        "slug": "balanced-transition",
        "name": "2046 Civic Balance",
        "badge": "Balanced Pathway",
        "description": "Coordinated municipal renewables, gravel/rail corridors, and right-to-repair standards.",
        "parameters": {
            "renewable_energy_pct": 74,
            "water_circularity_pct": 66,
            "urban_green_pct": 58,
            "sustainable_mobility_pct": 72,
            "circular_economy_pct": 68,
        },
    },
    {
        "slug": "regenerative-horizon",
        "name": "2046 Regenerative Bioregion",
        "badge": "Deep Ecological Scenario",
        "description": "Near-closed material loops, sponge-city wetlands, and democratic energy commons.",
        "parameters": {
            "renewable_energy_pct": 92,
            "water_circularity_pct": 88,
            "urban_green_pct": 82,
            "sustainable_mobility_pct": 86,
            "circular_economy_pct": 89,
        },
    },
    {
        "slug": "tech-heavy-unequal",
        "name": "High-Clean-Tech, Low-Circularity",
        "badge": "Trade-Off Case Study",
        "description": "Rapid grid electrification without material sobriety or shared green-space equity.",
        "parameters": {
            "renewable_energy_pct": 85,
            "water_circularity_pct": 35,
            "urban_green_pct": 25,
            "sustainable_mobility_pct": 40,
            "circular_economy_pct": 22,
        },
    },
]


def compute_twin_projection(params: TwinParametersSchema) -> dict:
    """Compute illustrative 2046 resilience metrics from parameter weights."""
    ren = params.renewable_energy_pct
    wat = params.water_circularity_pct
    grn = params.urban_green_pct
    mob = params.sustainable_mobility_pct
    crc = params.circular_economy_pct

    co2_reduction_pct = round(min(94.0, ren * 0.42 + mob * 0.28 + crc * 0.22 + grn * 0.05), 1)
    urban_heat_delta_c = round(-1.0 * (grn * 0.036 + wat * 0.012 + mob * 0.008), 2)
    water_stress_index = round(max(6.0, 88.0 - wat * 0.62 - grn * 0.18), 1)
    biodiversity_index = round(min(98.0, 18.0 + grn * 0.56 + wat * 0.16 + crc * 0.12), 1)
    social_equity_score = round(min(97.0, 22.0 + mob * 0.28 + grn * 0.22 + ren * 0.16 + crc * 0.16), 1)
    jobs_transition_index = round(min(96.0, 20.0 + crc * 0.36 + ren * 0.25 + mob * 0.18), 1)
    resilience_score = round(
        (co2_reduction_pct + (100 - water_stress_index) + biodiversity_index + social_equity_score) / 4.0,
        1,
    )

    consequences = []
    if ren >= 75 and crc < 40:
        consequences.append({
            "type": "trade_off",
            "title": "Critical-Mineral Pressure",
            "detail": "High renewable buildout paired with low circularity increases virgin mining demand.",
        })
    if grn >= 65 and wat >= 60:
        consequences.append({
            "type": "synergy",
            "title": "Sponge-City Cooling Effect",
            "detail": "Urban canopy + water retention cut summer peak temperatures and stormwater runoff.",
        })
    if mob >= 70:
        consequences.append({
            "type": "co_benefit",
            "title": "Active Mobility Health Dividend",
            "detail": "Modal shift toward walking, rail, and gravel cycling lowers respiratory illness and transport costs.",
        })
    if social_equity_score < 50:
        consequences.append({
            "type": "risk",
            "title": "Uneven Resilience Access",
            "detail": "Low green-space and transit investment leaves heat-island neighborhoods exposed.",
        })
    if not consequences:
        consequences.append({
            "type": "steady",
            "title": "Moderate Incremental Transition",
            "detail": "Steady gains across sectors; accelerating circular repair and green corridors unlocks deeper synergy.",
        })

    return {
        "environmental_indicators": {
            "co2_reduction_pct": co2_reduction_pct,
            "urban_heat_delta_c": urban_heat_delta_c,
            "water_stress_index": water_stress_index,
            "biodiversity_index": biodiversity_index,
        },
        "social_indicators": {
            "social_equity_score": social_equity_score,
            "jobs_transition_index": jobs_transition_index,
            "horizon_2046_resilience_score": resilience_score,
        },
        "consequences": consequences,
        "epistemic_notice": {
            "classification": "illustrative_museum_simulation",
            "validated_science_anchor": (
                "Directional couplings (passive cooling from urban canopy, modal-shift emission drops, "
                "material recovery reducing embodied carbon) reflect peer-reviewed IPCC & EEA findings."
            ),
            "simulation_caveat": (
                "Exact numerical outputs are simplified linear/weighted museum models for scenario comparison, "
                "not a local meteorological or macroeconomic forecast."
            ),
        },
    }


@router.get("/presets", summary="List curated Future Twin 2046 scenario presets")
def list_twin_presets() -> dict:
    return {
        "presets": [
            {
                **preset,
                "metrics": compute_twin_projection(TwinParametersSchema(**preset["parameters"])),
            }
            for preset in PRESET_SCENARIOS
        ]
    }


@router.post("/simulate", summary="Simulate 2046 city and societal resilience parameters")
def simulate_twin(payload: TwinParametersSchema) -> dict:
    return {
        "parameters": payload.model_dump(),
        "metrics": compute_twin_projection(payload),
    }


@router.get("/scenarios", summary="List saved Future Twin scenarios")
def list_saved_scenarios(
    visitor_code: str | None = Query(default=None, max_length=40),
    db: Session = Depends(get_db_session),
) -> list[dict]:
    stmt = select(TwinScenarioModel).order_by(TwinScenarioModel.created_at.desc()).limit(20)
    if visitor_code:
        stmt = (
            select(TwinScenarioModel)
            .where(TwinScenarioModel.visitor_code == visitor_code)
            .order_by(TwinScenarioModel.created_at.desc())
            .limit(20)
        )
    rows = db.scalars(stmt).all()
    return [
        {
            "id": r.id,
            "name": r.name,
            "parameters": r.parameters_json,
            "metrics": r.metrics_json,
            "created_at": r.created_at.isoformat(),
        }
        for r in rows
    ]


@router.post(
    "/scenarios",
    status_code=status.HTTP_201_CREATED,
    summary="Save a named Future Twin simulation scenario",
)
def save_twin_scenario(
    payload: SaveTwinScenarioRequest,
    db: Session = Depends(get_db_session),
) -> dict:
    if payload.visitor_code:
        visitor = db.scalar(select(VisitorModel).where(VisitorModel.visitor_code == payload.visitor_code))
        if visitor is None:
            raise NotFoundError(f"Visitor '{payload.visitor_code}' was not found.")
    metrics = compute_twin_projection(payload.parameters)
    row = TwinScenarioModel(
        visitor_code=payload.visitor_code,
        name=payload.name.strip(),
        parameters_json=payload.parameters.model_dump(),
        metrics_json=metrics,
        is_preset=False,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {
        "id": row.id,
        "name": row.name,
        "parameters": row.parameters_json,
        "metrics": row.metrics_json,
        "created_at": row.created_at.isoformat(),
    }
