"""Application factory and the instance served by uvicorn."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import UTC, datetime

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from hub_backend.api import health, subjects, universities
from hub_backend.collectors.dmi_site import DMI_COURSE_IDS, DMI_CRAWL_DELAY_SECONDS
from hub_backend.collectors.dmi_subjects import DmiSubjectCollector
from hub_backend.core.polite_client import PoliteClient
from hub_backend.core.settings import Settings
from hub_backend.repositories.index_files import IndexFileRepository
from hub_backend.services.subjects import SubjectService
from hub_backend.services.universities import UniversityService

SOURCE_TIMEOUT_SECONDS = 10


def create_app(settings: Settings | None = None) -> FastAPI:
    """Build the application. Tests pass their own settings."""
    active_settings = settings or Settings()

    @asynccontextmanager
    async def lifespan(application: FastAPI) -> AsyncIterator[None]:
        """Read the index when the server starts: an invalid index stops it here.

        No external site is contacted yet, so the server also starts without a network.
        Building the application does not need the index, so the contract can be exported alone.
        """
        repository = IndexFileRepository(active_settings.index_folder)
        application.state.university_service = UniversityService(repository)
        with httpx.Client(timeout=SOURCE_TIMEOUT_SECONDS) as http:
            application.state.subject_service = SubjectService(
                collector=DmiSubjectCollector(PoliteClient(http, DMI_CRAWL_DELAY_SECONDS)),
                course_ids=DMI_COURSE_IDS,
                clock=lambda: datetime.now(UTC),
            )
            yield

    application = FastAPI(title=active_settings.app_name, lifespan=lifespan)
    # Any web page can read the data: it is public, and there is no login to protect.
    application.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["GET"])
    application.include_router(health.router)
    application.include_router(universities.router)
    application.include_router(subjects.router)
    return application


app = create_app()
