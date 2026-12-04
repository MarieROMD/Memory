"""Future Passport REST endpoints for anonymous visitor progress and commitments."""

from fastapi import APIRouter, Depends, status

from app.application.dto.passport import (
    CreateCommitmentDTO,
    CreateVisitorDTO,
    RecordActivityDTO,
    UpdateCommitmentStatusDTO,
    VisitorPassportSummaryDTO,
)
from app.application.use_cases.passport import PassportUseCases
from app.presentation.dependencies import get_passport_use_cases
from app.presentation.schemas.passport import (
    ActivityRecordedResponse,
    CommitmentMutationResponse,
    CommitmentSchema,
    CommitmentTemplateSchema,
    CreateCommitmentRequest,
    CreateVisitorRequest,
    PassportActivitySchema,
    RecordActivityRequest,
    UpdateCommitmentStatusRequest,
    VisitorAchievementSchema,
    VisitorPassportResponse,
)

router = APIRouter(prefix="/passport", tags=["Future Passport"])


def _to_passport_response(summary: VisitorPassportSummaryDTO) -> VisitorPassportResponse:
    v = summary.visitor
    return VisitorPassportResponse(
        visitor_code=v.visitor_code,
        alias=v.alias,
        total_points=v.total_points,
        rank_title=v.rank_title,
        progress_percentage=summary.progress_percentage,
        modules_completed=summary.modules_completed,
        next_rank_title=summary.next_rank_title,
        points_to_next_rank=summary.points_to_next_rank,
        created_at=v.created_at,
        last_active_at=v.last_active_at,
        activities=[PassportActivitySchema.model_validate(a) for a in v.activities],
        achievements=[
            VisitorAchievementSchema(
                achievement_code=ach.achievement_code,
                title=ach.title,
                description=ach.description,
                module=ach.module,
                points_reward=ach.points_reward,
                badge_icon=ach.badge_icon,
                unlocked_at=ach.unlocked_at,
            )
            for ach in v.achievements
        ],
        commitments=[CommitmentSchema.model_validate(c) for c in v.commitments],
    )


@router.get(
    "/commitments/templates",
    response_model=list[CommitmentTemplateSchema],
    summary="List suggested real-world commitment templates",
)
def list_commitment_templates() -> list[CommitmentTemplateSchema]:
    return [
        CommitmentTemplateSchema(
            code=t.code,
            category=t.category,
            title=t.title,
            description=t.description,
            suggested_horizon=t.suggested_horizon,
            impact_points=t.impact_points,
        )
        for t in PassportUseCases.list_commitment_templates()
    ]


@router.post(
    "/visitors",
    response_model=VisitorPassportResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create an anonymous Future Passport (no personal data stored)",
)
def create_visitor_passport(
    payload: CreateVisitorRequest,
    use_cases: PassportUseCases = Depends(get_passport_use_cases),
) -> VisitorPassportResponse:
    summary = use_cases.create_visitor(CreateVisitorDTO(alias=payload.alias))
    return _to_passport_response(summary)


@router.get(
    "/visitors/{visitor_code}",
    response_model=VisitorPassportResponse,
    summary="Get anonymous Future Passport progress, badges, and commitments",
)
def get_visitor_passport(
    visitor_code: str,
    use_cases: PassportUseCases = Depends(get_passport_use_cases),
) -> VisitorPassportResponse:
    summary = use_cases.get_passport_summary(visitor_code)
    return _to_passport_response(summary)


@router.post(
    "/visitors/{visitor_code}/activities",
    response_model=ActivityRecordedResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Record a completed museum activity onto a Future Passport",
)
def record_activity(
    visitor_code: str,
    payload: RecordActivityRequest,
    use_cases: PassportUseCases = Depends(get_passport_use_cases),
) -> ActivityRecordedResponse:
    summary, unlocked = use_cases.record_activity(
        RecordActivityDTO(
            visitor_code=visitor_code,
            activity_type=payload.activity_type,
            module=payload.module,
            reference_id=payload.reference_id,
            title=payload.title,
            points_earned=payload.points_earned,
            metadata=payload.metadata,
        )
    )
    return ActivityRecordedResponse(
        passport=_to_passport_response(summary),
        newly_unlocked_achievements=[
            VisitorAchievementSchema(
                achievement_code=ach.achievement_code,
                title=ach.title,
                description=ach.description,
                module=ach.module,
                points_reward=ach.points_reward,
                badge_icon=ach.badge_icon,
                unlocked_at=ach.unlocked_at,
            )
            for ach in unlocked
        ],
    )


@router.post(
    "/visitors/{visitor_code}/commitments",
    response_model=CommitmentMutationResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Pledge a real-world ecological or civic commitment",
)
def create_commitment(
    visitor_code: str,
    payload: CreateCommitmentRequest,
    use_cases: PassportUseCases = Depends(get_passport_use_cases),
) -> CommitmentMutationResponse:
    commitment, summary, unlocked = use_cases.create_commitment(
        CreateCommitmentDTO(
            visitor_code=visitor_code,
            category=payload.category,
            title=payload.title,
            description=payload.description,
            target_horizon=payload.target_horizon,
            impact_points=payload.impact_points,
        )
    )
    return CommitmentMutationResponse(
        commitment=CommitmentSchema.model_validate(commitment),
        passport=_to_passport_response(summary),
        newly_unlocked_achievements=[
            VisitorAchievementSchema(
                achievement_code=ach.achievement_code,
                title=ach.title,
                description=ach.description,
                module=ach.module,
                points_reward=ach.points_reward,
                badge_icon=ach.badge_icon,
                unlocked_at=ach.unlocked_at,
            )
            for ach in unlocked
        ],
    )


@router.patch(
    "/visitors/{visitor_code}/commitments/{commitment_id}",
    response_model=CommitmentMutationResponse,
    summary="Update a real-world commitment status (e.g., mark completed)",
)
def update_commitment_status(
    visitor_code: str,
    commitment_id: int,
    payload: UpdateCommitmentStatusRequest,
    use_cases: PassportUseCases = Depends(get_passport_use_cases),
) -> CommitmentMutationResponse:
    commitment, summary, unlocked = use_cases.update_commitment_status(
        UpdateCommitmentStatusDTO(
            visitor_code=visitor_code,
            commitment_id=commitment_id,
            status=payload.status,
        )
    )
    return CommitmentMutationResponse(
        commitment=CommitmentSchema.model_validate(commitment),
        passport=_to_passport_response(summary),
        newly_unlocked_achievements=[
            VisitorAchievementSchema(
                achievement_code=ach.achievement_code,
                title=ach.title,
                description=ach.description,
                module=ach.module,
                points_reward=ach.points_reward,
                badge_icon=ach.badge_icon,
                unlocked_at=ach.unlocked_at,
            )
            for ach in unlocked
        ],
    )
