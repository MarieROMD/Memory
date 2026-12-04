"""Pydantic v2 schemas for IMPACT AI copilot."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ConversationTurnSchema(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=1200)


class AskImpactAIRequest(BaseModel):
    question: str = Field(
        ...,
        min_length=3,
        max_length=1000,
        examples=["How does HUMANITY 2046 keep AI frugal and transparent?"],
    )
    topic_filter: str | None = Field(default=None, max_length=80)
    visitor_code: str | None = Field(default=None, max_length=40)
    mode: Literal["standard", "simplified", "comparison"] = "standard"
    compare_topic: str | None = Field(default=None, max_length=160)
    conversation_history: list[ConversationTurnSchema] = Field(default_factory=list, max_length=10)


class SourceReferenceSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    title: str
    source_name: str
    source_reference: str
    source_url: str | None = None
    relevance_score: float


class ImpactAIResponseSchema(BaseModel):
    answer: str
    provider_mode: str
    model_used: str
    uncertainty_level: str
    uncertainty_explanation: str
    limitations: list[str]
    sources: list[SourceReferenceSchema]
    actionable_recommendations: list[str]
    simplified_summary: str | None = None
    related_innovations: list[dict] = Field(default_factory=list)
    recommended_exhibitions: list[dict] = Field(default_factory=list)


class KnowledgeArticleSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    title: str
    topic: str
    content: str
    source_name: str
    source_reference: str
    source_url: str | None = None
    confidence_note: str
    keywords: list[str]
    recommendations: list[str]


class AIStatusSchema(BaseModel):
    provider_mode: str
    model_name: str
    external_api_key_configured: bool
    fallback_on_error: bool
    knowledge_base_count: int
