"""Application settings loaded from environment variables."""

from functools import lru_cache
import json
from typing import Literal

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Central configuration backed by environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # Application
    app_name: str = "HUMANITY 2046 Backend"
    app_env: Literal["development", "test", "staging", "production"] = "development"
    app_version: str = "1.0.0"
    debug: bool = False
    api_v1_prefix: str = "/api/v1"
    auto_seed: bool = True

    # Server
    host: str = "0.0.0.0"
    port: int = 8000

    # CORS
    cors_origins: list[str] = Field(
        default_factory=lambda: [
            "http://localhost:3000",
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ]
    )
    cors_allow_credentials: bool = True

    # Database
    database_url: str = "sqlite:///./humanity2046.db"
    database_echo: bool = False

    # IMPACT AI
    ai_provider: Literal["local_fallback", "external_llm"] = "local_fallback"
    ai_fallback_on_error: bool = True
    ai_request_timeout_seconds: float = Field(default=15.0, ge=1.0, le=120.0)
    external_ai_base_url: str = "https://api.openai.com/v1"
    external_ai_api_key: SecretStr | None = None
    external_ai_model: str = "gpt-4o-mini"

    # Logging
    log_level: str = "INFO"

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: object) -> list[str]:
        """Support comma-separated strings or JSON arrays in CORS_ORIGINS."""
        if isinstance(value, list):
            return [str(item).strip() for item in value if str(item).strip()]
        if isinstance(value, str):
            stripped = value.strip()
            if not stripped:
                return []
            if stripped.startswith("["):
                parsed = json.loads(stripped)
                return [str(item).strip() for item in parsed if str(item).strip()]
            return [item.strip() for item in stripped.split(",") if item.strip()]
        raise ValueError("CORS_ORIGINS must be a list or comma-separated string.")

    @field_validator("external_ai_api_key", mode="before")
    @classmethod
    def empty_secret_to_none(cls, value: object) -> object:
        """Normalize blank API key strings to None."""
        if isinstance(value, str) and not value.strip():
            return None
        return value

    @property
    def is_external_ai_configured(self) -> bool:
        """Return True only when an external API key is present without exposing it."""
        return (
            self.external_ai_api_key is not None
            and bool(self.external_ai_api_key.get_secret_value().strip())
        )


@lru_cache
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
