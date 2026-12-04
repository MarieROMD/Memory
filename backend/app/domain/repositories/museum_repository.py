"""Repository interface for Digital Museum entities."""

from abc import ABC, abstractmethod

from app.domain.entities.museum import Category, Exhibition, Innovation


class MuseumRepository(ABC):
    """Port for accessing museum categories, exhibitions, and innovations."""

    @abstractmethod
    def list_categories(self) -> list[Category]:
        """Return all museum thematic categories."""

    @abstractmethod
    def list_exhibitions(
        self,
        *,
        featured: bool | None = None,
        search: str | None = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[Exhibition], int]:
        """Return paginated exhibitions and total count."""

    @abstractmethod
    def get_exhibition_by_id(self, exhibition_id: int) -> Exhibition | None:
        """Return a single exhibition by ID."""

    @abstractmethod
    def list_innovations(
        self,
        *,
        category_id: int | None = None,
        category_slug: str | None = None,
        exhibition_id: int | None = None,
        min_year: int | None = None,
        max_year: int | None = None,
        trl_min: int | None = None,
        search: str | None = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[Innovation], int]:
        """Return filtered, paginated innovations and total count."""

    @abstractmethod
    def get_innovation_by_id(self, innovation_id: int) -> Innovation | None:
        """Return a single innovation by ID."""

    @abstractmethod
    def list_timeline_innovations(
        self,
        *,
        category_slug: str | None = None,
        exhibition_id: int | None = None,
    ) -> list[Innovation]:
        """Return innovations ordered chronologically by year_horizon and year_introduced."""
