"""Repository interface for Smart Sport Advisor products."""

from abc import ABC, abstractmethod

from app.domain.entities.sport_advisor import SportProduct, SportProductCategory


class SportRepository(ABC):
    """Port for querying circular sports products."""

    @abstractmethod
    def list_products(
        self,
        *,
        category: SportProductCategory | None = None,
        skill_level: str | None = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[SportProduct], int]:
        """Return filtered, paginated sport products."""

    @abstractmethod
    def get_product_by_id(self, product_id: int) -> SportProduct | None:
        """Fetch a single product by ID."""
