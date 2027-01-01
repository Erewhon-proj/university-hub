"""Routes of the services and of the channels of a department and of its university."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status

from hub_backend.models.catalogue import Channel, ChannelCategory, Service, ServiceCategory
from hub_backend.models.errors import ErrorMessage
from hub_backend.services.catalogue import CatalogueService

router = APIRouter(prefix="/v1/departments", tags=["catalogue"])

NOT_FOUND_RESPONSE: dict[int | str, dict[str, object]] = {
    status.HTTP_404_NOT_FOUND: {"model": ErrorMessage}
}


def get_catalogue_service(request: Request) -> CatalogueService:
    """Return the service created when the backend started."""
    service: CatalogueService = request.app.state.catalogue_service
    return service


CatalogueServiceDependency = Annotated[CatalogueService, Depends(get_catalogue_service)]


@router.get("/{department_id}/services", responses=NOT_FOUND_RESPONSE)
def list_services(
    department_id: str,
    service: CatalogueServiceDependency,
    category: ServiceCategory | None = None,
) -> list[Service]:
    """List the services of the whole university and of the department, in catalogue order.

    `category` keeps only the services of that category. A native service gives the `module` of
    the app it opens, every other one the `url`.
    """
    return _found(service.services(department_id, category), department_id)


@router.get("/{department_id}/channels", responses=NOT_FOUND_RESPONSE)
def list_channels(
    department_id: str,
    service: CatalogueServiceDependency,
    category: ChannelCategory | None = None,
) -> list[Channel]:
    """List the channels and links of the whole university and of the department, in catalogue
    order.

    `category` keeps only the channels of that category.
    """
    return _found(service.channels(department_id, category), department_id)


def _found[Entry](entries: list[Entry] | None, department_id: str) -> list[Entry]:
    """Return the entries, or raise 404 when the department is unknown."""
    if entries is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Department '{department_id}' not found",
        )
    return entries
