"""The tables of the collected news, as SQLAlchemy models.

The migrations in `hub_backend.migrations` create them; a change here needs a new migration.
"""

from datetime import UTC, datetime

from sqlalchemy import JSON, DateTime, Dialect, Integer, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from sqlalchemy.types import TypeDecorator


class UtcDateTime(TypeDecorator[datetime]):
    """A moment stored in UTC. SQLite keeps no time zone, so it is added back when read."""

    impl = DateTime
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect: Dialect) -> datetime | None:
        if value is None:
            return None
        if value.tzinfo is None:
            raise ValueError("a moment without a time zone cannot be stored")
        return value.astimezone(UTC).replace(tzinfo=None)

    def process_result_value(self, value: object, dialect: Dialect) -> datetime | None:
        if value is None:
            return None
        if not isinstance(value, datetime):
            raise TypeError(f"not a moment: {value!r}")
        return value.replace(tzinfo=UTC)


class Base(DeclarativeBase):
    """The models of the tables of the backend."""


class NewsRow(Base):
    """One collected notice, with its place, its type and the notice it duplicates."""

    __tablename__ = "news"

    url: Mapped[str] = mapped_column(String, primary_key=True)
    source_key: Mapped[str] = mapped_column(String, index=True)
    # A `PageKind`.
    kind: Mapped[str] = mapped_column(String)
    rank: Mapped[int] = mapped_column(Integer)
    department: Mapped[str | None] = mapped_column(String)
    courses: Mapped[list[str]] = mapped_column(JSON)
    title: Mapped[str] = mapped_column(String)
    published_at: Mapped[datetime] = mapped_column(UtcDateTime, index=True)
    # A `NewsType`.
    type: Mapped[str] = mapped_column(String)
    author: Mapped[str | None] = mapped_column(String)
    paragraphs: Mapped[list[str]] = mapped_column(JSON)
    # Each link as {"text": ..., "url": ...}.
    links: Mapped[list[dict[str, str]]] = mapped_column(JSON)
    language: Mapped[str] = mapped_column(String)
    # The address of the notice shown in place of this one, or null if this one is shown.
    duplicate_of: Mapped[str | None] = mapped_column(String)
    first_seen_at: Mapped[datetime] = mapped_column(UtcDateTime)


class CollectionRow(Base):
    """When the last collection finished: a single row, with id 1."""

    __tablename__ = "collections"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    finished_at: Mapped[datetime] = mapped_column(UtcDateTime)
