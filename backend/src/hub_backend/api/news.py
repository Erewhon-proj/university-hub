"""Route of the news of a department and of its university."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status

from hub_backend.models.errors import ErrorMessage
from hub_backend.models.news import NewsFeed
from hub_backend.services.news import NewsService

router = APIRouter(prefix="/v1/departments", tags=["news"])


def get_news_service(request: Request) -> NewsService:
    """Return the service created when the backend started."""
    service: NewsService = request.app.state.news_service
    return service


NewsServiceDependency = Annotated[NewsService, Depends(get_news_service)]


@router.get("/{department_id}/news", responses={status.HTTP_404_NOT_FOUND: {"model": ErrorMessage}})
def list_news(department_id: str, service: NewsServiceDependency) -> NewsFeed:
    """List the news of the university and of a department, newest first, without duplicates.

    Each item names only its most precise place: `department` is null for the university, and
    `courses` is empty for the whole department. The levels above it are in the index. `author` is
    the teacher who signed a teacher notice. `type` comes from the page and from the title. Every
    address is absolute, and `url` opens the official page. A teacher notice has no paragraphs and
    no links, because its text often lists students with their marks: `url` opens it. The whole
    text of a notice whose title announces a list of people becomes a pointer to the official page.

    The news are collected in the background, so the answer is immediate. `collectedAt` says when
    the last collection that read at least one site finished, and is null until one has.
    """
    feed = service.find(department_id)
    if feed is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Department '{department_id}' not found",
        )
    return feed
