"""Digital Museum REST endpoints: categories, exhibitions, innovations, and timeline."""

from fastapi import APIRouter, Depends, Query

from app.application.dto.museum import ExhibitionFilterDTO, InnovationFilterDTO
from app.application.use_cases.museum import MuseumUseCases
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
