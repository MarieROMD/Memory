"""Digital Museum REST endpoints: categories, exhibitions, innovations, and timeline."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.application.dto.museum import ExhibitionFilterDTO, InnovationFilterDTO
from app.application.use_cases.museum import MuseumUseCases
from app.infrastructure.database.session import get_db_session
from app.infrastructure.repositories.knowledge_repository import SQLAlchemyKnowledgeRepository
from app.infrastructure.repositories.sport_repository import SQLAlchemySportRepository
from app.presentation.dependencies import get_museum_use_cases
from app.presentation.schemas.common import PaginatedResponse
from app.presentation.schemas.museum import (
    CategorySchema,
    ExhibitionDetailSchema,
    ExhibitionSchema,
    InnovationSchema,
    TimelineEraSchema,
)

router = APIRouter(prefix="/museum", tags=["Digital Museum"])


@router.get("/categories", response_model=list[CategorySchema], summary="List museum categories")
def list_categories(
    use_cases: MuseumUseCases = Depends(get_museum_use_cases),
) -> list[CategorySchema]:
    return [CategorySchema.model_validate(item) for item in use_cases.list_categories()]


@router.get(
    "/exhibitions",
    response_model=PaginatedResponse[ExhibitionSchema],
    summary="List and filter museum exhibitions",
)
def list_exhibitions(
    featured: bool | None = Query(default=None),
    search: str | None = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    use_cases: MuseumUseCases = Depends(get_museum_use_cases),
) -> PaginatedResponse[ExhibitionSchema]:
    result = use_cases.list_exhibitions(
        ExhibitionFilterDTO(
            featured=featured,
            search=search,
            page=page,
            page_size=page_size,
        )
    )
    return PaginatedResponse(
        items=[ExhibitionSchema.model_validate(item) for item in result.items],
        total=result.total,
        page=result.page,
        page_size=result.page_size,
        total_pages=result.total_pages,
    )


@router.get(
    "/exhibitions/{exhibition_id}",
    response_model=ExhibitionDetailSchema,
    summary="Get exhibition details and showcased innovations",
)
def get_exhibition(
    exhibition_id: int,
    use_cases: MuseumUseCases = Depends(get_museum_use_cases),
) -> ExhibitionDetailSchema:
    detail = use_cases.get_exhibition_detail(exhibition_id)
    return ExhibitionDetailSchema(
        exhibition=ExhibitionSchema.model_validate(detail.exhibition),
        innovations=[InnovationSchema.model_validate(item) for item in detail.innovations],
    )


@router.get(
    "/innovations",
    response_model=PaginatedResponse[InnovationSchema],
    summary="Search and filter museum innovations",
)
def list_innovations(
    category_id: int | None = Query(default=None, ge=1),
    category_slug: str | None = Query(default=None, max_length=80),
    exhibition_id: int | None = Query(default=None, ge=1),
    min_year: int | None = Query(default=None, ge=2020, le=2100),
    max_year: int | None = Query(default=None, ge=2020, le=2100),
    trl_min: int | None = Query(default=None, ge=1, le=9),
    search: str | None = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    use_cases: MuseumUseCases = Depends(get_museum_use_cases),
) -> PaginatedResponse[InnovationSchema]:
    result = use_cases.list_innovations(
        InnovationFilterDTO(
            category_id=category_id,
            category_slug=category_slug,
            exhibition_id=exhibition_id,
            min_year=min_year,
            max_year=max_year,
            trl_min=trl_min,
            search=search,
            page=page,
            page_size=page_size,
        )
    )
    return PaginatedResponse(
        items=[InnovationSchema.model_validate(item) for item in result.items],
        total=result.total,
        page=result.page,
        page_size=result.page_size,
        total_pages=result.total_pages,
    )


@router.get(
    "/innovations/{innovation_id}",
    response_model=InnovationSchema,
    summary="Get a single museum innovation",
)
def get_innovation(
    innovation_id: int,
    use_cases: MuseumUseCases = Depends(get_museum_use_cases),
) -> InnovationSchema:
    return InnovationSchema.model_validate(use_cases.get_innovation(innovation_id))


@router.get(
    "/timeline",
    response_model=list[TimelineEraSchema],
    summary="Get 2026–2046 chronological innovation timeline",
)
def get_timeline(
    category_slug: str | None = Query(default=None, max_length=80),
    exhibition_id: int | None = Query(default=None, ge=1),
    use_cases: MuseumUseCases = Depends(get_museum_use_cases),
) -> list[TimelineEraSchema]:
    eras = use_cases.get_timeline(
        category_slug=category_slug,
        exhibition_id=exhibition_id,
    )
    return [
        TimelineEraSchema(
            era_label=era.era_label,
            year_start=era.year_start,
            year_end=era.year_end,
            innovations=[InnovationSchema.model_validate(item) for item in era.innovations],
        )
        for era in eras
    ]


@router.get(
    "/search",
    summary="Global cross-module intelligent search across exhibitions, innovations, archives, and gear",
)
def global_museum_search(
    q: str = Query(..., min_length=2, max_length=120),
    use_cases: MuseumUseCases = Depends(get_museum_use_cases),
    db: Session = Depends(get_db_session),
) -> dict:
    query = q.strip()
    query_lower = query.lower()

    exhibitions = use_cases.list_exhibitions(ExhibitionFilterDTO(search=query, page=1, page_size=8)).items
    innovations = use_cases.list_innovations(InnovationFilterDTO(search=query, page=1, page_size=10)).items

    kb_repo = SQLAlchemyKnowledgeRepository(db)
    ranked_kb = kb_repo.search_relevant_articles(query, limit=6)

    sport_repo = SQLAlchemySportRepository(db)
    all_products, _ = sport_repo.list_products(offset=0, limit=50)
    matched_products = [
        p
        for p in all_products
        if query_lower in p.name.lower()
        or query_lower in p.tagline.lower()
        or query_lower in p.description.lower()
        or any(query_lower in m.lower() for m in p.materials)
    ][:6]

    return {
        "query": query,
        "exhibitions": [ExhibitionSchema.model_validate(e) for e in exhibitions],
        "innovations": [InnovationSchema.model_validate(i) for i in innovations],
        "knowledge_articles": [
            {
                "id": art.id,
                "slug": art.slug,
                "title": art.title,
                "topic": art.topic,
                "source_reference": art.source_reference,
                "relevance_score": score,
            }
            for art, score in ranked_kb
        ],
        "sport_products": [
            {
                "id": p.id,
                "slug": p.slug,
                "name": p.name,
                "category": p.category,
                "tagline": p.tagline,
                "repairability_score": p.repairability_score,
            }
            for p in matched_products
        ],
    }


CONSTELLATION_CONCEPTS = [
    {
        "id": "concept-ai-health",
        "label": "AI & Preventive Health",
        "domain": "resilient-health",
        "description": "Low-power participatory environmental diagnostics & open adaptive prosthetics.",
        "keywords": ["health", "biotech", "copilot", "genomics", "adaptive", "bionic"],
    },
    {
        "id": "concept-renewable-cities",
        "label": "Renewable Energy & Smart Cities",
        "domain": "ecological-transition",
        "description": "Cooperative thermal microgrids, solar roofs, and sponge-city cooling corridors.",
        "keywords": ["thermal", "solar", "microgrid", "sponge", "cooling", "climate", "energy"],
    },
    {
        "id": "concept-circular-industry",
        "label": "Circular Economy & Repair",
        "domain": "circular-mobility",
        "description": "Open repair passports, mono-material fibers, and modular steel frames.",
        "keywords": ["repair", "circular", "gravel", "textile", "open-standard", "right-to-repair"],
    },
    {
        "id": "concept-accessibility-tech",
        "label": "Accessibility & Universal Design",
        "domain": "inclusive-society",
        "description": "Privacy-preserving tactile beacons, WCAG digital craft, and inclusive mobility.",
        "keywords": ["accessibility", "universal-design", "tactile", "para-sport", "inclusion"],
    },
    {
        "id": "concept-biodiversity-urban",
        "label": "Biodiversity & Urban Planning",
        "domain": "ecological-transition",
        "description": "Permeable greenways, urban wetlands, and heat-island equity corridors.",
        "keywords": ["wetlands", "adaptation", "canopy", "gravel-greenways", "2046"],
    },
]


@router.get(
    "/constellation",
    summary="Get Knowledge Constellation graph connecting innovations, concepts, and exhibitions",
)
def get_knowledge_constellation(
    use_cases: MuseumUseCases = Depends(get_museum_use_cases),
) -> dict:
    categories = use_cases.list_categories()
    exhibitions = use_cases.list_exhibitions(ExhibitionFilterDTO(page=1, page_size=50)).items
    innovations = use_cases.list_innovations(InnovationFilterDTO(page=1, page_size=100)).items

    nodes: list[dict] = []
    edges: list[dict] = []

    for cat in categories:
        nodes.append(
            {
                "id": f"cat-{cat.slug}",
                "kind": "category",
                "label": cat.name,
                "subtitle": cat.description,
                "domain": cat.slug,
                "color": cat.accent_color,
                "route": f"/museum?category={cat.slug}",
            }
        )

    for concept in CONSTELLATION_CONCEPTS:
        nodes.append(
            {
                "id": concept["id"],
                "kind": "concept",
                "label": concept["label"],
                "subtitle": concept["description"],
                "domain": concept["domain"],
                "color": "#22D3EE",
                "route": f"/museum?category={concept['domain']}",
            }
        )
        edges.append(
            {
                "source": concept["id"],
                "target": f"cat-{concept['domain']}",
                "relation": "anchors_domain",
            }
        )

    for ex in exhibitions:
        nodes.append(
            {
                "id": f"ex-{ex.id}",
                "kind": "exhibition",
                "label": ex.title,
                "subtitle": ex.subtitle,
                "domain": ex.sustainability_focus,
                "color": "#D4AF63",
                "route": f"/museum?exhibition={ex.id}",
            }
        )

    for inn in innovations:
        inn_node_id = f"inn-{inn.id}"
        nodes.append(
            {
                "id": inn_node_id,
                "kind": "innovation",
                "label": inn.title,
                "subtitle": inn.summary,
                "domain": inn.category_name or "",
                "year_horizon": inn.year_horizon,
                "trl_level": inn.trl_level,
                "artifact_code": inn.artifact_code,
                "tags": inn.tags,
                "color": "#10B981",
                "route": f"/museum?exhibition={inn.exhibition_id}",
            }
        )
        edges.append(
            {
                "source": inn_node_id,
                "target": f"ex-{inn.exhibition_id}",
                "relation": "exhibited_in",
            }
        )
        cat_match = next((c for c in categories if c.id == inn.category_id), None)
        if cat_match:
            edges.append(
                {
                    "source": inn_node_id,
                    "target": f"cat-{cat_match.slug}",
                    "relation": "belongs_to",
                }
            )
        inn_haystack = f"{inn.slug} {inn.title} {inn.summary} {' '.join(inn.tags)}".lower()
        for concept in CONSTELLATION_CONCEPTS:
            if any(kw in inn_haystack for kw in concept["keywords"]):
                edges.append(
                    {
                        "source": inn_node_id,
                        "target": concept["id"],
                        "relation": "intersects_concept",
                    }
                )

    return {"nodes": nodes, "edges": edges}


@router.get(
    "/eco-lab",
    summary="Get Eco Impact Lab lifecycle and trade-off comparison dataset",
)
def get_eco_impact_lab(
    use_cases: MuseumUseCases = Depends(get_museum_use_cases),
    db: Session = Depends(get_db_session),
) -> dict:
    sport_repo = SQLAlchemySportRepository(db)
    products, _ = sport_repo.list_products(offset=0, limit=20)
    innovations = use_cases.list_innovations(InnovationFilterDTO(page=1, page_size=20)).items

    product_analyses = []
    for p in products:
        total_co2 = p.carbon_footprint_kg
        # Illustrative LCA breakdown anchored on verified total carbon_footprint_kg
        lca_stages = [
            {
                "stage": "Raw Materials",
                "share_pct": 42,
                "kg_co2e": round(total_co2 * 0.42, 2),
                "data_quality": "illustrative_estimate",
            },
            {
                "stage": "Manufacturing & Assembly",
                "share_pct": 33,
                "kg_co2e": round(total_co2 * 0.33, 2),
                "data_quality": "illustrative_estimate",
            },
            {
                "stage": "Distribution & Packaging",
                "share_pct": 11,
                "kg_co2e": round(total_co2 * 0.11, 2),
                "data_quality": "illustrative_estimate",
            },
            {
                "stage": "Maintenance & End-of-Life Recovery",
                "share_pct": 14,
                "kg_co2e": round(total_co2 * 0.14, 2),
                "data_quality": "illustrative_estimate",
            },
        ]
        product_analyses.append(
            {
                "id": p.id,
                "slug": p.slug,
                "name": p.name,
                "category": p.category,
                "verified_metrics": {
                    "carbon_footprint_kg": p.carbon_footprint_kg,
                    "repairability_score": p.repairability_score,
                    "price_eur": p.price_eur,
                    "materials": p.materials,
                    "replaceable_parts_count": len(p.replaceable_parts),
                    "data_quality": "verified_museum_record",
                },
                "illustrative_lca_stages": lca_stages,
                "repairability_notes": p.repairability_notes,
                "second_life_options": p.second_life_options,
                "trade_offs": (
                    "Steel/modular frames carry slightly higher initial mass than bonded carbon, "
                    "but extend serviceable life 3x+ through standard non-proprietary parts."
                    if p.category == "gravel_bicycle"
                    else "Natural recycled merino minimizes microplastic shedding, requiring cold-wash care instead of high-heat drying."
                ),
            }
        )

    return {
        "methodology_disclaimer": (
            "Total carbon footprint, repairability scores, and materials come directly from curated "
            "museum records ('verified_museum_record'). Stage-by-stage percentage splits are labeled "
            "'illustrative_estimate' for educational lifecycle visualization."
        ),
        "products": product_analyses,
        "innovations": [
            {
                "id": inn.id,
                "slug": inn.slug,
                "title": inn.title,
                "artifact_code": inn.artifact_code,
                "trl_level": inn.trl_level,
                "year_introduced": inn.year_introduced,
                "year_horizon": inn.year_horizon,
                "impact_description": inn.impact_description,
                "ethical_considerations": inn.ethical_considerations,
                "category_name": inn.category_name,
            }
            for inn in innovations
        ],
    }
