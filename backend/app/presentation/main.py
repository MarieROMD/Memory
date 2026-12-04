"""FastAPI application factory and ASGI entrypoint for HUMANITY 2046."""

from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import Settings, get_settings
from app.core.logging import configure_logging
from app.infrastructure.database.base import Base
from app.infrastructure.database.seed import seed_database
from app.infrastructure.database.session import SessionLocal, engine
from app.presentation.api.v1.router import api_v1_router
from app.presentation.error_handlers import register_exception_handlers

OPENAPI_TAGS = [
    {"name": "Health", "description": "Service and database readiness probes."},
    {"name": "Digital Museum", "description": "Exhibitions, innovations, categories, timeline, and search."},
    {"name": "IMPACT AI", "description": "Responsible museum copilot with KB citations, uncertainty, and fallback."},
    {"name": "Human or AI?", "description": "Interactive 5–8 question critical-thinking and verification sessions."},
    {"name": "Break the Barriers", "description": "Accessibility mini-game scores, leaderboard, and achievements."},
    {"name": "Smart Sport Advisor", "description": "Circular equipment guidance for sports socks and Gravel bicycles."},
    {"name": "Future Passport", "description": "Anonymous visitor progression, badges, and real-world commitments."},
    {"name": "Future Twin", "description": "Interactive 2046 resilience & sustainability scenario simulator."},
    {"name": "Time Capsule 2046", "description": "Private and voluntarily shared public messages to humanity in 2046."},
    {"name": "Future Quest", "description": "Thematic museum exploration missions, scientific puzzles, and XP."},
]


def create_app(settings: Settings | None = None, *, init_db: bool = True) -> FastAPI:
    """Create and configure the FastAPI application instance."""
    cfg = settings or get_settings()
    configure_logging(cfg.log_level)

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        if init_db:
            Base.metadata.create_all(bind=engine)
            if cfg.auto_seed:
                with SessionLocal() as session:
                    seed_database(session)
        yield

    application = FastAPI(
        title=cfg.app_name,
        version=cfg.app_version,
        description=(
            "Backend API for **HUMANITY 2046**, a digital museum for La Nuit de l'Info 2026 "
            "built with Clean Architecture, SOLID principles, and responsible AI."
        ),
        openapi_tags=OPENAPI_TAGS,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origins,
        allow_credentials=cfg.cors_allow_credentials,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(application)
    application.include_router(api_v1_router, prefix=cfg.api_v1_prefix)

    @application.get("/", include_in_schema=False)
    def root() -> dict[str, str]:
        return {
            "service": cfg.app_name,
            "version": cfg.app_version,
            "docs": "/docs",
            "api_v1": cfg.api_v1_prefix,
        }

    return application


app = create_app()
