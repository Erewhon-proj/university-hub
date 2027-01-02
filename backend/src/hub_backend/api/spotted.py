"""Route of the Spotted posts of a department and of its university."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status

from hub_backend.models.errors import ErrorMessage
from hub_backend.models.spotted import SpottedFeed
from hub_backend.services.spotted import SpottedService

router = APIRouter(prefix="/v1/departments", tags=["spotted"])


def get_spotted_service(request: Request) -> SpottedService:
    """Return the service created when the backend started."""
    service: SpottedService = request.app.state.spotted_service
    return service


SpottedServiceDependency = Annotated[SpottedService, Depends(get_spotted_service)]


@router.get(
    "/{department_id}/spotted", responses={status.HTTP_404_NOT_FOUND: {"model": ErrorMessage}}
)
def list_spotted(department_id: str, service: SpottedServiceDependency) -> SpottedFeed:
    """List the Spotted channels of the university and of a department, and their posts.

    A department with no Spotted channel, and none of its university, gets empty lists.
    Each channel gives its address and that of the bot that receives new posts. `department` is
    null for a channel of the whole university. The posts are those of the last 30 days, newest
    first, and each names its `channel`. `text` is plain text with line breaks, empty for a post
    with only media; `media` says only what kind of media the post shows, and `url` opens it on
    Telegram. A post removed from its channel disappears at the next collection.

    The posts are collected in the background, so the answer is immediate. `collectedAt` says when
    the last collection that read at least one channel finished, and is null until one has.
    """
    feed = service.find(department_id)
    if feed is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Department '{department_id}' not found",
        )
    return feed
