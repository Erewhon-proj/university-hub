"""Subjects of the degree courses, collected in the background and kept in a repository."""

from collections.abc import Sequence
from datetime import timedelta
from typing import Protocol

from hub_backend.core.clock import Clock
from hub_backend.models.subjects import CourseSubjects, SubjectCatalogue
from hub_backend.services.course_copies import CourseCopies, CourseCopyRepository


class SubjectCollector(Protocol):
    """Where the subjects come from."""

    def collect(self, course_id: str) -> CourseSubjects:
        """Read the subjects of a course from the source, or raise SourceError."""
        ...


class SubjectService:
    """Finds the subjects of a degree course, and keeps them up to date."""

    def __init__(
        self,
        collector: SubjectCollector,
        repository: CourseCopyRepository[CourseSubjects],
        course_ids: Sequence[str],
        lifetime: timedelta,
        clock: Clock,
    ) -> None:
        self._copies = CourseCopies(
            "subjects", collector.collect, repository, course_ids, lifetime, clock
        )

    def refresh(self) -> None:
        """Read from the source the courses whose copy is missing or older than the lifetime."""
        self._copies.refresh()

    def find(self, course_id: str) -> SubjectCatalogue | None:
        """Return the subjects of a course, or None if the course is unknown.

        Raise NotCollectedError when nothing was collected for the course yet.
        """
        copy = self._copies.find(course_id)
        if copy is None:
            return None
        return SubjectCatalogue(
            academic_year=copy.data.academic_year,
            subjects=copy.data.subjects,
            collected_at=copy.collected_at,
        )
