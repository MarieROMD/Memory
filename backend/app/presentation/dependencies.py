"""FastAPI Dependency Injection wiring connecting infrastructure to use cases."""

from fastapi import Depends
from sqlalchemy.orm import Session

from app.application.interfaces.ai_provider import AIProvider
from app.application.use_cases.barriers import BarriersUseCases
from app.application.use_cases.detective import DetectiveUseCases
from app.application.use_cases.impact_ai import ImpactAIUseCases
from app.application.use_cases.museum import MuseumUseCases
from app.application.use_cases.passport import PassportUseCases
from app.application.use_cases.sport_advisor import SportAdvisorUseCases
from app.core.config import Settings, get_settings
from app.infrastructure.ai.factory import create_ai_provider
from app.infrastructure.database.session import get_db_session
from app.infrastructure.repositories.barriers_repository import SQLAlchemyBarriersRepository
from app.infrastructure.repositories.detective_repository import SQLAlchemyDetectiveRepository
from app.infrastructure.repositories.knowledge_repository import SQLAlchemyKnowledgeRepository
from app.infrastructure.repositories.museum_repository import SQLAlchemyMuseumRepository
from app.infrastructure.repositories.passport_repository import SQLAlchemyPassportRepository
from app.infrastructure.repositories.sport_repository import SQLAlchemySportRepository


def get_ai_provider(settings: Settings = Depends(get_settings)) -> AIProvider:
    """Provide configured IMPACT AI provider."""
    return create_ai_provider(settings)


def get_passport_use_cases(
    db: Session = Depends(get_db_session),
) -> PassportUseCases:
    """Provide Future Passport use cases."""
    return PassportUseCases(
        passport_repo=SQLAlchemyPassportRepository(db),
        barriers_repo=SQLAlchemyBarriersRepository(db),
    )


def get_museum_use_cases(
    db: Session = Depends(get_db_session),
) -> MuseumUseCases:
    """Provide Digital Museum use cases."""
    return MuseumUseCases(museum_repo=SQLAlchemyMuseumRepository(db))


def get_impact_ai_use_cases(
    db: Session = Depends(get_db_session),
    ai_provider: AIProvider = Depends(get_ai_provider),
    settings: Settings = Depends(get_settings),
    passport_uc: PassportUseCases = Depends(get_passport_use_cases),
) -> ImpactAIUseCases:
    """Provide IMPACT AI copilot use cases."""
    return ImpactAIUseCases(
        knowledge_repo=SQLAlchemyKnowledgeRepository(db),
        ai_provider=ai_provider,
        external_api_key_configured=settings.is_external_ai_configured,
        fallback_on_error=settings.ai_fallback_on_error,
        passport_use_cases=passport_uc,
        museum_repo=SQLAlchemyMuseumRepository(db),
    )


def get_detective_use_cases(
    db: Session = Depends(get_db_session),
    passport_uc: PassportUseCases = Depends(get_passport_use_cases),
) -> DetectiveUseCases:
    """Provide Human or AI? detective use cases."""
    return DetectiveUseCases(
        detective_repo=SQLAlchemyDetectiveRepository(db),
        passport_use_cases=passport_uc,
    )


def get_barriers_use_cases(
    db: Session = Depends(get_db_session),
    passport_uc: PassportUseCases = Depends(get_passport_use_cases),
) -> BarriersUseCases:
    """Provide Break the Barriers use cases."""
    return BarriersUseCases(
        barriers_repo=SQLAlchemyBarriersRepository(db),
        passport_use_cases=passport_uc,
    )


def get_sport_advisor_use_cases(
    db: Session = Depends(get_db_session),
    passport_uc: PassportUseCases = Depends(get_passport_use_cases),
) -> SportAdvisorUseCases:
    """Provide Smart Sport Advisor use cases."""
    return SportAdvisorUseCases(
        sport_repo=SQLAlchemySportRepository(db),
        passport_use_cases=passport_uc,
    )
