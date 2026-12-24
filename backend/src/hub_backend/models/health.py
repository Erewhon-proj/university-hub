"""Models of the health check."""

from typing import Literal

from hub_backend.models.base import ApiModel


class HealthStatus(ApiModel):
    """Answer of a running backend."""

    status: Literal["ok"] = "ok"
