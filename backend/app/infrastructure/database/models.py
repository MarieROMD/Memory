"""SQLAlchemy 2 ORM models and relationships for all HUMANITY 2046 modules."""

from datetime import UTC, datetime

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.infrastructure.database.base import Base


def utcnow() -> datetime:
    """Return timezone-aware UTC timestamp."""
    return datetime.now(UTC)


class CategoryModel(Base):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    accent_color: Mapped[str] = mapped_column(String(20), nullable=False, default="#00A896")

    innovations: Mapped[list["InnovationModel"]] = relationship(
        back_populates="category", cascade="all, delete-orphan"
    )


class ExhibitionModel(Base):
    __tablename__ = "exhibitions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    subtitle: Mapped[str] = mapped_column(String(240), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    curator_note: Mapped[str] = mapped_column(Text, nullable=False)
    location_wing: Mapped[str] = mapped_column(String(120), nullable=False)
    year_start: Mapped[int] = mapped_column(Integer, nullable=False)
    year_end: Mapped[int] = mapped_column(Integer, nullable=False)
    sustainability_focus: Mapped[str] = mapped_column(String(200), nullable=False)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    innovations: Mapped[list["InnovationModel"]] = relationship(
        back_populates="exhibition", cascade="all, delete-orphan"
    )


class InnovationModel(Base):
    __tablename__ = "innovations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(180), nullable=False, index=True)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    impact_description: Mapped[str] = mapped_column(Text, nullable=False)
    ethical_considerations: Mapped[str] = mapped_column(Text, nullable=False)
    year_introduced: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    year_horizon: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    trl_level: Mapped[int] = mapped_column(Integer, nullable=False)
    origin_region: Mapped[str] = mapped_column(String(120), nullable=False)
    artifact_code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    tags: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    exhibition_id: Mapped[int] = mapped_column(
        ForeignKey("exhibitions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    category_id: Mapped[int] = mapped_column(
        ForeignKey("categories.id", ondelete="CASCADE"), nullable=False, index=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    exhibition: Mapped[ExhibitionModel] = relationship(back_populates="innovations")
    category: Mapped[CategoryModel] = relationship(back_populates="innovations")


class KnowledgeArticleModel(Base):
    __tablename__ = "knowledge_articles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    topic: Mapped[str] = mapped_column(String(80), index=True, nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    source_name: Mapped[str] = mapped_column(String(160), nullable=False)
    source_reference: Mapped[str] = mapped_column(String(160), nullable=False)
    source_url: Mapped[str | None] = mapped_column(String(300), nullable=True)
    confidence_note: Mapped[str] = mapped_column(Text, nullable=False)
    keywords: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    recommendations: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)


class DetectiveQuestionModel(Base):
    __tablename__ = "detective_questions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    scenario_type: Mapped[str] = mapped_column(String(80), nullable=False)
    difficulty: Mapped[str] = mapped_column(String(30), default="intermediate", nullable=False)
    category: Mapped[str] = mapped_column(String(60), default="media_provenance", nullable=False)
    prompt_context: Mapped[str] = mapped_column(Text, nullable=False)
    media_excerpt: Mapped[str] = mapped_column(Text, nullable=False)
    question_text: Mapped[str] = mapped_column(Text, nullable=False)
    options_json: Mapped[list[dict]] = mapped_column(JSON, nullable=False)
    best_option_id: Mapped[str] = mapped_column(String(30), nullable=False)
    pedagogical_explanation: Mapped[str] = mapped_column(Text, nullable=False)
    verification_takeaway: Mapped[str] = mapped_column(Text, nullable=False)


class DetectiveSessionModel(Base):
    __tablename__ = "detective_sessions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    visitor_code: Mapped[str | None] = mapped_column(
        String(40), ForeignKey("visitors.visitor_code", ondelete="SET NULL"), nullable=True, index=True
    )
    question_ids: Mapped[list[int]] = mapped_column(JSON, nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="in_progress", nullable=False)
    answers_json: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    evaluation_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class GameScoreModel(Base):
    __tablename__ = "game_scores"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    player_alias: Mapped[str] = mapped_column(String(60), nullable=False)
    visitor_code: Mapped[str | None] = mapped_column(
        String(40), ForeignKey("visitors.visitor_code", ondelete="SET NULL"), nullable=True, index=True
    )
    game_mode: Mapped[str] = mapped_column(String(60), index=True, nullable=False)
    score: Mapped[int] = mapped_column(Integer, index=True, nullable=False)
    barriers_broken: Mapped[int] = mapped_column(Integer, nullable=False)
    duration_seconds: Mapped[int] = mapped_column(Integer, nullable=False)
    accuracy_rate: Mapped[float] = mapped_column(Float, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class AchievementDefinitionModel(Base):
    __tablename__ = "achievement_definitions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    module: Mapped[str] = mapped_column(String(50), index=True, nullable=False)
    points_reward: Mapped[int] = mapped_column(Integer, nullable=False)
    criteria_type: Mapped[str] = mapped_column(String(60), nullable=False)
    criteria_threshold: Mapped[int] = mapped_column(Integer, nullable=False)
    badge_icon: Mapped[str] = mapped_column(String(40), default="trophy", nullable=False)


class SportProductModel(Base):
    __tablename__ = "sport_products"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    category: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    tagline: Mapped[str] = mapped_column(String(220), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    target_usages: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    supported_skill_levels: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    available_sizes: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    size_guide: Mapped[dict[str, str]] = mapped_column(JSON, default=dict, nullable=False)
    materials: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    price_eur: Mapped[float] = mapped_column(Float, nullable=False)
    budget_tier: Mapped[str] = mapped_column(String(30), nullable=False)
    repairability_score: Mapped[float] = mapped_column(Float, nullable=False)
    repairability_notes: Mapped[str] = mapped_column(Text, nullable=False)
    replaceable_parts: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    maintenance_guide: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    second_life_options: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    carbon_footprint_kg: Mapped[float] = mapped_column(Float, nullable=False)
    specs: Mapped[dict[str, str]] = mapped_column(JSON, default=dict, nullable=False)


class VisitorModel(Base):
    __tablename__ = "visitors"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    visitor_code: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    alias: Mapped[str] = mapped_column(String(60), nullable=False, default="Anonymous Explorer")
    total_points: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    rank_title: Mapped[str] = mapped_column(String(80), default="Curious Explorer", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    last_active_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    activities: Mapped[list["PassportActivityModel"]] = relationship(
        back_populates="visitor", cascade="all, delete-orphan", order_by="PassportActivityModel.completed_at"
    )
    unlocked_achievements: Mapped[list["VisitorAchievementModel"]] = relationship(
        back_populates="visitor", cascade="all, delete-orphan"
    )
    commitments: Mapped[list["CommitmentModel"]] = relationship(
        back_populates="visitor", cascade="all, delete-orphan", order_by="CommitmentModel.created_at"
    )


class PassportActivityModel(Base):
    __tablename__ = "passport_activities"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    visitor_id: Mapped[int] = mapped_column(
        ForeignKey("visitors.id", ondelete="CASCADE"), nullable=False, index=True
    )
    activity_type: Mapped[str] = mapped_column(String(60), nullable=False)
    module: Mapped[str] = mapped_column(String(50), nullable=False)
    reference_id: Mapped[str | None] = mapped_column(String(120), nullable=True)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    points_earned: Mapped[int] = mapped_column(Integer, nullable=False)
    metadata_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    visitor: Mapped[VisitorModel] = relationship(back_populates="activities")


class VisitorAchievementModel(Base):
    __tablename__ = "visitor_achievements"
    __table_args__ = (
        UniqueConstraint("visitor_id", "achievement_id", name="uq_visitor_achievement"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    visitor_id: Mapped[int] = mapped_column(
        ForeignKey("visitors.id", ondelete="CASCADE"), nullable=False, index=True
    )
    achievement_id: Mapped[int] = mapped_column(
        ForeignKey("achievement_definitions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    unlocked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    visitor: Mapped[VisitorModel] = relationship(back_populates="unlocked_achievements")
    achievement: Mapped[AchievementDefinitionModel] = relationship()


class CommitmentModel(Base):
    __tablename__ = "commitments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    visitor_id: Mapped[int] = mapped_column(
        ForeignKey("visitors.id", ondelete="CASCADE"), nullable=False, index=True
    )
    category: Mapped[str] = mapped_column(String(60), nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    target_horizon: Mapped[str] = mapped_column(String(60), nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="pledged", nullable=False)
    impact_points: Mapped[int] = mapped_column(Integer, default=35, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    visitor: Mapped[VisitorModel] = relationship(back_populates="commitments")


class TimeCapsuleModel(Base):
    __tablename__ = "time_capsules"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    visitor_code: Mapped[str | None] = mapped_column(
        String(40), ForeignKey("visitors.visitor_code", ondelete="SET NULL"), nullable=True, index=True
    )
    author_alias: Mapped[str] = mapped_column(String(60), nullable=False, default="Anonymous 2026 Visitor")
    category: Mapped[str] = mapped_column(String(60), index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    target_year: Mapped[int] = mapped_column(Integer, default=2046, nullable=False)
    is_public: Mapped[bool] = mapped_column(Boolean, default=False, index=True, nullable=False)
    resonances_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class QuestProgressModel(Base):
    __tablename__ = "quest_progress"
    __table_args__ = (
        UniqueConstraint("visitor_code", "mission_slug", name="uq_visitor_quest_mission"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    visitor_code: Mapped[str] = mapped_column(
        String(40), ForeignKey("visitors.visitor_code", ondelete="CASCADE"), nullable=False, index=True
    )
    mission_slug: Mapped[str] = mapped_column(String(80), index=True, nullable=False)
    completed_step_ids: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    puzzle_solved: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    xp_earned: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class TwinScenarioModel(Base):
    __tablename__ = "twin_scenarios"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    visitor_code: Mapped[str | None] = mapped_column(
        String(40), ForeignKey("visitors.visitor_code", ondelete="SET NULL"), nullable=True, index=True
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    parameters_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    metrics_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    is_preset: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
