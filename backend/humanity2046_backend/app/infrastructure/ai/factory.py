"""Factory creating the configured IMPACT AI provider without leaking secrets."""

from app.application.interfaces.ai_provider import AIProvider
from app.core.config import Settings
from app.infrastructure.ai.external_llm_provider import ExternalLLMProvider
from app.infrastructure.ai.local_fallback_provider import LocalFallbackAIProvider


def create_ai_provider(settings: Settings) -> AIProvider:
    """Select ExternalLLMProvider when enabled & keyed, otherwise LocalFallbackAIProvider."""
    local_provider = LocalFallbackAIProvider()
    if (
        settings.ai_provider == "external_llm"
        and settings.is_external_ai_configured
        and settings.external_ai_api_key is not None
    ):
        return ExternalLLMProvider(
            base_url=settings.external_ai_base_url,
            api_key=settings.external_ai_api_key,
            model=settings.external_ai_model,
            timeout_seconds=settings.ai_request_timeout_seconds,
            fallback_on_error=settings.ai_fallback_on_error,
            fallback_provider=local_provider,
        )
    return local_provider
