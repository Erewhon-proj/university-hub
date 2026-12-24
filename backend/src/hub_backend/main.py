"""Application factory and the instance served by uvicorn."""

from fastapi import FastAPI

from hub_backend.api import health
from hub_backend.core.settings import Settings


def create_app(settings: Settings | None = None) -> FastAPI:
    """Build the application. Tests pass their own settings."""
    active_settings = settings or Settings()
    application = FastAPI(title=active_settings.app_name)
    application.include_router(health.router)
    return application


app = create_app()
