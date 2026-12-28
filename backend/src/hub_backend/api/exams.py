"""Route of the exam dates of a degree course."""

from typing import Annotated

from fastapi import APIRouter, Depends, Request

from hub_backend.api.course_answers import COURSE_ERROR_RESPONSES, find_or_raise
from hub_backend.models.exams import ExamCalendar
from hub_backend.services.exams import ExamService

router = APIRouter(prefix="/v1/degree-courses", tags=["exams"])


def get_exam_service(request: Request) -> ExamService:
    """Return the service created when the backend started."""
    service: ExamService = request.app.state.exam_service
    return service


ExamServiceDependency = Annotated[ExamService, Depends(get_exam_service)]


@router.get("/{course_id}/exams", responses=COURSE_ERROR_RESPONSES)
def list_exams(course_id: str, service: ExamServiceDependency) -> ExamCalendar:
    """List the exam dates of a degree course in the current academic year, under each subject.

    Past dates are included. Some subjects belong to older students and are not in the list of the
    subjects of the course: `code` is the link between the two lists.

    The first request for a course takes more than 30 seconds, because the site of the university
    asks for a delay between its pages. `collectedAt` says when they were read. It can be old when
    the site does not answer.
    """
    return find_or_raise(service.find, course_id)
