"""Subjects of the degree courses, with a copy in memory of what the source answered."""

from collections.abc import Iterable
from typing import Protocol

from hub_backend.core.clock import Clock
from hub_backend.models.subjects import CourseSubjects, SubjectCatalogue
from hub_backend.services.daily_copies import DailyCopies


class SubjectCollector(Protocol):
    """Where the subjects come from."""

    def collect(self, course_id: str) -> CourseSubjects:
        """Read the subjects of a course from the source, or raise SourceError."""
        ...


class SubjectService:
    """Finds the subjects of a degree course, asking the source at most once a day."""

    def __init__(
        self, collector: SubjectCollector, course_ids: Iterable[str], clock: Clock
    ) -> None:
        self._copies = DailyCopies("subjects", collector.collect, course_ids, clock)

    def find(self, course_id: str) -> SubjectCatalogue | None:
        """Return the subjects of a course, or None if the course is unknown.

        Raise SourceError when the source fails and there is no earlier copy.
        """
        copy = self._copies.find(course_id)
        if copy is None:
            return None
        return SubjectCatalogue(
            academic_year=copy.data.academic_year,
            subjects=copy.data.subjects,
            collected_at=copy.collected_at,
        )
