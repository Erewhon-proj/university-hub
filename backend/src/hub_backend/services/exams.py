"""Exam dates of the degree courses, with a copy in memory of what the source answered."""

from collections.abc import Iterable
from typing import Protocol

from hub_backend.core.clock import Clock
from hub_backend.models.exams import CourseExams, ExamCalendar
from hub_backend.services.daily_copies import DailyCopies


class ExamCollector(Protocol):
    """Where the exam dates come from."""

    def collect(self, course_id: str) -> CourseExams:
        """Read the exams of a course from the source, or raise SourceError."""
        ...


class ExamService:
    """Finds the exam dates of a degree course, asking the source at most once a day."""

    def __init__(self, collector: ExamCollector, course_ids: Iterable[str], clock: Clock) -> None:
        self._copies = DailyCopies("exams", collector.collect, course_ids, clock)

    def find(self, course_id: str) -> ExamCalendar | None:
        """Return the exams of a course, or None if the course is unknown.

        Raise SourceError when the source fails and there is no earlier copy.
        """
        copy = self._copies.find(course_id)
        if copy is None:
            return None
        return ExamCalendar(
            academic_year=copy.data.academic_year,
            subjects=copy.data.subjects,
            collected_at=copy.collected_at,
        )
