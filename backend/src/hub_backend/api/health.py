"""Health check route. It has no version prefix, because it is not part of the public data API."""

from fastapi import APIRouter

from hub_backend.models.health import HealthStatus

router = APIRouter(tags=["health"])


@router.get("/health")
def read_health() -> HealthStatus:
    """Tell whether the backend is running."""
    return HealthStatus()
