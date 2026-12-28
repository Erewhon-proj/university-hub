"""Route of the subjects of a degree course."""

from typing import Annotated

from fastapi import APIRouter, Depends, Request

from hub_backend.api.course_answers import COURSE_ERROR_RESPONSES, find_or_raise
from hub_backend.models.subjects import SubjectCatalogue
from hub_backend.services.subjects import SubjectService

router = APIRouter(prefix="/v1/degree-courses", tags=["subjects"])


def get_subject_service(request: Request) -> SubjectService:
    """Return the service created when the backend started."""
    service: SubjectService = request.app.state.subject_service
    return service


SubjectServiceDependency = Annotated[SubjectService, Depends(get_subject_service)]


@router.get("/{course_id}/subjects", responses=COURSE_ERROR_RESPONSES)
def list_subjects(course_id: str, service: SubjectServiceDependency) -> SubjectCatalogue:
    """List the subjects of a degree course in the current academic year.

    `collectedAt` says when they were read from the site of the university. It can be old when the
    site does not answer.
    """
    return find_or_raise(service.find, course_id)
