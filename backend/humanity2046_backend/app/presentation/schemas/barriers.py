"""Pydantic v2 schemas for Break the Barriers module."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class SubmitGameScoreRequest(BaseModel):
    player_alias: str = Field(..., min_length=1, max_length=60, examples=["Linus2046"])
    game_mode: str = Field(
        default="accessibility_sprint",
        min_length=2,
        max_length=60,
        examples=["accessibility_sprint"],
    )
    score: int = Field(..., ge=0, le=1_000_000)
    barriers_broken: int = Field(..., ge=0, le=10_000)
    duration_seconds: int = Field(..., ge=1, le=86_400)
    accuracy_rate: float = Field(..., ge=0.0, le=100.0)
    visitor_code: str | None = Field(default=None, max_length=40)


class GameScoreSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    player_alias: str
    visitor_code: str | None = None
    game_mode: str
    score: int
    barriers_broken: int
    duration_seconds: int
    accuracy_rate: float
    created_at: datetime | None = None


class AchievementDefinitionSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    title: str
    description: str
    module: str
    points_reward: int
    criteria_type: str
    criteria_threshold: int
    badge_icon: str


class UnlockedAchievementSchema(BaseModel):
    achievement_code: str
    title: str
    description: str
    module: str
    points_reward: int
    badge_icon: str
    unlocked_at: datetime | None = None


class SubmitGameScoreResponse(BaseModel):
    game_score: GameScoreSchema
    passport_points_awarded: int
    newly_unlocked_achievements: list[UnlockedAchievementSchema]
