"""SQLAlchemy 2 DeclarativeBase definition."""

from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """Shared declarative base for all ORM models."""
