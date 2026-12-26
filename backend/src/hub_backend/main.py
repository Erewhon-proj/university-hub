"""Application factory and the instance served by uvicorn."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from hub_backend.api import health, universities
from hub_backend.core.settings import Settings
from hub_backend.repositories.index_files import IndexFileRepository
from hub_backend.services.universities import UniversityService


def create_app(settings: Settings | None = None) -> FastAPI:
    """Build the application. Tests pass their own settings."""
    active_settings = settings or Settings()

    @asynccontextmanager
    async def lifespan(application: FastAPI) -> AsyncIterator[None]:
        """Read the index when the server starts: an invalid index stops it here.

        Building the application does not need the index, so the contract can be exported alone.
        """
        repository = IndexFileRepository(active_settings.index_folder)
        application.state.university_service = UniversityService(repository)
        yield

    application = FastAPI(title=active_settings.app_name, lifespan=lifespan)
    # Any web page can read the data: it is public, and there is no login to protect.
    application.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["GET"])
    application.include_router(health.router)
    application.include_router(universities.router)
    return application


app = create_app()
