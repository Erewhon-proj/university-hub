"""The data of each degree course as last read from its source, kept in a repository."""

from dataclasses import dataclass
from datetime import datetime
from typing import Protocol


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
