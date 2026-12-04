"""Logging configuration with secret redaction safeguards."""

import logging
import re


_SECRET_PATTERN = re.compile(
    r"(Bearer\s+[A-Za-z0-9\-._~+/]+=*|sk-[A-Za-z0-9]{10,}|api_key=[A-Za-z0-9\-._]+)",
    re.IGNORECASE,
)


class SecretRedactingFilter(logging.Filter):
    """Filter that masks accidental API keys or bearer tokens in log records."""

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = _SECRET_PATTERN.sub("[REDACTED]", record.msg)
        if record.args:
            sanitized_args = tuple(
                _SECRET_PATTERN.sub("[REDACTED]", arg) if isinstance(arg, str) else arg
                for arg in record.args
            )
            record.args = sanitized_args
        return True


def configure_logging(level: str = "INFO") -> None:
    """Configure root logging level and attach secret redaction."""
    numeric_level = getattr(logging, level.upper(), logging.INFO)
    logging.basicConfig(
        level=numeric_level,
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    )
    redactor = SecretRedactingFilter()
    root_logger = logging.getLogger()
    for handler in root_logger.handlers:
        handler.addFilter(redactor)
