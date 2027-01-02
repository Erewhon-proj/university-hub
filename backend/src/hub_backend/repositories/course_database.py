"""The data read for each degree course in the SQLite database.

Every method opens its own session: the background collection and the requests run in different
threads.
"""

import logging

from pydantic import ValidationError
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from hub_backend.models.base import ApiModel
from hub_backend.repositories.course_tables import CourseCopyRow
from hub_backend.services.course_copies import CourseCopy

logger = logging.getLogger(__name__)


class SqlCourseCopyRepository[Data: ApiModel]:
    """Keeps one kind of data of the courses, such as the subjects, in the table `course_copies`."""

    def __init__(self, engine: Engine, content: str, model: type[Data]) -> None:
        self._engine = engine
        # What the copies hold, which tells them apart from those of the other repositories.
        self._content = content
        self._model = model

    def load(self, course_id: str) -> CourseCopy[Data] | None:
        """Return the copy of a course, or None if there is no usable one.

        A copy written by another version of the backend may not fit the model any more. It counts
        as missing, so that it is collected again.
        """
        with Session(self._engine) as session:
            row = session.get(CourseCopyRow, (self._content, course_id))
        if row is None:
            return None
        try:
            data = self._model.model_validate_json(row.data)
        except ValidationError as error:
            logger.warning(
                "The stored %s of '%s' cannot be read: %s", self._content, course_id, error
            )
            return None
        return CourseCopy(data=data, collected_at=row.collected_at)

    def save(self, course_id: str, copy: CourseCopy[Data]) -> None:
        """Keep the copy of a course in place of the earlier one, in one transaction."""
        with Session(self._engine) as session, session.begin():
            session.merge(
                CourseCopyRow(
                    content=self._content,
                    course_id=course_id,
                    collected_at=copy.collected_at,
                    data=copy.data.model_dump_json(),
                )
            )
