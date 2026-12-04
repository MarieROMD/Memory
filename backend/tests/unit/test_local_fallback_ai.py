"""Unit tests for LocalFallbackAIProvider and ExternalLLMProvider fallback behavior."""

import httpx
from pydantic import SecretStr

from app.domain.entities.impact_ai import KnowledgeArticle, UncertaintyLevel
from app.infrastructure.ai.external_llm_provider import ExternalLLMProvider
from app.infrastructure.ai.local_fallback_provider import LocalFallbackAIProvider


def _sample_article() -> KnowledgeArticle:
    return KnowledgeArticle(
        id=1,
        slug="frugal-ai",
        title="Frugal & Accountable AI",
        topic="responsible_ai",
        content="Frugal AI pairs small grounded retrieval with explicit uncertainty.",
        source_name="Ethics Panel",
        source_reference="Charter 2.1",
        source_url="https://example.org/charter",
        confidence_note="High consensus.",
        keywords=["ai", "frugal"],
        recommendations=["Inspect cited primary sources."],
    )


def test_local_fallback_with_matching_article() -> None:
    provider = LocalFallbackAIProvider()
    res = provider.generate_response("How does frugal AI work?", [(_sample_article(), 0.72)])

    assert res.provider_mode == "local_fallback"
    assert res.uncertainty_level == UncertaintyLevel.LOW
    assert len(res.sources) == 1
    assert res.sources[0].source_reference == "Charter 2.1"
    assert res.actionable_recommendations


def test_local_fallback_when_no_articles_match_reports_high_uncertainty() -> None:
    provider = LocalFallbackAIProvider()
    res = provider.generate_response("Unrelated quantum teleportation question", [])

    assert res.uncertainty_level == UncertaintyLevel.HIGH
    assert res.sources == []
    assert "cannot provide a factual synthesis" in res.answer


def test_external_provider_falls_back_safely_without_leaking_key(monkeypatch) -> None:
    def failing_post(*args, **kwargs):
        raise httpx.ConnectError("Connection refused")

    monkeypatch.setattr(httpx.Client, "post", failing_post)

    secret = SecretStr("sk-super-secret-do-not-leak")
    provider = ExternalLLMProvider(
        base_url="https://api.example.invalid/v1",
        api_key=secret,
        model="test-model",
        fallback_on_error=True,
    )
    res = provider.generate_response("Tell me about frugal AI", [(_sample_article(), 0.65)])

    assert res.provider_mode == "local_fallback"
    assert "sk-super-secret-do-not-leak" not in res.answer
    assert all("sk-super-secret-do-not-leak" not in lim for lim in res.limitations)
