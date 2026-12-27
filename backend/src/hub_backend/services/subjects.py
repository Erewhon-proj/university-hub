"""Subjects of the degree courses, with a copy in memory of what the source answered."""

import logging
from collections.abc import Callable, Iterable
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from threading import Lock
from typing import Protocol

from hub_backend.core.errors import SourceError
from hub_backend.models.subjects import CourseSubjects, SubjectCatalogue

COPY_LIFETIME = timedelta(days=1)
# While the source is down, requests get an immediate answer instead of queueing for a new attempt.
PAUSE_AFTER_FAILURE = timedelta(minutes=1)

logger = logging.getLogger(__name__)

# Returns the current moment, with its time zone.
type Clock = Callable[[], datetime]


class SubjectCollector(Protocol):
    """Where the subjects come from."""

    def collect(self, course_id: str) -> CourseSubjects:
        """Read the subjects of a course from the source, or raise SourceError."""
        ...


@dataclass
class CourseState:
    """What the service remembers of one course."""

    copy: SubjectCatalogue | None = None
    failed_at: datetime | None = None
    # One lock per course: during a download, a course that already has a fresh copy still answers.
    # Two courses to download wait for each other anyway, because of the delay asked by the site.
    lock: Lock = field(default_factory=Lock)


class SubjectService:
    """Answers with the copy in memory and asks the source at most once a day per course."""

    def __init__(
        self, collector: SubjectCollector, course_ids: Iterable[str], clock: Clock
    ) -> None:
        self._collector = collector
        self._clock = clock
        self._courses = {course_id: CourseState() for course_id in course_ids}

    def find(self, course_id: str) -> SubjectCatalogue | None:
        """Return the subjects of a course, or None if the course is unknown.

        When the source fails, the earlier copy is returned with its original moment. Without a
        copy the failure is raised as SourceError.
        """
        course = self._courses.get(course_id)
        if course is None:
            return None
        # Requests that arrive together wait here, and all but the first find the new copy.
        with course.lock:
            if course.copy and self._clock() - course.copy.collected_at < COPY_LIFETIME:
                return course.copy
            if not self._is_paused(course):
                self._refresh(course_id, course)
            if course.copy is None:
                raise SourceError(f"no subjects available for '{course_id}'")
            return course.copy

    def _is_paused(self, course: CourseState) -> bool:
        return (
            course.failed_at is not None and self._clock() - course.failed_at < PAUSE_AFTER_FAILURE
        )

    def _refresh(self, course_id: str, course: CourseState) -> None:
        """Replace the copy with new data. On a failure the earlier copy stays."""
        try:
            collected = self._collector.collect(course_id)
        except SourceError as error:
            logger.warning("Subjects of '%s' not updated: %s", course_id, error)
            course.failed_at = self._clock()
            return
        course.copy = SubjectCatalogue(
            academic_year=collected.academic_year,
            subjects=collected.subjects,
            collected_at=self._clock(),
        )
