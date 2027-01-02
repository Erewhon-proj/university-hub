"""The table with the subjects and the exam dates of the degree courses, as a SQLAlchemy model.

It shares the declarative base of the news, so that one metadata holds every table of the backend.
The migrations in `hub_backend.migrations` create it; a change here needs a new migration.
"""

from datetime import datetime

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from hub_backend.repositories.news_tables import Base, UtcDateTime


class CourseCopyRow(Base):
    """What a source gave for one course, as one document: it is always read and replaced whole."""

    __tablename__ = "course_copies"

    # What the document holds: "subjects" or "exams".
    content: Mapped[str] = mapped_column(String, primary_key=True)
    course_id: Mapped[str] = mapped_column(String, primary_key=True)
    collected_at: Mapped[datetime] = mapped_column(UtcDateTime)
    # The JSON of a Pydantic model.
    data: Mapped[str] = mapped_column(String)
