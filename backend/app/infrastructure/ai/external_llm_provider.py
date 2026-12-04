"""Optional external OpenAI-compatible LLM provider with strict key protection and fallback."""

import json
import logging

import httpx
from pydantic import SecretStr

from app.application.interfaces.ai_provider import AIProvider, AIProviderResult
from app.core.exceptions import ExternalServiceError
from app.domain.entities.impact_ai import (
    KnowledgeArticle,
    SourceReference,
    UncertaintyLevel,
)
from app.infrastructure.ai.local_fallback_provider import LocalFallbackAIProvider

logger = logging.getLogger(__name__)


class ExternalLLMProvider(AIProvider):
    """Calls an optional OpenAI-compatible chat endpoint using grounded KB context."""

    def __init__(
        self,
        *,
        base_url: str,
        api_key: SecretStr,
        model: str,
        timeout_seconds: float = 15.0,
        fallback_on_error: bool = True,
        fallback_provider: LocalFallbackAIProvider | None = None,
    ) -> None:
        self._base_url = base_url.rstrip("/")
        self._api_key = api_key
        self._model = model
        self._timeout_seconds = timeout_seconds
        self._fallback_on_error = fallback_on_error
        self._fallback_provider = fallback_provider or LocalFallbackAIProvider()

    @property
    def mode_name(self) -> str:
        return "external_llm"

    @property
    def model_name(self) -> str:
        return self._model

    def generate_response(
        self,
        question: str,
        ranked_articles: list[tuple[KnowledgeArticle, float]],
    ) -> AIProviderResult:
        sources = [
            SourceReference(
                title=article.title,
                source_name=article.source_name,
                source_reference=article.source_reference,
                source_url=article.source_url,
                relevance_score=score,
            )
            for article, score in ranked_articles
        ]

        context_blocks = [
            (
                f"[{idx}] {article.title} (Source: {article.source_name} / {article.source_reference})\n"
                f"Confidence note: {article.confidence_note}\n"
                f"Content: {article.content}\n"
                f"Recommendations: {', '.join(article.recommendations)}"
            )
            for idx, (article, _) in enumerate(ranked_articles, start=1)
        ]
        system_prompt = (
            "You are IMPACT AI, the responsible digital museum copilot for HUMANITY 2046. "
            "Answer ONLY using the provided knowledge-base excerpts. If the excerpts do not cover "
            "the question, explicitly say so and set uncertainty_level to 'high'. "
            "Return strict JSON with keys: answer (string), uncertainty_level ('low'|'medium'|'high'), "
            "uncertainty_explanation (string), limitations (array of strings), "
            "actionable_recommendations (array of strings)."
        )
        user_prompt = (
            f"Visitor question: {question}\n\n"
            f"Knowledge Base Context:\n{chr(10).join(context_blocks) if context_blocks else 'No matching KB articles.'}"
        )

        try:
            with httpx.Client(timeout=self._timeout_seconds) as client:
                response = client.post(
                    f"{self._base_url}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {self._api_key.get_secret_value()}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": self._model,
                        "temperature": 0.2,
                        "response_format": {"type": "json_object"},
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                    },
                )
                response.raise_for_status()
                payload = response.json()

            raw_content = payload["choices"][0]["message"]["content"]
            parsed = json.loads(raw_content)
            uncertainty = UncertaintyLevel(parsed.get("uncertainty_level", "medium").lower())

            return AIProviderResult(
                answer=str(parsed["answer"]),
                provider_mode=self.mode_name,
                model_used=self._model,
                uncertainty_level=uncertainty,
                uncertainty_explanation=str(
                    parsed.get(
                        "uncertainty_explanation",
                        "Grounded in museum knowledge-base references.",
                    )
                ),
                limitations=[
                    str(item)
                    for item in parsed.get(
                        "limitations",
                        ["External LLM synthesis bounded by retrieved museum excerpts."],
                    )
                ],
                sources=sources,
                actionable_recommendations=[
                    str(item) for item in parsed.get("actionable_recommendations", [])
                ]
                or ["Review the cited primary references for deeper verification."],
            )
        except Exception as exc:  # noqa: BLE001
            # Never log headers, request objects, or secret keys.
            logger.warning(
                "External AI provider call failed (%s); fallback_on_error=%s",
                type(exc).__name__,
                self._fallback_on_error,
            )
            if not self._fallback_on_error:
                raise ExternalServiceError(
                    "External AI service is currently unavailable. Please retry or use local_fallback mode."
                ) from exc

            fallback_result = self._fallback_provider.generate_response(question, ranked_articles)
            fallback_result.limitations.insert(
                0,
                "External LLM provider was unreachable or returned an invalid payload; safely fell back to local KB synthesis.",
            )
            return fallback_result
