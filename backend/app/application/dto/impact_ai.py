"""DTOs for IMPACT AI use cases."""

from dataclasses import dataclass, field


@dataclass(slots=True)
class AskImpactAIDTO:
    """Input query for the IMPACT AI museum copilot."""

    question: str
    topic_filter: str | None = None
    visitor_code: str | None = None
    mode: str = "standard"
    compare_topic: str | None = None
    conversation_history: list[dict[str, str]] = field(default_factory=list)


@dataclass(slots=True)
class AIStatusDTO:
    """Public non-sensitive status of the active IMPACT AI provider."""

    provider_mode: str
    model_name: str
    external_api_key_configured: bool
    fallback_on_error: bool
    knowledge_base_count: int
