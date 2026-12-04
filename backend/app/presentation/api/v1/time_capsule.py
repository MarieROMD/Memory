"""Time Capsule 2046 endpoints for private and voluntarily shared public messages."""

from fastapi import APIRouter, Depends, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenError, NotFoundError, ValidationError
from app.infrastructure.database.models import TimeCapsuleModel, VisitorModel
from app.infrastructure.database.session import get_db_session
from app.presentation.dependencies import get_passport_use_cases
from app.application.dto.passport import RecordActivityDTO
from app.application.use_cases.passport import PassportUseCases

router = APIRouter(prefix="/time-capsules", tags=["Time Capsule 2046"])

CAPSULE_CATEGORIES = [
    "ecological_hope",
    "letter_to_future_self",
    "technology_ethics",
    "community_promise",
    "accessibility_vision",
]


class CreateTimeCapsuleRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=160)
    message: str = Field(..., min_length=10, max_length=2000)
    category: str = Field(..., min_length=3, max_length=60)
    author_alias: str = Field(default="Anonymous 2026 Visitor", min_length=2, max_length=60)
    is_public: bool = False
    consent_public_share: bool = False
    visitor_code: str | None = Field(default=None, max_length=40)


def _to_public_dict(row: TimeCapsuleModel, *, include_privacy: bool = False) -> dict:
    data = {
        "id": row.id,
        "author_alias": row.author_alias,
        "category": row.category,
        "title": row.title,
        "message": row.message,
        "target_year": row.target_year,
        "is_public": row.is_public,
        "resonances_count": row.resonances_count,
        "created_at": row.created_at.isoformat(),
    }
    if include_privacy:
        data["is_owner"] = True
    return data


@router.get("/public", summary="Explore voluntarily shared public Time Capsules for 2046")
def list_public_capsules(
    category: str | None = Query(default=None, max_length=60),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    db: Session = Depends(get_db_session),
) -> dict:
    stmt = select(TimeCapsuleModel).where(TimeCapsuleModel.is_public.is_(True))
    count_stmt = select(func.count(TimeCapsuleModel.id)).where(TimeCapsuleModel.is_public.is_(True))
    if category and category.strip():
        stmt = stmt.where(TimeCapsuleModel.category == category.strip())
        count_stmt = count_stmt.where(TimeCapsuleModel.category == category.strip())

    total = int(db.scalar(count_stmt) or 0)
    offset = (page - 1) * page_size
    rows = db.scalars(
        stmt.order_by(TimeCapsuleModel.resonances_count.desc(), TimeCapsuleModel.created_at.desc())
        .offset(offset)
        .limit(page_size)
    ).all()
    total_pages = max(1, (total + page_size - 1) // page_size)
    return {
        "items": [_to_public_dict(r) for r in rows],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


@router.get("/mine", summary="List capsules belonging to an anonymous visitor code")
def list_my_capsules(
    visitor_code: str = Query(..., min_length=4, max_length=40),
    db: Session = Depends(get_db_session),
) -> list[dict]:
    rows = db.scalars(
        select(TimeCapsuleModel)
        .where(TimeCapsuleModel.visitor_code == visitor_code)
        .order_by(TimeCapsuleModel.created_at.desc())
    ).all()
    return [_to_public_dict(r, include_privacy=True) for r in rows]


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    summary="Create a private or voluntarily public 2046 Time Capsule",
)
def create_time_capsule(
    payload: CreateTimeCapsuleRequest,
    db: Session = Depends(get_db_session),
    passport_uc: PassportUseCases = Depends(get_passport_use_cases),
) -> dict:
    if payload.category not in CAPSULE_CATEGORIES:
        raise ValidationError(f"Invalid capsule category '{payload.category}'.")
    if payload.is_public and not payload.consent_public_share:
        raise ValidationError("Explicit consent (consent_public_share=true) is required to share a capsule publicly.")

    if payload.visitor_code:
        visitor = db.scalar(select(VisitorModel).where(VisitorModel.visitor_code == payload.visitor_code))
        if visitor is None:
            raise NotFoundError(f"Visitor '{payload.visitor_code}' was not found.")

    row = TimeCapsuleModel(
        visitor_code=payload.visitor_code,
        author_alias=payload.author_alias.strip() or "Anonymous 2026 Visitor",
        category=payload.category,
        title=payload.title.strip(),
        message=payload.message.strip(),
        target_year=2046,
        is_public=payload.is_public,
        resonances_count=0,
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    if payload.visitor_code:
        passport_uc.record_activity(
            RecordActivityDTO(
                visitor_code=payload.visitor_code,
                activity_type="time_capsule_sealed",
                module="passport",
                reference_id=f"capsule-{row.id}",
                title=f"Sealed 2046 Time Capsule: {row.title}",
                points_earned=25,
                metadata={"is_public": row.is_public, "category": row.category},
            ),
            allow_duplicate=True,
        )

    return _to_public_dict(row, include_privacy=True)


@router.post("/{capsule_id}/resonate", summary="Send resonance to a public Time Capsule")
def resonate_capsule(
    capsule_id: int,
    db: Session = Depends(get_db_session),
) -> dict:
    row = db.get(TimeCapsuleModel, capsule_id)
    if row is None or not row.is_public:
        raise NotFoundError(f"Public time capsule {capsule_id} was not found.")
    row.resonances_count += 1
    db.commit()
    db.refresh(row)
    return _to_public_dict(row)


@router.delete("/{capsule_id}", summary="Delete your own Time Capsule by matching visitor_code")
def delete_capsule(
    capsule_id: int,
    visitor_code: str = Query(..., min_length=4, max_length=40),
    db: Session = Depends(get_db_session),
) -> dict:
    row = db.get(TimeCapsuleModel, capsule_id)
    if row is None:
        raise NotFoundError(f"Time capsule {capsule_id} was not found.")
    if row.visitor_code != visitor_code:
        raise ForbiddenError("Only the capsule owner can delete this time capsule.")
    db.delete(row)
    db.commit()
    return {"deleted": True, "id": capsule_id}
