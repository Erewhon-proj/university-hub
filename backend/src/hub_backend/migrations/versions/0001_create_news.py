"""Create the tables of the collected news and of the last collection.

Revision ID: 0001
Revises: none
Create Date: 2026-12-29 14:50:26.955115
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

import hub_backend.repositories.news_tables

revision: str = "0001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "collections",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column(
            "finished_at", hub_backend.repositories.news_tables.UtcDateTime(), nullable=False
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "news",
        sa.Column("url", sa.String(), nullable=False),
        sa.Column("source_key", sa.String(), nullable=False),
        sa.Column("kind", sa.String(), nullable=False),
        sa.Column("rank", sa.Integer(), nullable=False),
        sa.Column("department", sa.String(), nullable=True),
        sa.Column("courses", sa.JSON(), nullable=False),
        sa.Column("title", sa.String(), nullable=False),
        sa.Column(
            "published_at", hub_backend.repositories.news_tables.UtcDateTime(), nullable=False
        ),
        sa.Column("type", sa.String(), nullable=False),
        sa.Column("author", sa.String(), nullable=True),
        sa.Column("paragraphs", sa.JSON(), nullable=False),
        sa.Column("links", sa.JSON(), nullable=False),
        sa.Column("language", sa.String(), nullable=False),
        sa.Column("duplicate_of", sa.String(), nullable=True),
        sa.Column(
            "first_seen_at", hub_backend.repositories.news_tables.UtcDateTime(), nullable=False
        ),
        sa.PrimaryKeyConstraint("url"),
    )
    with op.batch_alter_table("news", schema=None) as batch_op:
        batch_op.create_index(batch_op.f("ix_news_published_at"), ["published_at"], unique=False)
        batch_op.create_index(batch_op.f("ix_news_source_key"), ["source_key"], unique=False)


def downgrade() -> None:
    with op.batch_alter_table("news", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_news_source_key"))
        batch_op.drop_index(batch_op.f("ix_news_published_at"))

    op.drop_table("news")
    op.drop_table("collections")
