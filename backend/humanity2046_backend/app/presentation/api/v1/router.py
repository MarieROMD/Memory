"""Aggregated API v1 router."""

from fastapi import APIRouter

from app.presentation.api.v1 import (
    barriers,
    detective,
    health,
    impact_ai,
    museum,
    passport,
    sport_advisor,
)

api_v1_router = APIRouter()
api_v1_router.include_router(health.router)
api_v1_router.include_router(museum.router)
api_v1_router.include_router(impact_ai.router)
api_v1_router.include_router(detective.router)
api_v1_router.include_router(barriers.router)
api_v1_router.include_router(sport_advisor.router)
api_v1_router.include_router(passport.router)
