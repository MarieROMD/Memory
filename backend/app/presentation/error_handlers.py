"""Centralized FastAPI exception handlers returning structured JSON errors."""

import logging

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.core.exceptions import (
    AppError,
    ConflictError,
    ExternalServiceError,
    ForbiddenError,
    NotFoundError,
    ValidationError,
)
from app.presentation.schemas.common import ErrorDetail

logger = logging.getLogger(__name__)


def _build_error_response(
    *,
    status_code: int,
    error_code: str,
    message: str,
    request: Request,
    details: dict | list | None = None,
) -> JSONResponse:
    payload = ErrorDetail(
        error_code=error_code,
        message=message,
        details=details,
        path=request.url.path,
    )
    return JSONResponse(status_code=status_code, content=payload.model_dump())


def register_exception_handlers(app: FastAPI) -> None:
    """Attach domain, validation, HTTP, and catch-all error handlers."""

    @app.exception_handler(NotFoundError)
    async def handle_not_found(request: Request, exc: NotFoundError) -> JSONResponse:
        return _build_error_response(
            status_code=status.HTTP_404_NOT_FOUND,
            error_code=exc.error_code,
            message=exc.message,
            details=exc.details or None,
            request=request,
        )

    @app.exception_handler(ValidationError)
    async def handle_domain_validation(request: Request, exc: ValidationError) -> JSONResponse:
        return _build_error_response(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            error_code=exc.error_code,
            message=exc.message,
            details=exc.details or None,
            request=request,
        )

    @app.exception_handler(ConflictError)
    async def handle_conflict(request: Request, exc: ConflictError) -> JSONResponse:
        return _build_error_response(
            status_code=status.HTTP_409_CONFLICT,
            error_code=exc.error_code,
            message=exc.message,
            details=exc.details or None,
            request=request,
        )

    @app.exception_handler(ExternalServiceError)
    async def handle_external_error(
        request: Request, exc: ExternalServiceError
    ) -> JSONResponse:
        return _build_error_response(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            error_code=exc.error_code,
            message=exc.message,
            details=exc.details or None,
            request=request,
        )

    @app.exception_handler(ForbiddenError)
    async def handle_forbidden(request: Request, exc: ForbiddenError) -> JSONResponse:
        return _build_error_response(
            status_code=status.HTTP_403_FORBIDDEN,
            error_code=exc.error_code,
            message=exc.message,
            details=exc.details or None,
            request=request,
        )

    @app.exception_handler(AppError)
    async def handle_app_error(request: Request, exc: AppError) -> JSONResponse:
        return _build_error_response(
            status_code=status.HTTP_400_BAD_REQUEST,
            error_code=exc.error_code,
            message=exc.message,
            details=exc.details or None,
            request=request,
        )

    @app.exception_handler(RequestValidationError)
    async def handle_request_validation(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        return _build_error_response(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            error_code="request_validation_error",
            message="Request payload or query parameters failed validation.",
            details=exc.errors(),
            request=request,
        )

    @app.exception_handler(HTTPException)
    async def handle_http_exception(request: Request, exc: HTTPException) -> JSONResponse:
        return _build_error_response(
            status_code=exc.status_code,
            error_code="http_error",
            message=str(exc.detail),
            request=request,
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled server exception (%s)", type(exc).__name__)
        return _build_error_response(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            error_code="internal_server_error",
            message="An unexpected internal error occurred.",
            request=request,
        )
