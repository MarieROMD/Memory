"""Aggregated API v1 router."""

from fastapi import APIRouter

from app.presentation.api.v1 import (
    barriers,
    detective,
    future_twin,
    health,
    impact_ai,
    museum,
    passport,
    quests,
    sport_advisor,
    time_capsule,
)

api_v1_router = APIRouter()
api_v1_router.include_router(health.router)
api_v1_router.include_router(museum.router)
api_v1_router.include_router(impact_ai.router)
api_v1_router.include_router(detective.router)
api_v1_router.include_router(barriers.router)
api_v1_router.include_router(sport_advisor.router)
api_v1_router.include_router(passport.router)
api_v1_router.include_router(future_twin.router)
api_v1_router.include_router(time_capsule.router)
api_v1_router.include_router(quests.router)
