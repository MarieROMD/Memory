"""Pydantic v2 schemas for Future Passport."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.domain.entities.passport import CommitmentStatus


class CreateVisitorRequest(BaseModel):
    alias: str = Field(default="Anonymous Explorer", min_length=1, max_length=60)


class PassportActivitySchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    activity_type: str
    module: str
    reference_id: str | None = None
    title: str
    points_earned: int
    metadata: dict[str, str | int | float | bool]
    completed_at: datetime | None = None


class VisitorAchievementSchema(BaseModel):
    achievement_code: str
    title: str
    description: str
    module: str
    points_reward: int
    badge_icon: str
    unlocked_at: datetime | None = None


class CommitmentSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    category: str
    title: str
    description: str
    target_horizon: str
    status: CommitmentStatus
    impact_points: int
    created_at: datetime | None = None
    updated_at: datetime | None = None


class VisitorPassportResponse(BaseModel):
    visitor_code: str
    alias: str
    total_points: int
    rank_title: str
    progress_percentage: float
    modules_completed: list[str]
    next_rank_title: str | None = None
    points_to_next_rank: int
    created_at: datetime | None = None
    last_active_at: datetime | None = None
    activities: list[PassportActivitySchema]
    achievements: list[VisitorAchievementSchema]
    commitments: list[CommitmentSchema]


class RecordActivityRequest(BaseModel):
    activity_type: str = Field(..., min_length=2, max_length=60, examples=["exhibition_visit"])
    module: str = Field(..., min_length=2, max_length=50, examples=["museum"])
    title: str = Field(..., min_length=2, max_length=180, examples=["Explored Sobriety by Design"])
    reference_id: str | None = Field(default=None, max_length=120)
    points_earned: int = Field(default=20, ge=0, le=500)
    metadata: dict[str, str | int | float | bool] = Field(default_factory=dict)


class ActivityRecordedResponse(BaseModel):
    passport: VisitorPassportResponse
    newly_unlocked_achievements: list[VisitorAchievementSchema]


class CreateCommitmentRequest(BaseModel):
    category: str = Field(..., min_length=2, max_length=60, examples=["circular_economy"])
    title: str = Field(..., min_length=3, max_length=160, examples=["Repair Before Replace"])
    description: str = Field(..., min_length=5, max_length=1000)
    target_horizon: str = Field(..., min_length=2, max_length=60, examples=["6 months"])
    impact_points: int = Field(default=35, ge=10, le=200)


class UpdateCommitmentStatusRequest(BaseModel):
    status: CommitmentStatus


class CommitmentMutationResponse(BaseModel):
    commitment: CommitmentSchema
    passport: VisitorPassportResponse
    newly_unlocked_achievements: list[VisitorAchievementSchema]


class CommitmentTemplateSchema(BaseModel):
    code: str
    category: str
    title: str
    description: str
    suggested_horizon: str
    impact_points: int
