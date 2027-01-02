"""Every table of the backend, on the one declarative base, so that Alembic and its tests compare
them all. A new module of tables is imported here."""

from hub_backend.repositories.course_tables import CourseCopyRow
from hub_backend.repositories.news_tables import Base
from hub_backend.repositories.spotted_tables import SpottedCollectionRow, SpottedPostRow

__all__ = ["Base", "CourseCopyRow", "SpottedCollectionRow", "SpottedPostRow"]
