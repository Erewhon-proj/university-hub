"""Exam dates of the degree courses, collected in the background and kept in a repository."""

from collections.abc import Sequence
from datetime import timedelta
from typing import Protocol

from hub_backend.core.clock import Clock
from hub_backend.models.exams import CourseExams, ExamCalendar
from hub_backend.services.course_copies import CourseCopies, CourseCopyRepository


class ExamCollector(Protocol):
    """Where the exam dates come from."""

    def collect(self, course_id: str) -> CourseExams:
        """Read the exams of a course from the source, or raise SourceError."""
        ...


class ExamService:
    """Finds the exam dates of a degree course, and keeps them up to date."""

    def __init__(
        self,
        collector: ExamCollector,
        repository: CourseCopyRepository[CourseExams],
        course_ids: Sequence[str],
        lifetime: timedelta,
        clock: Clock,
    ) -> None:
        self._copies = CourseCopies(
            "exams", collector.collect, repository, course_ids, lifetime, clock
        )

    def refresh(self) -> None:
        """Read from the source the courses whose copy is missing or older than the lifetime."""
        self._copies.refresh()

    def find(self, course_id: str) -> ExamCalendar | None:
        """Return the exams of a course, or None if the course is unknown.

        Raise NotCollectedError when nothing was collected for the course yet.
        """
        copy = self._copies.find(course_id)
        if copy is None:
            return None
        return ExamCalendar(
            academic_year=copy.data.academic_year,
            subjects=copy.data.subjects,
            collected_at=copy.collected_at,
        )
