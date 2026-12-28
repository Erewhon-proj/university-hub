"""Copies in memory of what a source answered for each degree course."""

import logging
from collections.abc import Callable, Iterable
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from threading import Lock

from hub_backend.core.clock import Clock
from hub_backend.core.errors import SourceError

COPY_LIFETIME = timedelta(days=1)
# While the source is down, requests get an immediate answer instead of queueing for a new attempt.
PAUSE_AFTER_FAILURE = timedelta(minutes=1)

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class DailyCopy[Data]:
    """Data of one course, with the moment they were read from the source."""

    data: Data
    collected_at: datetime


@dataclass
class CourseState[Data]:
    """What is remembered of one course."""

    copy: DailyCopy[Data] | None = None
    failed_at: datetime | None = None
    # One lock per course: during a download, a course that already has a fresh copy still answers.
    # Two courses to download wait for each other anyway, because of the delay asked by the site.
    lock: Lock = field(default_factory=Lock)


class DailyCopies[Data]:
    """Answers with the copy in memory and asks the source at most once a day per course."""

    def __init__(
        self,
        content: str,
        collect: Callable[[str], Data],
        course_ids: Iterable[str],
        clock: Clock,
    ) -> None:
        # What the copies hold, for the messages: "subjects".
        self._content = content
        self._collect = collect
        self._clock = clock
        self._courses: dict[str, CourseState[Data]] = {
            course_id: CourseState() for course_id in course_ids
        }

    def find(self, course_id: str) -> DailyCopy[Data] | None:
        """Return the data of a course, or None if the course is unknown.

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
                raise SourceError(f"no {self._content} available for '{course_id}'")
            return course.copy

    def _is_paused(self, course: CourseState[Data]) -> bool:
        return (
            course.failed_at is not None and self._clock() - course.failed_at < PAUSE_AFTER_FAILURE
        )

    def _refresh(self, course_id: str, course: CourseState[Data]) -> None:
        """Replace the copy with new data. On a failure the earlier copy stays."""
        try:
            data = self._collect(course_id)
        except SourceError as error:
            logger.warning("The %s of '%s' were not updated: %s", self._content, course_id, error)
            course.failed_at = self._clock()
            return
        course.copy = DailyCopy(data=data, collected_at=self._clock())
