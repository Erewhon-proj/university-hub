"""Routes of the universities in the index."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status

from hub_backend.models.errors import ErrorMessage
from hub_backend.models.index import University, UniversitySummary
from hub_backend.services.universities import UniversityService

router = APIRouter(prefix="/v1/universities", tags=["universities"])


def get_university_service(request: Request) -> UniversityService:
    """Return the service created when the backend started."""
    service: UniversityService = request.app.state.university_service
    return service


UniversityServiceDependency = Annotated[UniversityService, Depends(get_university_service)]


# FastAPI answers only with the fields of the declared type, so the rest of each university
# is left out.
@router.get("", response_model=list[UniversitySummary])
def list_universities(service: UniversityServiceDependency) -> list[University]:
    """List every university with its essential data."""
    return service.list_all()


@router.get("/{university_id}", responses={status.HTTP_404_NOT_FOUND: {"model": ErrorMessage}})
def read_university(university_id: str, service: UniversityServiceDependency) -> University:
    """Return one university with its departments, degree courses and contacts."""
    university = service.find(university_id)
    if university is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"University '{university_id}' not found",
        )
    return university
