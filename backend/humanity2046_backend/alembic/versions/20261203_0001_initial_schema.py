"""Initial schema for HUMANITY 2046 Digital Museum.

Revision ID: 20261203_0001
Revises:
Create Date: 2026-12-03 22:35:00
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "20261203_0001"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "categories",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("slug", sa.String(length=80), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("accent_color", sa.String(length=20), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_categories_slug", "categories", ["slug"], unique=True)

    op.create_table(
        "exhibitions",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("slug", sa.String(length=100), nullable=False),
        sa.Column("title", sa.String(length=180), nullable=False),
        sa.Column("subtitle", sa.String(length=240), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("curator_note", sa.Text(), nullable=False),
        sa.Column("location_wing", sa.String(length=120), nullable=False),
        sa.Column("year_start", sa.Integer(), nullable=False),
        sa.Column("year_end", sa.Integer(), nullable=False),
        sa.Column("sustainability_focus", sa.String(length=200), nullable=False),
        sa.Column("is_featured", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_exhibitions_slug", "exhibitions", ["slug"], unique=True)

    op.create_table(
        "innovations",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("title", sa.String(length=180), nullable=False),
        sa.Column("summary", sa.Text(), nullable=False),
        sa.Column("impact_description", sa.Text(), nullable=False),
        sa.Column("ethical_considerations", sa.Text(), nullable=False),
        sa.Column("year_introduced", sa.Integer(), nullable=False),
        sa.Column("year_horizon", sa.Integer(), nullable=False),
        sa.Column("trl_level", sa.Integer(), nullable=False),
        sa.Column("origin_region", sa.String(length=120), nullable=False),
        sa.Column("artifact_code", sa.String(length=40), nullable=False),
        sa.Column("tags", sa.JSON(), nullable=False),
        sa.Column("exhibition_id", sa.Integer(), nullable=False),
        sa.Column("category_id", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["category_id"], ["categories.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["exhibition_id"], ["exhibitions.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("artifact_code"),
    )
    op.create_index("ix_innovations_category_id", "innovations", ["category_id"])
    op.create_index("ix_innovations_exhibition_id", "innovations", ["exhibition_id"])
    op.create_index("ix_innovations_slug", "innovations", ["slug"], unique=True)
    op.create_index("ix_innovations_title", "innovations", ["title"])
    op.create_index("ix_innovations_year_horizon", "innovations", ["year_horizon"])
    op.create_index("ix_innovations_year_introduced", "innovations", ["year_introduced"])

    op.create_table(
        "knowledge_articles",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("topic", sa.String(length=80), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("source_name", sa.String(length=160), nullable=False),
        sa.Column("source_reference", sa.String(length=160), nullable=False),
        sa.Column("source_url", sa.String(length=300), nullable=True),
        sa.Column("confidence_note", sa.Text(), nullable=False),
        sa.Column("keywords", sa.JSON(), nullable=False),
        sa.Column("recommendations", sa.JSON(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_knowledge_articles_slug", "knowledge_articles", ["slug"], unique=True)
    op.create_index("ix_knowledge_articles_topic", "knowledge_articles", ["topic"])

    op.create_table(
        "detective_questions",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("title", sa.String(length=180), nullable=False),
        sa.Column("scenario_type", sa.String(length=80), nullable=False),
        sa.Column("prompt_context", sa.Text(), nullable=False),
        sa.Column("media_excerpt", sa.Text(), nullable=False),
        sa.Column("question_text", sa.Text(), nullable=False),
        sa.Column("options_json", sa.JSON(), nullable=False),
        sa.Column("best_option_id", sa.String(length=30), nullable=False),
        sa.Column("pedagogical_explanation", sa.Text(), nullable=False),
        sa.Column("verification_takeaway", sa.Text(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_detective_questions_slug", "detective_questions", ["slug"], unique=True)

    op.create_table(
        "achievement_definitions",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("code", sa.String(length=80), nullable=False),
        sa.Column("title", sa.String(length=120), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("module", sa.String(length=50), nullable=False),
        sa.Column("points_reward", sa.Integer(), nullable=False),
        sa.Column("criteria_type", sa.String(length=60), nullable=False),
        sa.Column("criteria_threshold", sa.Integer(), nullable=False),
        sa.Column("badge_icon", sa.String(length=40), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_achievement_definitions_code", "achievement_definitions", ["code"], unique=True)
    op.create_index("ix_achievement_definitions_module", "achievement_definitions", ["module"])

    op.create_table(
        "sport_products",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("category", sa.String(length=40), nullable=False),
        sa.Column("tagline", sa.String(length=220), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("target_usages", sa.JSON(), nullable=False),
        sa.Column("supported_skill_levels", sa.JSON(), nullable=False),
        sa.Column("available_sizes", sa.JSON(), nullable=False),
        sa.Column("size_guide", sa.JSON(), nullable=False),
        sa.Column("materials", sa.JSON(), nullable=False),
        sa.Column("price_eur", sa.Float(), nullable=False),
        sa.Column("budget_tier", sa.String(length=30), nullable=False),
        sa.Column("repairability_score", sa.Float(), nullable=False),
        sa.Column("repairability_notes", sa.Text(), nullable=False),
        sa.Column("replaceable_parts", sa.JSON(), nullable=False),
        sa.Column("maintenance_guide", sa.JSON(), nullable=False),
        sa.Column("second_life_options", sa.JSON(), nullable=False),
        sa.Column("carbon_footprint_kg", sa.Float(), nullable=False),
        sa.Column("specs", sa.JSON(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_sport_products_category", "sport_products", ["category"])
    op.create_index("ix_sport_products_slug", "sport_products", ["slug"], unique=True)

    op.create_table(
        "visitors",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("visitor_code", sa.String(length=40), nullable=False),
        sa.Column("alias", sa.String(length=60), nullable=False),
        sa.Column("total_points", sa.Integer(), nullable=False),
        sa.Column("rank_title", sa.String(length=80), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("last_active_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_visitors_visitor_code", "visitors", ["visitor_code"], unique=True)

    op.create_table(
        "detective_sessions",
        sa.Column("id", sa.String(length=64), nullable=False),
        sa.Column("visitor_code", sa.String(length=40), nullable=True),
        sa.Column("question_ids", sa.JSON(), nullable=False),
        sa.Column("status", sa.String(length=30), nullable=False),
        sa.Column("answers_json", sa.JSON(), nullable=False),
        sa.Column("evaluation_json", sa.JSON(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["visitor_code"], ["visitors.visitor_code"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_detective_sessions_visitor_code", "detective_sessions", ["visitor_code"])

    op.create_table(
        "game_scores",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("player_alias", sa.String(length=60), nullable=False),
        sa.Column("visitor_code", sa.String(length=40), nullable=True),
        sa.Column("game_mode", sa.String(length=60), nullable=False),
        sa.Column("score", sa.Integer(), nullable=False),
        sa.Column("barriers_broken", sa.Integer(), nullable=False),
        sa.Column("duration_seconds", sa.Integer(), nullable=False),
        sa.Column("accuracy_rate", sa.Float(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["visitor_code"], ["visitors.visitor_code"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_game_scores_game_mode", "game_scores", ["game_mode"])
    op.create_index("ix_game_scores_score", "game_scores", ["score"])
    op.create_index("ix_game_scores_visitor_code", "game_scores", ["visitor_code"])

    op.create_table(
        "passport_activities",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("visitor_id", sa.Integer(), nullable=False),
        sa.Column("activity_type", sa.String(length=60), nullable=False),
        sa.Column("module", sa.String(length=50), nullable=False),
        sa.Column("reference_id", sa.String(length=120), nullable=True),
        sa.Column("title", sa.String(length=180), nullable=False),
        sa.Column("points_earned", sa.Integer(), nullable=False),
        sa.Column("metadata_json", sa.JSON(), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["visitor_id"], ["visitors.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_passport_activities_visitor_id", "passport_activities", ["visitor_id"])

    op.create_table(
        "visitor_achievements",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("visitor_id", sa.Integer(), nullable=False),
        sa.Column("achievement_id", sa.Integer(), nullable=False),
        sa.Column("unlocked_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["achievement_id"], ["achievement_definitions.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["visitor_id"], ["visitors.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("visitor_id", "achievement_id", name="uq_visitor_achievement"),
    )
    op.create_index("ix_visitor_achievements_achievement_id", "visitor_achievements", ["achievement_id"])
    op.create_index("ix_visitor_achievements_visitor_id", "visitor_achievements", ["visitor_id"])

    op.create_table(
        "commitments",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("visitor_id", sa.Integer(), nullable=False),
        sa.Column("category", sa.String(length=60), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("target_horizon", sa.String(length=60), nullable=False),
        sa.Column("status", sa.String(length=30), nullable=False),
        sa.Column("impact_points", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["visitor_id"], ["visitors.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_commitments_visitor_id", "commitments", ["visitor_id"])


def downgrade() -> None:
    op.drop_index("ix_commitments_visitor_id", table_name="commitments")
    op.drop_table("commitments")
    op.drop_index("ix_visitor_achievements_visitor_id", table_name="visitor_achievements")
    op.drop_index("ix_visitor_achievements_achievement_id", table_name="visitor_achievements")
    op.drop_table("visitor_achievements")
    op.drop_index("ix_passport_activities_visitor_id", table_name="passport_activities")
    op.drop_table("passport_activities")
    op.drop_index("ix_game_scores_visitor_code", table_name="game_scores")
    op.drop_index("ix_game_scores_score", table_name="game_scores")
    op.drop_index("ix_game_scores_game_mode", table_name="game_scores")
    op.drop_table("game_scores")
    op.drop_index("ix_detective_sessions_visitor_code", table_name="detective_sessions")
    op.drop_table("detective_sessions")
    op.drop_index("ix_visitors_visitor_code", table_name="visitors")
    op.drop_table("visitors")
    op.drop_index("ix_sport_products_slug", table_name="sport_products")
    op.drop_index("ix_sport_products_category", table_name="sport_products")
    op.drop_table("sport_products")
    op.drop_index("ix_achievement_definitions_module", table_name="achievement_definitions")
    op.drop_index("ix_achievement_definitions_code", table_name="achievement_definitions")
    op.drop_table("achievement_definitions")
    op.drop_index("ix_detective_questions_slug", table_name="detective_questions")
    op.drop_table("detective_questions")
    op.drop_index("ix_knowledge_articles_topic", table_name="knowledge_articles")
    op.drop_index("ix_knowledge_articles_slug", table_name="knowledge_articles")
    op.drop_table("knowledge_articles")
    op.drop_index("ix_innovations_year_introduced", table_name="innovations")
    op.drop_index("ix_innovations_year_horizon", table_name="innovations")
    op.drop_index("ix_innovations_title", table_name="innovations")
    op.drop_index("ix_innovations_slug", table_name="innovations")
    op.drop_index("ix_innovations_exhibition_id", table_name="innovations")
    op.drop_index("ix_innovations_category_id", table_name="innovations")
    op.drop_table("innovations")
    op.drop_index("ix_exhibitions_slug", table_name="exhibitions")
    op.drop_table("exhibitions")
    op.drop_index("ix_categories_slug", table_name="categories")
    op.drop_table("categories")
