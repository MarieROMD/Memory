"""Domain and application exceptions independent of HTTP transport."""


class AppError(Exception):
    """Base exception for all controlled domain and application errors."""

    error_code: str = "app_error"

    def __init__(self, message: str, *, details: dict | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.details = details or {}


class NotFoundError(AppError):
    """Raised when a requested resource does not exist."""

    error_code = "not_found"


class ValidationError(AppError):
    """Raised when business or domain validation fails."""

    error_code = "validation_error"


class ConflictError(AppError):
    """Raised when an operation conflicts with existing state."""

    error_code = "conflict"


class ExternalServiceError(AppError):
    """Raised when an optional external service fails safely."""

    error_code = "external_service_error"


class ForbiddenError(AppError):
    """Raised when a visitor is not authorized to modify a resource."""

    error_code = "forbidden"
