"""Create the tables of the Spotted posts and of their last collection.

Revision ID: 0002
Revises: 0001
Create Date: 2027-01-01 20:45:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

import hub_backend.repositories.news_tables

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "spotted_collections",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column(
            "finished_at", hub_backend.repositories.news_tables.UtcDateTime(), nullable=False
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "spotted_posts",
        sa.Column("channel", sa.String(), nullable=False),
        sa.Column("number", sa.Integer(), nullable=False),
        sa.Column(
            "published_at", hub_backend.repositories.news_tables.UtcDateTime(), nullable=False
        ),
        sa.Column("text", sa.String(), nullable=False),
        sa.Column("media", sa.String(), nullable=False),
        sa.PrimaryKeyConstraint("channel", "number"),
    )
    with op.batch_alter_table("spotted_posts", schema=None) as batch_op:
        batch_op.create_index(
            batch_op.f("ix_spotted_posts_published_at"), ["published_at"], unique=False
        )


def downgrade() -> None:
    with op.batch_alter_table("spotted_posts", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_spotted_posts_published_at"))

    op.drop_table("spotted_posts")
    op.drop_table("spotted_collections")
