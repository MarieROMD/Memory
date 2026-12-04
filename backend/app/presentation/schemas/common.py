"""Shared pagination and error response schemas."""

from typing import Generic, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class PaginatedResponse(BaseModel, Generic[T]):
    """Standard paginated list envelope."""

    items: list[T]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_pages: int = Field(ge=0)


class ErrorDetail(BaseModel):
    """Consistent structured error envelope."""

    error_code: str
    message: str
    details: dict | list | None = None
    path: str | None = None
