"""The data of each degree course as last read from its source, kept in a repository.

A background job reads the source. The requests only read the repository, so they never wait.
"""

import logging
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Protocol

from hub_backend.core.clock import Clock
from hub_backend.core.errors import NotCollectedError, SourceError

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class CourseCopy[Data]:
    """Data of one course, with the moment they were read from the source."""

    data: Data
    collected_at: datetime


class CourseCopyRepository[Data](Protocol):
    """Where the copies are kept, one for each course."""

    def load(self, course_id: str) -> CourseCopy[Data] | None:
        """Return the copy of a course, or None if there is no usable one."""
        ...

    def save(self, course_id: str, copy: CourseCopy[Data]) -> None:
        """Keep the copy of a course in place of the earlier one."""
        ...


class CourseCopies[Data]:
    """Answers with the stored copies, and renews those older than `lifetime` when asked to."""

    def __init__(
        self,
        content: str,
        collect: Callable[[str], Data],
        repository: CourseCopyRepository[Data],
        course_ids: Sequence[str],
        lifetime: timedelta,
        clock: Clock,
    ) -> None:
        # What the copies hold, for the messages: "subjects".
        self._content = content
        self._collect = collect
        self._repository = repository
        self._course_ids = course_ids
        self._lifetime = lifetime
        self._clock = clock

    def find(self, course_id: str) -> CourseCopy[Data] | None:
        """Return the copy of a course, or None if the course is unknown.

        Raise NotCollectedError when the course is known but has no copy yet.
        """
        if course_id not in self._course_ids:
            return None
        copy = self._repository.load(course_id)
        if copy is None:
            raise NotCollectedError(f"no {self._content} stored for '{course_id}'")
        return copy

    def refresh(self) -> None:
        """Read from the source the courses that are due, one at a time and in their order.

        A course that fails keeps its earlier copy, so it is still due at the next refresh.
        """
        for course_id in self._course_ids:
            try:
                if self._is_due(course_id):
                    data = self._collect(course_id)
                    self._repository.save(course_id, CourseCopy(data, self._clock()))
            except SourceError as error:
                logger.warning(
                    "The %s of '%s' were not updated: %s", self._content, course_id, error
                )
            except Exception:
                # An unexpected failure of one course must not stop the others.
                logger.exception("The %s of '%s' could not be read", self._content, course_id)

    def _is_due(self, course_id: str) -> bool:
        copy = self._repository.load(course_id)
        if copy is None:
            return True
        age = self._clock() - copy.collected_at
        # A negative age means that the clock was moved back: the real age is unknown.
        return not timedelta(0) <= age < self._lifetime
