"""Create the table of the subjects and the exam dates of the degree courses.

Revision ID: 0003
Revises: 0002
Create Date: 2027-01-02 14:05:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

import hub_backend.repositories.news_tables

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "course_copies",
        sa.Column("content", sa.String(), nullable=False),
        sa.Column("course_id", sa.String(), nullable=False),
        sa.Column(
            "collected_at", hub_backend.repositories.news_tables.UtcDateTime(), nullable=False
        ),
        sa.Column("data", sa.String(), nullable=False),
        sa.PrimaryKeyConstraint("content", "course_id"),
    )


def downgrade() -> None:
    op.drop_table("course_copies")
