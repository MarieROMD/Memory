"""Break the Barriers REST endpoints: scores, leaderboard, and achievements."""

from fastapi import APIRouter, Depends, Query, status

from app.application.dto.barriers import SubmitGameScoreDTO
from app.application.use_cases.barriers import BarriersUseCases
from app.presentation.dependencies import get_barriers_use_cases
from app.presentation.schemas.barriers import (
    AchievementDefinitionSchema,
    GameScoreSchema,
    SubmitGameScoreRequest,
    SubmitGameScoreResponse,
    UnlockedAchievementSchema,
)
from app.presentation.schemas.common import PaginatedResponse

router = APIRouter(prefix="/barriers", tags=["Break the Barriers"])


@router.post(
    "/scores",
    response_model=SubmitGameScoreResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a Break the Barriers gameplay score",
)
def submit_score(
    payload: SubmitGameScoreRequest,
    use_cases: BarriersUseCases = Depends(get_barriers_use_cases),
) -> SubmitGameScoreResponse:
    result = use_cases.submit_score(
        SubmitGameScoreDTO(
            player_alias=payload.player_alias,
            game_mode=payload.game_mode,
            score=payload.score,
            barriers_broken=payload.barriers_broken,
            duration_seconds=payload.duration_seconds,
            accuracy_rate=payload.accuracy_rate,
            visitor_code=payload.visitor_code,
        )
    )
    return SubmitGameScoreResponse(
        game_score=GameScoreSchema.model_validate(result.game_score),
        passport_points_awarded=result.passport_points_awarded,
        newly_unlocked_achievements=[
            UnlockedAchievementSchema(
                achievement_code=a.achievement_code,
                title=a.title,
                description=a.description,
                module=a.module,
                points_reward=a.points_reward,
                badge_icon=a.badge_icon,
                unlocked_at=a.unlocked_at,
            )
            for a in result.newly_unlocked_achievements
        ],
    )


@router.get(
    "/leaderboard",
    response_model=PaginatedResponse[GameScoreSchema],
    summary="Get Break the Barriers leaderboard",
)
def get_leaderboard(
    game_mode: str | None = Query(default=None, max_length=60),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    use_cases: BarriersUseCases = Depends(get_barriers_use_cases),
) -> PaginatedResponse[GameScoreSchema]:
    result = use_cases.get_leaderboard(game_mode=game_mode, page=page, page_size=page_size)
    return PaginatedResponse(
        items=[GameScoreSchema.model_validate(item) for item in result.items],
        total=result.total,
        page=result.page,
        page_size=result.page_size,
        total_pages=result.total_pages,
    )


@router.get(
    "/achievements",
    response_model=list[AchievementDefinitionSchema],
    summary="List available museum and Break the Barriers achievements",
)
def list_achievements(
    module: str | None = Query(default=None, max_length=50),
    use_cases: BarriersUseCases = Depends(get_barriers_use_cases),
) -> list[AchievementDefinitionSchema]:
    return [
        AchievementDefinitionSchema.model_validate(item)
        for item in use_cases.list_achievements(module=module)
    ]
