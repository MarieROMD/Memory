"""Add signature features tables and detective difficulty/category columns.

Revision ID: 20261204_0002
Revises: 20261203_0001
Create Date: 2026-12-04 00:47:00
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "20261204_0002"
down_revision: Union[str, Sequence[str], None] = "20261203_0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "detective_questions",
        sa.Column("difficulty", sa.String(length=30), nullable=False, server_default="intermediate"),
    )
    op.add_column(
        "detective_questions",
        sa.Column("category", sa.String(length=60), nullable=False, server_default="media_provenance"),
    )

    op.create_table(
        "time_capsules",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("visitor_code", sa.String(length=40), nullable=True),
        sa.Column("author_alias", sa.String(length=60), nullable=False),
        sa.Column("category", sa.String(length=60), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("target_year", sa.Integer(), nullable=False),
        sa.Column("is_public", sa.Boolean(), nullable=False),
        sa.Column("resonances_count", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["visitor_code"], ["visitors.visitor_code"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_time_capsules_visitor_code", "time_capsules", ["visitor_code"])
    op.create_index("ix_time_capsules_category", "time_capsules", ["category"])
    op.create_index("ix_time_capsules_is_public", "time_capsules", ["is_public"])

    op.create_table(
        "quest_progress",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("visitor_code", sa.String(length=40), nullable=False),
        sa.Column("mission_slug", sa.String(length=80), nullable=False),
        sa.Column("completed_step_ids", sa.JSON(), nullable=False),
        sa.Column("puzzle_solved", sa.Boolean(), nullable=False),
        sa.Column("xp_earned", sa.Integer(), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["visitor_code"], ["visitors.visitor_code"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("visitor_code", "mission_slug", name="uq_visitor_quest_mission"),
    )
    op.create_index("ix_quest_progress_visitor_code", "quest_progress", ["visitor_code"])
    op.create_index("ix_quest_progress_mission_slug", "quest_progress", ["mission_slug"])

    op.create_table(
        "twin_scenarios",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("visitor_code", sa.String(length=40), nullable=True),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("parameters_json", sa.JSON(), nullable=False),
        sa.Column("metrics_json", sa.JSON(), nullable=False),
        sa.Column("is_preset", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["visitor_code"], ["visitors.visitor_code"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_twin_scenarios_visitor_code", "twin_scenarios", ["visitor_code"])


def downgrade() -> None:
    op.drop_index("ix_twin_scenarios_visitor_code", table_name="twin_scenarios")
    op.drop_table("twin_scenarios")
    op.drop_index("ix_quest_progress_mission_slug", table_name="quest_progress")
    op.drop_index("ix_quest_progress_visitor_code", table_name="quest_progress")
    op.drop_table("quest_progress")
    op.drop_index("ix_time_capsules_is_public", table_name="time_capsules")
    op.drop_index("ix_time_capsules_category", table_name="time_capsules")
    op.drop_index("ix_time_capsules_visitor_code", table_name="time_capsules")
    op.drop_table("time_capsules")
    op.drop_column("detective_questions", "category")
    op.drop_column("detective_questions", "difficulty")
