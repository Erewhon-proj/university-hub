"""The tables of the collected Spotted posts, as SQLAlchemy models.

They share the declarative base of the news, so that one metadata holds every table of the backend.
The migrations in `hub_backend.migrations` create them; a change here needs a new migration.
"""

from datetime import datetime

from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from hub_backend.repositories.news_tables import Base, UtcDateTime


class SpottedPostRow(Base):
    """One post of a Spotted channel: no picture, view, reaction or name."""

    __tablename__ = "spotted_posts"

    channel: Mapped[str] = mapped_column(String, primary_key=True)
    number: Mapped[int] = mapped_column(Integer, primary_key=True)
    published_at: Mapped[datetime] = mapped_column(UtcDateTime, index=True)
    text: Mapped[str] = mapped_column(String)
    # A `SpottedMedia`.
    media: Mapped[str] = mapped_column(String)


class SpottedCollectionRow(Base):
    """When the last collection of the posts finished: a single row, with id 1."""

    __tablename__ = "spotted_collections"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    finished_at: Mapped[datetime] = mapped_column(UtcDateTime)
