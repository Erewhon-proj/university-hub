"""The errors that every route on a degree course answers in the same way."""

from collections.abc import Callable
from typing import Any

from fastapi import HTTPException, status

from hub_backend.core.errors import NotCollectedError
from hub_backend.models.errors import ErrorMessage

# The errors of `find_or_raise`, for the documentation of a route.
COURSE_ERROR_RESPONSES: dict[int | str, dict[str, Any]] = {
    status.HTTP_404_NOT_FOUND: {"model": ErrorMessage},
    status.HTTP_503_SERVICE_UNAVAILABLE: {
        "model": ErrorMessage,
        "description": "The data of the course has not been collected yet",
    },
}


def find_or_raise[Data](find: Callable[[str], Data | None], course_id: str) -> Data:
    """Return what `find` gives for a course, or raise the HTTP error to answer with."""
    try:
        found = find(course_id)
    except NotCollectedError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The data of this degree course is not available yet, try again later",
        ) from error
    if found is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Degree course '{course_id}' not found",
        )
    return found
