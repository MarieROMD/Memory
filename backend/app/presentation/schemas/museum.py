"""Pydantic v2 schemas for the Digital Museum module."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class CategorySchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    description: str
    accent_color: str


class ExhibitionSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    title: str
    subtitle: str
    description: str
    curator_note: str
    location_wing: str
    year_start: int
    year_end: int
    sustainability_focus: str
    is_featured: bool
    created_at: datetime | None = None


class InnovationSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    title: str
    summary: str
    impact_description: str
    ethical_considerations: str
    year_introduced: int
    year_horizon: int
    trl_level: int
    origin_region: str
    artifact_code: str
    exhibition_id: int
    category_id: int
    tags: list[str]
    category_name: str | None = None
    exhibition_title: str | None = None
    created_at: datetime | None = None


class ExhibitionDetailSchema(BaseModel):
    exhibition: ExhibitionSchema
    innovations: list[InnovationSchema]


class TimelineEraSchema(BaseModel):
    era_label: str
    year_start: int
    year_end: int
    innovations: list[InnovationSchema]
