"""Route of the subjects of a degree course."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status

from hub_backend.core.errors import SourceError
from hub_backend.models.errors import ErrorMessage
from hub_backend.models.subjects import SubjectCatalogue
from hub_backend.services.subjects import SubjectService

router = APIRouter(prefix="/v1/degree-courses", tags=["subjects"])


def get_subject_service(request: Request) -> SubjectService:
    """Return the service created when the backend started."""
    service: SubjectService = request.app.state.subject_service
    return service


SubjectServiceDependency = Annotated[SubjectService, Depends(get_subject_service)]


@router.get(
    "/{course_id}/subjects",
    responses={
        status.HTTP_404_NOT_FOUND: {"model": ErrorMessage},
        status.HTTP_502_BAD_GATEWAY: {
            "model": ErrorMessage,
            "description": "The site of the university gave no usable data",
        },
    },
)
def list_subjects(course_id: str, service: SubjectServiceDependency) -> SubjectCatalogue:
    """List the subjects of a degree course in the current academic year.

    `collectedAt` says when they were read from the site of the university. It can be old when the
    site does not answer.
    """
    try:
        catalogue = service.find(course_id)
    except SourceError as error:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The site of the university is not available, try again later",
        ) from error
    if catalogue is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Degree course '{course_id}' not found",
        )
    return catalogue
